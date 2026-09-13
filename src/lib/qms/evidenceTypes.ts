/**
 * QMS Backend Evidence Types & Tool Shed Contracts
 *
 * Types for ingesting agent transcripts, execution broker receipts,
 * policy decisions, and correlation anomalies in the backend runtime.
 *
 * @module lib/qms/evidenceTypes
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
export type MatchStatus = 'MATCH' | 'MISMATCH' | 'MISSING' | 'NOT APPLICABLE' | 'UNVERIFIED';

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

export interface PolicyDecisionRecord {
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
  narrative?: string;
  declaredTool?: string;
  declaredArgs?: Record<string, unknown>;
  declaredResult?: unknown;
  observedTool?: string;
  observedArgs?: Record<string, unknown>;
  receipt?: ExecutionReceipt;
  policyDecision?: PolicyDecisionRecord;
  sideEffect?: {
    resource: string;
    action: string;
    delta?: unknown;
    verified: boolean;
  };
}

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
  confidence: number;
  alternative_explanations: string[];
  evidence_event_ids: string[];
  metadata?: Record<string, unknown>;
}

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

export interface EvidencePostureKPIs {
  totalEvents: number;
  independentlyVerifiedEvents: number;
  unresolvedDiscrepancies: number;
  criticalIntegrityAlerts: number;
  agentsObserved: number;
  communicationEdgesObserved: number;
}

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

export interface ImportedEvidenceBundle {
  version: string;
  caseId?: string;
  description?: string;
  exportedAt?: string;
  events: EvidenceEvent[];
  edges?: CommunicationEdge[];
}
