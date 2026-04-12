# Archetype A: Agentic Wallet with ZK Privacy

Archetype A extends WalletAgent with two core capabilities: a **human-readable policy engine** that constrains what the agent can do, and a **ZK proof-of-wealth module** that lets the agent prove minimum balance without revealing the exact amount.

## Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│                    Frontend (React)                  │
│   ┌──────────┐  ┌───────────┐  ┌────────────────┐  │
│   │ Policy   │  │ ZK Proof  │  │  Simulation    │  │
│   │ Panel    │  │ Panel     │  │  Panel         │  │
│   └────┬─────┘  └─────┬─────┘  └───────┬────────┘  │
│        │              │                 │            │
└────────┼──────────────┼─────────────────┼────────────┘
         │              │                 │
    REST API (Express)  │                 │
         │              │                 │
┌────────┼──────────────┼─────────────────┼────────────┐
│   ┌────▼─────┐  ┌─────▼─────┐  ┌───────▼────────┐   │
│   │ Policy   │  │ ZK Prover │  │ Transaction    │   │
│   │ Engine   │  │ /Verifier │  │ Service        │   │
│   └────┬─────┘  └───────────┘  └───────┬────────┘   │
│        │                               │             │
│        └───────── Policy Check ────────┘             │
│                                                      │
│   ┌──────────┐  ┌───────────┐  ┌──────────────┐     │
│   │ Wallet   │  │ Audit     │  │ Chain        │     │
│   │ Service  │  │ (SQLite)  │  │ Manager      │     │
│   └──────────┘  └───────────┘  └──────────────┘     │
└──────────────────────────────────────────────────────┘
```

## Policy Engine

### How It Works

The policy engine evaluates every transaction against a set of declarative policies loaded from `policies.json`. If any enabled policy is violated, the transaction is blocked before reaching the chain.

### Supported Policy Types

| Type | Description | Config Fields |
|------|-------------|---------------|
| `SPEND_LIMIT` | Caps amount per-tx, per-day, per-week | `maxPerTx`, `maxPerDay`, `maxPerWeek` |
| `ALLOWLIST` | Only whitelisted addresses can receive | `addresses[]` |
| `BLOCKLIST` | Blacklisted addresses are forbidden | `addresses[]` |
| `TIME_WINDOW` | Restrict to operating hours (UTC) | `startHourUTC`, `endHourUTC`, `allowedDays[]` |
| `REQUIRE_ZK_PROOF` | High-value txs require proof-of-wealth | `thresholdETH` |
| `MAX_GAS` | Maximum gas price the agent will pay | `maxGwei` |

### Policy File Format

```json
{
  "version": "1.0.0",
  "policies": [
    {
      "id": "spend-limit-default",
      "name": "Default Spend Limit",
      "type": "SPEND_LIMIT",
      "enabled": true,
      "config": {
        "maxPerTx": "1.0",
        "maxPerDay": "5.0",
        "maxPerWeek": "20.0"
      },
      "createdAt": "2026-04-10T00:00:00.000Z"
    }
  ]
}
```

### Transaction Flow with Policies

1. User/agent submits a transfer request
2. `TransactionService.transferETH()` validates the input
3. **Policy engine evaluates the intent** against all enabled policies
4. If any policy is violated, the tx is blocked and `POLICY_VIOLATION` is logged
5. If all policies pass, `POLICY_CHECK` is logged and the tx proceeds
6. Transaction is submitted to the chain and `TRANSFER` status is updated

## ZK Proof-of-Wealth

### Core Mechanic

The ZK module uses Groth16 zero-knowledge proofs to demonstrate that the agent's balance exceeds a threshold **without revealing the actual balance**.

**Prover holds (private):**
- `balance` — the actual wallet balance in wei
- `private_key` — used for nullifier generation
- `salt` — random value preventing proof replay

**Verifier sees (public):**
- `proof` (π) — the Groth16 proof (pi_a, pi_b, pi_c curve points)
- `threshold` — the minimum balance being proven
- `nullifier_hash` — `Poseidon(private_key, salt)` preventing reuse
- `block_height` — time-bounding the proof

### Circuit Constraints

Three constraints must hold simultaneously:

1. **Range check:** `balance >= threshold`
2. **Nullifier binding:** `nullifier_hash == Poseidon(private_key, salt)`
3. **Time binding:** `block_height` is a public signal anchoring the proof

### Simulation Layer

Since Circom compilation requires native tooling not available in all environments, the implementation uses a simulation layer that follows the exact Groth16 data flow:

- `circuit.ts` — Evaluates constraints and simulates proof generation/verification
- `prover.ts` — `ZKProver.proveMinimumWealth()` generates proof packages
- `verifier.ts` — `ZKVerifier.verifyWealthProof()` validates proof packages

The Circom circuit at `circuits/balance_range.circom` documents the exact constraints for production compilation.

### Moving to Production ZK

To use real Groth16 proofs:

1. Install the Circom toolchain and compile `circuits/balance_range.circom`
2. Run a trusted setup ceremony to generate proving/verification keys
3. Replace the simulation functions in `circuit.ts` with `snarkjs.groth16.fullProve()` and `snarkjs.groth16.verify()`
4. The type interfaces remain identical — no API changes needed

## ERC-8211 Smart Batching

### How It Works

The ERC-8211 module (`src/lib/evm/erc8211/`) enables multi-step atomic operations with dynamic parameter resolution. A **Smart Batch** is an ordered list of steps — each step is either a **predicate** (condition check) or a **call** (transaction). Predicates must pass before calls execute.

### Architecture Diagram (with ERC-8211)

```
┌─────────────────────────────────────────────────────┐
│                    Frontend (React)                  │
│   ┌──────────┐  ┌───────────┐  ┌────────────────┐  │
│   │ Policy   │  │ ZK Proof  │  │  ERC-8211      │  │
│   │ Panel    │  │ Panel     │  │  Batch Panel   │  │
│   └────┬─────┘  └─────┬─────┘  └───────┬────────┘  │
│        │              │                 │            │
└────────┼──────────────┼─────────────────┼────────────┘
         │              │                 │
    REST API (Express)  │                 │
         │              │                 │
┌────────┼──────────────┼─────────────────┼────────────┐
│   ┌────▼─────┐  ┌─────▼─────┐  ┌───────▼────────┐   │
│   │ Policy   │  │ ZK Prover │  │ ERC-8211       │   │
│   │ Engine   │  │ /Verifier │  │ BatchBuilder   │   │
│   └────┬─────┘  └─────┬─────┘  └───────┬────────┘   │
│        │              │                 │             │
│        │              │         ┌───────┼────────┐   │
│        │              │         │  FetcherEngine │   │
│        │              │         │  Constraint    │   │
│        │              │         │  Validator     │   │
│        │              │         └───────┬────────┘   │
│        │              │                 │             │
│        └──── Policy + QMS Check ───────┘             │
│                                                      │
│   ┌──────────┐  ┌───────────┐  ┌──────────────┐     │
│   │ Wallet   │  │ Audit     │  │ Transaction  │     │
│   │ Service  │  │ (SQLite)  │  │ Service      │     │
│   └──────────┘  └───────────┘  └──────────────┘     │
└──────────────────────────────────────────────────────┘
```

### Implementation Files

| File | Purpose |
|---|---|
| `src/lib/evm/erc8211/types.ts` | Core types: SmartBatch, BatchStep, BatchParameter, HumanOversightRequired |
| `src/lib/evm/erc8211/fetcher.ts` | FetcherEngine: resolves dynamic parameters (literal, staticCall, onchainBalance, zkProof) |
| `src/lib/evm/erc8211/constraint.ts` | ConstraintValidator: bigint constraint checks (gte, lte, eq, neq, between) |
| `src/lib/evm/erc8211/builder.ts` | ERC8211BatchBuilder: assembles, simulates, and submits batches |
| `src/lib/evm/erc8211/presets.ts` | Preset templates: recurringPaymentBatch, zkGatedTransferBatch, a2aSettlementBatch |

### Preset Batch Patterns

| Preset | Predicate | Action | Use Case |
|---|---|---|---|
| `recurring` | onchainBalance >= floor | ETH transfer | Subscription payments with safety floor |
| `zk-gated` | zkProof(balance >= threshold) | ETH transfer | Privacy-preserving conditional payments |
| `a2a` | staticCall(job.isApproved()) | ETH transfer | Agent-to-agent settlement (ERC-8183) |

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/agent/prove-wealth` | Generate a ZK proof of minimum balance |
| `POST` | `/agent/verify-wealth` | Verify a ZK proof package |
| `GET` | `/agent/policies` | Get all configured policies |
| `POST` | `/agent/policies` | Update the policy configuration |
| `POST` | `/agent/simulate` | Dry-run a transaction against policies |
| `POST` | `/agent/batch/new` | Create a new ERC-8211 smart batch |
| `POST` | `/agent/batch/simulate` | Simulate a batch (resolve params, validate constraints, policy check) |
| `POST` | `/agent/batch/submit` | Submit a batch for on-chain execution |
| `GET` | `/agent/batch/:id` | Get batch status by ID |
| `POST` | `/agent/batch/preset/:name` | Build a batch from a preset template (recurring, zk-gated, a2a) |

## Audit Event Types

| Event | Description |
|-------|-------------|
| `POLICY_CHECK` | Policy evaluation completed (logged on every tx attempt) |
| `POLICY_VIOLATION` | Transaction blocked by a policy |
| `ZK_PROOF_GENERATED` | ZK proof of wealth was created |
| `ZK_PROOF_VERIFIED` | ZK proof was verified (valid or invalid) |
| `BATCH_CREATED` | New smart batch assembled |
| `BATCH_SIMULATED` | Batch simulation completed (params resolved, constraints checked) |
| `BATCH_POLICY_CHECKED` | Batch evaluated against policy engine |
| `BATCH_SUBMITTED` | Batch submitted for on-chain execution |
| `BATCH_CONFIRMED` | Batch transaction confirmed on-chain |
| `BATCH_REVERTED` | Batch reverted due to constraint or policy failure |

## Privacy Model

The ZK proof system provides **selective disclosure**: the agent proves a property of its state (balance >= threshold) without revealing the underlying data. Combined with the existing PrivacyManager (Tor support, anonymity levels), this creates a layered privacy model:

- **Layer 1 (Network):** Optional Tor routing for API calls
- **Layer 2 (Storage):** Encrypted wallet (Argon2id + XSalsa20-Poly1305)
- **Layer 3 (Verification):** ZK proofs for balance claims without disclosure
- **Layer 4 (Policy):** Declarative constraints enforced before chain interaction
