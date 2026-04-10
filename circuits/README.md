# Balance Range Proof Circuit

This directory contains the Circom circuit for the ZK proof-of-wealth system.

## Circuit: `balance_range.circom`

Proves that a private balance exceeds a public threshold without revealing the exact amount.

### Signals

**Private inputs:**
- `balance` — the prover's actual balance (never revealed)
- `privateKey` — used to compute the nullifier hash
- `salt` — random value preventing proof replay

**Public inputs:**
- `threshold` — minimum balance being proven
- `blockHeight` — anchors the proof to a specific block

**Output:**
- `nullifierHash` — `Poseidon(privateKey, salt)`, prevents reuse

### Constraints

1. `balance >= threshold` via `GreaterEqThan(252)`
2. `nullifierHash == Poseidon(privateKey, salt)` via `Poseidon(2)`
3. `blockHeight` is bound as a public signal

### Dependencies

- [circomlib](https://github.com/iden3/circomlib) — `comparators.circom`, `poseidon.circom`

## Compilation

### Prerequisites

```bash
# Install Circom 2
curl --proto '=https' --tlsv1.2 https://sh.rustup.rs -sSf | sh
git clone https://github.com/iden3/circom.git
cd circom && cargo build --release
sudo cp target/release/circom /usr/local/bin/

# Install circomlib
npm install circomlib
```

### Compile the Circuit

```bash
circom balance_range.circom --r1cs --wasm --sym --c
```

This generates:
- `balance_range.r1cs` — constraint system
- `balance_range_js/` — WASM for witness generation
- `balance_range.sym` — debug symbols

### Trusted Setup (Groth16)

```bash
# Download powers of tau ceremony file
wget https://hermez.s3-eu-west-1.amazonaws.com/powersOfTau28_hez_final_12.ptau

# Generate proving key
snarkjs groth16 setup balance_range.r1cs powersOfTau28_hez_final_12.ptau balance_range_0000.zkey

# Contribute to ceremony (add your entropy)
snarkjs zkey contribute balance_range_0000.zkey balance_range_final.zkey --name="Contribution" -v

# Export verification key
snarkjs zkey export verificationkey balance_range_final.zkey verification_key.json
```

### Integration with WalletAgent

After compilation, place the artifacts in this directory:
- `balance_range_js/balance_range.wasm`
- `balance_range_final.zkey`
- `verification_key.json`

Then update `src/lib/zk/circuit.ts` to replace the simulation layer with real `snarkjs` calls:

```typescript
import * as snarkjs from 'snarkjs';

// Replace simulateGroth16Prove with:
const { proof, publicSignals } = await snarkjs.groth16.fullProve(
  inputs,
  'circuits/balance_range_js/balance_range.wasm',
  'circuits/balance_range_final.zkey'
);

// Replace simulateGroth16Verify with:
const valid = await snarkjs.groth16.verify(
  verificationKey,
  publicSignals,
  proof
);
```
