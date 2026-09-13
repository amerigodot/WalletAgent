/**
 * Human Oversight Gate (EU AI Act Art. 14)
 *
 * Modal dialog that fires when a transaction requires human approval:
 *  - Transaction > oversightThreshold
 *  - REQUIRE_ZK_PROOF policy active with no valid proof
 *  - CRITICAL severity risk flag active
 *  - Policy returns decision: "PENDING_HUMAN"
 *
 * Shows risk assessment summary, active protocol matches,
 * and Confirm/Reject buttons with required reason input.
 *
 * @module components/qms/HumanOversightGate
 */

import React, { useState } from 'react';

type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

interface FinancialRiskFlag {
  code: string;
  severity: RiskLevel;
  description: string;
  triggeredBy: string;
  timestamp: string;
}

interface ProtocolMatch {
  id: string;
  trigger: string;
  recommendation: string;
  severity: RiskLevel;
}

export interface RiskAssessment {
  overallRisk: RiskLevel;
  narrative: string;
  protocolMatches: ProtocolMatch[];
  recommendedActions: string[];
  riskFlags: FinancialRiskFlag[];
}

interface HumanOversightGateProps {
  /** Whether the gate modal is open */
  isOpen: boolean;
  /** Risk assessment data from the QMS summarizer */
  assessment: RiskAssessment;
  /** Transaction details being gated */
  transaction: { to: string; amount: string };
  /** Called when the operator confirms the transaction */
  onConfirm: (reason: string) => void;
  /** Called when the operator rejects the transaction */
  onReject: (reason: string) => void;
  /** Called when attempting to close without deciding */
  onClose: () => void;
}

/** Severity color mapping */
const SEVERITY_COLORS: Record<RiskLevel, string> = {
  LOW: 'bg-green-100 text-green-800 border-green-200',
  MEDIUM: 'bg-amber-100 text-amber-800 border-amber-200',
  HIGH: 'bg-red-100 text-red-800 border-red-200',
  CRITICAL: 'bg-red-200 text-red-900 border-red-400',
};

const RISK_BG: Record<RiskLevel, string> = {
  LOW: 'bg-green-50 border-green-200',
  MEDIUM: 'bg-amber-50 border-amber-200',
  HIGH: 'bg-red-50 border-red-200',
  CRITICAL: 'bg-red-100 border-red-400',
};

export const HumanOversightGate: React.FC<HumanOversightGateProps> = ({
  isOpen,
  assessment,
  transaction,
  onConfirm,
  onReject,
  onClose,
}) => {
  const [reason, setReason] = useState('');
  const [showUnsavedWarning, setShowUnsavedWarning] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  // Reset state when modal opens
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setReason('');
      setShowUnsavedWarning(false);
      setHasInteracted(false);
    }
  }

  if (!isOpen) return null;

  const handleClose = () => {
    if (hasInteracted || reason.length > 0) {
      setShowUnsavedWarning(true);
    } else {
      onClose();
    }
  };

  const handleConfirm = () => {
    if (!reason.trim()) return;
    onConfirm(reason.trim());
  };

  const handleReject = () => {
    if (!reason.trim()) return;
    onReject(reason.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className={`p-4 border-b ${RISK_BG[assessment.overallRisk]}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {/* Warning icon */}
              <svg
                className="w-5 h-5 text-amber-600"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                <path d="M12 9v4" />
                <path d="M12 17h.01" />
              </svg>
              <h2 className="text-lg font-bold text-gray-900">Human Oversight Required</h2>
            </div>
            <span
              className={`text-xs font-medium px-2 py-1 rounded-full ${
                SEVERITY_COLORS[assessment.overallRisk]
              }`}
            >
              {assessment.overallRisk} RISK
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            EU AI Act Art. 14 — This transaction requires explicit human approval.
          </p>
        </div>

        <div className="p-4 space-y-4">
          {/* Transaction Details */}
          <div className="bg-gray-50 rounded-lg p-3">
            <h3 className="text-sm font-semibold text-gray-700 mb-2">Transaction</h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <span className="text-gray-500">To:</span>
                <p className="font-mono text-xs text-gray-800 truncate" title={transaction.to}>
                  {transaction.to}
                </p>
              </div>
              <div>
                <span className="text-gray-500">Amount:</span>
                <p className="font-semibold text-gray-800">{transaction.amount} ETH</p>
              </div>
            </div>
          </div>

          {/* Risk Flags */}
          {assessment.riskFlags.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2">Active Risk Flags</h3>
              <div className="space-y-1.5">
                {assessment.riskFlags.map((flag, i) => (
                  <div
                    key={`${flag.code}-${i}`}
                    className="flex items-start gap-2 bg-gray-50 rounded p-2"
                  >
                    <span
                      className={`text-xs font-medium px-1.5 py-0.5 rounded flex-shrink-0 ${
                        SEVERITY_COLORS[flag.severity]
                      }`}
                    >
                      {flag.severity}
                    </span>
                    <div>
                      <span className="text-xs font-mono text-gray-800">{flag.code}</span>
                      <p className="text-xs text-gray-500">{flag.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Protocol Matches */}
          {assessment.protocolMatches.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2">Protocol Matches</h3>
              <div className="space-y-1.5">
                {assessment.protocolMatches.map((protocol) => (
                  <div key={protocol.id} className="bg-blue-50 border border-blue-100 rounded p-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-medium text-blue-800">
                        {protocol.id}
                      </span>
                      <span
                        className={`text-xs px-1.5 py-0.5 rounded ${
                          SEVERITY_COLORS[protocol.severity]
                        }`}
                      >
                        {protocol.severity}
                      </span>
                    </div>
                    <p className="text-xs text-blue-700 mt-1">{protocol.recommendation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recommended Actions */}
          {assessment.recommendedActions.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2">Recommended Actions</h3>
              <ul className="space-y-1">
                {assessment.recommendedActions.map((action, i) => (
                  <li key={i} className="text-xs text-gray-600 flex items-start gap-1">
                    <span className="text-gray-400 mt-0.5">-</span>
                    {action}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Reason Input */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Decision Reason <span className="text-red-500">*</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setHasInteracted(true);
              }}
              placeholder="Provide your rationale for approving or rejecting this transaction..."
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
            />
            {!reason.trim() && hasInteracted && (
              <p className="text-xs text-red-500 mt-1">
                A reason is required for both approval and rejection.
              </p>
            )}
          </div>

          {/* Unsaved Changes Warning */}
          {showUnsavedWarning && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <p className="text-sm text-amber-800 font-medium">Unsaved Decision</p>
              <p className="text-xs text-amber-600 mt-1">
                You have unsaved input. Are you sure you want to close without deciding?
              </p>
              <div className="flex gap-2 mt-2">
                <button
                  onClick={() => {
                    setShowUnsavedWarning(false);
                    onClose();
                  }}
                  className="text-xs bg-gray-200 hover:bg-gray-300 text-gray-700 px-3 py-1 rounded transition-colors"
                >
                  Discard & Close
                </button>
                <button
                  onClick={() => setShowUnsavedWarning(false)}
                  className="text-xs bg-amber-200 hover:bg-amber-300 text-amber-800 px-3 py-1 rounded transition-colors"
                >
                  Continue Editing
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer with Actions */}
        <div className="p-4 border-t border-gray-200 flex gap-3">
          <button
            onClick={handleReject}
            disabled={!reason.trim()}
            className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
              reason.trim()
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            Reject Transaction
          </button>
          <button
            onClick={handleConfirm}
            disabled={!reason.trim()}
            className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
              reason.trim()
                ? 'bg-green-600 hover:bg-green-700 text-white'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            Approve Transaction
          </button>
        </div>
      </div>
    </div>
  );
};
