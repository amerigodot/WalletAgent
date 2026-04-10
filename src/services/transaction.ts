import { WalletService } from '../services/wallet';
import { AuditService } from '../database/audit';
import { parseEther, isAddress } from 'viem';
import { PolicyEngine } from '../lib/policy';
import type { PolicyDecision } from '../lib/policy';

export class TransactionService {
  private policyEngine: PolicyEngine;

  constructor(
    private walletService: WalletService,
    private auditService: AuditService,
  ) {
    this.policyEngine = new PolicyEngine();
  }

  /** Get the policy engine instance (for API routes) */
  getPolicyEngine(): PolicyEngine {
    return this.policyEngine;
  }

  /**
   * Simulate a transaction against policies without executing.
   * @returns The policy decision result
   */
  simulateTransaction(to: string, amount: string): PolicyDecision {
    return this.policyEngine.evaluate({ to, amount });
  }

  async transferETH(password: string, to: string, amount: string) {
    const payload = { to, amount, asset: 'ETH' };

    try {
      // 1. Validate
      if (!isAddress(to)) throw new Error('Invalid recipient address');
      if (isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) throw new Error('Invalid amount');

      // 2. Run policy checks BEFORE execution
      const decision = this.policyEngine.evaluate({ to, amount });
      this.auditService.log('POLICY_CHECK', 'SUCCESS', {
        ...payload,
        decision: {
          allowed: decision.allowed,
          appliedPolicies: decision.appliedPolicies,
          violationCount: decision.violations.length,
        },
      });

      if (!decision.allowed) {
        const reasons = decision.violations.map((v) => v.reason).join('; ');
        this.auditService.log('POLICY_VIOLATION', 'FAILED', {
          ...payload,
          violations: decision.violations,
        });
        throw new Error(`Policy violation: ${reasons}`);
      }

      // 3. Log PENDING
      this.auditService.log('TRANSFER', 'PENDING', payload);

      // 4. Execute
      const client = await this.walletService.getWalletClient(password);

      const hash = await client.sendTransaction({
        to: to as `0x${string}`,
        value: parseEther(amount),
      });

      // 5. Log SUCCESS
      this.auditService.log('TRANSFER', 'SUCCESS', payload, hash);
      return hash;
    } catch (error: any) {
      if (!error.message.startsWith('Policy violation')) {
        this.auditService.log('TRANSFER', 'FAILED', payload, undefined, error.message);
      }
      throw error;
    }
  }

  // Placeholder for WETH wrapping implementation
  async wrapETH(password: string, amount: string) {
    const payload = { amount, action: 'WRAP' };
    this.auditService.log('WRAP_ETH', 'PENDING', payload);
    // Implementation would involve WETH contract interaction
    // For prototype, we'll just log failure as it's not fully implemented in WalletService yet
    const error = 'WETH Wrapping not fully implemented in prototype';
    this.auditService.log('WRAP_ETH', 'FAILED', payload, undefined, error);
    throw new Error(error);
  }
}
