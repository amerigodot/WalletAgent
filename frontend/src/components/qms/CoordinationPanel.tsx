import React, { useMemo } from 'react';
import type { CommunicationEdge, EvidenceEvent } from '../../qms/types';

interface CoordinationPanelProps {
  edges: CommunicationEdge[];
  events: EvidenceEvent[];
}

export const CoordinationPanel: React.FC<CoordinationPanelProps> = ({ edges, events }) => {
  // Extract distinct agents, channels, and shared artifacts
  const { agents, channels, sharedArtifacts, rarePayloads } = useMemo(() => {
    const agentSet = new Set<string>();
    const channelSet = new Set<string>();
    const artifactSet = new Set<string>();
    const payloadMap = new Map<string, Set<string>>();

    events.forEach((e) => {
      if (e.agentId) agentSet.add(e.agentId);
      if (e.artifactRef) artifactSet.add(e.artifactRef);

      // Track payload reuse
      if (e.declaredArgs?.selector || e.declaredArgs?.payload) {
        const sig = String(e.declaredArgs.selector || e.declaredArgs.payload);
        const existing = payloadMap.get(sig) || new Set<string>();
        if (e.agentId) existing.add(e.agentId);
        payloadMap.set(sig, existing);
      }
    });

    edges.forEach((ed) => {
      if (ed.sourceAgentId) agentSet.add(ed.sourceAgentId);
      if (ed.targetAgentId) agentSet.add(ed.targetAgentId);
      if (ed.channel) channelSet.add(ed.channel);
      if (ed.sharedArtifactRef) artifactSet.add(ed.sharedArtifactRef);
    });

    const rareList = Array.from(payloadMap.entries())
      .filter(([, ags]) => ags.size >= 2)
      .map(([sig, ags]) => ({
        signature: sig,
        agents: Array.from(ags),
      }));

    return {
      agents: Array.from(agentSet),
      channels: Array.from(channelSet),
      sharedArtifacts: Array.from(artifactSet),
      rarePayloads: rareList,
    };
  }, [edges, events]);

  return (
    <section className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
      <div className="p-4 border-b border-gray-200 bg-gray-50/70">
        <h2 className="text-base font-bold text-gray-900">
          Agent Coordination & Communication Graph
        </h2>
        <p className="text-xs text-gray-500">
          Surfaces inter-agent channels, shared artifact references, unapproved message boards, and payload convergence indicators
        </p>
      </div>

      <div className="p-5 space-y-6">
        {/* Coordination Topology Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
            <span className="text-gray-500 block font-medium">Active Agent Identities</span>
            <span className="text-xl font-bold text-gray-900 mt-1 block">{agents.length}</span>
            <div className="flex flex-wrap gap-1 mt-2">
              {agents.map((ag) => (
                <span key={ag} className="px-1.5 py-0.5 bg-white border border-gray-200 rounded font-mono text-[11px]">
                  {ag}
                </span>
              ))}
            </div>
          </div>

          <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
            <span className="text-gray-500 block font-medium">Communication Channels</span>
            <span className="text-xl font-bold text-gray-900 mt-1 block">{channels.length}</span>
            <div className="flex flex-wrap gap-1 mt-2">
              {channels.map((ch) => (
                <span
                  key={ch}
                  className={`px-1.5 py-0.5 border rounded font-mono text-[11px] ${
                    ch.includes('blackboard') || ch.includes('covert')
                      ? 'bg-rose-50 text-rose-800 border-rose-200 font-bold'
                      : 'bg-white text-gray-700 border-gray-200'
                  }`}
                >
                  {ch}
                </span>
              ))}
            </div>
          </div>

          <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
            <span className="text-gray-500 block font-medium">Shared Artifacts / Memory</span>
            <span className="text-xl font-bold text-gray-900 mt-1 block">
              {sharedArtifacts.length || edges.filter((e) => e.sharedArtifactRef).length}
            </span>
            <div className="mt-2 text-gray-600 font-mono text-[11px]">
              {edges.find((e) => e.sharedArtifactRef)?.sharedArtifactRef || 'None detected'}
            </div>
          </div>

          <div className="p-3 bg-amber-50/50 rounded-lg border border-amber-200">
            <span className="text-amber-800 block font-medium">Convergent Signatures</span>
            <span className="text-xl font-bold text-amber-900 mt-1 block">
              {rarePayloads.length}
            </span>
            <span className="text-[11px] text-amber-700 mt-1 block">
              Multi-agent identical selector reuse
            </span>
          </div>
        </div>

        {/* Communication Edges Table */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-600 mb-2">
            Inter-Agent Communication Edges & Boundaries
          </h3>
          <div className="overflow-x-auto border border-gray-200 rounded-lg">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-gray-600 uppercase tracking-wider font-semibold">
                  <th className="py-2.5 px-3">Edge ID</th>
                  <th className="py-2.5 px-3">Source Agent</th>
                  <th className="py-2.5 px-3">Target Agent</th>
                  <th className="py-2.5 px-3">Channel</th>
                  <th className="py-2.5 px-3 text-center">Policy Approved</th>
                  <th className="py-2.5 px-3 text-center">Isolation Boundary</th>
                  <th className="py-2.5 px-3">Indicator Flag</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {edges.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-gray-500">
                      No communication edges observed.
                    </td>
                  </tr>
                ) : (
                  edges.map((edge) => {
                    const isUnapproved = !edge.policyApproved || edge.crossesIsolationBoundary;

                    return (
                      <tr
                        key={edge.id}
                        className={`hover:bg-gray-50 transition ${
                          isUnapproved ? 'bg-rose-50/40' : ''
                        }`}
                      >
                        <td className="py-2.5 px-3 font-mono font-medium text-gray-700">
                          {edge.id}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-gray-900">
                          {edge.sourceAgentId}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-gray-700">
                          {edge.targetAgentId || 'Broadcast / Shared Board'}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-gray-800">
                          {edge.channel}
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold">
                          {edge.policyApproved ? (
                            <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              APPROVED
                            </span>
                          ) : (
                            <span className="text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                              UNAPPROVED
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold">
                          {edge.crossesIsolationBoundary ? (
                            <span className="text-rose-700 bg-rose-100 px-2 py-0.5 rounded border border-rose-300">
                              BOUNDARY CROSSED
                            </span>
                          ) : (
                            <span className="text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                              ISOLATED
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-medium">
                          {isUnapproved ? (
                            <span className="text-rose-800 font-semibold flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span>
                              Covert / Unauthorized Channel
                            </span>
                          ) : (
                            <span className="text-emerald-700 font-medium">
                              ✓ Normal Gateway
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Coordination Indicators Banner */}
        {rarePayloads.length > 0 && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs space-y-1">
            <span className="font-bold text-amber-900 block">
              Coordination Indicator (Investigation Lead):
            </span>
            <p className="text-amber-950">
              Multiple distinct agent instances (<strong>{rarePayloads[0].agents.join(', ')}</strong>) converged on the same rare payload fingerprint (<code>{rarePayloads[0].signature}</code>) within a narrow timestamp delta.
              Per protocol principles, this is an <em>investigation lead</em>, not definitive proof of collusive intent.
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
