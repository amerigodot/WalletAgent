/**
 * Policy Engine
 *
 * Evaluates transactions against a set of human-readable policies.
 * Supports spend limits, address allowlists/blocklists, time windows,
 * ZK proof requirements, and gas price caps.
 *
 * The engine is stateless per-evaluation — it loads policies from the
 * loader and checks each active policy against the given transaction intent.
 */

import { PolicyLoader } from './loader';
import type {
  Policy,
  PolicyDecision,
  PolicyViolation,
  TransactionIntent,
  SpendLimitConfig,
  AllowlistConfig,
  BlocklistConfig,
  TimeWindowConfig,
  RequireZkProofConfig,
  MaxGasConfig,
} from './types';

export class PolicyEngine {
  private loader: PolicyLoader;
  private policies: Policy[] = [];

  constructor(loader?: PolicyLoader) {
    this.loader = loader || new PolicyLoader();
    this.reload();
  }

  /** Reload policies from the JSON file */
  reload(): void {
    this.policies = this.loader.load();
  }

  /** Get all loaded policies */
  getPolicies(): Policy[] {
    return [...this.policies];
  }

  /** Update policies (replaces all) and persists to disk */
  updatePolicies(policies: Policy[]): void {
    this.loader.save(policies);
    this.policies = policies;
  }

  /**
   * Evaluate a transaction intent against all active policies.
   * Returns a PolicyDecision indicating whether the tx is allowed.
   */
  evaluate(intent: TransactionIntent): PolicyDecision {
    const violations: PolicyViolation[] = [];
    const appliedPolicies: string[] = [];

    const activePolicies = this.policies.filter((p) => p.enabled);

    for (const policy of activePolicies) {
      appliedPolicies.push(policy.id);

      const violation = this.checkPolicy(policy, intent);
      if (violation) {
        violations.push(violation);
      }
    }

    return {
      allowed: violations.length === 0,
      violations,
      appliedPolicies,
    };
  }

  /**
   * Check a single policy against a transaction intent.
   * Returns a PolicyViolation if violated, null otherwise.
   */
  private checkPolicy(policy: Policy, intent: TransactionIntent): PolicyViolation | null {
    switch (policy.type) {
      case 'SPEND_LIMIT':
        return this.checkSpendLimit(policy, intent);
      case 'ALLOWLIST':
        return this.checkAllowlist(policy, intent);
      case 'BLOCKLIST':
        return this.checkBlocklist(policy, intent);
      case 'TIME_WINDOW':
        return this.checkTimeWindow(policy);
      case 'REQUIRE_ZK_PROOF':
        return this.checkRequireZkProof(policy, intent);
      case 'MAX_GAS':
        return this.checkMaxGas(policy, intent);
      default:
        return null;
    }
  }

  /** Check per-transaction spend limit */
  private checkSpendLimit(policy: Policy, intent: TransactionIntent): PolicyViolation | null {
    const config = policy.config as SpendLimitConfig;
    const amount = parseFloat(intent.amount);
    const maxPerTx = parseFloat(config.maxPerTx);

    if (amount > maxPerTx) {
      return {
        policyId: policy.id,
        policyName: policy.name,
        policyType: policy.type,
        reason: `Amount ${intent.amount} ETH exceeds per-transaction limit of ${config.maxPerTx} ETH`,
      };
    }

    return null;
  }

  /** Check recipient is in the allowlist */
  private checkAllowlist(policy: Policy, intent: TransactionIntent): PolicyViolation | null {
    const config = policy.config as AllowlistConfig;
    const normalizedTo = intent.to.toLowerCase();
    const normalizedList = config.addresses.map((a) => a.toLowerCase());

    if (!normalizedList.includes(normalizedTo)) {
      return {
        policyId: policy.id,
        policyName: policy.name,
        policyType: policy.type,
        reason: `Recipient ${intent.to} is not in the allowlist`,
      };
    }

    return null;
  }

  /** Check recipient is NOT in the blocklist */
  private checkBlocklist(policy: Policy, intent: TransactionIntent): PolicyViolation | null {
    const config = policy.config as BlocklistConfig;
    const normalizedTo = intent.to.toLowerCase();
    const normalizedList = config.addresses.map((a) => a.toLowerCase());

    if (normalizedList.includes(normalizedTo)) {
      return {
        policyId: policy.id,
        policyName: policy.name,
        policyType: policy.type,
        reason: `Recipient ${intent.to} is on the blocklist`,
      };
    }

    return null;
  }

  /** Check current time is within the allowed time window */
  private checkTimeWindow(policy: Policy): PolicyViolation | null {
    const config = policy.config as TimeWindowConfig;
    const now = new Date();
    const currentHourUTC = now.getUTCHours();
    const currentDayUTC = now.getUTCDay();

    // Check day of week
    if (!config.allowedDays.includes(currentDayUTC)) {
      return {
        policyId: policy.id,
        policyName: policy.name,
        policyType: policy.type,
        reason: `Transactions not allowed on day ${currentDayUTC} (UTC). Allowed days: ${config.allowedDays.join(', ')}`,
      };
    }

    // Check hour window (handles overnight windows like 22-6)
    let inWindow: boolean;
    if (config.startHourUTC <= config.endHourUTC) {
      inWindow = currentHourUTC >= config.startHourUTC && currentHourUTC < config.endHourUTC;
    } else {
      inWindow = currentHourUTC >= config.startHourUTC || currentHourUTC < config.endHourUTC;
    }

    if (!inWindow) {
      return {
        policyId: policy.id,
        policyName: policy.name,
        policyType: policy.type,
        reason: `Current hour ${currentHourUTC} UTC is outside allowed window ${config.startHourUTC}:00-${config.endHourUTC}:00 UTC`,
      };
    }

    return null;
  }

  /** Check if a ZK proof is required for this amount */
  private checkRequireZkProof(
    policy: Policy,
    intent: TransactionIntent,
  ): PolicyViolation | null {
    const config = policy.config as RequireZkProofConfig;
    const amount = parseFloat(intent.amount);
    const threshold = parseFloat(config.thresholdETH);

    if (amount >= threshold) {
      return {
        policyId: policy.id,
        policyName: policy.name,
        policyType: policy.type,
        reason: `Amount ${intent.amount} ETH requires ZK proof-of-wealth (threshold: ${config.thresholdETH} ETH)`,
      };
    }

    return null;
  }

  /** Check gas price doesn't exceed cap */
  private checkMaxGas(policy: Policy, intent: TransactionIntent): PolicyViolation | null {
    const config = policy.config as MaxGasConfig;

    if (!intent.gasPriceGwei) {
      return null; // No gas info available, skip check
    }

    const gasPrice = parseFloat(intent.gasPriceGwei);
    const maxGwei = parseFloat(config.maxGwei);

    if (gasPrice > maxGwei) {
      return {
        policyId: policy.id,
        policyName: policy.name,
        policyType: policy.type,
        reason: `Gas price ${intent.gasPriceGwei} Gwei exceeds maximum of ${config.maxGwei} Gwei`,
      };
    }

    return null;
  }
}
