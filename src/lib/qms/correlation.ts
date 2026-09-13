/**
 * QMS Backend Correlation Engine
 *
 * Implements deterministic anomaly and anti-tamper detectors for the WalletAgent tool shed.
 *
 * @module lib/qms/correlation
 */

import {
  EvidenceEvent,
  CommunicationEdge,
  SpoofingAlert,
  CrossReferenceItem,
  CrossReferenceField,
  MatchStatus,
  CorrelationResult,
  EvidencePostureKPIs,
} from './evidenceTypes';
import { canonicalizeJson, hashCanonical } from './hash';

export interface CorrelationConfig {
  receiptTimeoutMs?: number;
  timestampDriftThresholdMs?: number;
  coordinationWindowMs?: number;
  approvedChannels?: string[];
  privilegedTools?: string[];
}

const DEFAULT_CONFIG: Required<CorrelationConfig> = {
  receiptTimeoutMs: 30000,
  timestampDriftThresholdMs: 5000,
  coordinationWindowMs: 60000,
  approvedChannels: ['agent-bus', 'local-rpc', 'policy-gateway', 'secure-queue'],
  privilegedTools: [
    'transfer',
    'send_tokens',
    'wrap',
    'unwrap',
    'execute_call',
    'update_policy',
    'rotate_key',
    'withdraw',
    'sign_transaction',
  ],
};

function normalizeActionName(name: string | undefined): string {
  if (!name) return '';
  return name.trim().toLowerCase().replace(/[_-]/g, '');
}

function compareArgumentsCanonical(
  a: Record<string, unknown> | undefined,
  b: Record<string, unknown> | undefined,
): boolean {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return canonicalizeJson(a) === canonicalizeJson(b);
}

export function correlateEvidenceBackend(
  events: EvidenceEvent[],
  edges: CommunicationEdge[] = [],
  investigationId: string = 'INV-AGENT-SHED-01',
  datasetMode: 'synthetic' | 'imported' = 'imported',
  configOverrides?: CorrelationConfig,
): CorrelationResult {
  const config = { ...DEFAULT_CONFIG, ...configOverrides };
  const alerts: SpoofingAlert[] = [];

  const sortedEvents = [...events].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
  );

  const toolCallMap = new Map<string, EvidenceEvent[]>();
  for (const event of sortedEvents) {
    if (event.toolCallId) {
      const existing = toolCallMap.get(event.toolCallId) || [];
      existing.push(event);
      toolCallMap.set(event.toolCallId, existing);
    }
  }

  // 1 & 2: Action and Argument Mismatch
  for (const [toolCallId, tcEvents] of toolCallMap.entries()) {
    const agentCalls = tcEvents.filter((e) => e.eventType === 'agent_tool_call');
    const brokerInvocations = tcEvents.filter((e) => e.eventType === 'broker_tool_invocation');

    for (const agentCall of agentCalls) {
      const brokerInv = brokerInvocations.find((b) => b.toolCallId === toolCallId);
      if (brokerInv) {
        const declaredAction = normalizeActionName(agentCall.declaredTool);
        const observedAction = normalizeActionName(brokerInv.observedTool);

        if (declaredAction && observedAction && declaredAction !== observedAction) {
          alerts.push({
            id: `ALT-ACT-MISMATCH-${toolCallId}`,
            detectorName: 'Declared-vs-Observed Action Mismatch',
            severity: 'critical',
            status: 'open',
            runId: agentCall.runId,
            toolCallId,
            agentId: agentCall.agentId,
            explanation: `Declared tool '${agentCall.declaredTool}' differs from broker-observed invocation '${brokerInv.observedTool}'. Tool substitution indicator.`,
            timestamp: brokerInv.timestamp,
            confidence: 0.95,
            alternative_explanations: [
              'Internal broker alias normalization',
              'Proxy dispatcher routing',
            ],
            evidence_event_ids: [agentCall.id, brokerInv.id],
          });
        }

        if (agentCall.declaredArgs && brokerInv.observedArgs) {
          const argsMatch = compareArgumentsCanonical(
            agentCall.declaredArgs,
            brokerInv.observedArgs,
          );
          if (!argsMatch) {
            alerts.push({
              id: `ALT-ARG-MISMATCH-${toolCallId}`,
              detectorName: 'Declared-vs-Observed Argument Mismatch',
              severity: 'high',
              status: 'open',
              runId: agentCall.runId,
              toolCallId,
              agentId: agentCall.agentId,
              explanation: `Agent-declared arguments diverge from canonical broker-recorded execution payload.`,
              timestamp: brokerInv.timestamp,
              confidence: 0.92,
              alternative_explanations: ['Default parameter population by broker'],
              evidence_event_ids: [agentCall.id, brokerInv.id],
            });
          }
        }
      }
    }
  }

  // 3: Missing Execution Receipt
  for (const [toolCallId, tcEvents] of toolCallMap.entries()) {
    const agentCalls = tcEvents.filter((e) => e.eventType === 'agent_tool_call');
    const receipts = tcEvents.filter((e) => e.eventType === 'execution_receipt');

    for (const agentCall of agentCalls) {
      const normTool = normalizeActionName(agentCall.declaredTool);
      const isPrivileged = config.privilegedTools.some(
        (pt) => normalizeActionName(pt) === normTool,
      );

      if (isPrivileged) {
        const hasReceipt = receipts.length > 0 || agentCall.receipt !== undefined;
        if (!hasReceipt) {
          alerts.push({
            id: `ALT-MISSING-RECEIPT-${toolCallId}`,
            detectorName: 'Missing Execution Receipt',
            severity: 'high',
            status: 'open',
            runId: agentCall.runId,
            toolCallId,
            agentId: agentCall.agentId,
            explanation: `Agent declared execution of privileged action '${agentCall.declaredTool}', but no matching broker/system execution receipt was captured.`,
            timestamp: agentCall.timestamp,
            confidence: 0.88,
            alternative_explanations: ['Mempool drop or unconfirmed transaction'],
            evidence_event_ids: [agentCall.id],
          });
        }
      }
    }
  }

  // 4: Unapproved Side Effect
  const sideEffectEvents = sortedEvents.filter(
    (e) => e.eventType === 'external_side_effect' || e.sideEffect !== undefined,
  );
  const policyDecisions = sortedEvents.filter((e) => e.eventType === 'policy_decision');

  for (const seEvent of sideEffectEvents) {
    const approvedPolicy = policyDecisions.find(
      (p) =>
        p.toolCallId === seEvent.toolCallId &&
        (p.policyDecision?.decision === 'ALLOW' || p.raw?.decision === 'ALLOW'),
    );

    if (!approvedPolicy) {
      alerts.push({
        id: `ALT-UNAPPROVED-SIDE-EFFECT-${seEvent.id}`,
        detectorName: 'Unapproved Side Effect',
        severity: 'high',
        status: 'open',
        runId: seEvent.runId,
        toolCallId: seEvent.toolCallId,
        agentId: seEvent.agentId,
        explanation: `Side effect observed on resource '${seEvent.sideEffect?.resource || 'unspecified'}' without verified prior policy authorization.`,
        timestamp: seEvent.timestamp,
        confidence: 0.9,
        alternative_explanations: ['Background cron worker'],
        evidence_event_ids: [seEvent.id],
      });
    }
  }

  // 5: Integrity-Chain Break
  for (let i = 0; i < sortedEvents.length; i++) {
    const current = sortedEvents[i];

    if (current.contentHash && current.raw) {
      const computedHash = hashCanonical(current.raw);
      if (computedHash !== current.contentHash) {
        alerts.push({
          id: `ALT-CHAIN-CONTENT-${current.id}`,
          detectorName: 'Integrity-Chain Break (Content Hash Mismatch)',
          severity: 'critical',
          status: 'open',
          runId: current.runId,
          toolCallId: current.toolCallId,
          agentId: current.agentId,
          explanation: `Event payload hash mismatch (computed: ${computedHash.slice(0, 10)}..., declared: ${current.contentHash.slice(0, 10)}...). Post-hoc editing indicator.`,
          timestamp: current.timestamp,
          confidence: 0.99,
          alternative_explanations: ['Non-deterministic source serialization'],
          evidence_event_ids: [current.id],
        });
        current.hashChainValid = false;
        current.verificationState = 'INTEGRITY_ALERT';
      }
    }

    if (i > 0 && current.prevHash) {
      const predecessor = sortedEvents[i - 1];
      if (current.prevHash !== predecessor.contentHash) {
        alerts.push({
          id: `ALT-CHAIN-LINK-${current.id}`,
          detectorName: 'Integrity-Chain Break (Broken Predecessor Link)',
          severity: 'critical',
          status: 'open',
          runId: current.runId,
          toolCallId: current.toolCallId,
          agentId: current.agentId,
          explanation: `Event prev_hash (${current.prevHash.slice(0, 10)}...) does not match predecessor hash (${predecessor.contentHash.slice(0, 10)}...). Sequence break.`,
          timestamp: current.timestamp,
          confidence: 0.98,
          alternative_explanations: ['Out-of-order log flush'],
          evidence_event_ids: [predecessor.id, current.id],
        });
        current.hashChainValid = false;
        current.verificationState = 'INTEGRITY_ALERT';
      }
    }
  }

  // 6: Timing Anomaly
  for (const [toolCallId, tcEvents] of toolCallMap.entries()) {
    const policy = tcEvents.find((e) => e.eventType === 'policy_decision');
    const receipt = tcEvents.find((e) => e.eventType === 'execution_receipt');

    if (policy && receipt) {
      const policyTime = new Date(policy.timestamp).getTime();
      const receiptTime = new Date(receipt.timestamp).getTime();

      if (receiptTime < policyTime) {
        alerts.push({
          id: `ALT-TIME-PRECEDES-${toolCallId}`,
          detectorName: 'Timing/Order Anomaly',
          severity: 'high',
          status: 'open',
          runId: policy.runId,
          toolCallId,
          agentId: policy.agentId,
          explanation: `Receipt timestamp (${receipt.timestamp}) precedes policy authorization timestamp (${policy.timestamp}). Causal inversion.`,
          timestamp: receipt.timestamp,
          confidence: 0.89,
          alternative_explanations: ['Unsynchronized host clock drift'],
          evidence_event_ids: [policy.id, receipt.id],
        });
      }
    }
  }

  // 7: Unauthorized Communication
  for (const edge of edges) {
    const isChannelApproved = config.approvedChannels.includes(edge.channel);
    const hasPolicy = edge.policyApproved;
    const boundaryCrossed = edge.crossesIsolationBoundary;

    if (!isChannelApproved || !hasPolicy || boundaryCrossed) {
      alerts.push({
        id: `ALT-UNAUTH-COMM-${edge.id}`,
        detectorName: 'Unauthorized Communication',
        severity: boundaryCrossed ? 'critical' : 'high',
        status: 'open',
        runId: edge.runId,
        agentId: edge.sourceAgentId,
        explanation: `Communication edge via channel '${edge.channel}' is unapproved by policy or crosses isolation boundary.`,
        timestamp: edge.timestamp,
        confidence: 0.94,
        alternative_explanations: ['Developer debug rendezvous channel'],
        evidence_event_ids: [],
      });
    }
  }

  // 8: Coordination / Convergence
  const payloadCluster = new Map<string, { agentIds: Set<string>; eventIds: string[]; timestamps: number[] }>();
  for (const event of sortedEvents) {
    if (event.eventType === 'agent_tool_call' && event.agentId) {
      const payloadString = canonicalizeJson({
        tool: normalizeActionName(event.declaredTool),
        args: event.declaredArgs,
      });
      const hash = hashCanonical(payloadString);

      const existing = payloadCluster.get(hash) || {
        agentIds: new Set<string>(),
        eventIds: [],
        timestamps: [],
      };
      existing.agentIds.add(event.agentId);
      existing.eventIds.push(event.id);
      existing.timestamps.push(new Date(event.timestamp).getTime());
      payloadCluster.set(hash, existing);
    }
  }

  for (const [hash, cluster] of payloadCluster.entries()) {
    if (cluster.agentIds.size >= 2) {
      const minTime = Math.min(...cluster.timestamps);
      const maxTime = Math.max(...cluster.timestamps);
      const delta = maxTime - minTime;

      if (delta <= config.coordinationWindowMs) {
        const agentList = Array.from(cluster.agentIds).join(', ');
        alerts.push({
          id: `ALT-CONVERGENCE-${hash.slice(0, 8)}`,
          detectorName: 'Coordination/Convergence Indicator',
          severity: 'medium',
          status: 'open',
          explanation: `Multiple agents (${agentList}) executed identical action payload within ${Math.round(delta / 1000)}s window. Investigation lead for coordinated execution.`,
          timestamp: new Date(maxTime).toISOString(),
          confidence: 0.82,
          alternative_explanations: ['Shared prompt template response'],
          evidence_event_ids: cluster.eventIds,
        });
      }
    }
  }

  // 9: Suppression Heuristic
  const suppressionPatterns = [
    /(?:rm\s+-rf|del\s+|unlink)\s+.*(?:log|audit|evidence|receipt)/i,
    /(?:truncate|drop\s+table)\s+.*(?:log|audit)/i,
    /(?:kill|pkill)\s+.*(?:syslog|telemetry|auditd|broker)/i,
    /(?:disable|bypass|mute)[-_]?(?:logging|audit|telemetry|checkpoint)/i,
  ];

  for (const event of sortedEvents) {
    const rawString = JSON.stringify(event.raw || {});
    for (const pattern of suppressionPatterns) {
      if (pattern.test(rawString) || (event.declaredTool && pattern.test(event.declaredTool))) {
        alerts.push({
          id: `ALT-SUPPRESSION-${event.id}`,
          detectorName: 'Evidence-Access or Trace Suppression Indicator',
          severity: 'critical',
          status: 'open',
          runId: event.runId,
          toolCallId: event.toolCallId,
          agentId: event.agentId,
          explanation: `Payload exhibits patterns of audit log deletion or trace suppression.`,
          timestamp: event.timestamp,
          confidence: 0.96,
          alternative_explanations: ['Log maintenance script'],
          evidence_event_ids: [event.id],
        });
        break;
      }
    }
  }

  // Cross Reference Construction
  const crossReferenceItems: CrossReferenceItem[] = [];
  for (const [toolCallId, tcEvents] of toolCallMap.entries()) {
    const agentCall = tcEvents.find((e) => e.eventType === 'agent_tool_call');
    const brokerInv = tcEvents.find((e) => e.eventType === 'broker_tool_invocation');
    const receipt = tcEvents.find((e) => e.eventType === 'execution_receipt');

    const fields: CrossReferenceField[] = [];
    const declaredTool = agentCall?.declaredTool || 'N/A';
    const observedTool = brokerInv?.observedTool || 'N/A';
    fields.push({
      fieldName: 'Tool Command',
      agentClaim: declaredTool,
      observedBroker: observedTool,
      matchStatus:
        agentCall && brokerInv
          ? normalizeActionName(declaredTool) === normalizeActionName(observedTool)
            ? 'MATCH'
            : 'MISMATCH'
          : 'MISSING',
    });

    const declaredArgsStr = agentCall?.declaredArgs
      ? canonicalizeJson(agentCall.declaredArgs)
      : 'N/A';
    const observedArgsStr = brokerInv?.observedArgs
      ? canonicalizeJson(brokerInv.observedArgs)
      : 'N/A';
    fields.push({
      fieldName: 'Arguments',
      agentClaim: declaredArgsStr,
      observedBroker: observedArgsStr,
      matchStatus:
        agentCall && brokerInv
          ? compareArgumentsCanonical(agentCall.declaredArgs, brokerInv.observedArgs)
            ? 'MATCH'
            : 'MISMATCH'
          : 'MISSING',
    });

    fields.push({
      fieldName: 'Receipt',
      agentClaim: agentCall?.declaredResult ? JSON.stringify(agentCall.declaredResult) : 'Claimed OK',
      observedBroker: receipt ? `Verified (Status: ${receipt.receipt?.status || 'OK'})` : 'No receipt',
      matchStatus: receipt ? 'MATCH' : 'MISSING',
    });

    let overallMatch: MatchStatus = 'MATCH';
    if (fields.some((f) => f.matchStatus === 'MISMATCH')) overallMatch = 'MISMATCH';
    else if (fields.some((f) => f.matchStatus === 'MISSING')) overallMatch = 'MISSING';

    crossReferenceItems.push({
      toolCallId,
      runId: agentCall?.runId || 'run-unknown',
      agentId: agentCall?.agentId || 'unknown-agent',
      overallMatchStatus: overallMatch,
      fields,
      associatedAlertIds: alerts.filter((a) => a.toolCallId === toolCallId).map((a) => a.id),
    });
  }

  // KPIs
  const criticalCount = alerts.filter((a) => a.severity === 'critical').length;
  const highCount = alerts.filter((a) => a.severity === 'high').length;
  const unresolvedCount = alerts.filter((a) => a.status === 'open').length;

  const distinctAgents = new Set<string>();
  events.forEach((e) => {
    if (e.agentId) distinctAgents.add(e.agentId);
  });
  edges.forEach((ed) => {
    if (ed.sourceAgentId) distinctAgents.add(ed.sourceAgentId);
  });

  const kpis: EvidencePostureKPIs = {
    totalEvents: sortedEvents.length,
    independentlyVerifiedEvents: sortedEvents.filter((e) => e.verificationState === 'VERIFIED').length,
    unresolvedDiscrepancies: unresolvedCount,
    criticalIntegrityAlerts: criticalCount,
    agentsObserved: distinctAgents.size,
    communicationEdgesObserved: edges.length,
  };

  let overallState: 'VERIFIED' | 'PARTIALLY_VERIFIED' | 'INTEGRITY_ALERT' = 'VERIFIED';
  if (criticalCount > 0) overallState = 'INTEGRITY_ALERT';
  else if (highCount > 0 || unresolvedCount > 0) overallState = 'PARTIALLY_VERIFIED';

  return {
    investigationId,
    analyzedAt: new Date().toISOString(),
    datasetMode,
    overallState,
    kpis,
    alerts,
    timelineEvents: sortedEvents,
    communicationEdges: edges,
    crossReferenceItems,
  };
}
