import React from 'react';
import type { EvidencePostureKPIs } from '../../qms/types';

interface EvidencePostureSummaryProps {
  kpis: EvidencePostureKPIs;
}

export const EvidencePostureSummary: React.FC<EvidencePostureSummaryProps> = ({ kpis }) => {
  const cards = [
    {
      title: 'Total Events',
      value: kpis.totalEvents,
      subtext: 'Ingested trace timeline items',
      icon: (
        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      ),
      bg: 'bg-white',
      badgeColor: 'bg-gray-100 text-gray-800',
    },
    {
      title: 'Independently Verified',
      value: kpis.independentlyVerifiedEvents,
      subtext: 'Backed by broker/receipt checks',
      icon: (
        <svg className="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      bg: 'bg-emerald-50/50',
      badgeColor: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
    },
    {
      title: 'Unresolved Discrepancies',
      value: kpis.unresolvedDiscrepancies,
      subtext: 'Mismatches requiring review',
      icon: (
        <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      ),
      bg: 'bg-amber-50/50',
      badgeColor: 'bg-amber-100 text-amber-800 border border-amber-200',
    },
    {
      title: 'Critical Integrity Alerts',
      value: kpis.criticalIntegrityAlerts,
      subtext: 'Chain breaks & command spoofing',
      icon: (
        <svg className="w-5 h-5 text-rose-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.618 5.984A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016zM12 9v4m0 4h.01" />
        </svg>
      ),
      bg: kpis.criticalIntegrityAlerts > 0 ? 'bg-rose-50 border-rose-200' : 'bg-white',
      badgeColor: 'bg-rose-100 text-rose-800 border border-rose-200',
    },
    {
      title: 'Agents / Edges Observed',
      value: `${kpis.agentsObserved} / ${kpis.communicationEdgesObserved}`,
      subtext: 'Distinct identities & comm links',
      icon: (
        <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
      bg: 'bg-white',
      badgeColor: 'bg-indigo-100 text-indigo-800 border border-indigo-200',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
      {cards.map((c) => (
        <div
          key={c.title}
          className={`p-4 rounded-xl border border-gray-200 shadow-sm transition hover:shadow-md ${c.bg}`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              {c.title}
            </span>
            <div className="p-1.5 rounded-lg bg-gray-50 border border-gray-100">
              {c.icon}
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-gray-900 tracking-tight">
              {c.value}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1 truncate">{c.subtext}</p>
        </div>
      ))}
    </div>
  );
};
