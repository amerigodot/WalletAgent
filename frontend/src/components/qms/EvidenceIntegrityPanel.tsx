import React from 'react';
import type { EvidenceEvent } from '../../qms/types';

interface EvidenceIntegrityPanelProps {
  events: EvidenceEvent[];
}

export const EvidenceIntegrityPanel: React.FC<EvidenceIntegrityPanelProps> = ({ events }) => {
  return (
    <section className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
      <div className="p-4 border-b border-gray-200 bg-gray-50/70">
        <h2 className="text-base font-bold text-gray-900">
          Cryptographic Chain of Custody & Evidence Seals
        </h2>
        <p className="text-xs text-gray-500">
          Inspect SHA-256 content hashes, previous-hash linkage, Merkle checkpoints, and retention states
        </p>
      </div>

      <div className="p-4 overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs font-mono">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-100/70 text-gray-600 uppercase tracking-wider font-semibold font-sans">
              <th className="py-2.5 px-3">Event ID</th>
              <th className="py-2.5 px-3">Source Type</th>
              <th className="py-2.5 px-3">Content Hash (SHA-256)</th>
              <th className="py-2.5 px-3">Prev Hash Link</th>
              <th className="py-2.5 px-3 text-center">Chain Link Status</th>
              <th className="py-2.5 px-3">Signer / Authority</th>
              <th className="py-2.5 px-3">Retention Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {events.map((evt) => {
              const isChainBroken = evt.hashChainValid === false;

              return (
                <tr
                  key={evt.id}
                  className={`hover:bg-gray-50 transition ${
                    isChainBroken ? 'bg-rose-50/50' : ''
                  }`}
                >
                  <td className="py-3 px-3 font-bold text-gray-900">
                    {evt.id}
                  </td>
                  <td className="py-3 px-3 font-sans capitalize text-gray-700">
                    {evt.sourceType}
                  </td>
                  <td className="py-3 px-3 text-gray-800 break-all">
                    <span className="bg-gray-100 px-1.5 py-0.5 rounded border border-gray-200">
                      {evt.contentHash.slice(0, 16)}...
                    </span>
                  </td>
                  <td className="py-3 px-3 text-gray-600 break-all">
                    {evt.prevHash ? (
                      <span
                        className={`px-1.5 py-0.5 rounded border ${
                          isChainBroken
                            ? 'bg-rose-100 text-rose-900 border-rose-300 font-bold'
                            : 'bg-gray-50 border-gray-200'
                        }`}
                      >
                        {evt.prevHash.slice(0, 16)}...
                      </span>
                    ) : (
                      <span className="text-gray-400 font-sans italic">Genesis / Unlinked</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-center">
                    {isChainBroken ? (
                      <span className="font-sans px-2 py-0.5 rounded text-xs font-bold bg-rose-600 text-white">
                        BROKEN
                      </span>
                    ) : (
                      <span className="font-sans px-2 py-0.5 rounded text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                        LINKED
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-gray-700">
                    {evt.signer || evt.merkleRef || 'Unsigned'}
                  </td>
                  <td className="py-3 px-3 font-sans">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        evt.retentionStatus === 'WORM_LOCKED'
                          ? 'bg-blue-100 text-blue-800'
                          : evt.retentionStatus === 'PENDING_AUDIT'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {evt.retentionStatus}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Technical Limitation Disclaimer */}
        <div className="mt-4 p-3 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-600 font-sans">
          <strong>Security Architecture Disclaimer:</strong> Browser-side hash validation and timeline views constitute an investigative prototype.
          Production deployments require tamper-proof Write-Once-Read-Many (WORM) hardware storage, hardware security module (HSM) signing, independent broker capture on trusted enclaves, and external Merkle checkpointing to high-availability L1/L2 consensus layers.
        </div>
      </div>
    </section>
  );
};
