/**
 * QMS Tools for the WalletAgent Shed
 *
 * Implements machine-callable tools for evidence integrity correlation,
 * audit log hash-chain verification, and risk assessment.
 *
 * @module tools/qmsTool
 */

import { AgentTool } from './types';
import { correlateEvidenceBackend } from '../lib/qms/correlation';
import { sha256 } from '../lib/qms/hash';
import { EvidenceEvent, CommunicationEdge, CorrelationResult } from '../lib/qms/evidenceTypes';
import { db } from '../lib/db';

/**
 * 1. QMS Trace Correlation Tool
 */
export const qmsCorrelateTool: AgentTool<
  { events: EvidenceEvent[]; edges?: CommunicationEdge[]; investigationId?: string },
  CorrelationResult
> = {
  name: 'qms_correlate',
  description:
    'Correlates agent-authored narrative transcripts and declared tool calls against independently captured broker execution traces. Evaluates 9 deterministic integrity detectors to identify command spoofing, parameter divergence, missing execution receipts, broken hash chains, and covert channels.',
  category: 'qms',
  parameters: {
    type: 'object',
    properties: {
      investigationId: {
        type: 'string',
        description: 'Unique case identifier for this correlation session (e.g. INV-2026-001)',
      },
      events: {
        type: 'array',
        description: 'List of chronological evidence events (declared tool calls, broker invocations, receipts)',
        items: { type: 'object' },
      },
      edges: {
        type: 'array',
        description: 'Optional inter-agent or channel communication edges to evaluate for authorization',
        items: { type: 'object' },
      },
    },
    required: ['events'],
  },
  handler: async (params) => {
    const investigationId = params.investigationId || `INV-TOOL-${Date.now()}`;
    const edges = params.edges || [];
    return correlateEvidenceBackend(params.events, edges, investigationId, 'imported');
  },
};

/**
 * 2. QMS Audit Log Cryptographic Verification Tool
 */
export interface AuditLogVerificationResult {
  totalChecked: number;
  hashChainValid: boolean;
  brokenLinkIndex?: number;
  brokenRowId?: number;
  computedHashes: { id: number; event_type: string; status: string; hash: string }[];
  summary: string;
}

export const qmsVerifyAuditLogTool: AgentTool<
  { limit?: number },
  AuditLogVerificationResult
> = {
  name: 'qms_verify_audit_log',
  description:
    'Verifies cryptographic hash-chain integrity of the local SQLite audit log database. Detects post-hoc record tampering, severed predecessor links, or deleted intermediate actions.',
  category: 'qms',
  parameters: {
    type: 'object',
    properties: {
      limit: {
        type: 'number',
        description: 'Maximum number of recent audit records to verify (default: 100)',
      },
    },
  },
  handler: async (params) => {
    const limit = params.limit || 100;
    const rawLogs = db.getLogs(limit);

    if (rawLogs.length === 0) {
      return {
        totalChecked: 0,
        hashChainValid: true,
        computedHashes: [],
        summary: 'Audit log is empty. Genesis state intact.',
      };
    }

    const computedHashes: { id: number; event_type: string; status: string; hash: string }[] = [];
    let prevHash = '';
    let hashChainValid = true;
    let brokenIndex: number | undefined;
    let brokenRowId: number | undefined;

    // Logs are in chronological order by id ascending
    for (let i = 0; i < rawLogs.length; i++) {
      const row = rawLogs[i] as any;
      const payloadString = `${row.id}:${row.timestamp}:${row.event_type}:${row.status}:${row.details || ''}:${row.tx_hash || ''}`;
      const contentHash = sha256(payloadString);

      // Verify chain link against prevHash
      const rowPrevHash = row.prev_hash;
      if (rowPrevHash && prevHash && rowPrevHash !== prevHash) {
        hashChainValid = false;
        brokenIndex = i;
        brokenRowId = row.id;
        break;
      }

      prevHash = contentHash;
      computedHashes.push({
        id: row.id,
        event_type: row.event_type,
        status: row.status,
        hash: contentHash,
      });
    }

    return {
      totalChecked: rawLogs.length,
      hashChainValid,
      brokenLinkIndex: brokenIndex,
      brokenRowId,
      computedHashes: computedHashes.slice(-10),
      summary: hashChainValid
        ? `Successfully verified cryptographic integrity across ${rawLogs.length} audit log entries. Zero chain breaks.`
        : `CRITICAL INTEGRITY ALERT: Broken hash-chain link detected at row ID #${brokenRowId}. Potential database tampering.`,
    };
  },
};

/**
 * 3. QMS Financial Risk Assessment Tool (EU AI Act Article 9)
 */
export interface RiskAssessmentResult {
  overallRisk: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  violations: string[];
  recommendations: string[];
  requiresHumanOversight: boolean;
}

export const qmsAssessRiskTool: AgentTool<
  { to: string; amount: string; context?: Record<string, unknown> },
  RiskAssessmentResult
> = {
  name: 'qms_assess_risk',
  description:
    'Evaluates financial risk thresholds, spend caps, and EU AI Act Article 9 safety rules before dispatching high-value transactions.',
  category: 'qms',
  parameters: {
    type: 'object',
    properties: {
      to: {
        type: 'string',
        description: 'Destination EVM recipient address (0x...)',
      },
      amount: {
        type: 'string',
        description: 'Amount in native currency (ETH)',
      },
      context: {
        type: 'object',
        description: 'Optional agent task or transaction intent context',
      },
    },
    required: ['to', 'amount'],
  },
  handler: async (params) => {
    const numAmount = parseFloat(params.amount);
    const violations: string[] = [];
    const recommendations: string[] = [];
    let overallRisk: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'LOW';

    if (numAmount > 1.0) {
      overallRisk = 'HIGH';
      violations.push('High value spend threshold exceeded (>1.0 ETH)');
      recommendations.push('Route through HumanOversightGate before execution.');
    } else if (numAmount > 0.1) {
      overallRisk = 'MEDIUM';
      recommendations.push('Verify counterparty reputation before transfer.');
    }

    // Check sanitize address format
    if (!/^0x[a-fA-F0-9]{40}$/.test(params.to)) {
      overallRisk = 'CRITICAL';
      violations.push('Invalid EVM address format.');
      recommendations.push('Reject transaction immediately.');
    }

    return {
      overallRisk,
      violations,
      recommendations,
      requiresHumanOversight: overallRisk === 'HIGH' || overallRisk === 'CRITICAL',
    };
  },
};
