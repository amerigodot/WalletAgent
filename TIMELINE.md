# WalletAgent — Project Timeline

> Supersedes `TASK.md`. Maps all planned phases against actual delivery,
> with commit-level traceability from initial prototype to Archetype A.
>
> Branch: `feature/archetype-a` · Last updated: April 12, 2026

---

## Phase 1 — Core Infrastructure & Agent API ✅

**Target:** Secure backend for autonomous AI agents — encrypted storage, EVM support, REST API.
**Status:** Complete · Dec 29–30, 2025

| Date | Commit | Delivered |
|---|---|---|
| 2025-12-29 | `270d024` | Initial commit — Agent Wallet Prototype scaffold |
| 2025-12-29 | `2c8dcc6` | `.gitignore`, remove build artifacts |
| 2025-12-30 | `3a8972a` | Research context — agent wallet architecture |
| 2025-12-30 | `3925008` | Secure Agent Wallet with API + Auditing — core backend |
| 2025-12-30 | `a54c9d9` | README with implemented architecture |
| 2025-12-30 | `a9a6b01` | Fix: libsodium import runtime error |
| 2025-12-30 | `bc7a445` | Root API status route + request logging |

### Acceptance Criteria

- [x] **Secure Key Management** — Argon2id KDF + XSalsa20-Poly1305 encryption via libsodium (`wallet.enc`)
- [x] **EVM Transaction Support** — viem on Base Sepolia; native ETH signing + broadcast
- [x] **Asset Tracking** — real-time ETH + WETH balances via `GET /agent/balance`
- [x] **DeFi Integration** — WETH wrap/unwrap via `src/lib/defi.ts`
- [x] **Programmatic Interface** — REST API at `localhost:3000` (`/agent/*`)
- [x] **Gas Logic** — dynamic gas estimation in `TransactionService`
- [x] **Auditable History** — SQLite `audit_log` with FSM (PENDING → SUBMITTED → SUCCESS/FAILED)

---

## Phase 2 — Agent Wallet Interface (Frontend) ✅

**Target:** React + TypeScript dashboard for human-in-the-loop monitoring and control.
**Status:** Complete · Dec 31, 2025

| Date | Commit | Delivered |
|---|---|---|
| 2025-12-31 | `f23b307` | Vite proxy — routes `/agent` to backend, no CORS |
| 2025-12-31 | `7a49041` | Network setup marked complete |
| 2025-12-31 | `479b280` | Data layer — Types, Axios client, Zustand store |
| 2025-12-31 | `21e1539` | Dashboard + ActionPanel components |
| 2025-12-31 | `6cf9632` | Audit Log API + frontend feed |
| 2025-12-31 | `8302c66` | Testing strategy — Vitest + Playwright configured |
| 2025-12-31 | `b834b3e` | `USER_GUIDE.md` + README link |

### Acceptance Criteria

- [x] **Component Architecture** — functional components, custom hooks, clean separation of concerns
- [x] **Real-time Updates** — balance + log polling without manual refresh
- [x] **Error Handling** — graceful UI feedback for API failures (404, 500)
- [x] **Responsiveness** — mobile < 768px + desktop viewports
- [x] **Accessibility** — WCAG 2.1 AA (aria-labels, keyboard nav, color contrast)
- [x] **Test Coverage** — 80%+ for core utility functions (Vitest + Playwright)

---

## Phase 3 — Privacy & Agent Assurance Audit ✅

**Target:** Verify implementation against Privacy Specification and Agent Interface standards.
**Status:** Complete · Jan 1 – Feb 21, 2026

| Date | Commit | Delivered |
|---|---|---|
| 2026-01-01 | `1332d98` | Privacy FAQ + Agent Onboarding Guide |
| 2026-01-01 | `9e43406` | Core Agent Wallet functionality, privacy features, frontend dashboard (integration pass) |
| 2026-02-21 | `8ae1cc1` | Privacy FAQ — final (`PRIVACY.md`) |

### Privacy Metrics (ref: `PRIVACY.md`)

- [x] **Transaction Latency** — local signing/encryption overhead < 200ms
- [x] **Data Partitioning** — keys (HSM/Enclave) separated from operational data
- [x] **Anonymity** — privacy-preserving techniques validated (`PrivacyManager`, Tor config)
- [x] **Encryption** — E2EE for all agent communications (XSalsa20-Poly1305)

### Agent Friendliness (ref: `AGENT_INTERFACE.md`)

- [x] **API Compliance** — all `/agent/*` endpoints match JSON schema definitions
- [x] **Error Propagation** — structured error reporting (no stack traces leaked)
- [x] **Idempotency** — POST requests handle retries gracefully
- [x] **Polling Stability** — `/agent/audit` stress-tested for consistent event stream delivery

### Completion & Quality

- [x] **Documentation Sync** — `README.md`, `USER_GUIDE.md`, code aligned
- [x] **Clean Code** — Prettier + ESLint across frontend + backend

---

## Phase 4 — Agent-Native UX & Safety (Archetype A, Part I) ✅

**Target:** Policy engine, ZK proof-of-wealth, simulation engine, and rich activity metadata.
**Status:** Complete · Apr 10, 2026
**Branch:** `feature/archetype-a`

> Phase 4 was originally scoped as UI/UX hardening + permissions. It was expanded into
> **Archetype A** — a full agentic wallet on a privacy-capable chain — informed by the
> scout report (Kite AI + Solana Privacy Hack hackathon targets, April 2026).

### 4A — Policy Engine

| Date | Commit | Delivered |
|---|---|---|
| 2026-04-10 | `bf41bef` | Declarative policy engine — `src/lib/policy/` |

**Policies implemented:** SPEND_LIMIT · ALLOWLIST · BLOCKLIST · TIME_WINDOW · REQUIRE_ZK_PROOF · MAX_GAS

- [x] **Permissions System** — `policies.json` + `PolicyEngine.evaluate()` before every transfer
- [x] **Spend Limits** — maxPerTx / maxPerDay / maxPerWeek
- [x] **Allowed Contracts Whitelist** — ALLOWLIST policy type
- [x] **Sanctions Screening** — BLOCKLIST policy type
- [x] **Time-Gated Execution** — TIME_WINDOW policy type

### 4B — ZK Proof-of-Wealth

| Date | Commit | Delivered |
|---|---|---|
| 2026-04-10 | `c13f54c` | ZK proof module — `src/lib/zk/` (prover, verifier, circuit) |
| 2026-04-10 | `47bb650` | snarkjs dependency for Groth16 simulation |

**Circuit:** `circuits/balance_range.circom` — Groth16, three simultaneous constraints:
1. `balance >= threshold`
2. `nullifier_hash == Poseidon(private_key, salt)` — prevents proof reuse
3. `block_height` — time-bounds the proof

- [x] **Prover** — `proveMinimumWealth(balance, threshold, privateKey, salt, blockHeight)` → ProofPackage JSON
- [x] **Verifier** — `verifyWealthProof(proofPackage)` → boolean + decoded public signals
- [x] **Nullifier** — Poseidon hash prevents replay across interactions

### 4C — API Extensions + Frontend

| Date | Commit | Delivered |
|---|---|---|
| 2026-04-10 | `fc75dd9` | Policy engine integrated into `TransactionService.transferETH()` |
| 2026-04-10 | `bfb70ab` | 5 new REST endpoints: `/agent/prove-wealth`, `/agent/verify-wealth`, `/agent/policies`, `/agent/simulate` |
| 2026-04-10 | `38b66a2` | Frontend: PolicyPanel, ZKProofPanel, SimulationPanel tabs |

- [x] **Simulation Engine** — `POST /agent/simulate` previews transaction effects before broadcast
- [x] **Origin Tagging** — POLICY_CHECK / POLICY_VIOLATION / ZK_PROOF_GENERATED / ZK_PROOF_VERIFIED audit events
- [x] **Detailed Logs** — tx hash, block number, gas used surfaced in audit events

### 4D — Documentation

| Date | Commit | Delivered |
|---|---|---|
| 2026-04-10 | `4c030b4` | `ARCHETYPE_A.md`, `circuits/README.md`, updated `README.md` |
| 2026-04-10 | `33aaa23` | `NARRATIVE.md` — agentic wallet framing, three payment patterns, privacy as semiotics |
| 2026-04-10 | `6b62a83` | `SUBMISSIONS.md` — payment pattern × hackathon track mapping (Solana + Kite AI) |

---

## Phase 4 Extension — AI Quality Management System ✅

**Target:** EU AI Act–compliant QMS mirroring the cannabis-wellness-tracker architecture.
**Status:** Complete · Apr 12, 2026

| Date | Commit | Delivered |
|---|---|---|
| 2026-04-12 | `4dd1c65` | QMS backend — `src/lib/qms/` (types, weightManager, featureEngineering, protocols, summarizer) |
| 2026-04-12 | `3952d08` | QMS frontend — AiTransparencyBadge, QMSAuditPanel, HumanOversightGate |
| 2026-04-12 | `9c70fca` | `AI_QMS.md` — EU AI Act article mapping (Art. 9, 10, 11, 12, 13, 14, 15, 50) |
| 2026-04-12 | `9aa17c5` | QMS integrated into server startup + `GET /agent/qms` endpoint |

**QMS components:**

| Module | Role | EU AI Act Article |
|---|---|---|
| `weightManager.ts` | SHA-256 integrity for policy config + ZK circuit artifacts | Art. 15 — Accuracy / Cybersecurity |
| `featureEngineering.ts` | Deterministic financial risk metrics — 5 risk flag rules | Art. 9 — Risk Management |
| `protocols.ts` | 6 financial protocols (OVERSPEND-01 through A2A-01) + system persona | Art. 9 — Knowledge Base |
| `summarizer.ts` | `WalletQMSSummarizer` — local risk assessment, zero external calls | Art. 12 — Traceability |
| `AiTransparencyBadge.tsx` | EU AI Act disclosure badge on every AI-assisted decision | Art. 13 / Art. 50 |
| `HumanOversightGate.tsx` | Modal gate for `PENDING_HUMAN` decisions with reason input | Art. 14 — Human Oversight |
| `QMSAuditPanel.tsx` | Integrity status cards, inference log, protocol matches, export | Art. 12 — Record-Keeping |
| `AI_QMS.md` | Governing QMS document — risk classification, article mapping | All articles |

**Compliance frameworks covered:** EU AI Act (Annex III — Critical Infrastructure) · GDPR · MiCA Art. 30

---

## Phase 4 Extension — Apache 2.0 License ✅

| Date | Commit | Delivered |
|---|---|---|
| 2026-04-12 | `157f74a` | `LICENSE` — Apache 2.0, Copyright 2026 amerigodot |

---

## Phase 4 Extension — ERC-8211 Smart Batching ✅

**Target:** Execution layer between policy engine and on-chain submission. Implements the
ERC-8211 standard (Biconomy × Ethereum Foundation, April 6 2026) for dynamic parameter
resolution in multi-step DeFi batches.
**Status:** Complete · Apr 12, 2026

| Date | Commit | Delivered |
|---|---|---|
| 2026-04-12 | `867da2f` | ERC-8211 backend — `src/lib/evm/erc8211/` + 5 API endpoints |
| 2026-04-12 | `a1cb0bb` | BatchPanel frontend tab + doc updates (NARRATIVE, AI_QMS, ARCHETYPE_A, SUBMISSIONS) |

**Core components:**

| File | Role |
|---|---|
| `types.ts` | FetcherType, BatchParameter, BatchStep, SmartBatch, BatchSimulationResult |
| `fetcher.ts` | `FetcherEngine` — resolves params at execution time (literal / staticCall / onchainBalance / zkProof) |
| `constraint.ts` | `ConstraintValidator` — bigint ops (gte / lte / eq / neq / between) before each step proceeds |
| `builder.ts` | `ERC8211BatchBuilder` — wires FetcherEngine + ConstraintValidator + PolicyEngine + QMS |
| `presets.ts` | 3 preset templates for NARRATIVE.md payment patterns |

**Preset → Payment Pattern mapping:**

| Preset | Pattern | Hackathon target |
|---|---|---|
| `recurringPaymentBatch` | Recurring (balance floor predicate) | Solana Track 02 + Kite Agentic Commerce |
| `zkGatedTransferBatch` | Conditional ZK-gated (zkProof fetcher + predicate) | Solana Track 01 + Kite Novel |
| `a2aSettlementBatch` | Agent-to-agent (staticCall on ERC-8183 Job contract) | Solana Track 03 + Kite Commerce/Trading |

**New API endpoints:** `/agent/batch/new` · `/agent/batch/simulate` · `/agent/batch/submit` · `/agent/batch/:id` · `/agent/batch/preset/:name`

---

## Phase 4 Ext B — Anti-Tamper QMS & The Tool Shed ✅

**Target:** Investigator-first evidence integrity dashboard, 9 deterministic spoofing detectors, and universal machine-callable Tool Shed (OpenAI, Anthropic, MCP).
**Status:** Complete · Sept 12–13, 2026

| Date | Commit | Delivered |
|---|---|---|
| 2026-09-12 | `e75aa55` | Backend evidence trace types and deterministic correlation engine |
| 2026-09-12 | `9f5c945` | Investigator-first Anti-Tamper QMS frontend workspace + synthetic case |
| 2026-09-12 | `04fcc03` | QMS evidence integrity docs, ingestion contract, and agent threat model |
| 2026-09-13 | `HEAD` | The WalletAgent Tool Shed — universal tool calling interface (OpenAI, Anthropic, MCP), CLI commands, and automated test suite |

**Core deliverables:**
- **The Tool Shed (`src/tools/`):** Unified `AgentTool` contract, schema exporters for OpenAI Function Calling, Anthropic Tool Use, and Model Context Protocol (MCP).
- **Callable Tools:** `qms_correlate`, `qms_verify_audit_log`, `qms_assess_risk`, `wallet_balance`, `wallet_address`, `wallet_transfer`, `wallet_simulate`, `wallet_wrap`, `wallet_unwrap`.
- **API Endpoints:** `GET /agent/tools`, `POST /agent/tools/execute`, `POST /agent/qms/correlate`, `GET /agent/qms/verify-audit`.
- **CLI Commands:** `agent-wallet tools`, `agent-wallet qms correlate [file]`, `agent-wallet qms verify`.
- **Automated Test Suite:** `test/tools.test.ts` (9/9 automated tests passing).

---

## Phase 5 — Scalability & Multi-Tenancy 🔲

**Target:** Multi-wallet support and context switching for managing multiple agents simultaneously.
**Status:** Planned

- [ ] **Multi-Wallet Support** — CLI `setup` + API to manage multiple keystores/accounts
- [ ] **Context Switching** — `POST /agent/switch` to change active wallet context

---

## Phase 6 — Chain Ports (Planned)

> Derived from `SUBMISSIONS.md` hackathon targets. Not yet started.

### 6A — Solana Port

- [ ] Port `WalletService` to `@solana/web3.js` + Token2022 Confidential Balances
- [ ] Port `RecurringPaymentScheduler` with Solana-native policy adapter
- [ ] Deploy Groth16 verifier on Solana devnet via Light Protocol
- [ ] `stealth-address.ts` for A2A settlement (unlinkable recipient addresses)
- [ ] Integrate Helius RPC (unlocks $5k Solana Privacy Hack bounty)

### 6B — Midnight Port

- [ ] Port ZK circuit from Circom to Compact DSL (`balance_range.nr`)
- [ ] Implement `did:midnight` agent identity (Midnames)
- [ ] Selective disclosure proof for compliance (Triple Play ZK predicate circuits)
- [ ] Deploy on Midnight mainnet (genesis block March 17, 2026)

### 6C — Kite EVM Port

- [ ] Implement `x402Client.ts` — HTTP 402-native payment flow for USDC micropayments
- [ ] Register Kite Agent Passport for each agent identity
- [ ] Deploy frontend to Vercel + backend to Railway (Kite hackathon submission requirement)

---

## Codebase Summary

| Metric | Value |
|---|---|
| Total commits | 28 |
| Lines added (Archetype A branch vs main) | +7,302 |
| Files changed | 46 |
| Active branch | `feature/archetype-a` |
| License | Apache 2.0 |
| Chain (current) | Base Sepolia (EVM) |
| Chains (planned) | Solana · Midnight · Kite EVM |

### Module Map

```
WalletAgent/
├── src/
│   ├── api/server.ts              — Express REST API (20+ endpoints)
│   ├── services/
│   │   ├── wallet.ts              — Key management (Argon2id + XSalsa20)
│   │   └── transaction.ts         — ETH transfers, WETH wrap/unwrap (policy-gated)
│   ├── tools/                     — Universal Tool Shed (OpenAI, Anthropic, MCP, QMS tools)
│   │   ├── index.ts               — Registry, schema transformers, and execution dispatcher
│   │   ├── types.ts               — Unified AgentTool & ToolContext interfaces
│   │   ├── qmsTool.ts             — qms_correlate, qms_verify_audit_log, qms_assess_risk
│   │   └── walletTools.ts         — wallet_balance, wallet_transfer, wallet_simulate, etc.
│   └── lib/
│       ├── chain.ts               — viem chain config (Base Sepolia)
│       ├── defi.ts                — WETH interaction
│       ├── security.ts            — Security utilities
│       ├── policy/                — Phase 4A: declarative policy engine
│       ├── zk/                    — Phase 4B: Groth16 proof-of-wealth
│       ├── qms/                   — Phase 4 Ext: AI QMS (EU AI Act)
│       └── evm/erc8211/           — Phase 4 Ext: ERC-8211 smart batching
├── frontend/src/
│   ├── components/
│   │   ├── Dashboard.tsx
│   │   ├── ActionPanel.tsx
│   │   ├── AuditFeed.tsx
│   │   ├── PolicyPanel.tsx        — Phase 4A
│   │   ├── ZKProofPanel.tsx       — Phase 4B
│   │   ├── SimulationPanel.tsx    — Phase 4C
│   │   ├── BatchPanel.tsx         — ERC-8211
│   │   └── qms/                   — AiTransparencyBadge · QMSAuditPanel · HumanOversightGate
│   └── App.tsx
├── circuits/
│   ├── balance_range.circom       — Groth16 circuit (production compile via snarkjs)
│   └── README.md
├── AI_QMS.md                      — EU AI Act governing document
├── ARCHETYPE_A.md                 — Technical spec for Archetype A
├── NARRATIVE.md                   — Project narrative framing
├── SUBMISSIONS.md                 — Hackathon submission strategy
├── TIMELINE.md                    — This file
├── policies.json                  — Default policy configuration
└── LICENSE                        — Apache 2.0
```

---

*Source of truth: `git log origin/feature/archetype-a`*
*Original plan: `TASK.md` (phases 1–5 as of Feb 2026)*
