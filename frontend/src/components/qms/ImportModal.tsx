import React, { useState } from 'react';
import type { ImportedEvidenceBundle } from '../../qms/types';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (bundle: ImportedEvidenceBundle) => void;
}

export const ImportModal: React.FC<ImportModalProps> = ({ isOpen, onClose, onImport }) => {
  const [rawText, setRawText] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setRawText(content);
      setErrorMessage(null);
    };
    reader.onerror = () => {
      setErrorMessage('Failed to read file from disk.');
    };
    reader.readAsText(file);
  };

  const handleProcessImport = () => {
    setErrorMessage(null);
    if (!rawText.trim()) {
      setErrorMessage('Please paste or upload a JSON evidence bundle.');
      return;
    }

    try {
      const parsed = JSON.parse(rawText);

      // Schema validation
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Imported data must be a valid JSON object.');
      }

      if (!Array.isArray(parsed.events)) {
        throw new Error("Missing required 'events' array in evidence bundle.");
      }

      for (let i = 0; i < parsed.events.length; i++) {
        const evt = parsed.events[i];
        if (!evt.id || !evt.timestamp || !evt.eventType || !evt.sourceType) {
          throw new Error(
            `Event at index ${i} is missing required fields (id, timestamp, eventType, sourceType).`
          );
        }
      }

      const bundle: ImportedEvidenceBundle = {
        version: parsed.version || '1.0.0',
        caseId: parsed.caseId || `INV-IMPORTED-${Date.now()}`,
        description: parsed.description || 'Imported external investigator bundle',
        exportedAt: parsed.exportedAt || new Date().toISOString(),
        events: parsed.events,
        edges: Array.isArray(parsed.edges) ? parsed.edges : [],
        claims: Array.isArray(parsed.claims) ? parsed.claims : [],
      };

      onImport(bundle);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Invalid JSON format or corrupted payload';
      setErrorMessage(msg);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-900">Import Evidence Bundle (JSON)</h2>
            <p className="text-xs text-gray-500">
              Ingest external agent activity logs and broker traces for automated discrepancy correlation
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 font-bold text-lg"
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
          {/* File Picker */}
          <div>
            <label className="font-semibold text-gray-700 block mb-1.5">
              Upload JSON file:
            </label>
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleFileUpload}
              className="block w-full text-xs text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
            />
          </div>

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-gray-200"></div>
            <span className="flex-shrink mx-3 text-gray-400 font-semibold text-[10px] uppercase">
              Or paste JSON directly
            </span>
            <div className="flex-grow border-t border-gray-200"></div>
          </div>

          {/* Text Area */}
          <div>
            <textarea
              rows={8}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`{\n  "version": "1.0.0",\n  "caseId": "INV-EXT-992",\n  "events": [\n    {\n      "id": "EVT-1",\n      "timestamp": "2026-09-12T10:00:00Z",\n      "runId": "RUN-1",\n      "sourceType": "agent",\n      "eventType": "agent_tool_call",\n      "summary": "Sample transfer",\n      "contentHash": "...",\n      "raw": {}\n    }\n  ]\n}`}
              className="w-full p-2.5 font-mono text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-gray-50"
            />
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs flex items-start gap-2">
              <span className="font-bold text-rose-600">✕</span>
              <div>
                <strong className="block">Ingestion Error:</strong>
                <span>{errorMessage}</span>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-gray-200 bg-gray-50 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleProcessImport}
            className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition shadow-sm"
          >
            Validate & Correlate
          </button>
        </div>
      </div>
    </div>
  );
};
