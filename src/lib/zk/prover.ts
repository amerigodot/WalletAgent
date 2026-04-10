/**
 * ZK Proof-of-Wealth Prover
 *
 * Generates Groth16 proofs that the agent's balance exceeds a threshold
 * without revealing the actual balance. The prover holds private inputs
 * (balance, privateKey, salt) and produces a proof package containing
 * only (proof, threshold, nullifierHash, blockHeight).
 */

import crypto from 'crypto';
import { simulateGroth16Prove } from './circuit';
import type { ProofPackage, CircuitInputs } from './types';

export class ZKProver {
  /**
   * Generate a ZK proof that `balance >= threshold`.
   *
   * @param balance - The prover's actual balance in wei (as string)
   * @param threshold - Minimum balance to prove, in wei (as string)
   * @param privateKey - Private key for nullifier generation
   * @param salt - Random salt to prevent proof replay (auto-generated if omitted)
   * @param blockHeight - Block height anchoring the proof in time
   * @returns A ProofPackage containing the proof and public signals
   * @throws If balance < threshold (circuit constraint fails)
   */
  proveMinimumWealth(
    balance: string,
    threshold: string,
    privateKey: string,
    salt?: string,
    blockHeight?: string,
  ): ProofPackage {
    const effectiveSalt = salt || crypto.randomBytes(32).toString('hex');
    const effectiveBlockHeight = blockHeight || '0';

    const inputs: CircuitInputs = {
      balance,
      threshold,
      privateKey,
      salt: effectiveSalt,
      blockHeight: effectiveBlockHeight,
    };

    const { proof, publicSignals } = simulateGroth16Prove(inputs);

    return {
      proof,
      publicSignals,
      generatedAt: new Date().toISOString(),
    };
  }

  /**
   * Generate a random salt suitable for proof generation.
   * @returns A 32-byte hex-encoded random salt
   */
  generateSalt(): string {
    return crypto.randomBytes(32).toString('hex');
  }
}
