# Hackathon Submission Map
## Archetype A → Solana Privacy Hack + Kite AI Global Hackathon

> Cross-reference of NARRATIVE.md's three payment patterns against live submission requirements,
> judging criteria, and sponsor bounty rules for each hackathon.

---

## Quick Reference

| Payment Pattern | Solana Privacy Hack | Kite AI Hackathon |
|---|---|---|
| **Recurring** (policy-gated subscription) | Track 02 Privacy Tooling + Range bounty | Agentic Commerce track |
| **Conditional ZK-gated** (proof-of-wealth before transfer) | Track 01 Private Payments + Aztec/Noir bounty | Novel Track (differentiator) |
| **Agent-to-Agent** (A2A settlement) | Track 03 Open Track + PNP bounty | Agentic Commerce + Trading tracks |

Build one artifact that hits **all three patterns** — the three map onto different tracks and bounties without conflict.

---

## HACKATHON 1 — Solana Privacy Hack

**Dates:** Jan 12–30, 2026 · Submissions due Feb 1  
**Total pool:** $100,000+  
**Source:** [solana.com/privacyhack](https://solana.com/privacyhack)

### Submission Requirements (mandatory for all tracks)

| Requirement | What to ship |
|---|---|
| All code open source | `feature/archetype-a` branch → merge to `main` before submission |
| Integrate with Solana + privacy tech | Port wallet service from viem/Base to `@solana/web3.js` + Token2022 Confidential Balances |
| Deploy to Solana devnet or mainnet | Deploy ZK verifier program as a Solana Program (PDA or Light Protocol verifier) |
| Demo video ≤ 3 minutes | Screen recording: generate proof → export JSON → verify on-chain → policy-blocked tx + compliant tx |
| Documentation on running the project | Extend README with Solana setup, devnet faucet, `anchor deploy` instructions |

---

### Payment Pattern A: Recurring — Track 02 (Privacy Tooling, $15,000)

**Track definition:** "Develop tools and infrastructure that make it easier for developers to build with privacy on Solana."

#### Why recurring maps here

The policy engine (`src/lib/policy/engine.ts`) is a **developer primitive**, not a consumer product. It is the infrastructure layer that makes privacy-aware spending enforceable for any Solana agent. Recurring payment enforcement via `SPEND_LIMIT` (maxPerTx / maxPerDay / maxPerWeek) is the clearest expression of privacy tooling: the agent's budget is enforced locally before anything reaches the chain, so spending intent is never exposed unnecessarily.

#### What to build specifically

```
src/lib/solana/
  recurring.ts        — RecurringPaymentScheduler: maintains a SQLite schedule of periodic
                         USDC/SPL transfers, evaluates policy before each execution
  token2022.ts        — ConfidentialTransferService: wraps Token2022 Confidential Transfer
                         extension to shield amounts on SPL token transfers
  policy-adapter.ts   — Adapts existing PolicyEngine to Solana tx format (PublicKey, lamports)
```

**Demo script (30-second segment in 3-min video):**  
Show a recurring USDC payment scheduled for every 10 seconds on devnet. Trigger a transfer that would exceed `maxPerDay`. The policy engine blocks it. Audit log shows `POLICY_VIOLATION`. Next transfer within budget succeeds and lands on devnet with a confidential amount.

#### Submission checklist for Track 02

- [ ] Solana program deployed on devnet (Token2022 Confidential Transfer extension active)
- [ ] `RecurringPaymentScheduler` class in repo
- [ ] Policy engine integrated with Solana tx flow (not just EVM)
- [ ] Documentation: how another developer would use `recurring.ts` in their own project
- [ ] README section: "Privacy Tooling — how to integrate into your agent"

#### Applicable sponsor bounties (stack on top of Track 02)

| Sponsor | Bounty | Prize | Fit |
|---|---|---|---|
| **Range** | Compliant Privacy | $1,500 + API credits | Policy engine + `BLOCKLIST` sanctions screening maps directly to Range's pre-screening tools. Add Range API call in `PolicyEngine.checkBlocklist()` |
| **Helius** | Best Privacy Project with Helius | $5,000 | Swap Triton/Quicknode RPC for Helius RPC in `src/lib/solana/token2022.ts`. One-line change, $5k bounty |
| **Quicknode** | Public Benefit Prize | $3,000 | Package `recurring.ts` + `policy-adapter.ts` as a standalone npm lib with Quicknode RPC. Open-source developer tooling is exactly what this bounty rewards |

**Maximum addressable from Pattern A alone:** Track 02 ($15k) + Range ($1.5k) + Helius ($5k) + Quicknode ($3k) = **$24,500**

---

### Payment Pattern B: Conditional ZK-Gated — Track 01 (Private Payments, $15,000)

**Track definition:** "Build innovative solutions for confidential or private transfers on Solana."

#### Why ZK-gated maps here

This is the core private payments story. The ZK proof-of-wealth circuit (`src/lib/zk/`) proves `balance >= threshold` without revealing the exact balance. On Solana, this becomes a pre-condition gate: the agent only executes a transfer after presenting a valid proof to the counterparty or on-chain verifier. The transfer amount is additionally shielded via Token2022 Confidential Balances. Two layers of privacy: the *condition* is ZK-proven, the *amount* is confidentially transferred.

#### What to build specifically

```
src/lib/solana/
  zk-verifier-program/
    lib.rs             — Solana program: accepts Groth16 proof, checks pairing, emits
                          ProofVerified event. Deploy via Anchor on devnet
  conditional-transfer.ts  — Agent flow:
                              1. GET /agent/prove-wealth { threshold }
                              2. Submit proof to on-chain verifier program
                              3. If ProofVerified event emitted → execute Token2022
                                 confidential transfer
                              4. Log ZK_PROOF_VERIFIED + TRANSFER to audit
circuits/
  balance_range.circom   — already exists; compile with snarkjs for Solana deployment
  balance_range.json     — compiled artifact (verification key for on-chain verifier)
```

**The on-chain verifier PDA approach (Light Protocol):**
```typescript
// Use Light Protocol's ZK compression to deploy a cheap Groth16 verifier
import { Rpc, createRpc } from "@lightprotocol/stateless.js";

async function verifyOnChain(proofPackage: ProofPackage): Promise<string> {
  const connection = createRpc(process.env.HELIUS_RPC_URL);
  // Submit compressed proof to Light Protocol verifier program
  // Returns tx signature — proof is now permanently on-chain
}
```

**Demo script (60-second segment in 3-min video):**  
Show two agents. Agent A wants to use a paid DeFi service that requires proof of >1 SOL balance. Agent A calls `POST /agent/prove-wealth { threshold: "1.0" }`. Export proof JSON. Submit to on-chain verifier — show Solana Explorer with the `ProofVerified` event. Agent A then executes a confidential USDC transfer. Show that the recipient sees the transfer happened but not the amount.

#### Submission checklist for Track 01

- [ ] Groth16 verifier deployed as Solana program on devnet (Anchor or Light Protocol)
- [ ] `POST /agent/prove-wealth` → on-chain verification → conditional transfer flow working end-to-end
- [ ] Token2022 Confidential Transfer used for the actual amount-shielded payment
- [ ] Nullifier stored on-chain to prevent proof replay
- [ ] 3-minute video: clearly shows "verifier learns one bit" — pass/fail only

#### Applicable sponsor bounties (stack on top of Track 01)

| Sponsor | Bounty | Prize | Fit |
|---|---|---|---|
| **Aztec / Noir** | ZK with Noir | $10,000 | Port `circuits/balance_range.circom` to Noir syntax (`balance_range.nr`). Noir is now verifiable on Solana via Sunspot (Jan 13 workshop). Best overall: $5k; non-financial use: $2.5k; most creative: $2.5k |
| **Inco** | Best Confidential Apps — Payments category | $2,000 | Use Inco Lightning (SVM-compatible) for the confidential transfer layer instead of raw Token2022. Payments category is $2k specifically |
| **Starpay** | Privacy-Focused Payments | $2,500 | Integrate Starpay ZK Swap for the conditional payment execution. Best overall: $2.5k |
| **SilentSwap** | Private Cross-Chain Transfers | $5,000 | Add cross-chain leg: proof generated on Solana devnet, payment routed via SilentSwap to another chain. Pool prize for best projects |

**Maximum addressable from Pattern B alone:** Track 01 ($15k) + Aztec/Noir ($10k) + Inco ($2k) + Starpay ($2.5k) = **$29,500**

---

### Payment Pattern C: Agent-to-Agent — Track 03 Open Track ($18,000)

**Track definition:** "Build whatever you want with privacy on Solana." Judged by Solana Foundation + Light Protocol.

#### Why A2A maps here

The Open Track is the narrative track. Agent-to-agent payment with privacy is the most novel and fundable story in the entire hackathon: two agents settling a micro-payment where neither the paying agent's balance nor the receiving agent's address is publicly linked. This pattern has no single-purpose track — it cuts across Private Payments and Privacy Tooling simultaneously — which is exactly why it belongs in the open track where judges reward conceptual ambition.

#### What to build specifically

```
src/services/
  a2a-settlement.ts       — A2ASettlementService:
                             1. Coordinator agent registers a task (POST /agent/task)
                             2. Specialist agent completes task, claims payment
                             3. Settlement: ZK proof that coordinator balance >= fee,
                                then confidential SPL transfer to specialist
                             4. Both agents' audit logs updated atomically
src/lib/solana/
  stealth-address.ts      — Generate one-time stealth address for specialist agent
                             so the payment destination is unlinkable across tasks
```

**The privacy story for judges:**  
Neither agent's financial state is publicly visible. The coordinator proves solvency (ZK). The payment amount is shielded (Confidential Balances). The recipient address is ephemeral (stealth). The only public signal is "a private transaction occurred between two agents." This is the agent-native privacy model — no equivalent exists in consumer crypto.

**Demo script (60-second segment in 3-min video):**  
Show the dashboard with two agents. Coordinator assigns a task (mocked: "summarize this document"). Specialist completes and returns result. Settlement flow fires automatically: proof generated → on-chain verification → confidential USDC transfer to stealth address. Solana Explorer shows only: one private tx, no amounts, no linked addresses.

#### Submission checklist for Track 03

- [ ] Two-agent interaction visible in the dashboard (or CLI with clear output)
- [ ] Stealth address generation for the specialist agent
- [ ] Settlement is ZK-gated (solvency proof) + confidential (amount-shielded)
- [ ] Open-source repo with clear architecture diagram
- [ ] Light Protocol integration (judges for this track include Light Protocol)

#### Applicable sponsor bounties (stack on top of Track 03)

| Sponsor | Bounty | Prize | Fit |
|---|---|---|---|
| **PNP Exchange** | Private & Agent-Based Prediction Markets | $2,500 | Extend A2A settlement: instead of a task fee, the specialist agent stakes on a prediction market outcome. Privacy-preserving collateral + agent-native UX. $1k each for 2 winners + $500 bonus |
| **Arcium** | End-to-End Private DeFi | $10,000 | Use Arcium's encrypted shared state for the coordinator's task registry — the task queue itself is private. Best overall app: $5k; best integration into existing app: $3k |
| **Privacy Cash** | Build with Privacy Cash | $15,000 | Integrate Privacy Cash SDK as the settlement layer instead of raw Token2022. Best Overall App: $6k; Best Integration to Existing App: $6k |

**Maximum addressable from Pattern C alone:** Track 03 ($18k) + PNP ($2.5k) + Arcium ($10k) = **$30,500**

---

### Solana — Combined Submission Strategy

Build **one repo, three entry points**. The three patterns share:
- One wallet service (ported to Solana)
- One policy engine (already built)
- One ZK module (circuit + prover + verifier)
- One audit log (SQLite, chain-agnostic)

Submit **three separate entries** — one per track — each emphasizing a different pattern in its demo video and README section.

| Entry | Track | Pattern | Core sponsor stacks | Max exposure |
|---|---|---|---|---|
| Entry 1 | Privacy Tooling | Recurring | Range + Helius + Quicknode | $24,500 |
| Entry 2 | Private Payments | ZK-gated conditional | Aztec/Noir + Inco + Starpay | $29,500 |
| Entry 3 | Open Track | Agent-to-Agent | PNP + Arcium + Privacy Cash | $30,500 |

**Total addressable if all three win their track + 2 sponsor bounties each: ~$84,500**

---

## HACKATHON 2 — Kite AI Global Hackathon 2026

**Dates:** March 27 – ~April 26, 2026 · Finale: May 6, 2026  
**Prize pool:** $10,000  
**Source:** [encodeclub.com/programmes/kites-hackathon-ai-agentic-economy](https://encodeclub.com/programmes/kites-hackathon-ai-agentic-economy)  
**Status:** Still accepting applications (milestone deadline was April 6, but submissions remain open through Week 4)

### Submission Requirements (mandatory)

| Requirement | What to ship |
|---|---|
| AI agent performs task and settles on Kite chain | Port wallet service to Kite EVM L1 (EVM-compatible, so viem works with chain config swap) |
| Executes paid actions (API calls, services) | Implement x402 payment flow: agent requests resource → 402 response → agent pays USDC → access granted |
| Works end-to-end in live production demo | Deploy backend to Railway/Render, frontend to Vercel; Kite devnet connection |
| Uses Kite chain for attestations | Log `POLICY_CHECK` and `ZK_PROOF_VERIFIED` events as Kite chain transactions |
| Functional UI required | Existing React dashboard covers this — add x402 payment feed |
| Publicly accessible demo | Vercel URL in submission |

### Judging Rubric

| Criterion | Weight (inferred) | How to score |
|---|---|---|
| **Agent Autonomy** | Highest | Zero human clicks in the payment flow; policy engine makes all decisions |
| **Developer Experience** | High | README with one-command setup; 3-min video walkthrough |
| **Real-World Applicability** | High | Use a real paid API (Nansen, Helius, or any x402-enabled endpoint) |
| **Novel/Creativity** | Medium | ZK proof-of-wealth as pre-condition for x402 payment is not in any other submission |

---

### Payment Pattern A: Recurring — Agentic Commerce Track

**Track definition:** "Agents that discover products/services, execute USDC payments via x402, manage subscription billing, and call paid APIs."

#### Why recurring maps here

Recurring billing is literally named in the track description ("subscription billing"). The policy engine's `SPEND_LIMIT` (maxPerDay/maxPerWeek) is the control layer that makes recurring payments safe for an autonomous agent. Combined with x402's HTTP-native payment flow, the agent can manage a portfolio of recurring API subscriptions within budget without any human involvement — maximum score on the "Agent Autonomy" criterion.

#### What to build specifically

```
src/lib/kite/
  x402-client.ts        — HTTP client that handles 402 Payment Required responses:
                           1. Parse WWW-Authenticate: x402 header
                           2. Sign USDC payment with agent wallet
                           3. Retry request with X-Payment header
                           4. Log payment to audit + Kite attestation
  subscription.ts       — SubscriptionManager: tracks recurring x402 payments,
                           evaluates SPEND_LIMIT policy before each cycle,
                           emits RECURRING_PAYMENT_SCHEDULED audit event
```

**x402 payment flow (core to Agentic Commerce judging):**
```typescript
// x402Client.ts
async function fetchWithPayment(url: string, budget: string): Promise<Response> {
  const res = await fetch(url);
  if (res.status !== 402) return res;                    // free resource

  const paymentRequest = parseX402Header(res.headers);   // parse USDC amount + recipient
  const decision = policyEngine.evaluate({               // ← policy check
    to: paymentRequest.recipient,
    amount: paymentRequest.amount,
  });
  if (!decision.allowed) throw new PolicyViolationError(decision.violations);

  const payment = await walletService.signX402(paymentRequest);
  return fetch(url, { headers: { "X-Payment": payment } }); // retry with payment
}
```

**Demo script for Kite video:**  
Show the agent polling a paid Helius API endpoint every 30 seconds. Each call: policy check → x402 payment → data returned. After 3 successful payments, trigger a call that would exceed `maxPerDay`. Policy engine blocks it. Dashboard shows the payment history with amounts, Kite chain attestation hashes, and the blocked attempt highlighted in red.

#### Submission checklist for Agentic Commerce

- [ ] x402 client implemented and used in at least one real API call (Helius, Nansen, or a mocked 402 server)
- [ ] `SubscriptionManager` runs autonomously for the demo duration
- [ ] Policy engine blocks an over-budget payment on camera
- [ ] Kite chain attestation for each payment (tx hash on Kite devnet)
- [ ] USDC settlement visible in the Kite chain explorer
- [ ] Vercel frontend shows real-time payment feed

---

### Payment Pattern B: Conditional ZK-Gated — Novel Track

**Track definition:** "Anything unique on Kite that nobody's seen before."

#### Why ZK-gated maps here, not the commerce track

Every other submission in Agentic Commerce will implement x402 payments. ZK proof-of-wealth as a **pre-condition for payment authorization** — where the agent cryptographically proves solvency before the payment is even dispatched — is not in any other hackathon project today. It directly addresses the judges' "Novel/Creativity" criterion and differentiates on "Agent Autonomy" (the agent self-certifies its solvency without human approval).

Kite chain is EVM-compatible. The existing `src/lib/zk/` module runs without modification. The only addition is wiring the proof check to the x402 flow.

#### What to build specifically

```typescript
// In x402-client.ts — add ZK gate before any high-value payment
async function fetchWithZKPayment(
  url: string,
  paymentRequest: X402PaymentRequest,
): Promise<Response> {
  const amountETH = formatEther(BigInt(paymentRequest.amount));

  // ZK gate: if payment > threshold, require proof-of-wealth
  if (parseFloat(amountETH) > ZK_THRESHOLD) {
    const proof = await zkProver.proveMinimumWealth(
      currentBalance,
      paymentRequest.amount,
      agentPrivateKey,
    );
    const verified = zkVerifier.verifyWealthProof(proof);
    if (!verified.valid) throw new Error("ZK proof failed — insufficient balance");
    // Log proof to Kite chain as attestation
    await kiteAttestation.record("ZK_PROOF_VERIFIED", proof.publicSignals);
  }

  const payment = await walletService.signX402(paymentRequest);
  return fetch(url, { headers: { "X-Payment": payment } });
}
```

**The novel claim for judges:**  
> "Before paying, the agent proves it can afford to pay — without revealing its balance to the service it's paying. The service learns one bit: this agent is solvent. Nothing else."

This is **privacy-preserving payment authorization** — a primitive that doesn't exist in x402 V2 or AgentKit today. It is a natural extension of the x402 trust stack (payments are the "how", identity is the "who" — ZK is the "can they afford it").

**Demo script for Kite video:**  
Show two identical payment requests: one below the ZK threshold (no proof, instant payment), one above (proof generated, Kite chain attestation recorded, then payment). Show the proof JSON package. Show the Kite explorer with the attestation. Highlight: the service sees only "proof valid" — no balance disclosed.

#### Submission checklist for Novel Track

- [ ] ZK proof module wired into x402 payment flow (threshold-gated)
- [ ] Kite chain attestation for proof verification (not just SQLite)
- [ ] Demo clearly shows the "one bit" privacy model
- [ ] README section: "Why ZK proof-of-wealth is a new primitive for agentic payments"
- [ ] Judges scorecard note: addresses "Novel/Creativity" and "Agent Autonomy" directly

---

### Payment Pattern C: Agent-to-Agent — Agentic Commerce + Trading Tracks

**Track definition (Commerce):** "Agents that discover products/services, execute USDC payments via x402."  
**Track definition (Trading):** "Agents that analyse markets, execute on-chain trades, manage risk."

#### Why A2A spans both tracks

An A2A settlement where a coordinator agent pays a specialist agent for analytical work (e.g., market analysis, data summarization) fits Commerce (the coordinator is *buying a service* from another agent) and Trading (the specialist is *providing market analysis*). One implementation, two submission entries if the demo emphasizes different aspects.

#### What to build specifically

```
src/services/
  a2a-kite.ts           — A2AKiteService:
                           1. Coordinator agent posts task (local API)
                           2. Specialist agent polls for tasks (local API or A2A protocol stub)
                           3. Specialist completes task, submits result
                           4. Coordinator verifies result → triggers x402-style USDC
                              payment to specialist's Kite address
                           5. Both agents' actions attested on Kite chain
```

**The Kite chain angle:**  
Kite's "Agent Passport" (attestation primitive) is the perfect fit for A2A. Each agent registers a Passport on Kite chain. The settlement transaction references both Passports, creating a verifiable, on-chain record of "Agent A paid Agent B for Task C." This is the auditable agent economy in microcosm.

**Demo script for Kite video:**  
Show two agents in the dashboard. Coordinator requests "analyze BTC/USDC last 24h". Specialist fetches data via a paid Helius call (x402 payment from specialist's budget), processes it, returns summary. Coordinator auto-pays specialist via USDC on Kite chain. Kite explorer shows: two Agent Passports, one settlement tx, one attestation. Zero human clicks.

#### Submission checklist for Agentic Commerce + Trading

- [ ] Two agents with separate Kite wallets and Agent Passports
- [ ] End-to-end flow: task → execution → settlement, fully automated
- [ ] x402 used for at least one external paid API call (in the specialist's flow)
- [ ] Kite chain attestation for the settlement tx
- [ ] Dashboard shows both agents' activity feeds simultaneously

---

### Kite AI — Combined Submission Strategy

Kite allows one submission per track. Three entries are possible:

| Entry | Track | Pattern | Key differentiator | Judging criterion targeted |
|---|---|---|---|---|
| Entry 1 | Agentic Commerce | Recurring | Policy-gated subscription billing with x402 | Agent Autonomy |
| Entry 2 | Novel Track | ZK-gated conditional | Proof-of-wealth before payment — new primitive | Novel/Creativity |
| Entry 3 | Agentic Commerce or Trading | Agent-to-Agent | Dual-agent settlement with Kite Passport | Real-World Applicability |

Prize exposure: up to 3 × top-3 finishes. With $5k/$1.5k/$1k structure, realistic target is 1st in Novel + 3rd in Commerce = **$5k + $1k = $6k**.

---

## Cross-Hackathon Build Order

Both hackathons share 90% of the codebase. The only divergences are chain adapters and attestation layers.

```
Week 1 (now → Apr 17):
  ├── Port WalletService to Solana (@solana/web3.js + Token2022)     [Solana tracks 1+2]
  ├── Build x402Client for Kite EVM                                  [Kite track 1]
  └── Wire ZK module to x402 payment gate                            [Kite Novel + Solana 01]

Week 2 (Apr 17–24):
  ├── Deploy Groth16 verifier on Solana devnet (Light Protocol)      [Solana Track 01]
  ├── Build RecurringPaymentScheduler                                 [Solana Track 02 + Kite Commerce]
  └── Build A2ASettlementService + stealth address                   [Solana Track 03 + Kite A2A]

Week 3 (Apr 24 – May 1):
  ├── Helius RPC integration (one-line, unlocks $5k bounty)          [Solana]
  ├── Range API in PolicyEngine.checkBlocklist()                     [Solana]
  ├── Kite Agent Passport registration for both agents               [Kite]
  └── Deploy frontend to Vercel + backend to Railway                 [Kite mandatory]

Week 4 (May 1–6):
  ├── Record 3-min demo videos (one per entry, 6 total)
  ├── Write submission READMEs
  └── Submit all 6 entries
```

---

## The One-Sentence Pitch (per submission)

**Solana Privacy Tooling:** "A developer-ready policy engine that makes privacy-aware spending limits and sanctions screening a one-line import for any Solana agent."

**Solana Private Payments:** "An AI agent that proves it can afford a payment without revealing its balance — then executes a confidential transfer with shielded amount."

**Solana Open Track:** "Two AI agents settle a work-for-payment contract: solvency proven by ZK, amount shielded by Token2022, recipient address unlinkable via stealth."

**Kite Agentic Commerce:** "An AI agent that autonomously manages a portfolio of x402 API subscriptions within a human-defined spending policy — zero clicks required."

**Kite Novel:** "ZK proof-of-wealth as a pre-authorization layer for x402 payments: the service learns one bit — this agent can afford it. Nothing else is disclosed."

**Kite A2A:** "Two agents, one Kite chain: coordinator assigns work, specialist executes and gets paid in USDC automatically, both actions attested via Agent Passport."

---

---

## ERC-8211 Smart Batching — Cross-Hackathon Notes

The ERC-8211 Smart Batching module (`src/lib/evm/erc8211/`) adds atomic multi-step execution with dynamic parameter resolution to all three payment patterns. This strengthens every submission entry:

**Impact on Solana Privacy Hack entries:**
- **Track 01 (Private Payments):** ZK-gated batch preset demonstrates a complete privacy-preserving payment pipeline — proof resolution, constraint validation, and conditional transfer in one atomic operation. Judges can inspect the simulation result showing exactly which parameters were ZK-resolved
- **Track 02 (Privacy Tooling):** The FetcherEngine + ConstraintValidator are developer primitives. Any Solana agent can import the batch builder, define custom predicates, and get deterministic pre-chain validation for free
- **Track 03 (Open Track):** A2A settlement batch preset shows two agents composing a multi-step settlement (job approval check → payment) as a single atomic batch — the on-chain verifiable execution story that Light Protocol judges are evaluating

**Impact on Kite AI Hackathon entries:**
- **Agentic Commerce:** Recurring payment batch preset with balance floor predicate maps directly to "subscription billing" — the agent autonomously manages payment schedules within policy constraints
- **Novel Track:** ERC-8211's fetcher type system (literal → staticCall → onchainBalance → zkProof) is a new abstraction for dynamic parameter resolution. Combined with the constraint validator, it's a composable execution layer that doesn't exist in x402 or AgentKit today
- **Trading Track:** Batch simulation endpoint lets the agent dry-run complex multi-step DeFi operations before committing capital — risk management as a first-class API

**Frontend integration:** The BatchPanel component (`frontend/src/components/BatchPanel.tsx`) provides a visual batch builder with preset selection, step editor with fetcher type badges, simulation result display, and HumanOversightGate integration for Art. 14 compliance.

---

*Generated from live hackathon requirements · April 10, 2026*  
*Solana Privacy Hack: [solana.com/privacyhack](https://solana.com/privacyhack) · Kite AI: [encodeclub.com/programmes/kites-hackathon-ai-agentic-economy](https://encodeclub.com/programmes/kites-hackathon-ai-agentic-economy)*
