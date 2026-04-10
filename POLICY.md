# Agent Economic Policy

> **Scope:** This document defines the enforced economic policy for the Agent Wallet.
> It extends the Privacy-First design in [`PRIVACY.md`](PRIVACY.md) and the command
> interface in [`AGENT_INTERFACE.md`](AGENT_INTERFACE.md) with binding rules that
> govern **credit fractioning**, **equity dilution**, and **score-based partial
> reward distribution** for autonomous agent operations.

---

## 1. Motivation

Agents operating in multi-agent or contest environments face two structurally
related problems:

1. **Credit fractioning** — how much of the available balance may an agent
   spend in a single action or session, and what utilisation ratio must be
   preserved to maintain economic health?
2. **Equity dilution** — when a new agent or stakeholder joins a shared
   treasury or reward pool, how much ownership may be diluted before
   governance rights or economic incentives are impaired?

Both problems share the same root: the value of a token, credit line, or
ownership share depends not only on its face amount but on the *distribution*
of the remaining supply. This policy establishes hard limits and soft
recommendations for both dimensions, enforced by the wallet's
**Policy Enforcement Engine** (see [`PRIVACY.md § Agent Design`](PRIVACY.md)).

---

## 2. Credit Fractioning Policy

### 2.1 Utilisation Ratio

The wallet MUST maintain a utilisation ratio `U` defined as:

```
U = spent_balance / total_credit_limit
```

| Range          | Status      | Enforcement                                        |
| :------------- | :---------- | :------------------------------------------------- |
| `U < 0.05`     | Dormant     | No action required; low signal for scoring models. |
| `0.05 ≤ U ≤ 0.30` | Healthy  | Optimal range. Transfers proceed normally.         |
| `0.30 < U ≤ 0.50` | Warning  | Wallet emits `POLICY_WARN` event to audit log.     |
| `U > 0.50`     | Blocked     | `POST /agent/transfer` returns `429 Policy Block`. |

> **Rationale:** Credit-scoring models penalise utilisation above 30 %. Staying
> far below 5 % provides no scoring benefit and signals minimal activity.
> The wallet enforces a hard ceiling at 50 % to prevent over-exposure.

### 2.2 Concentration Limits

Lenders and multi-agent treasuries impose **concentration limits** to prevent
overexposure to a single counterparty. The wallet enforces:

- No single transfer recipient may receive more than **20 %** of the total
  credit limit in a rolling 24-hour window.
- Aggregate transfers to addresses sharing the same ENS domain or on-chain
  cluster are summed for this calculation.

### 2.3 Fractioning Ledger

Every transfer is recorded in `audit_log` with a `credit_fraction` field:

```json
{
  "event_type": "TRANSFER",
  "credit_fraction": 0.12,
  "utilisation_after": 0.23,
  "policy_status": "HEALTHY"
}
```

---

## 3. Equity Dilution Policy

### 3.1 Ownership Thresholds

When the wallet participates in a shared reward pool or DAO treasury, dilution
of the agent's ownership stake MUST be tracked. The following thresholds apply:

| Stake `S`         | Status          | Enforcement                                           |
| :---------------- | :-------------- | :---------------------------------------------------- |
| `S ≥ 0.50`        | Majority        | Full governance rights; no dilution gate.             |
| `0.25 ≤ S < 0.50` | Blocking        | Agent retains special-majority veto. Dilution allowed only with explicit policy override. |
| `0.10 ≤ S < 0.25` | Minority        | `POLICY_WARN` emitted. Agent loses veto rights.       |
| `S < 0.10`        | Diluted         | Further issuance blocked unless `force_dilute: true`  is set in request body. |

> **Rationale:** Founders and autonomous agents accept dilution only up to the
> point where they retain sufficient voting power or economic interest to meet
> strategic goals. Below 25 % a special-majority veto is typically lost; below
> 10 % economic incentives are materially impaired.

### 3.2 Anti-Dilution Protection

The wallet supports two anti-dilution mechanisms, configurable in
`privacy_config.json` under the `"equity_policy"` key:

```json
{
  "equity_policy": {
    "anti_dilution": "weighted_average",
    "pro_rata_rights": true,
    "dilution_target_per_round": 0.25
  }
}
```

| Parameter                    | Values                             | Description                              |
| :--------------------------- | :--------------------------------- | :--------------------------------------- |
| `anti_dilution`              | `"full_ratchet"` / `"weighted_average"` | Adjustment mechanism on down-rounds. |
| `pro_rata_rights`            | `true` / `false`                   | Agent maintains right to participate in future issuance to preserve stake. |
| `dilution_target_per_round`  | `0.0 – 1.0`                        | Maximum acceptable dilution per financing or reward round. Default: `0.25` (25 %). |

### 3.3 Dilution Events in the Audit Log

```json
{
  "event_type": "EQUITY_DILUTION",
  "stake_before": 0.40,
  "stake_after": 0.31,
  "delta": -0.09,
  "mechanism": "weighted_average",
  "policy_status": "BLOCKING_WARN"
}
```

---

## 4. Partial Credit & Score Distribution

In contest or multi-agent scoring contexts, the wallet distributes reward
credits using a **partial credit model** aligned with the subtask architecture
described in [`TASK.md`](TASK.md):

### 4.1 Scoring Formula

For a task `T` decomposed into subtasks `{s₁, s₂, … sₙ}`, the reward `R(T)`
awarded to the agent is:

```
R(T) = Σ [ w(sᵢ) × score(sᵢ) ] × total_reward(T)
```

Where `w(sᵢ)` is the weight of subtask `i` (weights sum to 1.0) and
`score(sᵢ) ∈ [0, 1]` is the fractional completion score.

### 4.2 Distribution Rules

- Partial rewards are transferred via `POST /agent/transfer` as micro-payments
  after each subtask is marked `SUCCESS` in the FSM.
- A minimum threshold of **0.05 ETH equivalent** per subtask prevents dust
  accumulation.
- Rewards are accumulated in a `PENDING_REWARD` escrow state and released
  only when the parent task reaches `SUCCESS` or `PARTIAL_COMPLETE`.

### 4.3 Score Broadcast

The wallet emits a `SCORE_UPDATE` event to the audit log after each subtask:

```json
{
  "event_type": "SCORE_UPDATE",
  "task_id": "task_abc",
  "subtask_id": "s2",
  "score": 0.75,
  "weight": 0.30,
  "partial_reward_eth": "0.022",
  "policy_status": "HEALTHY"
}
```

---

## 5. Policy Enforcement Engine

The Policy Enforcement Engine evaluates every `POST /agent/transfer` and
`POST /agent/equity/issue` request against rules 2–4 before signing:

```
Request → [Credit Check §2] → [Dilution Check §3] → [Score Check §4] → Sign → Broadcast
```

Any rule violation returns a structured error:

```json
{
  "error": "POLICY_BLOCK",
  "rule": "credit_utilisation",
  "current_value": 0.55,
  "limit": 0.50,
  "message": "Transfer rejected: utilisation ratio exceeds 50% ceiling."
}
```

Policy overrides require an `operator_signature` field in the request body,
verifiable against the DID registered at wallet initialisation.

---

## 6. Configuration Reference

All policy parameters are hot-reloadable from `privacy_config.json` without
restarting the wallet service. Changes are logged as `POLICY_UPDATE` events.

```json
{
  "credit_policy": {
    "utilisation_warn_threshold": 0.30,
    "utilisation_block_threshold": 0.50,
    "concentration_limit_24h": 0.20
  },
  "equity_policy": {
    "anti_dilution": "weighted_average",
    "pro_rata_rights": true,
    "dilution_target_per_round": 0.25,
    "blocking_stake_threshold": 0.25,
    "diluted_stake_threshold": 0.10
  },
  "scoring_policy": {
    "min_subtask_reward_eth": "0.05",
    "escrow_release_on": ["SUCCESS", "PARTIAL_COMPLETE"]
  }
}
```

---

*This policy document is machine-readable by the Agent Wallet Policy
Enforcement Engine. Human operators may override individual rules by providing
a valid `operator_signature` in the relevant API request.*
