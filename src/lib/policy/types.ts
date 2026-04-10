/**
 * Policy Engine Type Definitions
 *
 * Defines the schema for human-readable policies that constrain
 * what the agent wallet can do. Supports spend limits, address
 * allowlists/blocklists, time windows, ZK proof requirements,
 * and gas price caps.
 */

/** Supported policy types */
export type PolicyType =
  | 'SPEND_LIMIT'
  | 'ALLOWLIST'
  | 'BLOCKLIST'
  | 'TIME_WINDOW'
  | 'REQUIRE_ZK_PROOF'
  | 'MAX_GAS';

/** Spend limit configuration — caps per-tx, daily, and weekly amounts */
export interface SpendLimitConfig {
  /** Maximum ETH per single transaction */
  maxPerTx: string;
  /** Maximum ETH per 24-hour rolling window */
  maxPerDay: string;
  /** Maximum ETH per 7-day rolling window */
  maxPerWeek: string;
}

/** Allowlist configuration — only these addresses can receive funds */
export interface AllowlistConfig {
  /** Whitelisted recipient addresses (checksummed) */
  addresses: string[];
}

/** Blocklist configuration — these addresses are forbidden */
export interface BlocklistConfig {
  /** Blacklisted recipient addresses (checksummed) */
  addresses: string[];
}

/** Time window configuration — restricts operating hours (UTC) */
export interface TimeWindowConfig {
  /** Allowed start hour in UTC (0-23) */
  startHourUTC: number;
  /** Allowed end hour in UTC (0-23) */
  endHourUTC: number;
  /** Allowed days of the week (0=Sunday, 6=Saturday) */
  allowedDays: number[];
}

/** ZK proof requirement — high-value txs need proof-of-wealth */
export interface RequireZkProofConfig {
  /** Threshold in ETH above which proof is required */
  thresholdETH: string;
}

/** Max gas configuration — caps the gas price the agent will pay */
export interface MaxGasConfig {
  /** Maximum gas price in Gwei */
  maxGwei: string;
}

/** Union of all policy config types */
export type PolicyConfig =
  | SpendLimitConfig
  | AllowlistConfig
  | BlocklistConfig
  | TimeWindowConfig
  | RequireZkProofConfig
  | MaxGasConfig;

/** A single policy definition */
export interface Policy {
  /** Unique identifier for this policy */
  id: string;
  /** Human-readable name */
  name: string;
  /** Policy type discriminator */
  type: PolicyType;
  /** Whether this policy is currently active */
  enabled: boolean;
  /** Policy-specific configuration */
  config: PolicyConfig;
  /** ISO 8601 timestamp when the policy was created */
  createdAt: string;
}

/** A single policy violation */
export interface PolicyViolation {
  /** ID of the policy that was violated */
  policyId: string;
  /** Human-readable name of the violated policy */
  policyName: string;
  /** Type of the violated policy */
  policyType: PolicyType;
  /** Human-readable description of the violation */
  reason: string;
}

/** Result of evaluating a transaction against all active policies */
export interface PolicyDecision {
  /** Whether the transaction is allowed */
  allowed: boolean;
  /** List of violations (empty if allowed) */
  violations: PolicyViolation[];
  /** IDs of policies that were evaluated */
  appliedPolicies: string[];
}

/** Input to the policy engine for evaluation */
export interface TransactionIntent {
  /** Recipient address */
  to: string;
  /** Amount in ETH as a string */
  amount: string;
  /** Optional gas price in Gwei */
  gasPriceGwei?: string;
}

/** Schema for the policies.json file */
export interface PolicyFile {
  /** Schema version */
  version: string;
  /** List of policies */
  policies: Policy[];
}
