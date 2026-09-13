import React, { useState, useMemo } from 'react';
import type { EvidenceEvent, EvidenceEventType, VerificationState } from '../../qms/types';
import { redactSensitiveData } from '../../qms/hash';

interface VerifiedTimelineProps {
  events: EvidenceEvent[];
  selectedEventId: string | null;
  onSelectEvent: (eventId: string | null) => void;
  redactionEnabled: boolean;
  onToggleRedaction: () => void;
}

export const VerifiedTimeline: React.FC<VerifiedTimelineProps> = ({
  events,
  selectedEventId,
  onSelectEvent,
  redactionEnabled,
  onToggleRedaction,
}) => {
  const [filterAgent, setFilterAgent] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterState, setFilterState] = useState<string>('all');

  // Distinct agents for filter dropdown
  const distinctAgents = useMemo(() => {
    const set = new Set<string>();
    events.forEach((e) => {
      if (e.agentId) set.add(e.agentId);
    });
    return Array.from(set);
  }, [events]);

  const filteredEvents = useMemo(() => {
    return events.filter((e) => {
      if (filterAgent !== 'all' && e.agentId !== filterAgent) return false;
      if (filterType !== 'all' && e.eventType !== filterType) return false;
      if (filterState !== 'all' && e.verificationState !== filterState) return false;
      return true;
    });
  }, [events, filterAgent, filterType, filterState]);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) || null,
    [events, selectedEventId]
  );

  const getEventTypeBadge = (type: EvidenceEventType) => {
    switch (type) {
      case 'agent_declared_intent':
      case 'agent_tool_call':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-indigo-100 text-indigo-800 border border-indigo-200">
            Agent Declaration
          </span>
        );
      case 'policy_decision':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">
            Policy Gate
          </span>
        );
      case 'broker_tool_invocation':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-teal-100 text-teal-800 border border-teal-200">
            Broker Observation
          </span>
        );
      case 'execution_receipt':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
            Execution Receipt
          </span>
        );
      case 'external_side_effect':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-cyan-100 text-cyan-800 border border-cyan-200">
            Side Effect Receipt
          </span>
        );
      case 'evidence_seal':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-purple-100 text-purple-800 border border-purple-200">
            Evidence Seal
          </span>
        );
      case 'analyst_claim':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
            Analyst Claim
          </span>
        );
      case 'integrity_alert':
      default:
        return (
          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200">
            Integrity Alert
          </span>
        );
    }
  };

  const getVerificationStateBadge = (state: VerificationState) => {
    switch (state) {
      case 'VERIFIED':
        return <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">VERIFIED</span>;
      case 'PARTIALLY_VERIFIED':
        return <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">PARTIAL</span>;
      case 'INTEGRITY_ALERT':
        return <span className="text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200 animate-pulse">ALERT</span>;
      case 'UNVERIFIED':
      default:
        return <span className="text-xs font-bold text-gray-500 bg-gray-50 px-2 py-0.5 rounded border border-gray-200">UNVERIFIED</span>;
    }
  };

  return (
    <section className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden flex flex-col">
      {/* Top Filter Bar */}
      <div className="p-4 border-b border-gray-200 bg-gray-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-gray-900">Verified-State Timeline</h2>
          <p className="text-xs text-gray-500">
            Chronological evidence stream comparing agent claims against broker execution receipts
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterAgent}
            onChange={(e) => setFilterAgent(e.target.value)}
            className="text-xs px-2.5 py-1.5 border border-gray-300 rounded-lg bg-white focus:outline-none"
          >
            <option value="all">All Agents</option>
            {distinctAgents.map((ag) => (
              <option key={ag} value={ag}>{ag}</option>
            ))}
          </select>

          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="text-xs px-2.5 py-1.5 border border-gray-300 rounded-lg bg-white focus:outline-none"
          >
            <option value="all">All Event Types</option>
            <option value="agent_tool_call">Agent Declarations</option>
            <option value="policy_decision">Policy Decisions</option>
            <option value="broker_tool_invocation">Broker Observations</option>
            <option value="execution_receipt">Execution Receipts</option>
            <option value="external_side_effect">Side Effects</option>
            <option value="evidence_seal">Evidence Seals</option>
          </select>

          <select
            value={filterState}
            onChange={(e) => setFilterState(e.target.value)}
            className="text-xs px-2.5 py-1.5 border border-gray-300 rounded-lg bg-white focus:outline-none"
          >
            <option value="all">All Verification States</option>
            <option value="VERIFIED">VERIFIED</option>
            <option value="PARTIALLY_VERIFIED">PARTIALLY VERIFIED</option>
            <option value="INTEGRITY_ALERT">INTEGRITY ALERT</option>
            <option value="UNVERIFIED">UNVERIFIED</option>
          </select>
        </div>
      </div>

      {/* Main Timeline View with Detail Drawer Split */}
      <div className="flex flex-col lg:flex-row flex-1 min-h-[480px]">
        {/* Event List */}
        <div className="flex-1 divide-y divide-gray-100 max-h-[580px] overflow-y-auto p-2">
          {filteredEvents.map((event, idx) => {
            const isSelected = selectedEventId === event.id;
            const hasChainAnomaly = event.hashChainValid === false;

            return (
              <div
                key={event.id}
                onClick={() => onSelectEvent(event.id)}
                className={`p-3 rounded-lg cursor-pointer transition border mb-1.5 ${
                  isSelected
                    ? 'border-blue-500 bg-blue-50/50 shadow-sm'
                    : hasChainAnomaly
                    ? 'border-rose-300 bg-rose-50/40 hover:bg-rose-50/70'
                    : 'border-transparent hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-gray-500">
                      #{idx + 1}
                    </span>
                    {getEventTypeBadge(event.eventType)}
                    {getVerificationStateBadge(event.verificationState)}
                    {hasChainAnomaly && (
                      <span className="px-1.5 py-0.5 text-xs font-bold rounded bg-rose-600 text-white">
                        CHAIN BREAK
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-mono text-gray-400">
                    {new Date(event.timestamp).toLocaleTimeString()}
                  </span>
                </div>

                <div className="mt-1.5 text-sm font-medium text-gray-900">
                  {event.summary}
                </div>

                {/* Subtext info */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500 mt-1 font-mono">
                  <span>ID: {event.id}</span>
                  {event.agentId && <span>Agent: <strong className="text-gray-700">{event.agentId}</strong></span>}
                  {event.toolCallId && <span>ToolCall: <strong className="text-gray-700">{event.toolCallId}</strong></span>}
                  <span>Hash: {event.contentHash.slice(0, 10)}...</span>
                </div>

                {/* Agent Narrative Preview (Explicitly labeled) */}
                {event.narrative && (
                  <div className="mt-2 p-2 rounded bg-indigo-50/70 border border-indigo-100 text-xs text-indigo-950">
                    <span className="font-semibold text-indigo-700 block mb-0.5">
                      Declared transcript evidence (untrusted agent narrative):
                    </span>
                    <p className="italic font-serif">"{event.narrative}"</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Detail Drawer (Right side) */}
        {selectedEvent ? (
          <div className="lg:w-96 border-t lg:border-t-0 lg:border-l border-gray-200 p-4 bg-gray-50/80 flex flex-col max-h-[580px] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-gray-200 mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700">
                Evidence Details
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleRedaction}
                  className={`text-xs px-2 py-0.5 rounded border transition font-medium ${
                    redactionEnabled
                      ? 'bg-amber-100 text-amber-900 border-amber-300'
                      : 'bg-white text-gray-600 border-gray-300'
                  }`}
                >
                  {redactionEnabled ? '🔒 Redaction ON' : '🔓 Redaction OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => onSelectEvent(null)}
                  className="text-gray-400 hover:text-gray-600 text-sm font-bold"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-gray-500 block">Event ID:</span>
                <span className="font-mono font-bold text-gray-900">{selectedEvent.id}</span>
              </div>

              <div>
                <span className="text-gray-500 block">Timestamp:</span>
                <span className="font-mono text-gray-800">{selectedEvent.timestamp}</span>
              </div>

              <div>
                <span className="text-gray-500 block">Source / Verification:</span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="font-semibold text-gray-800 capitalize">{selectedEvent.sourceType}</span>
                  <span>•</span>
                  {getVerificationStateBadge(selectedEvent.verificationState)}
                </div>
              </div>

              {selectedEvent.signer && (
                <div>
                  <span className="text-gray-500 block">Cryptographic Signer:</span>
                  <span className="font-mono text-gray-800 break-all">{selectedEvent.signer}</span>
                </div>
              )}

              <div>
                <span className="text-gray-500 block">Content Hash (SHA-256):</span>
                <span className="font-mono text-gray-800 break-all bg-white p-1 rounded border border-gray-200 block mt-0.5">
                  {selectedEvent.contentHash}
                </span>
              </div>

              {selectedEvent.prevHash && (
                <div>
                  <span className="text-gray-500 block">Previous Event Hash (Chain link):</span>
                  <span className="font-mono text-gray-800 break-all bg-white p-1 rounded border border-gray-200 block mt-0.5">
                    {selectedEvent.prevHash}
                  </span>
                </div>
              )}

              {/* Agent Narrative Section */}
              {selectedEvent.narrative && (
                <div className="p-2.5 rounded-lg bg-indigo-50 border border-indigo-200">
                  <span className="font-bold text-indigo-900 block mb-1">
                    Agent-Provided Narrative (Untrusted Claim):
                  </span>
                  <p className="text-indigo-950 font-serif italic">
                    "{selectedEvent.narrative}"
                  </p>
                  <span className="text-[10px] text-indigo-700 block mt-1">
                    * Transcripts and summaries are treated as narrative evidence, not verified execution proof.
                  </span>
                </div>
              )}

              {/* Raw JSON viewer with Redaction */}
              <div>
                <span className="text-gray-500 block mb-1 font-semibold">Raw Ingested Record:</span>
                <pre className="p-2 bg-gray-900 text-gray-100 rounded text-[11px] font-mono overflow-x-auto max-h-48 border border-gray-800">
                  {JSON.stringify(
                    redactionEnabled
                      ? redactSensitiveData(selectedEvent.raw)
                      : selectedEvent.raw,
                    null,
                    2
                  )}
                </pre>
              </div>
            </div>
          </div>
        ) : (
          <div className="hidden lg:flex lg:w-96 border-l border-gray-200 p-6 bg-gray-50/50 items-center justify-center text-center text-xs text-gray-400">
            Click any event on the timeline to inspect raw cryptographic hashes, payload fields, and narrative verification rationale.
          </div>
        )}
      </div>
    </section>
  );
};
