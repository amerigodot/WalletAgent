/**
 * WalletAgent QMS Risk Summarizer (Art. 13 — Transparency)
 *
 * Generates human-readable risk assessment summaries using deterministic
 * feature engineering + protocol matching. No external LLM — all processing
 * is local and reproducible.
 *
 * Mirrors the cannabis-wellness-tracker's useClinicalSummarizer.ts
 * but without WebGPU/LLM dependency — uses rule-based narrative generation.
 *
 * @module qms/summarizer
 */

import crypto from 'crypto';
import type { FinancialRiskFlag, InferenceLog, RiskLevel } from './types';
import type { Policy } from '../policy/types';
import {
  computeFinancialFeatures,
  generateTransactionNarrative,
  type AuditEntry,
  type FinancialMetrics,
} from './featureEngineering';
import { FINANCIAL_PROTOCOLS, type FinancialProtocol } from './protocols';
import { QMS_VERSION } from './weightManager';

/**
 * Complete risk assessment summary — the primary output of the QMS.
 */
export interface RiskAssessmentSummary {
  /** Session identifier */
  sessionId: string;
  /** ISO 8601 timestamp when the assessment was generated */
  generatedAt: string;
  /** QMS version that produced this assessment */
  qmsVersion: string;
  /** Computed financial metrics */
  metrics: FinancialMetrics;
  /** Protocols triggered by the current state */
  protocolMatches: FinancialProtocol[];
  /** Overall risk level (highest severity from flags + protocol matches) */
  overallRisk: RiskLevel;
  /** Human-readable narrative summary */
  narrative: string;
  /** Recommended actions for the operator */
  recommendedActions: string[];
  /** Whether this assessment requires human oversight (Art. 14) */
  requiresHumanOversight: boolean;
  /** Inference log entry for this assessment */
  inferenceLog: InferenceLog;
}

/**
 * WalletQMS Summarizer — generates deterministic risk assessments.
 *
 * Usage:
 *   const summarizer = new WalletQMSSummarizer();
 *   const assessment = summarizer.generateRiskAssessment(auditLog, policies);
 */
export class WalletQMSSummarizer {
  private sessionId: string;

  constructor(sessionId?: string) {
    this.sessionId = sessionId || crypto.randomUUID();
  }

  /**
   * Generate a complete risk assessment from audit log and active policies.
   *
   * @param auditLog - Raw audit log entries
   * @param policies - Active policy configurations
   * @returns Full risk assessment summary with protocol matches and narrative
   */
  generateRiskAssessment(
    auditLog: AuditEntry[],
    policies: Policy[],
  ): RiskAssessmentSummary {
    const startTime = Date.now();
    const now = new Date().toISOString();

    // Step 1: Compute deterministic financial features
    const metrics = computeFinancialFeatures(auditLog, policies);

    // Step 2: Match active protocols
    const protocolMatches = this.getActiveProtocols(metrics);

    // Step 3: Compute overall risk level
    const overallRisk = this.computeOverallRisk(metrics.patternFlags);

    // Step 4: Generate narrative
    const narrative = generateTransactionNarrative(metrics);

    // Step 5: Determine recommended actions
    const recommendedActions = this.buildRecommendations(protocolMatches, metrics);

    // Step 6: Check human oversight requirement
    const requiresHumanOversight =
      overallRisk === 'CRITICAL' ||
      overallRisk === 'HIGH' ||
      metrics.patternFlags.some((f) => f.severity === 'CRITICAL') ||
      protocolMatches.some((p) => p.severity === 'CRITICAL');

    // Step 7: Build inference log entry
    const durationMs = Date.now() - startTime;
    const inputHash = crypto
      .createHash('sha256')
      .update(JSON.stringify({ auditLogCount: auditLog.length, policyCount: policies.length }))
      .digest('hex');

    const inferenceLog: InferenceLog = {
      id: crypto.randomUUID(),
      sessionId: this.sessionId,
      eventType: 'POLICY_CHECK',
      inputHash,
      decision: requiresHumanOversight ? 'PENDING_HUMAN' : 'ALLOWED',
      riskFlags: metrics.patternFlags,
      durationMs,
      timestamp: now,
      qmsVersion: QMS_VERSION,
    };

    return {
      sessionId: this.sessionId,
      generatedAt: now,
      qmsVersion: QMS_VERSION,
      metrics,
      protocolMatches,
      overallRisk,
      narrative,
      recommendedActions,
      requiresHumanOversight,
      inferenceLog,
    };
  }

  /**
   * Match financial protocols against current metrics state.
   * A protocol "matches" if the metrics indicate its trigger condition is active.
   *
   * @param metrics - Computed financial metrics
   * @returns Array of matched FinancialProtocol entries
   */
  getActiveProtocols(metrics: FinancialMetrics): FinancialProtocol[] {
    const matched: FinancialProtocol[] = [];
    const flagCodes = new Set(metrics.patternFlags.map((f) => f.code));

    for (const protocol of FINANCIAL_PROTOCOLS) {
      switch (protocol.id) {
        case 'OVERSPEND-01':
          if (flagCodes.has('OVERLIMIT_DAILY')) {
            matched.push(protocol);
          }
          break;

        case 'SANCTIONS-01':
          // Sanctions match is detected from BLOCKLIST violations in risk metrics
          if (metrics.riskMetrics.blockedTxCount > 0) {
            matched.push(protocol);
          }
          break;

        case 'GAS-01':
          if (flagCodes.has('GAS_SPIKE')) {
            matched.push(protocol);
          }
          break;

        case 'ZK-01':
          if (
            flagCodes.has('ZK_PROOF_REQUIRED_BYPASSED') ||
            metrics.riskMetrics.zkProofCount > 0
          ) {
            matched.push(protocol);
          }
          break;

        case 'TIMELOCK-01':
          // Time window violations would appear as blocked txs
          // We check trajectory for abnormal patterns outside hours
          if (metrics.riskMetrics.trajectorySlope === 'anomalous') {
            matched.push(protocol);
          }
          break;

        case 'A2A-01':
          // High per-tx amounts approaching limits
          if (
            flagCodes.has('OVERLIMIT_DAILY') ||
            flagCodes.has('ANOMALOUS_PATTERN')
          ) {
            matched.push(protocol);
          }
          break;
      }
    }

    return matched;
  }

  /**
   * Compute the overall risk level from active risk flags.
   * Takes the highest severity found, defaulting to LOW.
   *
   * @param flags - Active risk flags
   * @returns The highest risk level among all flags
   */
  computeOverallRisk(flags: FinancialRiskFlag[]): RiskLevel {
    if (flags.length === 0) return 'LOW';

    const severityOrder: Record<RiskLevel, number> = {
      LOW: 0,
      MEDIUM: 1,
      HIGH: 2,
      CRITICAL: 3,
    };

    let maxSeverity: RiskLevel = 'LOW';
    for (const flag of flags) {
      if (severityOrder[flag.severity] > severityOrder[maxSeverity]) {
        maxSeverity = flag.severity;
      }
    }

    return maxSeverity;
  }

  /**
   * Build recommended actions from matched protocols and metrics.
   * @param protocols - Matched financial protocols
   * @param metrics - Current financial metrics
   * @returns Array of human-readable recommended actions
   */
  private buildRecommendations(
    protocols: FinancialProtocol[],
    metrics: FinancialMetrics,
  ): string[] {
    const actions: string[] = [];

    for (const protocol of protocols) {
      actions.push(`[${protocol.id}] ${protocol.recommendation}`);
    }

    // Add generic recommendations based on trajectory
    if (metrics.riskMetrics.trajectorySlope === 'anomalous') {
      actions.push(
        '[SYSTEM] Anomalous transaction pattern detected. Review recent activity and confirm all transactions are intentional.',
      );
    }

    if (metrics.riskMetrics.violationRate > 2) {
      actions.push(
        '[SYSTEM] High policy violation rate. Consider reviewing policy configuration or investigating automated transaction sources.',
      );
    }

    if (actions.length === 0) {
      actions.push('[SYSTEM] No immediate action required. All metrics within normal parameters.');
    }

    return actions;
  }
}
