export interface WalletBalance {
  balance: string;
  currency: string;
}

export interface WalletAddress {
  address: string;
}

export interface TransactionResponse {
  status: string;
  txHash: string;
}

export interface TransferRequest {
  to: string;
  amount: string;
}

export interface AuditLogEntry {
  id: number;
  timestamp: string;
  event_type: string;
  status: 'PENDING' | 'SUBMITTED' | 'SUCCESS' | 'FAILED';
  payload: unknown;
  tx_hash?: string;
  error?: string;
}

// Policy Types

export type PolicyType =
  | 'SPEND_LIMIT'
  | 'ALLOWLIST'
  | 'BLOCKLIST'
  | 'TIME_WINDOW'
  | 'REQUIRE_ZK_PROOF'
  | 'MAX_GAS';

export interface Policy {
  id: string;
  name: string;
  type: PolicyType;
  enabled: boolean;
  config: Record<string, unknown>;
  createdAt: string;
}

export interface PolicyViolation {
  policyId: string;
  policyName: string;
  policyType: PolicyType;
  reason: string;
}

export interface PolicyDecision {
  allowed: boolean;
  violations: PolicyViolation[];
  appliedPolicies: string[];
}

// ZK Proof Types

export interface ProofPackage {
  proof: {
    pi_a: string[];
    pi_b: string[][];
    pi_c: string[];
    protocol: string;
    curve: string;
  };
  publicSignals: {
    threshold: string;
    nullifierHash: string;
    blockHeight: string;
  };
  generatedAt: string;
}

export interface ProveWealthResponse {
  proof: ProofPackage;
  nullifier: string;
}

export interface VerifyWealthResponse {
  valid: boolean;
  signals: {
    threshold: string;
    nullifierHash: string;
    blockHeight: string;
  };
}
