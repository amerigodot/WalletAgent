/**
 * AI Transparency Badge (EU AI Act Art. 13 & 50)
 *
 * Badge component that discloses AI system involvement in financial decisions.
 * Opens a popover with EU AI Act compliance information:
 *  - Zero-Knowledge Execution disclosure
 *  - System Limitations
 *  - Human Oversight Required (Art. 14)
 *  - QMS Version + link to governing document
 *
 * Mirrors the cannabis-wellness-tracker's AiTransparencyBadge.tsx.
 *
 * @module components/qms/AiTransparencyBadge
 */

import React, { useState, useRef, useEffect } from 'react';
import type { PolicyDecision } from '../../types';

/** Risk severity levels */
type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

interface AiTransparencyBadgeProps {
  /** The policy decision associated with this AI-assisted action */
  decision: PolicyDecision;
  /** Current risk level for color coding */
  riskLevel: RiskLevel;
}

/** Badge color mapping by risk level */
const RISK_COLORS: Record<RiskLevel, { bg: string; text: string; border: string; dot: string }> = {
  LOW: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200', dot: 'bg-green-500' },
  MEDIUM: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-500' },
  HIGH: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', dot: 'bg-red-500' },
  CRITICAL: { bg: 'bg-red-100', text: 'text-red-900', border: 'border-red-400', dot: 'bg-red-700' },
};

/** QMS version — should match backend */
const QMS_VERSION = '1.0.0';

export const AiTransparencyBadge: React.FC<AiTransparencyBadgeProps> = ({
  decision,
  riskLevel,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const colors = RISK_COLORS[riskLevel];

  // Close popover on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(event.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  return (
    <div className="relative inline-block">
      {/* Badge Trigger */}
      <button
        ref={buttonRef}
        onClick={() => setIsOpen(!isOpen)}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer
          ${colors.bg} ${colors.text} ${colors.border}
          hover:opacity-80`}
        title="AI-Assisted Decision — Click for details"
      >
        {/* BrainCircuit icon (inline SVG) */}
        <svg
          className="w-3.5 h-3.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z" />
          <path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z" />
          <path d="M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4" />
          <path d="M17.599 6.5a3 3 0 0 0 .399-1.375" />
          <path d="M6.003 5.125A3 3 0 0 0 6.401 6.5" />
          <path d="M3.477 10.896a4 4 0 0 1 .585-.396" />
          <path d="M19.938 10.5a4 4 0 0 1 .585.396" />
          <path d="M6 18a4 4 0 0 1-1.967-.516" />
          <path d="M19.967 17.484A4 4 0 0 1 18 18" />
        </svg>
        <span className={`w-1.5 h-1.5 rounded-full ${colors.dot}`} />
        AI-Assisted
      </button>

      {/* Popover */}
      {isOpen && (
        <div
          ref={popoverRef}
          className="absolute z-50 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 p-4 right-0"
        >
          <h3 className="font-semibold text-gray-900 text-sm mb-3">
            AI-Assisted Decision Disclosure
          </h3>
          <p className="text-xs text-gray-500 mb-3">
            EU AI Act Art. 13 & 50 — Transparency Obligation
          </p>

          <div className="space-y-3">
            {/* Zero-Knowledge Execution */}
            <div className="flex gap-2">
              <svg
                className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <div>
                <p className="text-xs font-medium text-gray-800">Zero-Knowledge Execution</p>
                <p className="text-xs text-gray-500">
                  Private key and balance never leave the device. ZK proofs verify wealth without revealing amounts.
                </p>
              </div>
            </div>

            {/* System Limitations */}
            <div className="flex gap-2">
              <svg
                className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m3 21 1.9-5.7a8.5 8.5 0 1 1 3.8 3.8z" />
              </svg>
              <div>
                <p className="text-xs font-medium text-gray-800">System Limitations</p>
                <p className="text-xs text-gray-500">
                  The policy engine is a Clinical Decision Support (CDS) tool for financial decisions, not a substitute for human oversight. May not account for all risk factors.
                </p>
              </div>
            </div>

            {/* Human Oversight Required */}
            <div className="flex gap-2">
              <svg
                className="w-4 h-4 text-purple-500 mt-0.5 flex-shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
                <path d="M14 2v4a2 2 0 0 0 2 2h4" />
                <path d="m9 15 2 2 4-4" />
              </svg>
              <div>
                <p className="text-xs font-medium text-gray-800">Human Oversight Required (Art. 14)</p>
                <p className="text-xs text-gray-500">
                  Transactions above the oversight threshold require explicit human confirmation before execution.
                </p>
              </div>
            </div>
          </div>

          {/* Decision Details */}
          <div className="mt-3 pt-3 border-t border-gray-100">
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-500">Decision</span>
              <span
                className={`font-medium ${
                  decision.allowed ? 'text-green-600' : 'text-red-600'
                }`}
              >
                {decision.allowed ? 'ALLOWED' : 'BLOCKED'}
              </span>
            </div>
            {decision.violations.length > 0 && (
              <div className="mt-1">
                <span className="text-xs text-gray-500">Violations:</span>
                <ul className="mt-0.5 space-y-0.5">
                  {decision.violations.map((v, i) => (
                    <li key={i} className="text-xs text-red-600">
                      {v.policyName}: {v.reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex items-center justify-between text-xs mt-2">
              <span className="text-gray-500">Policies evaluated</span>
              <span className="text-gray-700">{decision.appliedPolicies.length}</span>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between">
            <span className="text-xs text-gray-400">QMS v{QMS_VERSION}</span>
            <a
              href="/AI_QMS.md"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-blue-500 hover:text-blue-700 underline"
            >
              Full QMS Documentation
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
