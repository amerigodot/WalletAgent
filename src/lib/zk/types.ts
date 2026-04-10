/**
 * ZK Proof-of-Wealth Type Definitions
 *
 * Types for the Groth16-based proof system that allows the agent to
 * prove minimum balance without revealing the exact amount.
 *
 * Data flow:
 *   Prover holds: (balance, private_key, salt)
 *   Verifier sees: (proof, threshold, nullifier_hash, block_height)
 */

/** Private inputs to the circuit — known only to the prover */
export interface CircuitInputs {
  /** The prover's actual balance in wei (as string for bigint compat) */
  balance: string;
  /** Private key used for nullifier generation */
  privateKey: string;
  /** Random salt to prevent proof replay */
  salt: string;
  /** Minimum balance threshold being proven (public) */
  threshold: string;
  /** Block height at which the proof is anchored */
  blockHeight: string;
}

/** Public signals exposed by the proof — visible to the verifier */
export interface PublicSignals {
  /** The threshold the prover claims to exceed */
  threshold: string;
  /** Poseidon hash H(privateKey, salt) — prevents proof reuse */
  nullifierHash: string;
  /** Block height anchoring the proof in time */
  blockHeight: string;
}

/** Groth16 proof components (a, b, c curve points) */
export interface Groth16Proof {
  /** First element of the proof (G1 point) */
  pi_a: string[];
  /** Second element of the proof (G2 point) */
  pi_b: string[][];
  /** Third element of the proof (G1 point) */
  pi_c: string[];
  /** Protocol identifier */
  protocol: 'groth16';
  /** Curve used */
  curve: 'bn128';
}

/** Complete proof package sent from prover to verifier */
export interface ProofPackage {
  /** The Groth16 proof */
  proof: Groth16Proof;
  /** Public signals (threshold, nullifier_hash, block_height) */
  publicSignals: PublicSignals;
  /** ISO 8601 timestamp when the proof was generated */
  generatedAt: string;
  /** Prover-chosen label for this proof */
  label?: string;
}

/** Result of verifying a proof package */
export interface VerificationResult {
  /** Whether the proof is mathematically valid */
  valid: boolean;
  /** Decoded public signals from the proof */
  signals: PublicSignals;
  /** ISO 8601 timestamp of verification */
  verifiedAt: string;
  /** Optional reason if verification failed */
  reason?: string;
}

/** Serialized JSON form of a proof package (for API transport) */
export interface ProofPackageJSON {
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
  label?: string;
}
