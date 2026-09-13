# WalletAgent Frontend & QMS Evidence Integrity Console

This directory hosts the React + TypeScript + Vite + Tailwind interface for **WalletAgent**, including the human-in-the-loop dashboard and the investigator-first **Anti-Tamper QMS Evidence Integrity Console**.

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
cd frontend
npm install
```

### 2. Launch Dev Server
```bash
npm run dev
```
Open your browser to `http://localhost:5173`.

---

## 🛡️ Anti-Tamper QMS: Evidence Integrity Console

The **Evidence Integrity Console** (accessible under the **Evidence Console** tab) provides an on-device investigative workbench to detect discrepancies between untrusted agent narrative claims and independently verified broker execution traces.

### Primary Product Principle
> **Agent-authored transcripts, declared tool calls, model summaries, and reasoning-like text are untrusted narrative evidence.**
> **Independently captured execution-broker/system records are stronger evidence.**

### Core Capabilities
- **Deterministic Trace Correlation:** 9 automated detectors evaluate tool substitutions, argument tampering, phantom receipts, unapproved side effects, broken hash chains, timing inversions, unauthorized channels, and multi-agent coordination.
- **Side-by-Side Reconciliation:** Inspects declared commands and canonical arguments against broker-recorded invocations with explicit `MATCH`, `MISMATCH`, `MISSING`, and `UNVERIFIED` statuses.
- **Cryptographic Chain Verification:** Validates SHA-256 content hashes and chronological `prevHash` link integrity.
- **Coordination & Communication Graph:** Identifies unapproved inter-agent communication boards, isolation boundary crossings, and rapid convergence on rare signatures.
- **Proactive Redaction:** Automatically masks fields containing sensitive key names (`secret`, `token`, `password`, `private`, `key`) to safeguard investigator confidentiality.

---

## 📂 Loading & Testing Evidence Bundles

### 1. Loading the Pre-Seeded Synthetic Case
Click **"Load synthetic case"** in the top action bar to load a high-fidelity demonstration bundle containing:
- Normal fully verified token wrap with matching policy and on-chain receipt.
- Declared vs observed command mismatch (declared balance query vs broker-intercepted contract drain).
- Declared success with missing execution receipt.
- Simulated post-hoc audit log modification with broken hash-chain links.
- Unapproved message-board communication crossing isolation boundaries.
- Multi-agent coordination convergence within a 25-second window.
- High-risk verified action with policy gate and oracle side-effect verification.
- Trace suppression / log deletion command attempt.

### 2. Importing External JSON Evidence Bundles
1. Click **"Import JSON"** in the console header.
2. Select a `.json` file from disk or paste the JSON payload into the editor.
3. Click **"Validate & Correlate"**. The console will validate the schema and immediately run correlation rules.

Refer to [`docs/QMS_INGESTION_CONTRACT.md`](../docs/QMS_INGESTION_CONTRACT.md) for full bundle schema specifications and examples.

---

## 🧪 Running Tests & Checks

```bash
# Run Vitest unit tests (including all correlation engine detectors)
npm run test / npx vitest run

# Typecheck and production build
npm run build

# ESLint verification
npm run lint
```
