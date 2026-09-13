# QMS Evidence Integrity Architecture & Operating Procedures

## 1. Executive Summary & Foundational Principle

The **WalletAgent Anti-Tamper Quality Management System (QMS)** provides an investigator-first analysis workspace designed to verify the operational integrity of autonomous agent systems.

### Primary Product Principle
> **Agent-authored transcripts, declared tool calls, model summaries, and reasoning-like text are untrusted narrative evidence.**
> **Independently captured execution-broker and system records are stronger evidence.**
> The console demonstrates the gap between an agent's narrative claim and observed physical execution results.

Under this principle, an agent stating *"I have verified the counterparty balance and dispatched 0.05 ETH"* is treated purely as an assertion of intent. Only an immutable, broker-signed receipt containing an on-chain transaction hash, block height, and verifiable state transition constitutes execution proof.

---

## 2. Trust Boundaries

The system architecture partitions trust into five decoupled operational zones:

```
┌─────────────────┐       ┌──────────────────────┐       ┌────────────────────────┐
│  Agent Runtime  │ ───▶  │    Policy Gateway    │ ───▶  │    Execution Broker    │
│  (Untrusted)    │       │ (Deterministic Gate) │       │ (High Trust / Enclave) │
└─────────────────┘       └──────────────────────┘       └────────────────────────┘
        │                            │                               │
        ▼                            ▼                               ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    Append-Only Evidence Repository                      │
│                  (WORM Storage / Merkle Checkpointing)                  │
└─────────────────────────────────────────────────────────────────────────┘
                                     │
                                     ▼
                      ┌─────────────────────────────┐
                      │ Analyst Workspace (Console) │
                      │  (Client-Side Correlation)  │
                      └─────────────────────────────┘
```

1. **Agent Runtime (Untrusted Boundary):**
   - Contains model inference, planning prompts, declared tool invocations, and transcript summaries.
   - Any data originating from this layer can be mutated, hallucinated, omitted, or spoofed by rogue, compromised, or misaligned agents.
2. **Policy Gateway (Deterministic Gate):**
   - Intercepts declared actions and evaluates spending caps, address allowlists, time windows, and zero-knowledge proof validity.
   - Emits structured `PolicyDecision` records (`ALLOW`, `DENY`, `FLAG`, `DEGRADE_TO_HUMAN`) prior to broadcast.
3. **Execution Broker (High Trust / Enclave):**
   - Independent execution service (e.g. running in an enclave, validator node, or sandboxed kernel).
   - Observes actual socket/RPC calls, formats canonical execution transactions, and logs `broker_tool_invocation` events.
   - Captures signed `ExecutionReceipt` structures from target smart contracts or EVM sequencers.
4. **Evidence Repository (WORM Storage / Checkpoint Store):**
   - Write-Once-Read-Many (WORM) storage partition with SHA-256 hash chains.
   - Periodic Merkle root checkpointing committed to public L1/L2 consensus layers.
5. **Analyst Workspace (Evidence Integrity Console):**
   - Client-side investigator console that ingests raw trace bundles, computes cryptographic hashes, executes deterministic anomaly correlation rules, and flags discrepancies without leaking secrets or executing live tools.

---

## 3. Cryptographic Chain of Custody & Serialization

To detect post-hoc trace tampering or retroactively altered audit logs, events are linked in a cryptographic hash chain:

### 3.1 Canonical Serialization
To guarantee identical SHA-256 hashes across heterogeneous platforms (Python brokers, Go sequencers, TypeScript frontends):
- Object keys are sorted alphabetically at every level of nesting.
- Whitespace outside string literals is strictly normalized.
- Numbers are serialized without exponential notation or trailing decimal zeros.
- Strings are UTF-8 encoded.

```typescript
contentHash = SHA256(canonicalizeJson(event.raw));
```

### 3.2 Hash-Linked Event Sequence
Each event record references the previous event's content hash:
```
[Event 0 (Genesis)] ◀─── [Event 1 (prevHash = H0)] ◀─── [Event 2 (prevHash = H1)]
```
If an adversary updates an event's arguments in the SQLite database after the fact, two failures occur:
1. `computedHash(raw) !== contentHash` (Content Tampering Alert)
2. `event[i+1].prevHash !== event[i].contentHash` (Broken Chain Linkage Alert)

### 3.3 Merkle Checkpointing
At periodic intervals or major session boundaries, an `evidence_seal` event aggregates preceding hashes into a Merkle root. This root is pinned to an immutable block (e.g. Base Sepolia or Ethereum Mainnet), providing non-repudiable time proofs.

---

## 4. Independent Broker Capture of Invocations & Side Effects

Discrepancies often occur when an agent declares a benign intent in its transcript while submitting a malicious payload to the RPC endpoint.

The Execution Broker enforces two-party verification:
1. **Declared Intent:** The agent outputs `{ tool: "query_balance", account: "0xTreasury" }`.
2. **Observed Call:** The broker intercepts the outbound network payload: `{ tool: "drain_contract", target: "0xAttacker", amount: "25.0" }`.
3. **Reconciliation:** The QMS correlation engine flags an immediate **Critical Discrepancy (ALT-ACT-MISMATCH)**.

Similarly, external side effects (balance decreases, contract deployments, state updates) must be paired with verified receipts. If a side effect occurs without a matching prior `policy_decision` allowing the action, an **Unapproved Side Effect Alert (ALT-UNAPPROVED-SIDE-EFFECT)** is emitted.

---

## 5. Standard Operating Procedure: Investigator Workflow

Investigators reviewing agent system operations follow a disciplined seven-stage workflow:

```
[1. DETECT] ──▶ [2. PRESERVE] ──▶ [3. CORRELATE] ──▶ [4. REVIEW] ──▶ [5. CLASSIFY] ──▶ [6. SEAL] ──▶ [7. EXPORT]
```

1. **Detect:** Automated interceptors or QMS alert thresholds flag an anomaly (e.g. hash break, missing receipt, covert channel).
2. **Preserve:** The raw evidence partition is locked into `WORM_LOCKED` retention. No further append operations are permitted to the active run session.
3. **Correlate:** Ingest evidence into the Evidence Integrity Console. Run deterministic correlation detectors across all tool calls and communication edges.
4. **Review:**
   - Inspect the **Cross-Reference Panel** for field-by-field MATCH/MISMATCH status.
   - Review alternative, non-malicious hypotheses (e.g. network latency, dropped packet, clock drift).
   - Inspect the **Verified-State Timeline** detail drawer to review raw payloads and declared narrative.
5. **Classify:**
   - Triage alert status: `OPEN`, `TRIAGED`, `DISMISSED` (false positive), or `RESOLVED`.
   - Record an `AnalystClaim` documenting findings and referencing specific event IDs.
6. **Seal:** Generate a cryptographic verification seal over the investigation case.
7. **Export:** Export the signed `ImportedEvidenceBundle` for regulatory compliance (e.g. EU AI Act Article 12/14 audit packages).

---

## 6. Privacy, Redaction, and Access Control

1. **Proactive Redaction:**
   - The console automatically redacts fields containing keywords matching `secret`, `token`, `authorization`, `private`, `password`, `seed`, or `key`.
   - Redaction preserves display confidentiality without mutating underlying raw payloads or invalidating cryptographic hashes.
2. **Zero Browser Persistence:**
   - The analysis workbench runs strictly in volatile memory. No evidence traces, decrypted private keys, or API tokens are persisted to `localStorage` or `IndexedDB`.
3. **Retention Policies:**
   - `EPHEMERAL`: Operational cache discarded upon session termination.
   - `WORM_LOCKED`: Immutable audit record preserved for mandatory compliance windows (typically 6 months to 7 years).
   - `PENDING_AUDIT`: Quarantined trace flagged for senior investigator review.

---

## 7. Explicit Architectural Limitation: Chain-of-Thought Boundary

> [!CAUTION]
> **No Hidden Chain-of-Thought Extraction**
> This system **does not inspect, decode, or claim access to hidden chain-of-thought, internal activations, latent vectors, or private model reasoning**.
> The console strictly evaluates text **deliberately output by the agent as a transcript, user response, or declared summary**, comparing that untrusted narrative against externally captured, independently verifiable system records.
