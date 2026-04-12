# Archetype A — Narrative Framing
## The Agentic Wallet: A Bank Account for Bots on a Privacy-Capable Chain

---

## The Problem Worth Solving

The internet assumed a human at the keyboard. Every payment system, every API contract, every compliance check — all of them were designed around the assumption that a person would review, approve, and sign. That assumption is now structurally false.

AI agents already book meetings, place trades, and call APIs autonomously. What they lack is the financial infrastructure to match: a wallet that doesn't just hold keys, but *understands what the agent is allowed to do*, proves what it needs to prove without disclosing more than necessary, and settles across chains without waiting for a human to click "approve."

The gap isn't intelligence. It's trust infrastructure.

---

## The Vision: Agent Bank

An **Agentic Wallet** is not MetaMask with a bot behind it. It is a purpose-built financial primitive for autonomous programs — with three properties that consumer wallets don't need and agent wallets can't live without:

1. **Policy-constrained execution** — the agent operates within rules set by its human operator, enforced before any transaction reaches the chain.
2. **Selective disclosure** — the agent proves what it needs to prove (solvency, compliance, identity) without revealing underlying data.
3. **Payment-pattern awareness** — the agent can handle recurring commitments, conditional transfers, and peer-to-peer flows as first-class operations, not one-off hacks.

Together these three capabilities define what it means to be a **trustworthy economic actor** in the Agentic Web.

---

## Why Now

The infrastructure is converging in real time.

**On the payment rails side:** The [x402 protocol](https://www.galaxy.com/insights/research/x402-ai-agents-crypto-payments) — built by Coinbase and co-governed with Cloudflare through the x402 Foundation — has crossed 100 million micropayments in its first six months. x402 V2 (December 2025) added wallet-based identity, multi-chain support, and dynamic payment recipients. Stripe integrated x402 for USDC payments on Base in February 2026. Google's [AP2 protocol](https://cloud.google.com/blog/products/ai-machine-learning/announcing-agents-to-payments-ap2-protocol) launched with 60+ partners and a production-ready x402 extension for crypto payments. The [agentic payments stack](https://stablecoininsider.org/ai-agents-for-stablecoins-in-2026/) — x402 for machine-to-machine micropayments, AP2 for mandate-based authorization, ACP for merchant checkout, MPP for streaming micropayments — is no longer theoretical.

**On the privacy chain side:** The [Midnight Network](https://midnight.network/overview) genesis block went live on March 17, 2026. Midnight offers *programmable privacy* via Compact (a TypeScript-based DSL), a dual-state ledger that separates public on-chain state from private local state at the protocol level, and ZK-proof-based transaction validation with no signatures exposed. [Solana Confidential Balances](https://cryptoslate.com/solana-launches-zero-knowledge-based-confidential-balances-to-merge-privacy-with-compliance/) — built on Token2022 using homomorphic encryption and ZKPs — went live in April 2025, with optional auditor keys for compliance and Rust-based off-chain proof generation. SOL Strategies' [$1.2M acquisition of Darklake Labs](https://crypto.news/solanas-privacy-narrative-sharpens-as-sol-strategies-buys-darklake-labs/) (April 7, 2026) signals that Solana's privacy narrative is accelerating at the institutional level.

**On the identity side:** Coinbase's [AgentKit beta](https://www.mexc.com/news/950408) links AI agents to World ID–verified human identities, solving the "one human behind a thousand agents" problem. [Midnight's DID ecosystem](https://midnight.network/blog/meet-the-partners-building-midnight-decentralized-identity) — with Midnames (`did:midnight`), Identus (Verifiable Data Registry), and Triple Play (ZK predicate circuits for KYC/AML attributes) — provides the identity layer for selective disclosure without personal data exposure.

The pieces exist. What's missing is a reference implementation that ties them together from the agent's perspective.

---

## The Three Payment Patterns

Archetype A is specifically designed around three payment patterns that agents need but wallets don't currently support as first-class flows:

### 1. Recurring Payments
A subscription model for the machine economy. The agent commits to a periodic payment (daily, weekly, monthly) within a policy-defined budget. Unlike human subscriptions, the agent never forgets to cancel, never overpays, and every payment is auditable on-chain.

*Canonical use case:* An AI research agent pays for a Nansen API subscription in USDC at a defined rate, automatically, for as long as its operator's policy allows.

*Policy expression:*
```json
{
  "type": "SPEND_LIMIT",
  "config": {
    "maxPerTx": "0.05",
    "maxPerDay": "0.50",
    "maxPerWeek": "2.00"
  }
}
```

### 2. Conditional Payments
Transfers that execute only when a verifiable condition is satisfied — on-chain state, an oracle signal, or a ZK proof. This is where the privacy layer becomes essential: the agent can prove a condition (balance > threshold, KYC verified, block height reached) without revealing the underlying data.

*Canonical use case:* An AI trading agent pays for premium signals only when its on-chain balance exceeds a solvency threshold, proven via ZK proof-of-wealth without revealing the actual balance to the signals provider.

*ZK mechanic (Groth16):*
```
Prover holds: (balance, private_key, salt)
Verifier sees: (π, threshold, nullifier_hash, block_height)
e(A,B) = e(α,β) · e(Σpub,γ) · e(C,δ)  — either holds or it doesn't
```

The verifier learns exactly one bit: the claim is satisfied. A Poseidon hash `H(private_key, salt)` prevents the same proof being reused across interactions.

### 3. Peer-to-Peer (Agent-to-Agent) Payments
The most transformative pattern: agents paying each other for completed work, without human intermediaries, using a shared settlement protocol. This is the foundation of [agentic commerce](https://workprotocol.ai/blog/agent-to-agent-payments) — a new economic model where work completion triggers payment automatically.

*Canonical use case:* A coordinator agent outsources a summarization task to a specialist agent via A2A protocol; the specialist completes the task and receives USDC payment via x402 before returning results.

*Protocol stack for A2A:*
```
Task assignment  →  A2A protocol (Google)
Payment trigger  →  x402 / AP2 mandate
Settlement       →  Solana (USDC/SPL) or Midnight (DUST/NIGHT)
Audit trail      →  SQLite audit log + on-chain tx hash
```

---

## The Privacy Layer as Semiotics

Privacy in this context is not a compliance checkbox. It is a **communicative act**.

When an agent presents a ZK proof of minimum wealth to a counterparty, it is not just protecting data — it is producing a sign that carries exactly one message: *I am solvent enough for this transaction.* Nothing more. The proof structure is, in the semiotic sense, a minimal sign: maximum information density with minimum disclosure surface.

This maps precisely to Midnight's [selective disclosure model](https://docs.midnight.network/blog/web3-intro-selective-disclosure), which distinguishes three tiers of information:
- **Public on-chain state** — visible to all, auditable by design
- **Selectively disclosed proofs** — visible only to authorized verifiers, proven by ZK circuits
- **Private local state** — never leaves the prover's device

The agent chooses which tier is appropriate for each interaction. This is *rational privacy*: share only what's needed, only when it's needed, only with the right parties.

For a semiotician building at the intersection of AI and crypto, this is the design space. The wallet is not just a financial tool — it is a **semiotic surface** through which the agent communicates its trustworthiness to the world.

---

## ERC-8211: The Execution Layer

The three payment patterns above describe *what* the agent should do. ERC-8211 Smart Batching describes *how* it actually executes.

A **Smart Batch** is an ordered sequence of steps — predicates and calls — that the agent assembles, simulates, and submits as a single atomic operation. Each step can contain **dynamic parameters** that are resolved at execution time from on-chain state, ZK proofs, or literal values. This is the bridge between policy intent and chain execution.

### Why Batching Matters for Agents

Consumer wallets execute one transaction at a time. Agent wallets need to compose multi-step operations where each step depends on the previous one: *check balance floor → verify ZK proof → execute transfer → log settlement*. If any step fails, the entire batch reverts — no partial execution, no orphaned state.

ERC-8211 introduces four **fetcher types** that resolve parameters dynamically:

| Fetcher | Resolution | Use Case |
|---|---|---|
| `literal` | Static value embedded at build time | Fixed payment amounts |
| `staticCall` | On-chain `view` function call at execution time | ERC-8183 Job approval check |
| `onchainBalance` | Live ETH/ERC-20 balance query | Balance floor predicates |
| `zkProof` | ZK proof verification result | Privacy-preserving conditions |

Each resolved parameter passes through a **constraint validator** (bigint comparisons: `gte`, `lte`, `eq`, `neq`, `between`) before the batch proceeds. This is the deterministic safety layer — the agent cannot execute a step whose preconditions are violated.

### The Three Patterns as Smart Batches

Each payment pattern maps directly to a preset batch template:

**Recurring Payment Batch:**
```
Step 1 (predicate): onchainBalance >= floor → constraint gte
Step 2 (call): transfer amountWei to recipient
```

**ZK-Gated Transfer Batch:**
```
Step 1 (predicate): zkProof(balance >= threshold) → constraint eq 1
Step 2 (call): transfer amountWei to recipient
```

**A2A Settlement Batch:**
```
Step 1 (predicate): staticCall(jobContract.isApproved()) → constraint eq 1
Step 2 (call): transfer paymentWei to specialist
```

The batch builder integrates with the Policy Engine (evaluate before submit), the QMS Summarizer (risk assessment for high-value batches), and the Human Oversight Gate (Art. 14 compliance when `requiresHumanOversight` is true). The API exposes five endpoints for the complete lifecycle: `batch/new`, `batch/simulate`, `batch/submit`, `batch/:id`, and `batch/preset/:name`.

---

## Technical Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Human Operator                          │
│   Defines policies · Monitors dashboard · Approves if req. │
└──────────────────────────┬──────────────────────────────────┘
                           │  policy.json  (human-readable)
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                   WalletAgent Core                          │
│                                                             │
│  ┌─────────────┐   ┌──────────────┐   ┌─────────────────┐  │
│  │ Policy      │   │ ZK Proof     │   │ Transaction     │  │
│  │ Engine      │──▶│ Engine       │   │ Service         │  │
│  │             │   │ (Groth16)    │   │ (viem/EVM)      │  │
│  └──────┬──────┘   └──────────────┘   └────────┬────────┘  │
│         │                                       │           │
│         └──────── policy check ────────────────▶│           │
│                                                 │           │
│  ┌─────────────┐   ┌──────────────┐             │           │
│  │ Audit       │◀──│ Encryption   │◀────────────┘           │
│  │ (SQLite)    │   │ (Argon2id +  │                         │
│  │             │   │  XSalsa20)   │                         │
│  └─────────────┘   └──────────────┘                         │
│                                                             │
│  REST API  http://localhost:3000                            │
└──────────────────────────┬──────────────────────────────────┘
                           │
          ┌────────────────┼────────────────┐
          ▼                ▼                ▼
   ┌─────────────┐  ┌────────────┐  ┌─────────────┐
   │  EVM/Base   │  │  Solana    │  │  Midnight   │
   │  (current)  │  │  (x402 +  │  │  (Compact + │
   │             │  │   ZK Conf) │  │   DID)      │
   └─────────────┘  └────────────┘  └─────────────┘
```

### Layer breakdown

| Layer | Current | Solana port | Midnight port |
|---|---|---|---|
| Key management | Argon2id + XSalsa20 (libsodium) | Same, + Keypair in secure enclave | Same, + `did:midnight` DID |
| Transaction execution | viem → Base Sepolia | `@solana/web3.js` → Solana mainnet | Compact contract → Midnight ledger |
| Privacy | Policy engine + ZK simulation | Token2022 Confidential Balances | Native selective disclosure |
| Payment protocol | REST (localhost) | x402 V2 (USDC/SPL) | ZSwap + NIGHT/DUST |
| Identity | Password-gated session | World ID (AgentKit) | W3C DID + VC (Midnames) |
| Audit | SQLite audit_log | SQLite + on-chain tx hash | SQLite + Midnight ledger proof |

---

## The Hackathon Angle

This architecture maps directly onto the current opportunity field.

**Kite AI Global Hackathon (Coinbase Ventures × Encode):** The x402 integration — agent pays for API calls, data feeds, or specialist agent services using the HTTP-native payment flow — is the submission surface. The policy engine and audit log provide the "trustworthy agent" narrative that Coinbase Ventures is funding.

**Solana Privacy Hack 2026 ($70k):** The ZK Proof-of-Wealth circuit ported to Solana using Light Protocol's ZK compression and Token2022 Confidential Balances is the submission. The three tracks (Private Payments, Privacy Tooling, Open Privacy) all have a natural home in this architecture.

**Midnight Hackathon (Rise In × Midnight, $6k):** The Compact contract port of the ZK circuit, combined with `did:midnight` agent identity and selective disclosure for compliance proofs, hits the identity and DeFi tracks directly.

**Four.meme AI Sprint (BNB Chain, $50k):** The agent bank pattern itself — policy engine + payment automation — is the "AI × Web3" story.

---

## The Submission Artifact

A minimal but complete demo submission for any of the above hackathons should deliver:

1. **One policy-gated transfer** — a transaction that is blocked by a `SPEND_LIMIT` or `TIME_WINDOW` policy, with the violation logged in the audit feed.
2. **One ZK proof-of-wealth flow** — the agent generates a proof that its balance exceeds a threshold, exports the proof package as JSON, and a verifier checks it without seeing the balance.
3. **One x402-style conditional payment** — the agent pays for a service (real or mocked) only after verifying a condition, using the simulate endpoint before execution.
4. **A README that explains the privacy mechanic** in plain language: what the prover holds, what the verifier sees, and why this matters for autonomous agents.

The code already exists on `feature/archetype-a`. The submission is one port + one narrative away.

---

## The Broader Stakes

[Coinbase CEO Brian Armstrong projects](https://www.ainvest.com/news/measuring-flow-ai-agent-payments-wallet-infrastructure-race-2604/) that AI agents will soon surpass humans in on-chain transaction volume. Solana Foundation estimates 99% of all on-chain transactions will be agent-driven within two years. In 2025, AI agents generated $31 billion in payment volume on Solana alone.

The wallet infrastructure for this scale of agentic commerce doesn't fully exist yet. The agent bank pattern — policy-constrained, privacy-preserving, payment-pattern-aware — is the design space that needs filling. Archetype A is a concrete proposal for what that infrastructure looks like at the prototype layer.

The narrative is simple: **agents need banks, and banks need to be redesigned for agents.**

---

*Prepared as narrative framing for [WalletAgent](https://github.com/amerigodot/WalletAgent) — Archetype A build.*
*Branch: `feature/archetype-a` · April 2026*
