import React from 'react';
import type { CorrelationResult } from '../../qms/types';

interface HeaderStateProps {
  result: CorrelationResult;
  onLoadSynthetic: () => void;
  onOpenImport: () => void;
  onRunCorrelation: () => void;
  isCorrelating: boolean;
}

export const HeaderState: React.FC<HeaderStateProps> = ({
  result,
  onLoadSynthetic,
  onOpenImport,
  onRunCorrelation,
  isCorrelating,
}) => {
  const getStatusBadge = () => {
    switch (result.overallState) {
      case 'VERIFIED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-900 border border-emerald-300">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            VERIFIED
          </span>
        );
      case 'PARTIALLY_VERIFIED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-300">
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            PARTIALLY VERIFIED
          </span>
        );
      case 'INTEGRITY_ALERT':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-900 border border-rose-300 animate-pulse">
            <span className="w-2 h-2 rounded-full bg-rose-600"></span>
            INTEGRITY ALERT
          </span>
        );
    }
  };

  const getModeBadge = () => {
    if (result.datasetMode === 'synthetic') {
      return (
        <span className="px-2.5 py-0.5 rounded text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">
          Synthetic demo
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200">
        Imported evidence
      </span>
    );
  };

  return (
    <header className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Title & Metadata */}
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
              WalletAgent QMS
            </span>
            {getModeBadge()}
            {getStatusBadge()}
          </div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">
            Evidence Integrity Console
          </h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 mt-1">
            <span>
              Case ID: <strong className="font-mono text-gray-700">{result.investigationId}</strong>
            </span>
            <span>•</span>
            <span>
              Analyzed:{' '}
              <strong className="text-gray-700">
                {new Date(result.analyzedAt).toLocaleTimeString()}
              </strong>
            </span>
            <span>•</span>
            <span className="text-gray-400">Deterministic Client-Side Engine</span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onLoadSynthetic}
            className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition shadow-sm"
          >
            Load synthetic case
          </button>
          <button
            type="button"
            onClick={onOpenImport}
            className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition shadow-sm"
          >
            Import JSON
          </button>
          <button
            type="button"
            onClick={onRunCorrelation}
            disabled={isCorrelating}
            className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 rounded-lg transition shadow-sm flex items-center gap-1.5"
          >
            {isCorrelating ? (
              <>
                <svg className="animate-spin h-3.5 w-3.5 text-white" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                </svg>
                Correlating...
              </>
            ) : (
              <>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Run correlation
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
