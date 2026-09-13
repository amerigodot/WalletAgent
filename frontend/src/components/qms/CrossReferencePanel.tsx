import React from 'react';
import type { CrossReferenceItem, MatchStatus } from '../../qms/types';

interface CrossReferencePanelProps {
  items: CrossReferenceItem[];
  selectedToolCallId: string | null;
  onSelectToolCall: (id: string) => void;
}

export const CrossReferencePanel: React.FC<CrossReferencePanelProps> = ({
  items,
  selectedToolCallId,
  onSelectToolCall,
}) => {
  const currentItem =
    items.find((i) => i.toolCallId === selectedToolCallId) || items[0] || null;

  const getMatchBadge = (status: MatchStatus) => {
    switch (status) {
      case 'MATCH':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs font-bold bg-emerald-100 text-emerald-900 border border-emerald-300">
            ✓ MATCH
          </span>
        );
      case 'MISMATCH':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs font-bold bg-rose-100 text-rose-900 border border-rose-300 animate-pulse">
            ✕ MISMATCH
          </span>
        );
      case 'MISSING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
            ⚠ MISSING
          </span>
        );
      case 'UNVERIFIED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs font-semibold bg-purple-100 text-purple-900 border border-purple-300">
            ? UNVERIFIED
          </span>
        );
      case 'NOT APPLICABLE':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700 border border-gray-300">
            — N/A
          </span>
        );
    }
  };

  return (
    <section className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
      <div className="p-4 border-b border-gray-200 bg-gray-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-gray-900">
            Tool Call Cross-Reference & Reconciliation
          </h2>
          <p className="text-xs text-gray-500">
            Field-by-field verification comparing agent narrative claims against independently observed broker records
          </p>
        </div>

        {/* Tool Call Selector */}
        {items.length > 0 && (
          <div className="flex items-center gap-2">
            <label htmlFor="tc-selector" className="text-xs font-semibold text-gray-600">
              Select Tool Call:
            </label>
            <select
              id="tc-selector"
              value={currentItem?.toolCallId || ''}
              onChange={(e) => onSelectToolCall(e.target.value)}
              className="text-xs font-mono font-bold px-3 py-1.5 border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {items.map((it) => (
                <option key={it.toolCallId} value={it.toolCallId}>
                  {it.toolCallId} ({it.overallMatchStatus})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {!currentItem ? (
        <div className="p-8 text-center text-sm text-gray-500">
          No tool calls captured in current evidence trace bundle.
        </div>
      ) : (
        <div className="p-5">
          {/* Metadata bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200 mb-4 text-xs font-mono">
            <div>
              <span className="text-gray-500">Tool Call ID: </span>
              <strong className="text-gray-900">{currentItem.toolCallId}</strong>
            </div>
            <div>
              <span className="text-gray-500">Agent: </span>
              <strong className="text-gray-900">{currentItem.agentId}</strong>
            </div>
            <div>
              <span className="text-gray-500">Run: </span>
              <strong className="text-gray-900">{currentItem.runId}</strong>
            </div>
            <div className="flex items-center gap-1.5 font-sans">
              <span className="text-gray-500">Overall Status:</span>
              {getMatchBadge(currentItem.overallMatchStatus)}
            </div>
          </div>

          {/* Comparison Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-100/70 text-gray-600 uppercase tracking-wider font-semibold">
                  <th className="py-2.5 px-3 w-1/5">Verification Field</th>
                  <th className="py-2.5 px-3 w-1/3 text-indigo-900 bg-indigo-50/50">
                    Agent-Declared Claim (Untrusted)
                  </th>
                  <th className="py-2.5 px-3 w-1/3 text-emerald-900 bg-emerald-50/50">
                    Broker-Observed Record (Verified)
                  </th>
                  <th className="py-2.5 px-3 w-28 text-center">Match Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {currentItem.fields.map((f, idx) => (
                  <tr
                    key={idx}
                    className={`hover:bg-gray-50/80 transition ${
                      f.matchStatus === 'MISMATCH' ? 'bg-rose-50/30' : ''
                    }`}
                  >
                    <td className="py-3 px-3 font-semibold text-gray-800">
                      {f.fieldName}
                    </td>
                    <td className="py-3 px-3 font-mono text-indigo-950 bg-indigo-50/20 break-all">
                      {f.agentClaim}
                    </td>
                    <td className="py-3 px-3 font-mono text-emerald-950 bg-emerald-50/20 break-all">
                      {f.observedBroker}
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      {getMatchBadge(f.matchStatus)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Core Principle Footer */}
          <div className="mt-4 p-2.5 bg-blue-50/60 border border-blue-100 rounded-lg text-xs text-blue-900 flex items-start gap-2">
            <span className="text-blue-600 font-bold">ℹ</span>
            <span>
              <strong>Primary Product Principle:</strong> Agent transcripts and declared parameters are unverified narrative claims.
              Discrepancies highlighted in red indicate tool spoofing, unapproved parameter mutation, or phantom receipts.
            </span>
          </div>
        </div>
      )}
    </section>
  );
};
