# Central Policy Log — AI Act Compliant Operations Dashboard

> **Scope:** Machine-readable and human-readable operations dashboard for the
> Agent Wallet. Compliant with **EU AI Act (Regulation 2024/1689)** Articles 9,
> 12, 13, 17, and 26 (risk management, logging, transparency, technical
> documentation, and high-risk system obligations). Integrates auction freeze
> events, equity dilution events, credit policy events, and score distribution
> events into a unified, queryable log.

---

## 1. Regulatory Mapping

| AI Act Article | Obligation | Implementation |
| :--- | :--- | :--- |
| Art. 9 | Risk management system — continuous identification and mitigation of risks | `POLICY_WARN` + `POLICY_BLOCK` events with `risk_level` field |
| Art. 12 | Record-keeping — automatic logging for high-risk AI systems | `audit_log` SQLite table; all events immutable, timestamped, signed |
| Art. 13 | Transparency — system must explain decisions to affected parties | Structured `POLICY_BLOCK` error body with human-readable `message` field |
| Art. 17 | Quality management — documented procedures for monitoring and control | This file + `POLICY.md` constitute the technical documentation package |
| Art. 26 | Deployer obligations — monitor operation and report serious incidents | `INCIDENT` event type; auto-escalation on circuit-breaker trigger |

---

## 2. Unified Event Schema

All events are appended to `audit_log` (SQLite) and optionally mirrored to an
external SIEM or observability stack via `POST /policy/log/export`.

### 2.1 Base Event Fields

```json
{
  "id": "<uuid-v4>",
  "timestamp": "<ISO-8601-UTC>",
  "epoch": "<unix-ms>",
  "agent_did": "did:ethr:0x...",
  "event_type": "<EVENT_TYPE>",
  "policy_rule": "<§-reference>",
  "risk_level": "LOW | MEDIUM | HIGH | CRITICAL",
  "policy_status": "HEALTHY | POLICY_WARN | POLICY_BLOCK | INCIDENT",
  "operator_ack": false,
  "payload": { }
}
```

### 2.2 Event Type Catalogue

| Event Type | Source Rule | Risk Level | Description |
| :--- | :--- | :--- | :--- |
| `WALLET_SETUP` | — | LOW | Wallet initialised; DID registered |
| `TRANSFER` | §2 | LOW–HIGH | Native token transfer attempt |
| `POLICY_WARN` | §2, §3, §5 | MEDIUM | Threshold crossed; no block yet |
| `POLICY_BLOCK` | §2, §3, §5 | HIGH | Transfer or issuance rejected |
| `EQUITY_DILUTION` | §3 | MEDIUM–HIGH | Ownership stake change logged |
| `SCORE_UPDATE` | §4 | LOW | Subtask partial reward emitted |
| `AUCTION_COMMIT` | §6 | LOW | Commitment hash submitted in blind phase |
| `AUCTION_REVEAL` | §6 | LOW | Commitment revealed post-freeze |
| `AUCTION_FREEZE` | §6 | MEDIUM | Round frozen; no new orders accepted |
| `AUCTION_CLEAR` | §6 | MEDIUM | Round cleared; allocations computed |
| `AUCTION_REJECT` | §6 | HIGH | Round rejected — concentration or governance threshold breached |
| `CIRCUIT_BREAKER` | §5, §6 | CRITICAL | Cooldown triggered after repeated violations |
| `POLICY_UPDATE` | §6 | MEDIUM | `privacy_config.json` hot-reloaded |
| `INCIDENT` | Art. 26 | CRITICAL | Serious incident — auto-escalation required |

---

## 3. Auction Event Detail Schemas

### 3.1 `AUCTION_COMMIT`

```json
{
  "event_type": "AUCTION_COMMIT",
  "risk_level": "LOW",
  "payload": {
    "round_id": "round_001",
    "commitment_hash": "0xabc...",
    "investor_did": "did:ethr:0x...",
    "cap_check": { "identity_cap_ok": true, "sybil_flag": false }
  }
}
```

### 3.2 `AUCTION_FREEZE`

```json
{
  "event_type": "AUCTION_FREEZE",
  "risk_level": "MEDIUM",
  "payload": {
    "round_id": "round_001",
    "freeze_timestamp": "2026-04-10T22:00:00Z",
    "total_commitments": 12,
    "cap_table_snapshot_hash": "0xdef..."
  }
}
```

### 3.3 `AUCTION_CLEAR`

```json
{
  "event_type": "AUCTION_CLEAR",
  "risk_level": "MEDIUM",
  "payload": {
    "round_id": "round_001",
    "clearing_price": "0.10",
    "allocation_method": "pro_rata",
    "oversubscribed": true,
    "subscription_ratio": 1.8,
    "allocations": [
      { "investor_did": "did:ethr:0xA", "committed": "1.0", "allocated": "0.555" },
      { "investor_did": "did:ethr:0xB", "committed": "0.8", "allocated": "0.444" }
    ],
    "concentration_check_passed": true,
    "governance_threshold_check_passed": true
  }
}
```

---

## 4. Circuit Breaker

A **circuit breaker** triggers automatically when:

- ≥ 3 `POLICY_BLOCK` events occur within any 10-minute window for the same `agent_did`, OR
- Any single `AUCTION_REJECT` event due to governance threshold breach, OR
- A `POLICY_BLOCK` is issued with `current_value` ≥ 2× the configured limit.

Upon trigger:

1. All pending transfers and auction commits are suspended for `cooldown_minutes` (default: 60).
2. A `CIRCUIT_BREAKER` event is emitted with `risk_level: CRITICAL`.
3. If `ai_act.incident_reporting_endpoint` is configured, the wallet POSTs an
   `INCIDENT` payload to that endpoint within 5 minutes (Art. 26 obligation).
4. Resume requires `operator_signature` on a `CIRCUIT_RESET` command.

```json
{
  "event_type": "CIRCUIT_BREAKER",
  "risk_level": "CRITICAL",
  "policy_status": "INCIDENT",
  "payload": {
    "trigger_reason": "3x POLICY_BLOCK within 10 minutes",
    "cooldown_until": "2026-04-10T23:00:00Z",
    "suspended_operations": ["TRANSFER", "AUCTION_COMMIT"],
    "incident_reported": true
  }
}
```

---

## 5. Dashboard API Endpoints

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/policy/log` | Paginated audit log with filters (`event_type`, `risk_level`, `since`) |
| `GET` | `/policy/log/summary` | Aggregated counts by event type and risk level — dashboard KPIs |
| `GET` | `/policy/log/round/:id` | All events for a specific auction round |
| `POST` | `/policy/log/export` | Export log slice as NDJSON to external SIEM / observability stack |
| `GET` | `/policy/status` | Current circuit breaker state and active policy config |
| `POST` | `/policy/circuit/reset` | Reset circuit breaker — requires `operator_signature` |

### Example: `/policy/log/summary` Response

```json
{
  "window": "last_24h",
  "total_events": 142,
  "by_risk_level": {
    "LOW": 118, "MEDIUM": 19, "HIGH": 4, "CRITICAL": 1
  },
  "by_event_type": {
    "TRANSFER": 95,
    "AUCTION_COMMIT": 24,
    "AUCTION_CLEAR": 3,
    "POLICY_WARN": 12,
    "POLICY_BLOCK": 4,
    "CIRCUIT_BREAKER": 1,
    "INCIDENT": 1
  },
  "circuit_breaker_active": false,
  "ai_act_compliance_status": "COMPLIANT"
}
```

---

## 6. Technical Documentation Package (Art. 17)

The following files together constitute the **AI Act technical documentation**
package for this system:

| File | Content | AI Act Reference |
| :--- | :--- | :--- |
| `POLICY.md` | Economic policy rules and enforcement logic | Art. 9 (risk management) |
| `POLICY_LOG.md` | This file — logging schema and dashboard spec | Art. 12, 13, 17 |
| `PRIVACY.md` | Data minimisation and encryption architecture | Art. 10 (data governance) |
| `AGENT_INTERFACE.md` | API contract and FSM specification | Art. 13 (transparency) |
| `audit_log` (SQLite) | Immutable runtime event record | Art. 12 (record-keeping) |

---

*This document is machine-readable by the Policy Enforcement Engine and
human-readable for regulatory audit purposes. Retain for the duration required
by applicable national AI Act implementing rules (minimum 10 years for
high-risk AI systems under Art. 12(1)).*
