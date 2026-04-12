# AI Quality Management System (AI QMS)

## WalletAgent Policy Engine — Archetype A

### System Classification

| Field | Value |
|---|---|
| **System Name** | WalletAgent Policy Engine (Archetype A) |
| **Risk Classification** | **High-Risk AI System** (EU AI Act Annex III — Critical Infrastructure) |
| **Deployment** | Local, on-device execution (zero-knowledge architecture) |
| **QMS Version** | 1.0.0 |
| **Compliance Frameworks** | EU AI Act, GDPR, MiCA (Markets in Crypto-Assets Regulation) |

---

## Article 9 — Risk Management System

### 9.1 Deterministic Safety Interceptor

The WalletAgent employs a **rule-based pre-processing interceptor** that evaluates every transaction against loaded policies BEFORE the ZK/policy engine runs. This deterministic layer:

- Intercepts high-value transactions (>0.1 ETH) for additional scrutiny
- Blocks transactions to sanctioned/blocklisted addresses immediately
- Enforces daily/weekly/per-transaction spend limits
- Caps gas prices to prevent drain attacks
- Restricts transactions to allowed time windows

### 9.2 Fallback & Degradation

If the ZK proof system fails or becomes unavailable:
- The system degrades to **require explicit human approval** for all transactions that would have required ZK proof
- The `HumanOversightGate` component activates automatically
- All degradation events are logged to the audit trail

### 9.3 Identified Hazards

| Hazard | Mitigation |
|---|---|
| Autonomous agent draining funds | SPEND_LIMIT policies with daily/weekly caps |
| Sanctions violations | BLOCKLIST policy with immediate block + CRITICAL audit event |
| Gas drain attacks | MAX_GAS policy with configurable gwei cap |
| ZK proof replay | Nullifier system (Poseidon hash) prevents proof reuse |
| Policy tampering | SHA-256 integrity checks on policy config at boot |
| Unauthorized time-based execution | TIME_WINDOW policy restricts operating hours |

### 9.4 ERC-8211 Predicate Layer

The ERC-8211 Smart Batching system adds a **predicate evaluation layer** to the risk management pipeline. Before any batch step executes, its parameters are resolved dynamically and validated against constraints:

| Fetcher Type | Resolution Method | Risk Mitigation |
|---|---|---|
| `literal` | Static value | No runtime variability — deterministic |
| `staticCall` | On-chain `view` call | Reads live contract state (e.g., ERC-8183 Job approval) |
| `onchainBalance` | Live balance query | Enforces balance floor predicates before transfers |
| `zkProof` | ZK proof verification | Privacy-preserving condition checks without data exposure |

**Constraint operators** (`gte`, `lte`, `eq`, `neq`, `between`) use BigInt arithmetic on wei values, eliminating floating-point risk in financial comparisons. If any constraint fails, the entire batch reverts with a human-readable `revertMessage`.

**Integration with Articles 12–14:**
- Every batch simulation and submission is logged as `BATCH_SIMULATED`, `BATCH_POLICY_CHECKED`, `BATCH_SUBMITTED`, or `BATCH_REVERTED` audit events (Art. 12)
- Batch steps display fetcher type badges and constraint details in the frontend for operator inspection (Art. 13)
- When QMS `generateRiskAssessment()` returns `requiresHumanOversight: true`, the batch submit endpoint returns HTTP 202 (`PENDING_HUMAN`) and the `HumanOversightGate` activates (Art. 14)

---

## Article 10 — Data Governance

### 10.1 Private Key Protection

- Private key never leaves the encrypted `wallet.enc` file
- Encryption: Argon2id (KDF) + XSalsa20-Poly1305 (AEAD cipher)
- Key derivation: 100,000 iterations, 64MB memory cost

### 10.2 Financial Data Handling

- Policy decisions logged locally to SQLite (`agent_wallet.db`), **never sent to external servers**
- All audit logs include input hashes (SHA-256) rather than raw transaction parameters
- Data retention follows configured privacy policy (`SESSION` or `PERSISTENT`)

### 10.3 Zero-Knowledge Architecture

The ZK proof-of-wealth system ensures:
- Balance and private key are **never exposed** to verifiers
- Only `(proof, nullifier_hash, block_height)` are transmitted
- Proofs are anchored to specific block heights to prevent replay

---

## Article 11 — Technical Documentation

### 11.1 Implementation Scaffold

The QMS implementation consists of the following files:

| File | Purpose |
|---|---|
| `src/lib/qms/types.ts` | Core QMS type definitions |
| `src/lib/qms/weightManager.ts` | Component integrity validation (Art. 15) |
| `src/lib/qms/featureEngineering.ts` | Deterministic financial feature computation |
| `src/lib/qms/protocols.ts` | Financial protocol registry (knowledge base) |
| `src/lib/qms/summarizer.ts` | Risk assessment narrative generation |
| `frontend/src/components/qms/AiTransparencyBadge.tsx` | Transparency disclosure badge (Art. 13) |
| `frontend/src/components/qms/QMSAuditPanel.tsx` | Audit trail panel (Art. 12) |
| `frontend/src/components/qms/HumanOversightGate.tsx` | Human oversight modal (Art. 14) |

### 11.2 Versioning

- Policy configuration versioned via `policies.json` `version` field
- Policy config integrity validated via SHA-256 checksum before each session
- ZK circuit artifacts validated before proof generation
- All inference logs include the `qmsVersion` that produced them

---

## Article 12 — Record Keeping / Traceability

### 12.1 Audit Trail

Every AI-assisted decision is logged with:
- **Event type**: `POLICY_CHECK`, `ZK_PROOF`, `SIMULATION`, `OVERSIGHT_GATE`, `INTEGRITY_CHECK`
- **Input hash**: SHA-256 of transaction parameters (not raw data)
- **Decision**: `ALLOWED`, `BLOCKED`, `PENDING_HUMAN`, `ZK_REQUIRED`
- **Risk flags**: All risk flags raised during evaluation
- **Duration**: Processing time in milliseconds
- **Timestamp**: ISO 8601 with timezone

### 12.2 Dual Storage

All logs are written to both:
1. **SQLite `audit_log` table** — persistent, queryable
2. **In-memory `QMSState.inferenceLogs`** — fast access for real-time UI

### 12.3 Export

The QMS Audit Panel provides a **JSON export** of the complete QMS state for external audit purposes.

---

## Article 13 — Transparency Obligations

### 13.1 AI Transparency Badge

The `AiTransparencyBadge` component is displayed next to every AI-assisted decision in the frontend. It discloses:

1. **Zero-Knowledge Execution** — private key and balance never leave the device
2. **System Limitations** — the policy engine is a CDS (Clinical Decision Support) tool, not a substitute for human oversight; it may not account for all risk factors
3. **Human Oversight Required (Art. 14)** — transactions above the oversight threshold require explicit confirmation

### 13.2 Decision Explanation

Each badge shows:
- The specific policy decision (ALLOWED/BLOCKED)
- Which policies were evaluated
- Any violations detected
- Link to full QMS documentation

---

## Article 14 — Human Oversight

### 14.1 Oversight Gate

The `HumanOversightGate` fires when:
- Transaction amount exceeds `oversightThreshold` (default: 0.5 ETH)
- `REQUIRE_ZK_PROOF` policy is active but no valid proof exists
- A `CRITICAL` severity risk flag is active
- Policy engine returns `decision: "PENDING_HUMAN"`

### 14.2 Operator Controls

The oversight gate presents:
- Risk assessment summary with overall risk level
- Active protocol matches with recommendations
- **Confirm / Reject** buttons requiring a **written reason**
- "Unsaved Changes" warning if the operator tries to close without deciding

### 14.3 Audit Trail

All oversight decisions (approve/reject) are logged with:
- Operator's stated reason
- Risk level at time of decision
- Protocol matches at time of decision
- Timestamp

---

## Article 15 — Accuracy, Robustness, and Cybersecurity

### 15.1 Encryption

- **Key derivation**: Argon2id (100k iterations, 64MB RAM)
- **Symmetric cipher**: XSalsa20-Poly1305 (AEAD)
- **Keystore**: AES-256-GCM with PBKDF2

### 15.2 Component Integrity

At boot time, the QMS validates:

| Component | Validation Method |
|---|---|
| `policies.json` | SHA-256 checksum comparison against stored baseline |
| ZK circuit verification key | SHA-256 checksum (when present) |
| `agent_wallet.db` | File existence + schema validation |

If any integrity check fails, the system **refuses to start** and logs a `CRITICAL` audit event.

### 15.3 Boot Sequence

The `executeQMSBootSequence()` runs 5 validation steps:
1. Policy config integrity check
2. ZK circuit artifact integrity check
3. Audit database integrity check
4. Policy schema validation
5. QMS ready signal

All steps must pass before the system accepts any AI-assisted decisions.

---

## Article 50 — Transparency for General-Purpose AI

### 50.1 Disclosure

This system uses **deterministic, rule-based AI** for financial risk assessment:
- No neural network or large language model is used for decision-making
- All risk flags are computed from hard-coded thresholds
- Protocol matching uses exact rule evaluation, not statistical inference
- The system persona (`SYSTEM_PERSONA_WALLET`) constrains behavior to evidence-based, protocol-cited assessments

### 50.2 Financial Protocol Registry

The bounded knowledge base contains 6 protocols:
- **OVERSPEND-01**: Daily spend limit approaching threshold
- **SANCTIONS-01**: Blocklisted address detection
- **GAS-01**: Gas price cap enforcement
- **ZK-01**: ZK proof requirement for high-value transactions
- **TIMELOCK-01**: Time window restriction enforcement
- **A2A-01**: Agent-to-agent payment oversight

---

## Compliance Contact

For questions about this AI QMS, contact the system operator responsible for the WalletAgent deployment. This document is maintained alongside the source code and versioned with each release.
