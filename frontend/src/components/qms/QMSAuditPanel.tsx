/**
 * QMS Audit Panel (EU AI Act Art. 12 — Traceability)
 *
 * Full audit panel for the frontend dashboard showing:
 *  - Real-time QMS inference logs
 *  - Integrity status cards (policy config, ZK circuit, audit DB)
 *  - Active risk flags with severity colors
 *  - Protocol matches from the financial protocol registry
 *  - Export button for audit trail download
 *
 * @module components/qms/QMSAuditPanel
 */

import React, { useState, useEffect, useCallback } from 'react';
import { walletApi } from '../../api/client';

/** Types mirroring backend QMS types (frontend-side) */

type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

interface FinancialRiskFlag {
  code: string;
  severity: RiskLevel;
  description: string;
  triggeredBy: string;
  timestamp: string;
}

interface InferenceLog {
  id: string;
  sessionId: string;
  eventType: string;
  inputHash: string;
  decision: string;
  riskFlags: FinancialRiskFlag[];
  durationMs: number;
  timestamp: string;
  qmsVersion: string;
}

interface IntegrityStatus {
  isValid: boolean;
  component: 'POLICY_CONFIG' | 'ZK_CIRCUIT' | 'AUDIT_DB';
  checksum: string;
  expectedChecksum: string;
  error?: string;
  verifiedAt: string;
}

export interface FinancialProtocol {
  id: string;
  trigger: string;
  recommendation: string;
  severity: RiskLevel;
  source: string;
}

interface QMSState {
  version: string;
  riskClassification: string;
  integrityStatuses: IntegrityStatus[];
  inferenceLogs: InferenceLog[];
  activeRiskFlags: FinancialRiskFlag[];
  oversightThreshold: string;
  complianceFrameworks: string[];
}

/** Severity color mapping */
const SEVERITY_COLORS: Record<RiskLevel, string> = {
  LOW: 'bg-green-100 text-green-800',
  MEDIUM: 'bg-amber-100 text-amber-800',
  HIGH: 'bg-red-100 text-red-800',
  CRITICAL: 'bg-red-200 text-red-900',
};

/** Component name display mapping */
const COMPONENT_LABELS: Record<string, string> = {
  POLICY_CONFIG: 'Policy Config',
  ZK_CIRCUIT: 'ZK Circuit',
  AUDIT_DB: 'Audit Database',
};

/** Integrity Status Card */
const IntegrityCard: React.FC<{ status: IntegrityStatus }> = ({ status }) => (
  <div
    className={`p-3 rounded-lg border ${
      status.isValid ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
    }`}
  >
    <div className="flex items-center justify-between">
      <span className="text-sm font-medium text-gray-800">
        {COMPONENT_LABELS[status.component] || status.component}
      </span>
      <span
        className={`text-xs font-medium px-2 py-0.5 rounded-full ${
          status.isValid ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'
        }`}
      >
        {status.isValid ? 'VALID' : 'FAILED'}
      </span>
    </div>
    <div className="mt-1 text-xs text-gray-500 truncate" title={status.checksum}>
      SHA-256: {status.checksum.substring(0, 16)}...
    </div>
    {status.error && (
      <div className="mt-1 text-xs text-red-600">{status.error}</div>
    )}
    <div className="mt-1 text-xs text-gray-400">
      Verified: {new Date(status.verifiedAt).toLocaleTimeString()}
    </div>
  </div>
);

/** Risk Flag Row */
const RiskFlagRow: React.FC<{ flag: FinancialRiskFlag }> = ({ flag }) => (
  <div className="flex items-start gap-2 py-2 border-b border-gray-100 last:border-0">
    <span
      className={`text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0 ${
        SEVERITY_COLORS[flag.severity]
      }`}
    >
      {flag.severity}
    </span>
    <div className="min-w-0">
      <div className="text-sm font-mono text-gray-800">{flag.code}</div>
      <div className="text-xs text-gray-500">{flag.description}</div>
      <div className="text-xs text-gray-400">Triggered by: {flag.triggeredBy}</div>
    </div>
  </div>
);

export const QMSAuditPanel: React.FC = () => {
  const [qmsState, setQmsState] = useState<QMSState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchQMSState = useCallback(async () => {
    try {
      const response = await walletApi.getQMSState();
      setQmsState(response as QMSState);
      setError(null);
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { error?: string } } };
      setError(errorObj?.response?.data?.error || 'Failed to load QMS state');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchQMSState();
    const interval = setInterval(fetchQMSState, 15000); // Refresh every 15s
    return () => clearInterval(interval);
  }, [fetchQMSState]);

  /** Export audit trail as JSON */
  const handleExport = () => {
    if (!qmsState) return;
    const data = JSON.stringify(qmsState, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qms_audit_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-48" />
          <div className="h-4 bg-gray-200 rounded w-full" />
          <div className="h-4 bg-gray-200 rounded w-3/4" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-2">QMS Audit Panel</h2>
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
          {error}
        </div>
      </div>
    );
  }

  if (!qmsState) return null;

  return (
    <div className="bg-white rounded-xl shadow-md p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-900">QMS Audit Panel</h2>
          <p className="text-sm text-gray-500">
            EU AI Act Art. 12 — Traceability & Record Keeping
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
            v{qmsState.version}
          </span>
          <span className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded-full">
            {qmsState.riskClassification}
          </span>
          <button
            onClick={handleExport}
            className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1.5 rounded-lg transition-colors"
          >
            Export JSON
          </button>
        </div>
      </div>

      {/* Compliance Frameworks */}
      <div className="flex gap-2 flex-wrap">
        {qmsState.complianceFrameworks.map((fw) => (
          <span key={fw} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
            {fw}
          </span>
        ))}
        <span className="text-xs text-gray-400">
          Oversight threshold: {qmsState.oversightThreshold} ETH
        </span>
      </div>

      {/* Integrity Status Cards */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-2">Component Integrity (Art. 15)</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {qmsState.integrityStatuses.map((status) => (
            <IntegrityCard key={status.component} status={status} />
          ))}
        </div>
      </div>

      {/* Active Risk Flags */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-2">
          Active Risk Flags ({qmsState.activeRiskFlags.length})
        </h3>
        {qmsState.activeRiskFlags.length === 0 ? (
          <div className="text-sm text-gray-400 bg-gray-50 rounded-lg p-3">
            No active risk flags. System operating within normal parameters.
          </div>
        ) : (
          <div className="bg-gray-50 rounded-lg p-3">
            {qmsState.activeRiskFlags.map((flag, i) => (
              <RiskFlagRow key={`${flag.code}-${i}`} flag={flag} />
            ))}
          </div>
        )}
      </div>

      {/* Inference Log Table */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-2">
          Inference Log ({qmsState.inferenceLogs.length} entries)
        </h3>
        {qmsState.inferenceLogs.length === 0 ? (
          <div className="text-sm text-gray-400 bg-gray-50 rounded-lg p-3">
            No inference events recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2 px-2 text-gray-500 font-medium">Time</th>
                  <th className="text-left py-2 px-2 text-gray-500 font-medium">Event</th>
                  <th className="text-left py-2 px-2 text-gray-500 font-medium">Decision</th>
                  <th className="text-left py-2 px-2 text-gray-500 font-medium">Flags</th>
                  <th className="text-right py-2 px-2 text-gray-500 font-medium">Duration</th>
                </tr>
              </thead>
              <tbody>
                {qmsState.inferenceLogs.slice(0, 20).map((log) => (
                  <tr key={log.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-2 px-2 text-gray-600">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="py-2 px-2 font-mono text-gray-800">{log.eventType}</td>
                    <td className="py-2 px-2">
                      <span
                        className={`px-1.5 py-0.5 rounded text-xs font-medium ${
                          log.decision === 'ALLOWED'
                            ? 'bg-green-100 text-green-800'
                            : log.decision === 'BLOCKED'
                              ? 'bg-red-100 text-red-800'
                              : log.decision === 'PENDING_HUMAN'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {log.decision}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-gray-500">
                      {log.riskFlags.length > 0
                        ? log.riskFlags.map((f) => f.code).join(', ')
                        : 'None'}
                    </td>
                    <td className="py-2 px-2 text-right text-gray-500">{log.durationMs}ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
