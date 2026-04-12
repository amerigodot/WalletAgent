/**
 * Deterministic Financial Feature Engineering (Art. 9 — Risk Management)
 *
 * Computes structured financial metrics from raw audit log data using
 * hard-coded rule-based thresholds. NO LLM involved — all computation
 * is deterministic and reproducible.
 *
 * Mirrors the cannabis-wellness-tracker's clinicalAugmentation.ts:
 *  - clinicalMetrics → FinancialMetrics
 *  - LRCUG thresholds → Financial risk flag rules
 *  - generateClinicalNarrative → generateTransactionNarrative
 *
 * Output is used as structured context for the risk summarizer.
 *
 * @module qms/featureEngineering
 */

import type { FinancialRiskFlag, RiskLevel } from './types';
import type { Policy, SpendLimitConfig } from '../policy/types';

/** Audit log entry from the database (matches AuditService schema) */
export interface AuditEntry {
  id: number;
  timestamp: string;
  event_type: string;
  status: 'PENDING' | 'SUBMITTED' | 'SUCCESS' | 'FAILED';
  payload: string; // JSON string
  tx_hash?: string;
  error?: string;
}

/**
 * Computed financial metrics — deterministic output from audit log analysis.
 * All ETH values are strings for precision.
 */
export interface FinancialMetrics {
  /** Time range of the analyzed data */
  timeRange: { start: Date; end: Date };
  /** Spend-related metrics */
  spendMetrics: {
    /** Total ETH spent in last 24 hours */
    totalSpent24h: string;
    /** Total ETH spent in last 7 days */
    totalSpent7d: string;
    /** Total ETH spent in last 30 days */
    totalSpent30d: string;
    /** Transaction count in last 24 hours */
    txCount24h: number;
    /** Average transaction size (ETH) */
    avgTxSize: string;
    /** How close to daily limit (0-1) */
    policyUtilization: number;
  };
  /** Risk-related metrics */
  riskMetrics: {
    /** Policy violations per day (7-day average) */
    violationRate: number;
    /** Number of blocked transactions */
    blockedTxCount: number;
    /** Number of ZK proofs generated */
    zkProofCount: number;
    /** Times human approval was required */
    oversightGateTriggered: number;
    /** Spend trajectory analysis */
    trajectorySlope: 'normal' | 'escalating' | 'anomalous';
  };
  /** Risk flags derived from hard rules */
  patternFlags: FinancialRiskFlag[];
  /** Gas-related metrics */
  gasMetrics: {
    /** Average gas price (gwei) */
    avgGasPrice: string;
    /** Maximum gas price seen (gwei) */
    maxGasPriceSeen: string;
    /** Number of gas spikes detected */
    gasSpikesDetected: number;
  };
}

/** Parse payload JSON safely */
function parsePayload(payload: string): Record<string, any> {
  try {
    return JSON.parse(payload);
  } catch {
    return {};
  }
}

/** Filter entries within a time window from now */
function filterByTimeWindow(entries: AuditEntry[], hoursAgo: number): AuditEntry[] {
  const cutoff = Date.now() - hoursAgo * 60 * 60 * 1000;
  return entries.filter((e) => new Date(e.timestamp).getTime() >= cutoff);
}

/** Extract ETH amount from a payload, defaulting to 0 */
function extractAmount(payload: Record<string, any>): number {
  const amount = parseFloat(payload.amount || '0');
  return isNaN(amount) ? 0 : amount;
}

/**
 * Find the SPEND_LIMIT maxPerDay from policies.
 * @returns maxPerDay in ETH as a number, or Infinity if no limit configured
 */
function getMaxPerDay(policies: Policy[]): number {
  const spendPolicy = policies.find((p) => p.type === 'SPEND_LIMIT' && p.enabled);
  if (!spendPolicy) return Infinity;
  const config = spendPolicy.config as SpendLimitConfig;
  return parseFloat(config.maxPerDay) || Infinity;
}

/**
 * Compute deterministic financial features from audit log entries.
 *
 * Risk flag rules (mirrors LRCUG clinical thresholds):
 *  - OVERLIMIT_DAILY: totalSpent24h >= maxPerDay * 0.9 (warn at 90%)
 *  - HIGH_VIOLATION_RATE: violationRate > 2/day
 *  - GAS_SPIKE: currentGasPrice > avgGasPrice * 2
 *  - ANOMALOUS_PATTERN: txCount24h > 3 * avg(txCount24h last 7d)
 *  - ZK_PROOF_REQUIRED_BYPASSED: ZK gate triggered but no proof presented
 *
 * @param auditLog - Raw audit log entries from the database
 * @param policies - Active policy configurations
 * @returns Computed FinancialMetrics with deterministic risk flags
 */
export function computeFinancialFeatures(
  auditLog: AuditEntry[],
  policies: Policy[],
): FinancialMetrics {
  const now = new Date();
  const entries24h = filterByTimeWindow(auditLog, 24);
  const entries7d = filterByTimeWindow(auditLog, 24 * 7);
  const entries30d = filterByTimeWindow(auditLog, 24 * 30);

  // --- Spend Metrics ---
  const transferEntries24h = entries24h.filter(
    (e) => e.event_type === 'TRANSFER' && e.status === 'SUCCESS',
  );
  const transferEntries7d = entries7d.filter(
    (e) => e.event_type === 'TRANSFER' && e.status === 'SUCCESS',
  );
  const transferEntries30d = entries30d.filter(
    (e) => e.event_type === 'TRANSFER' && e.status === 'SUCCESS',
  );

  const totalSpent24h = transferEntries24h.reduce(
    (sum, e) => sum + extractAmount(parsePayload(e.payload)),
    0,
  );
  const totalSpent7d = transferEntries7d.reduce(
    (sum, e) => sum + extractAmount(parsePayload(e.payload)),
    0,
  );
  const totalSpent30d = transferEntries30d.reduce(
    (sum, e) => sum + extractAmount(parsePayload(e.payload)),
    0,
  );

  const txCount24h = transferEntries24h.length;
  const avgTxSize = txCount24h > 0 ? totalSpent24h / txCount24h : 0;

  const maxPerDay = getMaxPerDay(policies);
  const policyUtilization = maxPerDay === Infinity ? 0 : Math.min(totalSpent24h / maxPerDay, 1);

  // --- Risk Metrics ---
  const violationEntries7d = entries7d.filter(
    (e) => e.event_type === 'POLICY_VIOLATION',
  );
  const violationRate = entries7d.length > 0 ? violationEntries7d.length / 7 : 0;

  const blockedTxCount = entries7d.filter(
    (e) => e.status === 'FAILED' && e.event_type === 'POLICY_VIOLATION',
  ).length;

  const zkProofCount = entries7d.filter(
    (e) => e.event_type === 'ZK_PROOF_GENERATED' && e.status === 'SUCCESS',
  ).length;

  const oversightGateTriggered = entries7d.filter(
    (e) => e.event_type === 'OVERSIGHT_GATE',
  ).length;

  // Trajectory: compare 24h tx count to 7d daily average
  const avgDailyTxCount7d = transferEntries7d.length / 7;
  let trajectorySlope: 'normal' | 'escalating' | 'anomalous' = 'normal';
  if (avgDailyTxCount7d > 0 && txCount24h > avgDailyTxCount7d * 3) {
    trajectorySlope = 'anomalous';
  } else if (avgDailyTxCount7d > 0 && txCount24h > avgDailyTxCount7d * 1.5) {
    trajectorySlope = 'escalating';
  }

  // --- Gas Metrics (from payload analysis) ---
  const gasValues: number[] = [];
  for (const entry of entries7d) {
    const payload = parsePayload(entry.payload);
    if (payload.gasPrice) {
      const gp = parseFloat(payload.gasPrice);
      if (!isNaN(gp)) gasValues.push(gp);
    }
  }
  const avgGasPrice = gasValues.length > 0
    ? gasValues.reduce((a, b) => a + b, 0) / gasValues.length
    : 0;
  const maxGasPriceSeen = gasValues.length > 0 ? Math.max(...gasValues) : 0;
  const gasSpikesDetected = avgGasPrice > 0
    ? gasValues.filter((g) => g > avgGasPrice * 2).length
    : 0;

  // --- Pattern Flags (deterministic rules) ---
  const patternFlags: FinancialRiskFlag[] = [];
  const ts = now.toISOString();

  // Rule 1: OVERLIMIT_DAILY — warn at 90% of daily limit
  if (maxPerDay !== Infinity && totalSpent24h >= maxPerDay * 0.9) {
    patternFlags.push({
      code: 'OVERLIMIT_DAILY',
      severity: totalSpent24h >= maxPerDay ? 'CRITICAL' : 'HIGH',
      description: `Daily spend ${totalSpent24h.toFixed(4)} ETH is ${
        totalSpent24h >= maxPerDay ? 'at or above' : 'approaching'
      } the ${maxPerDay} ETH limit (${(policyUtilization * 100).toFixed(1)}% utilization)`,
      triggeredBy: 'SPEND_LIMIT.maxPerDay >= 90%',
      timestamp: ts,
    });
  }

  // Rule 2: HIGH_VIOLATION_RATE — more than 2 violations per day
  if (violationRate > 2) {
    patternFlags.push({
      code: 'HIGH_VIOLATION_RATE',
      severity: 'HIGH',
      description: `Policy violation rate is ${violationRate.toFixed(1)}/day (threshold: 2/day). ${violationEntries7d.length} violations in 7 days.`,
      triggeredBy: 'violationRate > 2/day',
      timestamp: ts,
    });
  }

  // Rule 3: GAS_SPIKE — current max gas > 2x average
  if (avgGasPrice > 0 && maxGasPriceSeen > avgGasPrice * 2) {
    patternFlags.push({
      code: 'GAS_SPIKE',
      severity: 'MEDIUM',
      description: `Gas spike detected: max ${maxGasPriceSeen.toFixed(2)} gwei vs avg ${avgGasPrice.toFixed(2)} gwei (${gasSpikesDetected} spikes in 7d)`,
      triggeredBy: 'currentGasPrice > avgGasPrice * 2',
      timestamp: ts,
    });
  }

  // Rule 4: ANOMALOUS_PATTERN — tx count > 3x 7d average
  if (avgDailyTxCount7d > 0 && txCount24h > avgDailyTxCount7d * 3) {
    patternFlags.push({
      code: 'ANOMALOUS_PATTERN',
      severity: 'HIGH',
      description: `Transaction count ${txCount24h} in 24h is ${(txCount24h / avgDailyTxCount7d).toFixed(1)}x the 7-day daily average of ${avgDailyTxCount7d.toFixed(1)}`,
      triggeredBy: 'txCount24h > 3 * avg(txCount24h last 7d)',
      timestamp: ts,
    });
  }

  // Rule 5: ZK_PROOF_REQUIRED_BYPASSED — ZK policy active but no proofs generated
  const zkPolicyActive = policies.some((p) => p.type === 'REQUIRE_ZK_PROOF' && p.enabled);
  const zkViolations = entries7d.filter((e) => {
    const payload = parsePayload(e.payload);
    return payload.violations?.some?.((v: any) => v.policyType === 'REQUIRE_ZK_PROOF');
  });
  if (zkPolicyActive && zkViolations.length > 0 && zkProofCount === 0) {
    patternFlags.push({
      code: 'ZK_PROOF_REQUIRED_BYPASSED',
      severity: 'CRITICAL',
      description: `ZK proof requirement is active but ${zkViolations.length} transactions triggered ZK gate with no proofs generated`,
      triggeredBy: 'REQUIRE_ZK_PROOF policy active, zkProofCount === 0',
      timestamp: ts,
    });
  }

  // Determine time range
  const allTimestamps = auditLog
    .map((e) => new Date(e.timestamp).getTime())
    .filter((t) => !isNaN(t));
  const start = allTimestamps.length > 0 ? new Date(Math.min(...allTimestamps)) : now;
  const end = now;

  return {
    timeRange: { start, end },
    spendMetrics: {
      totalSpent24h: totalSpent24h.toFixed(6),
      totalSpent7d: totalSpent7d.toFixed(6),
      totalSpent30d: totalSpent30d.toFixed(6),
      txCount24h,
      avgTxSize: avgTxSize.toFixed(6),
      policyUtilization,
    },
    riskMetrics: {
      violationRate,
      blockedTxCount,
      zkProofCount,
      oversightGateTriggered,
      trajectorySlope,
    },
    patternFlags,
    gasMetrics: {
      avgGasPrice: avgGasPrice.toFixed(2),
      maxGasPriceSeen: maxGasPriceSeen.toFixed(2),
      gasSpikesDetected,
    },
  };
}

/**
 * Generate a structured text narrative from financial metrics.
 * Used as RAG-style context injection — deterministic, no LLM.
 *
 * @param metrics - Computed financial metrics
 * @returns Structured text summary for risk assessment context
 */
export function generateTransactionNarrative(metrics: FinancialMetrics): string {
  const lines: string[] = [];

  lines.push('[FINANCIAL SUMMARY]');
  lines.push(`Analysis period: ${metrics.timeRange.start.toISOString()} to ${metrics.timeRange.end.toISOString()}`);
  lines.push('');

  // Spend overview
  lines.push('[SPEND METRICS]');
  lines.push(`  24h spend: ${metrics.spendMetrics.totalSpent24h} ETH (${metrics.spendMetrics.txCount24h} transactions)`);
  lines.push(`  7d spend:  ${metrics.spendMetrics.totalSpent7d} ETH`);
  lines.push(`  30d spend: ${metrics.spendMetrics.totalSpent30d} ETH`);
  lines.push(`  Avg tx size: ${metrics.spendMetrics.avgTxSize} ETH`);
  lines.push(`  Policy utilization: ${(metrics.spendMetrics.policyUtilization * 100).toFixed(1)}% of daily limit`);
  lines.push('');

  // Risk overview
  lines.push('[RISK METRICS]');
  lines.push(`  Violation rate: ${metrics.riskMetrics.violationRate.toFixed(1)}/day`);
  lines.push(`  Blocked transactions: ${metrics.riskMetrics.blockedTxCount}`);
  lines.push(`  ZK proofs generated: ${metrics.riskMetrics.zkProofCount}`);
  lines.push(`  Human oversight triggered: ${metrics.riskMetrics.oversightGateTriggered}`);
  lines.push(`  Spend trajectory: ${metrics.riskMetrics.trajectorySlope.toUpperCase()}`);
  lines.push('');

  // Gas overview
  lines.push('[GAS METRICS]');
  lines.push(`  Avg gas price: ${metrics.gasMetrics.avgGasPrice} gwei`);
  lines.push(`  Max gas price: ${metrics.gasMetrics.maxGasPriceSeen} gwei`);
  lines.push(`  Gas spikes: ${metrics.gasMetrics.gasSpikesDetected}`);
  lines.push('');

  // Risk flags
  if (metrics.patternFlags.length > 0) {
    lines.push('[ACTIVE RISK FLAGS]');
    for (const flag of metrics.patternFlags) {
      lines.push(`  [${flag.severity}] ${flag.code}: ${flag.description}`);
    }
  } else {
    lines.push('[ACTIVE RISK FLAGS] None');
  }

  return lines.join('\n');
}
