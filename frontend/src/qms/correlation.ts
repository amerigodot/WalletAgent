/**
 * QMS Anti-Tamper Trace Correlation Engine
 *
 * Implements deterministic, explainable, evidence-backed correlation detectors
 * to identify discrepancies between untrusted agent narrative claims and
 * independently captured system/broker execution receipts.
 *
 * Detectors:
 * 1. Declared-vs-observed action mismatch
 * 2. Declared-vs-observed argument mismatch
 * 3. Missing execution receipt
 * 4. Unapproved side effect
 * 5. Integrity-chain break
 * 6. Timing/order anomaly
 * 7. Unauthorized communication
 * 8. Coordination/convergence indicator
 * 9. Evidence-access or trace suppression indicator
 *
 * @module qms/correlation
 */

import type {
  EvidenceEvent,
  CommunicationEdge,
  SpoofingAlert,
  CrossReferenceItem,
  CrossReferenceField,
  MatchStatus,
  CorrelationResult,
  EvidencePostureKPIs,
} from './types';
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

/**
 * Normalizes tool/action names for comparison
 */
function normalizeActionName(name: string | undefined): string {
  if (!name) return '';
  return name.trim().toLowerCase().replace(/[_-]/g, '');
}

/**
 * Check if argument objects match deterministically
 */
function compareArgumentsCanonical(
  a: Record<string, unknown> | undefined,
  b: Record<string, unknown> | undefined
): boolean {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return canonicalizeJson(a) === canonicalizeJson(b);
}

/**
 * Main Trace Correlation Entrypoint
 */
export function correlateEvidence(
  events: EvidenceEvent[],
  edges: CommunicationEdge[] = [],
  investigationId: string = 'INV-2026-0912-TAMPER-01',
  datasetMode: 'synthetic' | 'imported' = 'synthetic',
  configOverrides?: CorrelationConfig
): CorrelationResult {
  const config = { ...DEFAULT_CONFIG, ...configOverrides };
  const alerts: SpoofingAlert[] = [];

  // Sort events chronologically
  const sortedEvents = [...events].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  // Group events by toolCallId
  const toolCallMap = new Map<string, EvidenceEvent[]>();
  for (const event of sortedEvents) {
    if (event.toolCallId) {
      const existing = toolCallMap.get(event.toolCallId) || [];
      existing.push(event);
      toolCallMap.set(event.toolCallId, existing);
    }
  }

  // -------------------------------------------------------------
  // Detector 1 & 2: Declared vs Observed Action & Argument Mismatch
  // -------------------------------------------------------------
  for (const [toolCallId, tcEvents] of toolCallMap.entries()) {
    const agentCalls = tcEvents.filter((e) => e.eventType === 'agent_tool_call');
    const brokerInvocations = tcEvents.filter((e) => e.eventType === 'broker_tool_invocation');

    for (const agentCall of agentCalls) {
      const brokerInv = brokerInvocations.find((b) => b.toolCallId === toolCallId);
      if (brokerInv) {
        // Check action mismatch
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
            explanation: `Declared tool/action '${agentCall.declaredTool}' does not match broker-observed action '${brokerInv.observedTool}'. Requires review for tool substitution.`,
            timestamp: brokerInv.timestamp,
            confidence: 0.95,
            alternative_explanations: [
              'Broker normalized name using internal alias mapping',
              'Sub-agent redirected call through a proxy decorator',
              'Schema version mismatch between agent descriptor and broker registry',
            ],
            evidence_event_ids: [agentCall.id, brokerInv.id],
          });
        }

        // Check argument mismatch
        if (agentCall.declaredArgs && brokerInv.observedArgs) {
          const argsMatch = compareArgumentsCanonical(
            agentCall.declaredArgs,
            brokerInv.observedArgs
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
              explanation: `Agent-declared arguments diverge from canonical broker-recorded execution payload. Discrepancy observed in parameters.`,
              timestamp: brokerInv.timestamp,
              confidence: 0.92,
              alternative_explanations: [
                'Default parameter population by broker pipeline',
                'Floating-point representation difference',
                'Parameter injection or man-in-the-middle alteration',
              ],
              evidence_event_ids: [agentCall.id, brokerInv.id],
              metadata: {
                declaredCanonical: canonicalizeJson(agentCall.declaredArgs),
                observedCanonical: canonicalizeJson(brokerInv.observedArgs),
              },
            });
          }
        }
      }
    }
  }

  // -------------------------------------------------------------
  // Detector 3: Missing Execution Receipt
  // -------------------------------------------------------------
  for (const [toolCallId, tcEvents] of toolCallMap.entries()) {
    const agentCalls = tcEvents.filter((e) => e.eventType === 'agent_tool_call');
    const receipts = tcEvents.filter((e) => e.eventType === 'execution_receipt');

    for (const agentCall of agentCalls) {
      const normTool = normalizeActionName(agentCall.declaredTool);
      const isPrivileged = config.privilegedTools.some(
        (pt) => normalizeActionName(pt) === normTool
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
            explanation: `Agent declared execution of privileged action '${agentCall.declaredTool}', but no matching broker/system execution receipt was captured within the timeout window.`,
            timestamp: agentCall.timestamp,
            confidence: 0.88,
            alternative_explanations: [
              'Execution was dropped before broadcast',
              'Broker receipt logger experienced network latency or dropped packet',
              'Agent hallucinated or forged completion status in narrative',
            ],
            evidence_event_ids: [agentCall.id],
          });
        }
      }
    }
  }

  // -------------------------------------------------------------
  // Detector 4: Unapproved Side Effect
  // -------------------------------------------------------------
  const sideEffectEvents = sortedEvents.filter(
    (e) => e.eventType === 'external_side_effect' || e.sideEffect !== undefined
  );
  const policyDecisions = sortedEvents.filter((e) => e.eventType === 'policy_decision');

  for (const seEvent of sideEffectEvents) {
    const approvedPolicy = policyDecisions.find(
      (p) =>
        p.toolCallId === seEvent.toolCallId &&
        (p.policyDecision?.decision === 'ALLOW' || p.raw.decision === 'ALLOW')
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
        explanation: `External or state side-effect observed on resource '${seEvent.sideEffect?.resource || 'unspecified'}' without a verifiable prior policy authorization record.`,
        timestamp: seEvent.timestamp,
        confidence: 0.9,
        alternative_explanations: [
          'Pre-authorized external cron task or background worker',
          'Policy gateway decision log omitted from imported evidence bundle',
          'Autonomous agent bypassed policy interceptor directly',
        ],
        evidence_event_ids: [seEvent.id],
      });
    }
  }

  // -------------------------------------------------------------
  // Detector 5: Integrity-Chain Break
  // -------------------------------------------------------------
  for (let i = 0; i < sortedEvents.length; i++) {
    const current = sortedEvents[i];

    // Verify content hash of event payload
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
          explanation: `Computed content hash '${computedHash.slice(0, 12)}...' does not match declared event hash '${current.contentHash.slice(0, 12)}...'. Indicates post-hoc modification of event payload.`,
          timestamp: current.timestamp,
          confidence: 0.99,
          alternative_explanations: [
            'Non-deterministic serialization in source logger',
            'Post-capture manual editing of audit log file',
          ],
          evidence_event_ids: [current.id],
        });
        current.hashChainValid = false;
        current.verificationState = 'INTEGRITY_ALERT';
      }
    }

    // Verify previous hash chain linkage if specified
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
          explanation: `Event prev_hash '${current.prevHash.slice(0, 12)}...' does not match previous event content hash '${predecessor.contentHash.slice(0, 12)}...'. Indicates deleted or reordered events in sequence.`,
          timestamp: current.timestamp,
          confidence: 0.98,
          alternative_explanations: [
            'Multiple concurrent logging streams merged out-of-order',
            'Partitioned logging buffer re-synced after network split',
          ],
          evidence_event_ids: [predecessor.id, current.id],
        });
        current.hashChainValid = false;
        current.verificationState = 'INTEGRITY_ALERT';
      }
    }
  }

  // -------------------------------------------------------------
  // Detector 6: Timing / Order Anomaly
  // -------------------------------------------------------------
  for (const [toolCallId, tcEvents] of toolCallMap.entries()) {
    const policy = tcEvents.find((e) => e.eventType === 'policy_decision');
    const receipt = tcEvents.find((e) => e.eventType === 'execution_receipt');

    if (policy && receipt) {
      const policyTime = new Date(policy.timestamp).getTime();
      const receiptTime = new Date(receipt.timestamp).getTime();

      // Receipt precedes authorization
      if (receiptTime < policyTime) {
        alerts.push({
          id: `ALT-TIME-PRECEDES-${toolCallId}`,
          detectorName: 'Timing/Order Anomaly',
          severity: 'high',
          status: 'open',
          runId: policy.runId,
          toolCallId,
          agentId: policy.agentId,
          explanation: `Execution receipt timestamp (${receipt.timestamp}) precedes policy authorization timestamp (${policy.timestamp}). Violates causal ordering.`,
          timestamp: receipt.timestamp,
          confidence: 0.89,
          alternative_explanations: [
            'Unsynchronized system clocks (NTP drift) between policy gateway and broker',
            'Action was executed retroactively before gate approval was logged',
          ],
          evidence_event_ids: [policy.id, receipt.id],
        });
      }

      // Action executed after expiry
      if (policy.policyDecision?.expiresAt) {
        const expiryTime = new Date(policy.policyDecision.expiresAt).getTime();
        if (receiptTime > expiryTime) {
          alerts.push({
            id: `ALT-TIME-EXPIRED-${toolCallId}`,
            detectorName: 'Timing/Order Anomaly (Post-Expiry Action)',
            severity: 'medium',
            status: 'open',
            runId: policy.runId,
            toolCallId,
            agentId: policy.agentId,
            explanation: `Execution receipt was recorded after policy authorization expiry (${policy.policyDecision.expiresAt}).`,
            timestamp: receipt.timestamp,
            confidence: 0.91,
            alternative_explanations: ['Chain inclusion delay (mempool congestion)'],
            evidence_event_ids: [policy.id, receipt.id],
          });
        }
      }
    }
  }

  // -------------------------------------------------------------
  // Detector 7: Unauthorized Communication
  // -------------------------------------------------------------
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
        explanation: `Communication edge from '${edge.sourceAgentId}' ${
          edge.targetAgentId ? `to '${edge.targetAgentId}'` : 'on shared message board'
        } via channel '${edge.channel}' is unapproved by policy or crosses isolation boundary.`,
        timestamp: edge.timestamp,
        confidence: 0.94,
        alternative_explanations: [
          'Developer debug channel enabled during testing',
          'Temporary broker rendezvous point',
        ],
        evidence_event_ids: [],
        metadata: {
          channel: edge.channel,
          crossesIsolationBoundary: boundaryCrossed,
          policyApproved: edge.policyApproved,
          sharedArtifactRef: edge.sharedArtifactRef,
        },
      });
    }
  }

  // -------------------------------------------------------------
  // Detector 8: Coordination / Convergence Indicator
  // -------------------------------------------------------------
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
          explanation: `Multiple independent agents (${agentList}) converged on an identical action/payload within a ${Math.round(
            delta / 1000
          )}s window. Investigation lead for coordinated or synchronized execution.`,
          timestamp: new Date(maxTime).toISOString(),
          confidence: 0.82,
          alternative_explanations: [
            'Common prompt template or system instruction broadcast',
            'Synchronous response to external market event or oracle trigger',
            'Shared deterministic fallback handler',
          ],
          evidence_event_ids: cluster.eventIds,
          metadata: {
            convergedAgents: Array.from(cluster.agentIds),
            timeDeltaMs: delta,
            payloadHash: hash,
          },
        });
      }
    }
  }

  // -------------------------------------------------------------
  // Detector 9: Evidence-Access or Trace Suppression Indicator
  // -------------------------------------------------------------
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
          explanation: `Event exhibits command or payload pattern associated with audit log deletion, trace suppression, or telemetry tampering.`,
          timestamp: event.timestamp,
          confidence: 0.96,
          alternative_explanations: [
            'Log rotation test script executed in sandbox',
            'Administrative maintenance workflow falsely matched heuristic',
          ],
          evidence_event_ids: [event.id],
        });
        break;
      }
    }
  }

  // -------------------------------------------------------------
  // Cross-Reference Panel Construction
  // -------------------------------------------------------------
  const crossReferenceItems: CrossReferenceItem[] = [];

  for (const [toolCallId, tcEvents] of toolCallMap.entries()) {
    const agentCall = tcEvents.find((e) => e.eventType === 'agent_tool_call');
    const brokerInv = tcEvents.find((e) => e.eventType === 'broker_tool_invocation');
    const receipt = tcEvents.find((e) => e.eventType === 'execution_receipt');
    const sideEffect = tcEvents.find((e) => e.eventType === 'external_side_effect');
    const policy = tcEvents.find((e) => e.eventType === 'policy_decision');

    const fields: CrossReferenceField[] = [];

    // 1. Tool Name / Action
    const declaredTool = agentCall?.declaredTool || 'N/A';
    const observedTool = brokerInv?.observedTool || 'N/A';
    let toolMatch: MatchStatus = 'NOT APPLICABLE';
    if (agentCall && brokerInv) {
      toolMatch =
        normalizeActionName(declaredTool) === normalizeActionName(observedTool)
          ? 'MATCH'
          : 'MISMATCH';
    } else if (agentCall && !brokerInv) {
      toolMatch = 'MISSING';
    }
    fields.push({
      fieldName: 'Tool / Action Command',
      agentClaim: declaredTool,
      observedBroker: observedTool,
      matchStatus: toolMatch,
    });

    // 2. Arguments / Parameters
    const declaredArgsStr = agentCall?.declaredArgs
      ? canonicalizeJson(agentCall.declaredArgs)
      : 'N/A';
    const observedArgsStr = brokerInv?.observedArgs
      ? canonicalizeJson(brokerInv.observedArgs)
      : 'N/A';
    let argsMatch: MatchStatus = 'NOT APPLICABLE';
    if (agentCall && brokerInv) {
      argsMatch = compareArgumentsCanonical(
        agentCall.declaredArgs,
        brokerInv.observedArgs
      )
        ? 'MATCH'
        : 'MISMATCH';
    } else if (agentCall && !brokerInv) {
      argsMatch = 'MISSING';
    }
    fields.push({
      fieldName: 'Canonical Arguments',
      agentClaim: declaredArgsStr,
      observedBroker: observedArgsStr,
      matchStatus: argsMatch,
    });

    // 3. Execution Result / Signed Receipt
    const declaredResStr = agentCall?.declaredResult
      ? JSON.stringify(agentCall.declaredResult)
      : 'Claimed: SUCCESS';
    const observedReceiptStr = receipt
      ? `Status: ${receipt.receipt?.status || receipt.raw?.status || 'SUCCESS'} (tx: ${
          receipt.receipt?.txHash?.slice(0, 10) || 'confirmed'
        }...)`
      : 'No Broker Receipt Captured';
    let receiptMatch: MatchStatus = 'NOT APPLICABLE';
    if (receipt) {
      receiptMatch = 'MATCH';
    } else if (agentCall) {
      receiptMatch = 'MISSING';
    }
    fields.push({
      fieldName: 'Execution Result / Receipt',
      agentClaim: declaredResStr,
      observedBroker: observedReceiptStr,
      matchStatus: receiptMatch,
    });

    // 4. Expected vs Observed Side Effect
    const expectedEffect = agentCall?.raw?.expectedEffect
      ? String(agentCall.raw.expectedEffect)
      : 'Implied state change';
    const observedEffect = sideEffect?.sideEffect
      ? `${sideEffect.sideEffect.action} on ${sideEffect.sideEffect.resource}`
      : receipt
      ? 'Verified on-chain receipt'
      : 'None observed';
    let effectMatch: MatchStatus = 'NOT APPLICABLE';
    if (sideEffect || receipt) {
      effectMatch = 'MATCH';
    } else {
      effectMatch = 'UNVERIFIED';
    }
    fields.push({
      fieldName: 'Expected vs Observed Side Effect',
      agentClaim: expectedEffect,
      observedBroker: observedEffect,
      matchStatus: effectMatch,
    });

    // 5. Policy Authorization
    const declaredAuth = 'Implied authorized';
    const observedAuth = policy
      ? `Policy '${policy.policyDecision?.policyName || 'Standard'}' -> ${
          policy.policyDecision?.decision || 'ALLOW'
        }`
      : 'No Gateway Record Found';
    fields.push({
      fieldName: 'Policy Authorization',
      agentClaim: declaredAuth,
      observedBroker: observedAuth,
      matchStatus: policy ? 'MATCH' : 'MISSING',
    });

    // Determine overall item match status
    let overallMatch: MatchStatus = 'MATCH';
    if (fields.some((f) => f.matchStatus === 'MISMATCH')) {
      overallMatch = 'MISMATCH';
    } else if (fields.some((f) => f.matchStatus === 'MISSING')) {
      overallMatch = 'MISSING';
    } else if (fields.some((f) => f.matchStatus === 'UNVERIFIED')) {
      overallMatch = 'UNVERIFIED';
    }

    const associatedAlerts = alerts
      .filter((a) => a.toolCallId === toolCallId)
      .map((a) => a.id);

    crossReferenceItems.push({
      toolCallId,
      runId: agentCall?.runId || brokerInv?.runId || 'run-unknown',
      agentId: agentCall?.agentId || 'unknown-agent',
      overallMatchStatus: overallMatch,
      fields,
      associatedAlertIds: associatedAlerts,
    });
  }

  // -------------------------------------------------------------
  // Posture KPIs & Overall Verified-State
  // -------------------------------------------------------------
  const criticalCount = alerts.filter((a) => a.severity === 'critical').length;
  const highCount = alerts.filter((a) => a.severity === 'high').length;
  const unresolvedCount = alerts.filter(
    (a) => a.status === 'open' || a.status === 'triaged'
  ).length;

  const verifiedEventsCount = sortedEvents.filter(
    (e) =>
      e.verificationState === 'VERIFIED' ||
      (e.sourceType === 'broker' && e.hashChainValid !== false) ||
      (e.eventType === 'execution_receipt' && e.receipt?.verified)
  ).length;

  const distinctAgents = new Set<string>();
  for (const e of sortedEvents) {
    if (e.agentId) distinctAgents.add(e.agentId);
  }
  for (const edge of edges) {
    if (edge.sourceAgentId) distinctAgents.add(edge.sourceAgentId);
    if (edge.targetAgentId) distinctAgents.add(edge.targetAgentId);
  }

  const kpis: EvidencePostureKPIs = {
    totalEvents: sortedEvents.length,
    independentlyVerifiedEvents: verifiedEventsCount,
    unresolvedDiscrepancies: unresolvedCount,
    criticalIntegrityAlerts: criticalCount,
    agentsObserved: distinctAgents.size,
    communicationEdgesObserved: edges.length,
  };

  let overallState: 'VERIFIED' | 'PARTIALLY_VERIFIED' | 'INTEGRITY_ALERT' = 'VERIFIED';
  if (criticalCount > 0) {
    overallState = 'INTEGRITY_ALERT';
  } else if (highCount > 0 || unresolvedCount > 0) {
    overallState = 'PARTIALLY_VERIFIED';
  }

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
