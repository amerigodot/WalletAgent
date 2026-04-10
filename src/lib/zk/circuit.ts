/**
 * ZK Circuit Interface
 *
 * Defines the circuit constraints and provides a simulation layer.
 * In production, this would load compiled Circom artifacts (.wasm + .zkey).
 * For the prototype, we simulate the Groth16 data flow with proper types.
 *
 * Circuit constraints (all three must hold simultaneously):
 *   1. balance >= threshold          (range check)
 *   2. nullifier == Poseidon(key, salt)  (prevents proof reuse)
 *   3. blockHeight is public signal  (time-bounds the proof)
 */

import crypto from 'crypto';
import type { CircuitInputs, PublicSignals, Groth16Proof } from './types';

/**
 * Simulates the Poseidon hash function used in ZK circuits.
 * In production, this would use the circomlibjs Poseidon implementation.
 * We use SHA-256 as a stand-in that produces deterministic output.
 */
export function simulatePoseidonHash(privateKey: string, salt: string): string {
  const input = `${privateKey}:${salt}`;
  return '0x' + crypto.createHash('sha256').update(input).digest('hex');
}

/**
 * Evaluates the circuit constraints locally (witness generation).
 * Returns public signals if all constraints pass, or throws on failure.
 */
export function evaluateCircuit(inputs: CircuitInputs): PublicSignals {
  const balance = BigInt(inputs.balance);
  const threshold = BigInt(inputs.threshold);

  // Constraint 1: balance >= threshold
  if (balance < threshold) {
    throw new Error('Circuit constraint failed: balance < threshold');
  }

  // Constraint 2: compute nullifier hash
  const nullifierHash = simulatePoseidonHash(inputs.privateKey, inputs.salt);

  // Constraint 3: block height is passed through as public signal
  return {
    threshold: inputs.threshold,
    nullifierHash,
    blockHeight: inputs.blockHeight,
  };
}

/**
 * Simulates Groth16 proof generation.
 *
 * In production, this would call snarkjs.groth16.fullProve() with
 * compiled circuit WASM and proving key (.zkey). The simulation
 * generates cryptographically-structured dummy proof points that
 * follow the real Groth16 data shape (G1/G2 curve points on BN128).
 */
export function simulateGroth16Prove(inputs: CircuitInputs): {
  proof: Groth16Proof;
  publicSignals: PublicSignals;
} {
  // First, evaluate circuit constraints
  const publicSignals = evaluateCircuit(inputs);

  // Generate deterministic proof points from the inputs
  // (In production: snarkjs.groth16.fullProve(inputs, wasmPath, zkeyPath))
  const proofSeed = crypto
    .createHash('sha256')
    .update(JSON.stringify(inputs))
    .digest('hex');

  const proof: Groth16Proof = {
    pi_a: [
      '0x' + proofSeed.slice(0, 16),
      '0x' + proofSeed.slice(16, 32),
      '0x01',
    ],
    pi_b: [
      ['0x' + proofSeed.slice(32, 48), '0x' + proofSeed.slice(48, 64)],
      [
        '0x' + crypto.createHash('sha256').update(proofSeed + 'b1').digest('hex').slice(0, 16),
        '0x' + crypto.createHash('sha256').update(proofSeed + 'b2').digest('hex').slice(0, 16),
      ],
      ['0x01', '0x00'],
    ],
    pi_c: [
      '0x' + crypto.createHash('sha256').update(proofSeed + 'c').digest('hex').slice(0, 16),
      '0x' + crypto.createHash('sha256').update(proofSeed + 'c2').digest('hex').slice(0, 16),
      '0x01',
    ],
    protocol: 'groth16',
    curve: 'bn128',
  };

  return { proof, publicSignals };
}

/**
 * Simulates Groth16 proof verification.
 *
 * In production, this would call snarkjs.groth16.verify() with the
 * verification key, public signals, and proof. The simulation checks
 * proof structure validity and signal consistency.
 */
export function simulateGroth16Verify(
  proof: Groth16Proof,
  publicSignals: PublicSignals,
): boolean {
  // Verify proof structure
  if (proof.protocol !== 'groth16' || proof.curve !== 'bn128') {
    return false;
  }
  if (!proof.pi_a || proof.pi_a.length !== 3) return false;
  if (!proof.pi_b || proof.pi_b.length !== 3) return false;
  if (!proof.pi_c || proof.pi_c.length !== 3) return false;

  // Verify public signals are present and valid
  if (!publicSignals.threshold || !publicSignals.nullifierHash || !publicSignals.blockHeight) {
    return false;
  }

  // In production: snarkjs.groth16.verify(verificationKey, publicSignals, proof)
  // Simulation: structural validity implies proof validity
  return true;
}
