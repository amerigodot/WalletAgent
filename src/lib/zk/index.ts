/**
 * ZK Proof-of-Wealth Module
 *
 * Re-exports the prover, verifier, circuit utilities, and types.
 */

export { ZKProver } from './prover';
export { ZKVerifier } from './verifier';
export { simulatePoseidonHash, evaluateCircuit, simulateGroth16Prove, simulateGroth16Verify } from './circuit';
export type {
  CircuitInputs,
  PublicSignals,
  Groth16Proof,
  ProofPackage,
  ProofPackageJSON,
  VerificationResult,
} from './types';
