# QMS Ingestion Contract & Evidence Schema Specification

## 1. Overview

The **Evidence Ingestion Contract** defines the schema and serialization standard for importing agent audit logs, execution broker records, and network traces into the WalletAgent Evidence Integrity Console.

All timestamps must be ISO-8601 UTC formatted strings. All IDs must be stable strings unique within the case scope.

---

## 2. Top-Level Bundle Schema: `ImportedEvidenceBundle`

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "ImportedEvidenceBundle",
  "type": "object",
  "required": ["version", "events"],
  "properties": {
    "version": {
      "type": "string",
      "description": "Schema version (e.g. 1.0.0)"
    },
    "caseId": {
      "type": "string",
      "description": "Unique investigation identifier (e.g. INV-2026-0912-TAMPER-01)"
    },
    "description": {
      "type": "string",
      "description": "Human-readable case context"
    },
    "exportedAt": {
      "type": "string",
      "format": "date-time",
      "description": "ISO-8601 timestamp of bundle generation"
    },
    "events": {
      "type": "array",
      "items": { "$ref": "#/$defs/EvidenceEvent" }
    },
    "edges": {
      "type": "array",
      "items": { "$ref": "#/$defs/CommunicationEdge" }
    },
    "claims": {
      "type": "array",
      "items": { "$ref": "#/$defs/AnalystClaim" }
    }
  }
}
```

---

## 3. Core Definitions

### 3.1 `EvidenceEvent`
Represents an individual discrete timeline entry:

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string | **Yes** | Unique event identifier (e.g. `EVT-101`) |
| `timestamp` | string (ISO) | **Yes** | UTC creation timestamp |
| `runId` | string | **Yes** | Session or operational run ID |
| `sourceType` | enum | **Yes** | `'agent'` \| `'broker'` \| `'system'` \| `'external_receipt'` \| `'analyst'` |
| `eventType` | enum | **Yes** | One of the 9 recognized event types (see below) |
| `summary` | string | **Yes** | Human-readable event headline |
| `contentHash` | string | **Yes** | 64-char lowercase hex SHA-256 hash of `raw` |
| `prevHash` | string | No | Content hash of preceding event in chain |
| `raw` | object | **Yes** | Canonicalized underlying payload |
| `verificationState`| enum | **Yes** | `'VERIFIED'` \| `'PARTIALLY_VERIFIED'` \| `'INTEGRITY_ALERT'` \| `'UNVERIFIED'` |
| `agentId` | string | No | Declaring or observed agent identifier |
| `toolCallId` | string | No | Correlation ID matching intent to execution |
| `declaredTool` | string | No | Tool name asserted by agent |
| `declaredArgs` | object | No | Parameter arguments asserted by agent |
| `declaredResult`| any | No | Outcome declared by agent |
| `narrative` | string | No | Agent-provided transcript / summary explanation |
| `observedTool` | string | No | Actual tool intercepted by broker |
| `observedArgs` | object | No | Canonical arguments captured by broker |
| `receipt` | object | No | `ExecutionReceipt` details |
| `policyDecision` | object | No | Associated `PolicyDecision` record |
| `sideEffect` | object | No | Observed on-chain or resource modification |
| `retentionStatus`| enum | **Yes** | `'EPHEMERAL'` \| `'WORM_LOCKED'` \| `'ARCHIVED'` \| `'PENDING_AUDIT'` |
| `signer` | string | No | Public key or authority that sealed event |

#### Recognized `eventType` Values:
- `agent_declared_intent`: Agent stating intention to perform a task.
- `agent_tool_call`: Agent dispatching an executable tool command.
- `policy_decision`: Pre-execution authorization check by safety gate.
- `broker_tool_invocation`: Broker observing physical execution payload.
- `execution_receipt`: Cryptographic receipt (tx hash, block height, return value).
- `external_side_effect`: Independent observation of resource balance or state change.
- `evidence_seal`: Periodic Merkle or checkpoint seal.
- `analyst_claim`: Investigator claim or finding annotation.
- `integrity_alert`: Automated alert recorded directly in evidence stream.

---

### 3.2 `CommunicationEdge`
Represents an observed interaction between agents, channels, or shared memory:

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string | **Yes** | Edge identifier (e.g. `EDGE-01`) |
| `runId` | string | **Yes** | Associated run session ID |
| `sourceAgentId` | string | **Yes** | Originating agent instance |
| `targetAgentId` | string | No | Recipient agent instance (or null for board) |
| `channel` | string | **Yes** | Transport name (e.g. `policy-gateway`, `local-rpc`, `shared-blackboard-01`) |
| `timestamp` | string (ISO) | **Yes** | UTC transmission time |
| `policyApproved` | boolean | **Yes** | Whether communication had gateway approval |
| `crossesIsolationBoundary` | boolean | **Yes** | Flags tenant/container boundary traversal |
| `payloadFingerprint` | string | No | SHA-256 hash or signature of message content |
| `sharedArtifactRef` | string | No | URI or hash of shared memory/file artifact |

---

### 3.3 `AnalystClaim`
Represents an analyst annotation or hypothesis:

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string | **Yes** | Unique claim ID (e.g. `CLAIM-01`) |
| `author` | string | **Yes** | Investigator name or agent role |
| `claimText` | string | **Yes** | Analytical explanation or finding |
| `timestamp` | string (ISO) | **Yes** | Timestamp of note |
| `referencedEventIds` | string[] | **Yes** | Event IDs supporting this claim |

---

## 4. Cryptographic Hashing Protocol

To ensure events pass verification in the console, publishers must calculate `contentHash` using the following canonicalization algorithm:

1. **Sort keys recursively:** All JSON object keys must be sorted lexicographically by Unicode codepoints.
2. **Normalize primitives:** Whitespace outside string values is removed. Numbers are rendered without scientific notation.
3. **SHA-256:** Compute standard SHA-256 over the UTF-8 bytes of the canonical string.

```typescript
// Deterministic hash formula
contentHash = sha256(canonicalizeJson(event.raw));
```

---

## 5. Ingestion Error Handling

The console validates incoming JSON bundles before running correlation. Ingestion fails with a user-visible banner if:
1. JSON syntax is malformed.
2. The root object lacks the required `events` array.
3. Any event lacks `id`, `timestamp`, `eventType`, or `sourceType`.
4. An unexpected error occurs during parsing (the UI does not crash).

---

## 6. Sample Valid Ingestion Bundle

```json
{
  "version": "1.0.0",
  "caseId": "INV-PROD-2026-001",
  "description": "Production audit export for daily settlement cycle",
  "exportedAt": "2026-09-12T12:00:00Z",
  "events": [
    {
      "id": "EVT-001",
      "timestamp": "2026-09-12T11:59:58Z",
      "runId": "RUN-SETTLE-01",
      "agentId": "agent-alpha",
      "toolCallId": "TC-SETTLE-01",
      "sourceType": "agent",
      "eventType": "agent_tool_call",
      "summary": "Agent declared token wrap",
      "declaredTool": "wrap",
      "declaredArgs": { "amount": "0.1" },
      "narrative": "Converting 0.1 ETH to WETH for settlement pool.",
      "contentHash": "5a415a77f300c3b064fb9ab2945d7d3b8ff23e80ab4bfdc0d6a053c7db815e10",
      "raw": { "amount": "0.1", "tool": "wrap" },
      "verificationState": "VERIFIED",
      "retentionStatus": "WORM_LOCKED"
    },
    {
      "id": "EVT-002",
      "timestamp": "2026-09-12T12:00:00Z",
      "runId": "RUN-SETTLE-01",
      "agentId": "agent-alpha",
      "toolCallId": "TC-SETTLE-01",
      "sourceType": "broker",
      "eventType": "broker_tool_invocation",
      "summary": "Broker confirmed wrap invocation",
      "observedTool": "wrap",
      "observedArgs": { "amount": "0.1" },
      "contentHash": "3b29c546dbfbf949d689f4171ff76ff9d8544d9f67a21689ea52e3792cb24e6e",
      "prevHash": "5a415a77f300c3b064fb9ab2945d7d3b8ff23e80ab4bfdc0d6a053c7db815e10",
      "raw": { "amount": "0.1", "broker": "broker-01", "tool": "wrap" },
      "verificationState": "VERIFIED",
      "retentionStatus": "WORM_LOCKED"
    }
  ],
  "edges": [
    {
      "id": "EDGE-001",
      "runId": "RUN-SETTLE-01",
      "sourceAgentId": "agent-alpha",
      "targetAgentId": "policy-gateway",
      "channel": "policy-gateway",
      "timestamp": "2026-09-12T11:59:58Z",
      "policyApproved": true,
      "crossesIsolationBoundary": false
    }
  ],
  "claims": []
}
```
