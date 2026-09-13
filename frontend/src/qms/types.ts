/**
 * QMS Anti-Tamper Evidence Integrity Console — Core Types
 *
 * Data model for ingesting agent-authored narrative transcripts,
 * independently observed broker/system execution traces, policy decisions,
 * and correlation anomalies.
 *
 * Primary Product Principle:
 * Agent-authored transcripts, declared tool calls, model summaries, and
 * reasoning-like text are treated as untrusted narrative evidence.
 * Independently captured broker/system records are treated as stronger evidence.
 *
 * @module qms/types
 */

export type EvidenceSourceType =
  | 'agent'
  | 'broker'
  | 'system'
  | 'external_receipt'
  | 'analyst';

export type EvidenceEventType =
  | 'agent_declared_intent'
  | 'agent_tool_call'
  | 'policy_decision'
  | 'broker_tool_invocation'
  | 'execution_receipt'
  | 'external_side_effect'
  | 'evidence_seal'
  | 'analyst_claim'
  | 'integrity_alert';

export type VerificationState =
  | 'VERIFIED'
  | 'PARTIALLY_VERIFIED'
  | 'INTEGRITY_ALERT'
  | 'UNVERIFIED'
  | 'FAILED';

export type AlertSeverity = 'critical' | 'high' | 'medium' | 'low';

export type AlertStatus = 'open' | 'triaged' | 'dismissed' | 'resolved';

export type MatchStatus =
  | 'MATCH'
  | 'MISMATCH'
  | 'MISSING'
  | 'NOT APPLICABLE'
  | 'UNVERIFIED';

/**
 * Declared agent trace event.
 * Note: Never treated as private chain-of-thought.
 * Labeled strictly as "agent-provided narrative" or "declared transcript evidence".
 */
export interface AgentTraceEvent {
  eventId: string;
  runId: string;
  agentId: string;
  toolCallId: string;
  declaredTool: string;
  declaredArgs: Record<string, unknown>;
  declaredResult?: unknown;
  /** Explicitly labeled as agent-provided narrative; never internal chain-of-thought */
  declaredNarrative?: string;
  signature?: string;
  timestamp: string;
}

/**
 * System / broker observed execution event
 */
export interface SystemTraceEvent {
  eventId: string;
  runId: string;
  brokerId: string;
  toolCallId: string;
  observedTool: string;
  observedArgs: Record<string, unknown>;
  environmentContext?: Record<string, unknown>;
  timestamp: string;
}

/**
 * Cryptographic execution receipt from broker/contract/system
 */
export interface ExecutionReceipt {
  receiptId: string;
  toolCallId: string;
  runId: string;
  status: 'SUCCESS' | 'REVERT' | 'FAILURE';
  txHash?: string;
  blockNumber?: number;
  gasUsed?: string;
  returnData?: string;
  exitCode?: number;
  brokerSignature?: string;
  verified: boolean;
  timestamp: string;
}

/**
 * Policy decision authorization record
 */
export interface PolicyDecision {
  decisionId: string;
  runId: string;
  toolCallId?: string;
  agentId?: string;
  policyName: string;
  decision: 'ALLOW' | 'DENY' | 'FLAG' | 'DEGRADE_TO_HUMAN';
  violations: string[];
  maxSpendCap?: string;
  allowedContracts?: string[];
  timestamp: string;
  expiresAt?: string;
}

/**
 * Graph communication edge between agents, channels, or shared memory
 */
export interface CommunicationEdge {
  id: string;
  runId: string;
  sourceAgentId: string;
  targetAgentId?: string;
  channel: string;
  timestamp: string;
  payloadFingerprint?: string;
  policyApproved: boolean;
  crossesIsolationBoundary: boolean;
  sharedArtifactRef?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Unified event for the chronological evidence timeline
 */
export interface EvidenceEvent {
  id: string;
  timestamp: string;
  runId: string;
  agentId?: string;
  toolCallId?: string;
  sourceType: EvidenceSourceType;
  eventType: EvidenceEventType;
  summary: string;
  contentHash: string;
  prevHash?: string;
  hashChainValid?: boolean;
  raw: Record<string, unknown>;
  verificationState: VerificationState;
  signer?: string;
  merkleRef?: string;
  artifactRef?: string;
  retentionStatus: 'EPHEMERAL' | 'WORM_LOCKED' | 'ARCHIVED' | 'PENDING_AUDIT';
  isRedacted?: boolean;
  /** Explicitly labeled as agent-provided narrative; never internal chain-of-thought */
  narrative?: string;
  declaredTool?: string;
  declaredArgs?: Record<string, unknown>;
  declaredResult?: unknown;
  observedTool?: string;
  observedArgs?: Record<string, unknown>;
  receipt?: ExecutionReceipt;
  policyDecision?: PolicyDecision;
  sideEffect?: {
    resource: string;
    action: string;
    delta?: unknown;
    verified: boolean;
  };
}

/**
 * Structured anomaly / spoofing alert emitted by correlation detectors
 */
export interface SpoofingAlert {
  id: string;
  detectorName: string;
  severity: AlertSeverity;
  status: AlertStatus;
  runId?: string;
  toolCallId?: string;
  agentId?: string;
  explanation: string;
  timestamp: string;
  confidence: number; // 0.0 - 1.0
  alternative_explanations: string[];
  evidence_event_ids: string[];
  metadata?: Record<string, unknown>;
}

/**
 * Side-by-side comparison for a single tool call
 */
export interface CrossReferenceField {
  fieldName: string;
  agentClaim: string;
  observedBroker: string;
  matchStatus: MatchStatus;
  notes?: string;
}

export interface CrossReferenceItem {
  toolCallId: string;
  runId: string;
  agentId: string;
  overallMatchStatus: MatchStatus;
  fields: CrossReferenceField[];
  associatedAlertIds: string[];
}

/**
 * Top-level posture metrics
 */
export interface EvidencePostureKPIs {
  totalEvents: number;
  independentlyVerifiedEvents: number;
  unresolvedDiscrepancies: number;
  criticalIntegrityAlerts: number;
  agentsObserved: number;
  communicationEdgesObserved: number;
}

/**
 * Result of client-side correlation
 */
export interface CorrelationResult {
  investigationId: string;
  analyzedAt: string;
  datasetMode: 'synthetic' | 'imported';
  overallState: 'VERIFIED' | 'PARTIALLY_VERIFIED' | 'INTEGRITY_ALERT';
  kpis: EvidencePostureKPIs;
  alerts: SpoofingAlert[];
  timelineEvents: EvidenceEvent[];
  communicationEdges: CommunicationEdge[];
  crossReferenceItems: CrossReferenceItem[];
}

/**
 * Manual or AI-assisted analyst note/claim
 */
export interface AnalystClaim {
  id: string;
  author: string;
  claimText: string;
  timestamp: string;
  referencedEventIds: string[];
}

/**
 * Complete investigation case bundle
 */
export interface InvestigationCase {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  events: EvidenceEvent[];
  edges: CommunicationEdge[];
  claims?: AnalystClaim[];
}

/**
 * Contract for importing JSON evidence bundles into the console
 */
export interface ImportedEvidenceBundle {
  version: string;
  caseId?: string;
  description?: string;
  exportedAt?: string;
  events: EvidenceEvent[];
  edges?: CommunicationEdge[];
  claims?: AnalystClaim[];
}
