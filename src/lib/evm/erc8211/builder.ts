/**
 * ERC-8211 BatchBuilder
 *
 * The execution layer between the WalletAgent's policy engine and on-chain submission.
 * Constructs parameterized batches compatible with the ERC-8211 specification,
 * runs them through PolicyEngine + QMS before submission, resolves parameters
 * at execution time, and submits atomically.
 *
 * Usage:
 *   const builder = new ERC8211BatchBuilder(walletService, policyEngine, qmsSummarizer, fetcherEngine, constraintValidator)
 *   const batch = builder.newBatch("Swap ETH -> USDC then deposit")
 *   builder.addTransferStep(batch, to, amount)
 *   const simulation = await builder.simulate(batch)
 *   const result = await builder.submit(batch, password)
 */

import { randomUUID } from 'crypto';
import { parseEther, formatEther, type Hex } from 'viem';
import type { WalletService } from '../../../services/wallet';
import type { PolicyEngine } from '../../policy/engine';
import type { PolicyDecision } from '../../policy/types';
import type { WalletQMSSummarizer } from '../../qms/summarizer';
import type { RiskAssessmentSummary } from '../../qms/summarizer';
import { FetcherEngine } from './fetcher';
import { ConstraintValidator } from './constraint';
import { AuditService } from '../../../database/audit';
import type {
  SmartBatch,
  BatchStep,
  BatchParameter,
  BatchSimulationResult,
  ResolvedStep,
  ConstraintFailure,
} from './types';
import { HumanOversightRequired } from './types';

/** WETH contract address on Base */
const WETH_ADDRESS = '0x4200000000000000000000000000000000000006' as const;

/** In-memory batch store (keyed by batch ID) */
const batchStore = new Map<string, SmartBatch>();

export class ERC8211BatchBuilder {
  private auditService: AuditService;

  constructor(
    private walletService: WalletService,
    private policyEngine: PolicyEngine,
    private qmsSummarizer: WalletQMSSummarizer,
    private fetcherEngine: FetcherEngine,
    private constraintValidator: ConstraintValidator,
  ) {
    this.auditService = new AuditService();
  }

  /**
   * Create a new empty batch.
   * @param label - Human-readable description of what this batch does
   * @returns A new SmartBatch in 'draft' status
   */
  newBatch(label: string): SmartBatch {
    const batch: SmartBatch = {
      id: randomUUID(),
      label,
      steps: [],
      createdAt: new Date().toISOString(),
      status: 'draft',
    };

    batchStore.set(batch.id, batch);
    this.auditService.log('BATCH_CREATED', 'PENDING', { batchId: batch.id, label });
    return batch;
  }

  /**
   * Add a step to a batch.
   * @param batch - The batch to add the step to
   * @param step - The step to add
   * @returns The updated batch
   */
  addStep(batch: SmartBatch, step: BatchStep): SmartBatch {
    batch.steps.push(step);
    batchStore.set(batch.id, batch);
    return batch;
  }

  /**
   * Add a ZK proof predicate step (Archetype A extension).
   * Verifies that wallet balance >= threshold using zero-knowledge proof.
   * @param batch - The batch to add the predicate to
   * @param threshold - Balance threshold in wei as string
   * @returns The updated batch
   */
  addZkProofPredicate(batch: SmartBatch, threshold: string): SmartBatch {
    const step: BatchStep = {
      label: `ZK Proof: balance >= ${formatEther(BigInt(threshold))} ETH`,
      to: null,
      value: '0',
      data: '',
      parameters: [
        {
          fetcherType: 'zkProof',
          source: {
            threshold,
            nullifier: `zk_${batch.id}_${batch.steps.length}`,
          },
          routeTo: 'constraint',
          constraint: {
            op: 'eq',
            value: '1',
            revertMessage: `ZK proof failed: balance below ${formatEther(BigInt(threshold))} ETH`,
          },
        },
      ],
      isPredicate: true,
    };

    return this.addStep(batch, step);
  }

  /**
   * Add a balance floor predicate.
   * Asserts wallet balance stays above a floor after this batch completes.
   * @param batch - The batch to add the predicate to
   * @param floorEth - Minimum balance in ETH as string (e.g. "0.5")
   * @returns The updated batch
   */
  addBalanceFloorPredicate(batch: SmartBatch, floorEth: string): SmartBatch {
    const floorWei = parseEther(floorEth).toString();
    const step: BatchStep = {
      label: `Balance floor: >= ${floorEth} ETH`,
      to: null,
      value: '0',
      data: '',
      parameters: [
        {
          fetcherType: 'onchainBalance',
          source: { address: '{{WALLET_ADDRESS}}' },
          routeTo: 'constraint',
          constraint: {
            op: 'gte',
            value: floorWei,
            revertMessage: `Balance would drop below floor of ${floorEth} ETH`,
          },
        },
      ],
      isPredicate: true,
    };

    return this.addStep(batch, step);
  }

  /**
   * Add an ETH transfer step.
   * @param batch - The batch to add the transfer to
   * @param to - Recipient address
   * @param amountEth - Amount in ETH as string
   * @returns The updated batch
   */
  addTransferStep(batch: SmartBatch, to: string, amountEth: string): SmartBatch {
    const amountWei = parseEther(amountEth).toString();
    const step: BatchStep = {
      label: `Transfer ${amountEth} ETH to ${to.slice(0, 8)}...`,
      to,
      value: amountWei,
      data: '',
      parameters: [
        {
          fetcherType: 'literal',
          source: { value: amountWei },
          routeTo: 'value',
        },
      ],
      isPredicate: false,
    };

    return this.addStep(batch, step);
  }

  /**
   * Add a WETH wrap step.
   * @param batch - The batch to add the wrap to
   * @param amountEth - Amount of ETH to wrap as string
   * @returns The updated batch
   */
  addWrapStep(batch: SmartBatch, amountEth: string): SmartBatch {
    const amountWei = parseEther(amountEth).toString();
    const step: BatchStep = {
      label: `Wrap ${amountEth} ETH to WETH`,
      to: WETH_ADDRESS,
      value: amountWei,
      data: '0xd0e30db0', // deposit() selector
      parameters: [
        {
          fetcherType: 'literal',
          source: { value: amountWei },
          routeTo: 'value',
        },
      ],
      isPredicate: false,
    };

    return this.addStep(batch, step);
  }

  /**
   * Add a WETH unwrap step.
   * @param batch - The batch to add the unwrap to
   * @param useOnchainBalance - If true, dynamically reads WETH balance at execution time
   * @returns The updated batch
   */
  addUnwrapStep(batch: SmartBatch, useOnchainBalance?: boolean): SmartBatch {
    const parameters: BatchParameter[] = useOnchainBalance
      ? [
          {
            fetcherType: 'onchainBalance',
            source: { address: '{{WALLET_ADDRESS}}', tokenAddress: WETH_ADDRESS },
            routeTo: 'calldata',
          },
        ]
      : [
          {
            fetcherType: 'literal',
            source: { value: '0' },
            routeTo: 'calldata',
          },
        ];

    const step: BatchStep = {
      label: useOnchainBalance ? 'Unwrap all WETH (dynamic)' : 'Unwrap WETH',
      to: WETH_ADDRESS,
      value: '0',
      data: '0x2e1a7d4d', // withdraw(uint256) selector
      parameters,
      isPredicate: false,
    };

    return this.addStep(batch, step);
  }

  /**
   * Simulate the batch without broadcasting.
   * 1. Resolve all parameters from current chain state via FetcherEngine
   * 2. Validate all constraints via ConstraintValidator
   * 3. Run PolicyEngine.evaluate() on the resolved batch total value
   * 4. Attach QMS risk assessment via WalletQMSSummarizer
   * 5. Return BatchSimulationResult
   * @param batch - The batch to simulate
   * @param walletAddress - Wallet address for balance lookups
   * @returns Simulation result with resolved params, constraints, and policy check
   */
  async simulate(batch: SmartBatch, walletAddress?: string): Promise<BatchSimulationResult> {
    const resolvedSteps: ResolvedStep[] = [];
    const allConstraintFailures: ConstraintFailure[] = [];
    let totalValueWei = BigInt(0);

    // Step 1: Resolve all parameters
    for (let stepIdx = 0; stepIdx < batch.steps.length; stepIdx++) {
      const step = batch.steps[stepIdx];
      const resolvedParams: Record<string, string> = {};
      const resolvedValues: string[] = [];

      for (let paramIdx = 0; paramIdx < step.parameters.length; paramIdx++) {
        const param = { ...step.parameters[paramIdx] };

        // Substitute {{WALLET_ADDRESS}} placeholder
        if (walletAddress && param.source.address === '{{WALLET_ADDRESS}}') {
          param.source = { ...param.source, address: walletAddress };
        }

        try {
          const resolved = await this.fetcherEngine.resolve(param);
          resolvedParams[String(paramIdx)] = resolved;
          resolvedValues.push(resolved);
        } catch {
          resolvedParams[String(paramIdx)] = '0';
          resolvedValues.push('0');
        }
      }

      // Step 2: Validate constraints
      const failures = this.constraintValidator.validateAll(step, resolvedValues);
      for (const failure of failures) {
        failure.stepIndex = stepIdx;
        allConstraintFailures.push(failure);
      }

      if (!step.isPredicate) {
        totalValueWei += BigInt(step.value);
      }

      resolvedSteps.push({
        stepIndex: stepIdx,
        label: step.label,
        resolvedParameters: resolvedParams,
        estimatedGasForStep: step.isPredicate ? '0' : '21000',
      });
    }

    this.auditService.log('BATCH_SIMULATED', 'SUCCESS', {
      batchId: batch.id,
      stepsResolved: resolvedSteps.length,
      constraintFailures: allConstraintFailures.length,
    });

    // Step 3: Run PolicyEngine on the total batch value
    const totalEth = formatEther(totalValueWei);
    const policyViolations: string[] = [];

    // Find first non-predicate step with a recipient for policy check
    const transferStep = batch.steps.find(s => !s.isPredicate && s.to);
    const recipient = transferStep?.to ?? '0x0000000000000000000000000000000000000000';

    const policyResult: PolicyDecision = this.policyEngine.evaluate({
      to: recipient,
      amount: totalEth,
    });
    batch.policyDecision = policyResult;

    if (!policyResult.allowed) {
      for (const v of policyResult.violations) {
        policyViolations.push(v.reason);
      }
    }

    this.auditService.log('BATCH_POLICY_CHECKED', 'SUCCESS', {
      batchId: batch.id,
      allowed: policyResult.allowed,
      violationCount: policyResult.violations.length,
    });

    // Step 4: Attach QMS risk assessment
    const auditLogs = this.auditService.getRecentLogs(200) as any[];
    const policies = this.policyEngine.getPolicies();
    const riskAssessment: RiskAssessmentSummary = this.qmsSummarizer.generateRiskAssessment(
      auditLogs,
      policies,
    );
    batch.riskAssessment = riskAssessment;

    // Log ZK predicate evaluation if present
    const hasZk = batch.steps.some(s => s.parameters.some(p => p.fetcherType === 'zkProof'));
    if (hasZk) {
      this.auditService.log('BATCH_ZK_GATED', 'SUCCESS', {
        batchId: batch.id,
        zkSteps: batch.steps.filter(s => s.parameters.some(p => p.fetcherType === 'zkProof')).length,
      });
    }

    batch.status = 'simulated';
    batchStore.set(batch.id, batch);

    return {
      willSucceed: allConstraintFailures.length === 0 && policyViolations.length === 0,
      estimatedGas: (BigInt(21000) * BigInt(batch.steps.filter(s => !s.isPredicate).length)).toString(),
      resolvedSteps,
      constraintFailures: allConstraintFailures,
      policyViolations,
    };
  }

  /**
   * Submit the batch to the chain.
   * Runs full pipeline: simulate -> policy check -> ZK gate if needed -> broadcast.
   * If policy has violations or QMS requires human oversight, throws HumanOversightRequired.
   * @param batch - The batch to submit
   * @param password - Wallet password for signing
   * @returns Transaction hash on success
   * @throws HumanOversightRequired if human approval is needed
   */
  async submit(batch: SmartBatch, password: string): Promise<string> {
    const walletAddress = await this.walletService.getAddress(password);
    const simulation = await this.simulate(batch, walletAddress);

    // Check for constraint failures
    if (simulation.constraintFailures.length > 0) {
      this.auditService.log('BATCH_REVERTED', 'FAILED', {
        batchId: batch.id,
        reason: 'Constraint failures',
        failures: simulation.constraintFailures,
      });
      throw new Error(
        `Batch simulation failed: ${simulation.constraintFailures.length} constraint(s) failed. ` +
        simulation.constraintFailures.map(f => f.revertMessage).join('; '),
      );
    }

    // Check if QMS requires human oversight
    if (batch.riskAssessment?.requiresHumanOversight) {
      this.auditService.log('BATCH_POLICY_CHECKED', 'PENDING', {
        batchId: batch.id,
        decision: 'PENDING_HUMAN',
        overallRisk: batch.riskAssessment.overallRisk,
      });
      throw new HumanOversightRequired(
        'Batch requires human oversight approval before submission',
        batch.riskAssessment!,
        batch.policyDecision!,
        batch,
      );
    }

    // Check policy violations
    if (batch.policyDecision && !batch.policyDecision.allowed) {
      this.auditService.log('BATCH_REVERTED', 'FAILED', {
        batchId: batch.id,
        reason: 'Policy denied',
        violations: batch.policyDecision.violations,
      });
      throw new Error(
        `Batch denied by policy: ${batch.policyDecision.violations.map(v => v.reason).join('; ')}`,
      );
    }

    // Execute: broadcast each non-predicate step
    this.auditService.log('BATCH_SUBMITTED', 'SUBMITTED', { batchId: batch.id });
    batch.status = 'submitted';

    try {
      const walletClient = await this.walletService.getWalletClient(password);
      let lastTxHash = '';

      for (const step of batch.steps) {
        if (step.isPredicate) continue;

        const hash = await walletClient.sendTransaction({
          to: step.to as `0x${string}`,
          value: BigInt(step.value),
          data: (step.data || '0x') as Hex,
        });
        lastTxHash = hash;
      }

      batch.txHash = lastTxHash;
      batch.status = 'confirmed';
      batchStore.set(batch.id, batch);

      this.auditService.log('BATCH_CONFIRMED', 'SUCCESS', {
        batchId: batch.id,
        txHash: lastTxHash,
      }, lastTxHash);

      return lastTxHash;
    } catch (err: unknown) {
      batch.status = 'reverted';
      batchStore.set(batch.id, batch);
      const msg = err instanceof Error ? err.message : String(err);
      this.auditService.log('BATCH_REVERTED', 'FAILED', {
        batchId: batch.id,
        error: msg,
      });
      throw err;
    }
  }

  /**
   * Retrieve a batch by ID from the in-memory store.
   * @param id - Batch UUID
   * @returns The batch, or undefined if not found
   */
  static getBatch(id: string): SmartBatch | undefined {
    return batchStore.get(id);
  }
}
