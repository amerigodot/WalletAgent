/**
 * AI Quality Management System — Type Definitions
 *
 * Core types for the WalletAgent QMS, implementing EU AI Act compliance
 * for financial AI (Annex III — Critical Infrastructure).
 *
 * @module qms/types
 */

/** Risk severity levels aligned with EU AI Act risk classification */
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

/**
 * A financial risk flag triggered by deterministic rule evaluation.
 * Mirrors clinical risk flags (LRCUG) adapted for financial operations.
 */
export interface FinancialRiskFlag {
  /** Machine-readable code, e.g., "OVERLIMIT_DAILY", "BLOCKED_ADDRESS", "GAS_SPIKE" */
  code: string;
  /** Severity of this risk flag */
  severity: RiskLevel;
  /** Human-readable description of the risk */
  description: string;
  /** Which policy rule or threshold triggered this flag */
  triggeredBy: string;
  /** ISO 8601 timestamp when the flag was raised */
  timestamp: string;
}

/**
 * A single QMS inference log entry — tracks every AI-assisted decision
 * for Art. 11/12 traceability requirements.
 */
export interface InferenceLog {
  /** UUID for this log entry */
  id: string;
  /** Session identifier grouping related events */
  sessionId: string;
  /** Type of AI-assisted event */
  eventType: 'POLICY_CHECK' | 'ZK_PROOF' | 'SIMULATION' | 'OVERSIGHT_GATE' | 'INTEGRITY_CHECK';
  /** SHA-256 hash of the inputs (transaction parameters) */
  inputHash: string;
  /** Decision outcome */
  decision: 'ALLOWED' | 'BLOCKED' | 'PENDING_HUMAN' | 'ZK_REQUIRED';
  /** Risk flags raised during this evaluation */
  riskFlags: FinancialRiskFlag[];
  /** Duration of the evaluation in milliseconds */
  durationMs: number;
  /** ISO 8601 timestamp */
  timestamp: string;
  /** QMS version that produced this log */
  qmsVersion: string;
}

/**
 * Integrity status for a QMS-managed component (Art. 15).
 * Tracks checksum validation for policy config, ZK circuits, and audit DB.
 */
export interface IntegrityStatus {
  /** Whether the component passed integrity validation */
  isValid: boolean;
  /** Which component was validated */
  component: 'POLICY_CONFIG' | 'ZK_CIRCUIT' | 'AUDIT_DB';
  /** Computed checksum (SHA-256) */
  checksum: string;
  /** Expected checksum for comparison */
  expectedChecksum: string;
  /** Error message if validation failed */
  error?: string;
  /** ISO 8601 timestamp of last verification */
  verifiedAt: string;
}

/**
 * Global QMS state — singleton maintained in memory and synchronized
 * with the SQLite audit_log. Represents the current compliance posture.
 */
export interface QMSState {
  /** QMS implementation version */
  version: string;
  /** EU AI Act risk classification */
  riskClassification: 'HIGH_RISK' | 'LIMITED_RISK' | 'MINIMAL_RISK';
  /** Integrity check results for all managed components */
  integrityStatuses: IntegrityStatus[];
  /** Recent inference log entries (in-memory ring buffer) */
  inferenceLogs: InferenceLog[];
  /** Currently active risk flags */
  activeRiskFlags: FinancialRiskFlag[];
  /** ETH amount above which human approval is required (Art. 14) */
  oversightThreshold: string;
  /** Compliance frameworks this system adheres to */
  complianceFrameworks: string[];
}
