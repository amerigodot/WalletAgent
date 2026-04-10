/**
 * ZK Proof-of-Wealth Verifier
 *
 * Verifies Groth16 proofs that an agent's balance exceeds a threshold.
 * The verifier sees only (proof, threshold, nullifierHash, blockHeight) —
 * never the actual balance, private key, or salt.
 */

import { simulateGroth16Verify } from './circuit';
import type { ProofPackage, VerificationResult, PublicSignals, ProofPackageJSON } from './types';

export class ZKVerifier {
  /**
   * Verify a ZK proof-of-wealth package.
   *
   * @param proofPackage - The complete proof package from the prover
   * @returns VerificationResult with validity and decoded public signals
   */
  verifyWealthProof(proofPackage: ProofPackage): VerificationResult {
    const now = new Date().toISOString();

    try {
      const valid = simulateGroth16Verify(
        proofPackage.proof,
        proofPackage.publicSignals,
      );

      return {
        valid,
        signals: proofPackage.publicSignals,
        verifiedAt: now,
        reason: valid ? undefined : 'Proof verification failed',
      };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown verification error';
      return {
        valid: false,
        signals: proofPackage.publicSignals,
        verifiedAt: now,
        reason: message,
      };
    }
  }

  /**
   * Parse and verify a proof package from JSON (API transport format).
   *
   * @param json - Serialized proof package from API request
   * @returns VerificationResult with validity and decoded public signals
   */
  verifyFromJSON(json: ProofPackageJSON): VerificationResult {
    const proofPackage: ProofPackage = {
      proof: {
        pi_a: json.proof.pi_a,
        pi_b: json.proof.pi_b,
        pi_c: json.proof.pi_c,
        protocol: 'groth16',
        curve: 'bn128',
      },
      publicSignals: json.publicSignals,
      generatedAt: json.generatedAt,
      label: json.label,
    };

    return this.verifyWealthProof(proofPackage);
  }

  /**
   * Decode public signals from a proof package without verifying.
   * Useful for inspection/display before committing to full verification.
   */
  decodeSignals(proofPackage: ProofPackage): PublicSignals {
    return { ...proofPackage.publicSignals };
  }
}
