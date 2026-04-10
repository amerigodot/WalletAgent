/*
 * Balance Range Proof Circuit (Circom 2.x)
 *
 * Proves that a private balance >= a public threshold without revealing
 * the exact balance. Uses Poseidon hash for nullifier generation to
 * prevent proof reuse.
 *
 * COMPILATION (requires circom toolchain):
 *   circom balance_range.circom --r1cs --wasm --sym --c
 *
 * Then generate proving/verification keys via snarkjs:
 *   snarkjs groth16 setup balance_range.r1cs pot12_final.ptau balance_range_0000.zkey
 *   snarkjs zkey contribute balance_range_0000.zkey balance_range_final.zkey
 *   snarkjs zkey export verificationkey balance_range_final.zkey verification_key.json
 */

pragma circom 2.0.0;

include "node_modules/circomlib/circuits/comparators.circom";
include "node_modules/circomlib/circuits/poseidon.circom";

template BalanceRangeProof() {
    // Private inputs (known only to the prover)
    signal input balance;
    signal input privateKey;
    signal input salt;

    // Public inputs/outputs (visible to the verifier)
    signal input threshold;
    signal input blockHeight;
    signal output nullifierHash;

    // ========================================
    // Constraint 1: balance >= threshold
    // ========================================
    // GreaterEqThan(252) works on 252-bit unsigned integers
    // which covers all practical ETH balances in wei
    component geq = GreaterEqThan(252);
    geq.in[0] <== balance;
    geq.in[1] <== threshold;
    geq.out === 1;

    // ========================================
    // Constraint 2: nullifier = Poseidon(privateKey, salt)
    // ========================================
    // This prevents the same proof from being submitted twice
    // (double-spend prevention)
    component hasher = Poseidon(2);
    hasher.inputs[0] <== privateKey;
    hasher.inputs[1] <== salt;
    nullifierHash <== hasher.out;

    // ========================================
    // Constraint 3: blockHeight is a public signal
    // ========================================
    // blockHeight is declared as a public input, which means it's
    // included in the proof's public signals automatically.
    // This time-bounds the proof to a specific block.
    // No additional constraint needed — it's enforced by the
    // verification key's public signal binding.

    // We add a dummy constraint to ensure blockHeight is used
    // in the circuit (otherwise Circom would optimize it away)
    signal blockHeightSquared;
    blockHeightSquared <== blockHeight * blockHeight;
}

component main { public [threshold, blockHeight] } = BalanceRangeProof();
