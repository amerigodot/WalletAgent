/**
 * ERC-8211 Batch Presets
 * Ready-made SmartBatch templates for the three Archetype A payment patterns.
 * Each preset returns a fully-configured SmartBatch ready to simulate + submit.
 */

import { randomUUID } from 'crypto';
import { parseEther, formatEther } from 'viem';
import type { SmartBatch, BatchStep } from './types';

/**
 * Pattern A: Recurring payment with balance floor predicate.
 * Asserts balance >= floor BEFORE transfer. If balance is too low, batch reverts.
 * Maps to: Solana Privacy Hack Track 02 + Kite Agentic Commerce track.
 * @param params - Recurring payment parameters
 * @returns A fully-configured SmartBatch
 */
export function recurringPaymentBatch(params: {
  to: string;
  amountEth: string;
  balanceFloorEth: string;
  label?: string;
}): SmartBatch {
  const amountWei = parseEther(params.amountEth).toString();
  const floorWei = parseEther(params.balanceFloorEth).toString();

  const steps: BatchStep[] = [
    {
      label: `Balance floor check: >= ${params.balanceFloorEth} ETH`,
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
            revertMessage: `Balance below floor of ${params.balanceFloorEth} ETH — recurring payment skipped`,
          },
        },
      ],
      isPredicate: true,
    },
    {
      label: `Recurring payment: ${params.amountEth} ETH to ${params.to.slice(0, 8)}...`,
      to: params.to,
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
    },
  ];

  return {
    id: randomUUID(),
    label: params.label ?? `Recurring Payment to ${params.to.slice(0, 8)}...`,
    steps,
    createdAt: new Date().toISOString(),
    status: 'draft',
  };
}

/**
 * Pattern B: ZK-gated conditional transfer.
 * Step 1 (predicate): verify ZK proof that balance >= threshold.
 * Step 2 (call): execute transfer ONLY if proof passed.
 * Maps to: Solana Privacy Hack Track 01 + Kite Novel track.
 * @param params - ZK-gated transfer parameters
 * @returns A fully-configured SmartBatch
 */
export function zkGatedTransferBatch(params: {
  to: string;
  amountEth: string;
  zkThreshold: string;
  label?: string;
}): SmartBatch {
  const amountWei = parseEther(params.amountEth).toString();

  const steps: BatchStep[] = [
    {
      label: `ZK proof: balance >= ${formatEther(BigInt(params.zkThreshold))} ETH`,
      to: null,
      value: '0',
      data: '',
      parameters: [
        {
          fetcherType: 'zkProof',
          source: {
            threshold: params.zkThreshold,
            nullifier: `zk_preset_${randomUUID().slice(0, 8)}`,
          },
          routeTo: 'constraint',
          constraint: {
            op: 'eq',
            value: '1',
            revertMessage: `ZK proof failed: cannot prove balance >= ${formatEther(BigInt(params.zkThreshold))} ETH`,
          },
        },
      ],
      isPredicate: true,
    },
    {
      label: `ZK-gated transfer: ${params.amountEth} ETH to ${params.to.slice(0, 8)}...`,
      to: params.to,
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
    },
  ];

  return {
    id: randomUUID(),
    label: params.label ?? `ZK-Gated Transfer to ${params.to.slice(0, 8)}...`,
    steps,
    createdAt: new Date().toISOString(),
    status: 'draft',
  };
}

/** ABI fragment for reading ERC-8183 Job contract approval status */
const JOB_APPROVED_ABI = [
  {
    inputs: [],
    name: 'isApproved',
    outputs: [{ name: '', type: 'bool' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const;

/**
 * Pattern C: Agent-to-agent settlement.
 * Step 1 (predicate): assert evaluator has approved the job (staticCall to ERC-8183 Job contract).
 * Step 2 (call): transfer payment to specialist agent.
 * Maps to: Solana Privacy Hack Track 03 + Kite A2A tracks.
 * @param params - A2A settlement parameters
 * @returns A fully-configured SmartBatch
 */
export function a2aSettlementBatch(params: {
  jobContractAddress: string;
  specialistAddress: string;
  paymentEth: string;
  label?: string;
}): SmartBatch {
  const paymentWei = parseEther(params.paymentEth).toString();

  const steps: BatchStep[] = [
    {
      label: `Job approval check: ${params.jobContractAddress.slice(0, 8)}...`,
      to: null,
      value: '0',
      data: '',
      parameters: [
        {
          fetcherType: 'staticCall',
          source: {
            address: params.jobContractAddress,
            abi: JOB_APPROVED_ABI,
            functionName: 'isApproved',
          },
          routeTo: 'constraint',
          constraint: {
            op: 'eq',
            value: '1',
            revertMessage: 'Job not yet approved by evaluator — settlement blocked',
          },
        },
      ],
      isPredicate: true,
    },
    {
      label: `A2A settlement: ${params.paymentEth} ETH to ${params.specialistAddress.slice(0, 8)}...`,
      to: params.specialistAddress,
      value: paymentWei,
      data: '',
      parameters: [
        {
          fetcherType: 'literal',
          source: { value: paymentWei },
          routeTo: 'value',
        },
      ],
      isPredicate: false,
    },
  ];

  return {
    id: randomUUID(),
    label: params.label ?? `A2A Settlement: ${params.specialistAddress.slice(0, 8)}...`,
    steps,
    createdAt: new Date().toISOString(),
    status: 'draft',
  };
}
