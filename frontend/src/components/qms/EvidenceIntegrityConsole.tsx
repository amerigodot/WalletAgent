import React, { useState, useMemo, useCallback } from 'react';
import type {
  InvestigationCase,
  CorrelationResult,
  ImportedEvidenceBundle,
  AlertStatus,
} from '../../qms/types';
import { correlateEvidence } from '../../qms/correlation';
import { SYNTHETIC_DEMO_CASE } from '../../qms/sampleData';

import { HeaderState } from './HeaderState';
import { EvidencePostureSummary } from './EvidencePostureSummary';
import { AlertQueue } from './AlertQueue';
import { VerifiedTimeline } from './VerifiedTimeline';
import { CrossReferencePanel } from './CrossReferencePanel';
import { CoordinationPanel } from './CoordinationPanel';
import { EvidenceIntegrityPanel } from './EvidenceIntegrityPanel';
import { ImportModal } from './ImportModal';

type ConsoleTab = 'overview' | 'cross-reference' | 'coordination' | 'integrity';

export const EvidenceIntegrityConsole: React.FC = () => {
  // Current active case data
  const [currentCase, setCurrentCase] = useState<InvestigationCase>(SYNTHETIC_DEMO_CASE);
  const [datasetMode, setDatasetMode] = useState<'synthetic' | 'imported'>('synthetic');
  const [isCorrelating, setIsCorrelating] = useState<boolean>(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [redactionEnabled, setRedactionEnabled] = useState<boolean>(true);

  // Selected tool call and timeline event
  const [selectedToolCallId, setSelectedToolCallId] = useState<string | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ConsoleTab>('overview');

  // Compute correlation result
  const correlationResult: CorrelationResult = useMemo(() => {
    return correlateEvidence(
      currentCase.events,
      currentCase.edges,
      currentCase.id,
      datasetMode
    );
  }, [currentCase, datasetMode]);

  // Initial tool call selection
  React.useEffect(() => {
    if (!selectedToolCallId && correlationResult.crossReferenceItems.length > 0) {
      setSelectedToolCallId(correlationResult.crossReferenceItems[0].toolCallId);
    }
  }, [correlationResult, selectedToolCallId]);

  // Handler: Load Synthetic Case
  const handleLoadSynthetic = useCallback(() => {
    setIsCorrelating(true);
    setTimeout(() => {
      setCurrentCase(SYNTHETIC_DEMO_CASE);
      setDatasetMode('synthetic');
      setSelectedEventId(null);
      if (SYNTHETIC_DEMO_CASE.events.length > 0) {
        setSelectedToolCallId('TC-NORM-101');
      }
      setIsCorrelating(false);
    }, 200);
  }, []);

  // Handler: Ingest External JSON Bundle
  const handleImportBundle = useCallback((bundle: ImportedEvidenceBundle) => {
    setIsCorrelating(true);
    setTimeout(() => {
      const newCase: InvestigationCase = {
        id: bundle.caseId || `INV-IMPORTED-${Date.now()}`,
        title: bundle.description || 'Imported Evidence Bundle',
        description: 'Externally ingested trace records for correlation analysis',
        createdAt: bundle.exportedAt || new Date().toISOString(),
        events: bundle.events,
        edges: bundle.edges || [],
        claims: bundle.claims || [],
      };
      setCurrentCase(newCase);
      setDatasetMode('imported');
      setSelectedEventId(null);
      if (bundle.events.length > 0 && bundle.events[0].toolCallId) {
        setSelectedToolCallId(bundle.events[0].toolCallId);
      }
      setIsCorrelating(false);
    }, 200);
  }, []);

  // Handler: Manual Run Correlation
  const handleRunCorrelation = useCallback(() => {
    setIsCorrelating(true);
    setTimeout(() => {
      // Re-trigger correlation memo
      setCurrentCase((prev) => ({ ...prev }));
      setIsCorrelating(false);
    }, 250);
  }, []);

  // Handler: Update Alert Status
  const handleUpdateAlertStatus = useCallback((alertId: string, status: AlertStatus) => {
    // In a prototype, we can update alert status locally
    const alert = correlationResult.alerts.find((a) => a.id === alertId);
    if (alert) {
      alert.status = status;
      setCurrentCase((prev) => ({ ...prev }));
    }
  }, [correlationResult]);

  // Handler: Open Evidence from Alert Queue
  const handleSelectEvidence = useCallback((toolCallId?: string, eventIds?: string[]) => {
    if (toolCallId) {
      setSelectedToolCallId(toolCallId);
      setActiveTab('cross-reference');
    }
    if (eventIds && eventIds.length > 0) {
      setSelectedEventId(eventIds[0]);
    }
  }, []);

  return (
    <div className="space-y-6 pb-12">
      {/* Section A: Header State */}
      <HeaderState
        result={correlationResult}
        onLoadSynthetic={handleLoadSynthetic}
        onOpenImport={() => setIsImportModalOpen(true)}
        onRunCorrelation={handleRunCorrelation}
        isCorrelating={isCorrelating}
      />

      {/* Section B: Evidence Posture Summary KPIs */}
      <EvidencePostureSummary kpis={correlationResult.kpis} />

      {/* Section C: Alert Queue */}
      <AlertQueue
        alerts={correlationResult.alerts}
        onSelectEvidence={handleSelectEvidence}
        onUpdateAlertStatus={handleUpdateAlertStatus}
      />

      {/* Navigation Sub-Tabs for Section D, E, F, G */}
      <div className="bg-white border border-gray-200 rounded-xl p-1.5 shadow-sm flex flex-wrap gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`flex-1 min-w-32 py-2 px-3 text-xs font-bold rounded-lg transition ${
            activeTab === 'overview'
              ? 'bg-gray-900 text-white shadow-xs'
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
          }`}
        >
          Timeline & Detail Drawer
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('cross-reference')}
          className={`flex-1 min-w-32 py-2 px-3 text-xs font-bold rounded-lg transition ${
            activeTab === 'cross-reference'
              ? 'bg-gray-900 text-white shadow-xs'
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
          }`}
        >
          Claim vs Observed Reconciliation ({correlationResult.crossReferenceItems.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('coordination')}
          className={`flex-1 min-w-32 py-2 px-3 text-xs font-bold rounded-lg transition ${
            activeTab === 'coordination'
              ? 'bg-gray-900 text-white shadow-xs'
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
          }`}
        >
          Coordination & Channels ({correlationResult.communicationEdges.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('integrity')}
          className={`flex-1 min-w-32 py-2 px-3 text-xs font-bold rounded-lg transition ${
            activeTab === 'integrity'
              ? 'bg-gray-900 text-white shadow-xs'
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
          }`}
        >
          Chain of Custody & Hashes
        </button>
      </div>

      {/* Tab Panels */}
      {activeTab === 'overview' && (
        <VerifiedTimeline
          events={correlationResult.timelineEvents}
          selectedEventId={selectedEventId}
          onSelectEvent={setSelectedEventId}
          redactionEnabled={redactionEnabled}
          onToggleRedaction={() => setRedactionEnabled(!redactionEnabled)}
        />
      )}

      {activeTab === 'cross-reference' && (
        <CrossReferencePanel
          items={correlationResult.crossReferenceItems}
          selectedToolCallId={selectedToolCallId}
          onSelectToolCall={setSelectedToolCallId}
        />
      )}

      {activeTab === 'coordination' && (
        <CoordinationPanel
          edges={correlationResult.communicationEdges}
          events={correlationResult.timelineEvents}
        />
      )}

      {activeTab === 'integrity' && (
        <EvidenceIntegrityPanel events={correlationResult.timelineEvents} />
      )}

      {/* JSON Import Modal */}
      <ImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={handleImportBundle}
      />
    </div>
  );
};
