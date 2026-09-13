import React, { useState, useMemo } from 'react';
import type { SpoofingAlert, AlertSeverity, AlertStatus } from '../../qms/types';

interface AlertQueueProps {
  alerts: SpoofingAlert[];
  onSelectEvidence: (toolCallId?: string, eventIds?: string[]) => void;
  onUpdateAlertStatus: (alertId: string, status: AlertStatus) => void;
}

export const AlertQueue: React.FC<AlertQueueProps> = ({
  alerts,
  onSelectEvidence,
  onUpdateAlertStatus,
}) => {
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedAlertId, setExpandedAlertId] = useState<string | null>(null);

  const filteredAlerts = useMemo(() => {
    return alerts.filter((alert) => {
      if (severityFilter !== 'all' && alert.severity !== severityFilter) {
        return false;
      }
      if (statusFilter !== 'all' && alert.status !== statusFilter) {
        return false;
      }
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesDetector = alert.detectorName.toLowerCase().includes(query);
        const matchesExplanation = alert.explanation.toLowerCase().includes(query);
        const matchesTool = alert.toolCallId?.toLowerCase().includes(query);
        const matchesAgent = alert.agentId?.toLowerCase().includes(query);
        if (!matchesDetector && !matchesExplanation && !matchesTool && !matchesAgent) {
          return false;
        }
      }
      return true;
    });
  }, [alerts, severityFilter, statusFilter, searchQuery]);

  const getSeverityBadge = (severity: AlertSeverity) => {
    switch (severity) {
      case 'critical':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-bold uppercase bg-rose-100 text-rose-900 border border-rose-300">
            Critical
          </span>
        );
      case 'high':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-bold uppercase bg-amber-100 text-amber-900 border border-amber-300">
            High
          </span>
        );
      case 'medium':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-medium uppercase bg-blue-100 text-blue-900 border border-blue-300">
            Medium
          </span>
        );
      case 'low':
      default:
        return (
          <span className="px-2 py-0.5 rounded text-xs font-medium uppercase bg-gray-100 text-gray-800 border border-gray-300">
            Low
          </span>
        );
    }
  };

  const getStatusBadge = (status: AlertStatus) => {
    switch (status) {
      case 'open':
        return <span className="text-rose-700 font-semibold text-xs">● Open</span>;
      case 'triaged':
        return <span className="text-amber-700 font-semibold text-xs">▲ Triaged</span>;
      case 'resolved':
        return <span className="text-emerald-700 font-semibold text-xs">✓ Resolved</span>;
      case 'dismissed':
        return <span className="text-gray-500 text-xs">✕ Dismissed</span>;
    }
  };

  return (
    <section className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
      {/* Header & Filter Bar */}
      <div className="p-4 border-b border-gray-200 bg-gray-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-bold text-gray-900">Integrity Alert Queue</h2>
          <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-gray-200 text-gray-700">
            {filteredAlerts.length}
          </span>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            placeholder="Search detector, agent, tool..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="text-xs px-3 py-1.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
          />

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="text-xs px-2.5 py-1.5 border border-gray-300 rounded-lg bg-white focus:outline-none"
          >
            <option value="all">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs px-2.5 py-1.5 border border-gray-300 rounded-lg bg-white focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="open">Open</option>
            <option value="triaged">Triaged</option>
            <option value="resolved">Resolved</option>
            <option value="dismissed">Dismissed</option>
          </select>
        </div>
      </div>

      {/* Alert List */}
      {filteredAlerts.length === 0 ? (
        <div className="p-8 text-center text-sm text-gray-500">
          <svg className="w-10 h-10 text-emerald-500 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          No integrity alerts matching current criteria. All correlated traces verified.
        </div>
      ) : (
        <div className="divide-y divide-gray-100 max-h-96 overflow-y-auto">
          {filteredAlerts.map((alert) => {
            const isExpanded = expandedAlertId === alert.id;
            return (
              <div key={alert.id} className="p-4 hover:bg-gray-50/80 transition">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    {getSeverityBadge(alert.severity)}
                    <span className="text-xs font-semibold text-gray-900">{alert.detectorName}</span>
                    <span className="text-xs text-gray-400">•</span>
                    {getStatusBadge(alert.status)}
                    <span className="text-xs text-gray-400">•</span>
                    <span className="text-xs font-mono text-gray-500">
                      Conf: {(alert.confidence * 100).toFixed(0)}%
                    </span>
                  </div>

                  <span className="text-xs text-gray-400">
                    {new Date(alert.timestamp).toLocaleTimeString()}
                  </span>
                </div>

                {/* Explanation text */}
                <p className="text-sm text-gray-800 mt-1.5 font-medium">{alert.explanation}</p>

                {/* Context tags */}
                <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 mt-2 font-mono">
                  {alert.runId && <span>Run: <strong className="text-gray-700">{alert.runId}</strong></span>}
                  {alert.toolCallId && <span>ToolCall: <strong className="text-gray-700">{alert.toolCallId}</strong></span>}
                  {alert.agentId && <span>Agent: <strong className="text-gray-700">{alert.agentId}</strong></span>}
                </div>

                {/* Expanded Details: Alternative explanations & Actions */}
                {isExpanded && (
                  <div className="mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200 text-xs space-y-2">
                    <div>
                      <span className="font-semibold text-gray-700">Alternative Explanations (Non-malicious hypotheses):</span>
                      <ul className="list-disc list-inside text-gray-600 mt-1 space-y-0.5">
                        {alert.alternative_explanations.map((alt, idx) => (
                          <li key={idx}>{alt}</li>
                        ))}
                      </ul>
                    </div>

                    {alert.evidence_event_ids.length > 0 && (
                      <div className="text-gray-600">
                        <span className="font-semibold text-gray-700">Evidence Event IDs: </span>
                        <span className="font-mono">{alert.evidence_event_ids.join(', ')}</span>
                      </div>
                    )}

                    {/* Status Toggle Action Buttons */}
                    <div className="flex items-center gap-2 pt-2 border-t border-gray-200">
                      <span className="font-semibold text-gray-700">Set Status:</span>
                      {(['open', 'triaged', 'resolved', 'dismissed'] as AlertStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => onUpdateAlertStatus(alert.id, st)}
                          className={`px-2 py-0.5 rounded text-xs capitalize ${
                            alert.status === st
                              ? 'bg-blue-600 text-white font-medium'
                              : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-100'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action Bar */}
                <div className="flex items-center justify-between mt-3 pt-2 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setExpandedAlertId(isExpanded ? null : alert.id)}
                    className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                  >
                    {isExpanded ? '▲ Hide details & hypotheses' : '▼ View hypotheses & controls'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectEvidence(alert.toolCallId, alert.evidence_event_ids)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-white bg-gray-900 hover:bg-gray-800 px-3 py-1 rounded transition shadow-sm"
                  >
                    Open evidence →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
