import React, { useState } from 'react';
import { useWalletStore } from '../store/walletStore';
import { AiTransparencyBadge } from './qms/AiTransparencyBadge';
import { HumanOversightGate } from './qms/HumanOversightGate';
import { walletApi } from '../api/client';
import type { PolicyDecision } from '../types';
import type { RiskAssessment } from './qms/HumanOversightGate';

export const ActionPanel: React.FC = () => {
  const { transfer, wrap, isLoading } = useWalletStore();
  const [mode, setMode] = useState<'TRANSFER' | 'WRAP'>('TRANSFER');

  // Form State
  const [to, setTo] = useState('');
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState<string | null>(null);

  // QMS State
  const [lastDecision, setLastDecision] = useState<PolicyDecision | null>(null);
  const [lastRiskLevel, setLastRiskLevel] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'>('LOW');
  const [oversightGate, setOversightGate] = useState<{
    isOpen: boolean;
    assessment: RiskAssessment | null;
    transaction: { to: string; amount: string };
  }>({ isOpen: false, assessment: null, transaction: { to: '', amount: '' } });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);

    try {
      if (mode === 'TRANSFER') {
        // Pre-simulate for QMS badge
        try {
          const simResult = await walletApi.simulate(to, amount);
          setLastDecision(simResult.decision);
          setLastRiskLevel(simResult.decision.allowed ? 'LOW' : 'HIGH');
        } catch {
          // Simulation failed — proceed without badge update
        }

        const txHash = await transfer(to, amount);
        setStatus(`Success! Tx: ${txHash.slice(0, 10)}...`);
      } else {
        await wrap(amount);
        setStatus('Success! ETH Wrapped.');
      }
      // Reset form
      setAmount('');
      if (mode === 'TRANSFER') setTo('');
    } catch (err: unknown) {
      // Check for 202 PENDING_HUMAN response (from axios error with response)
      const errorObj = err as {
        response?: { status?: number; data?: { status?: string; riskAssessment?: RiskAssessment } };
        status?: number;
        data?: { status?: string; riskAssessment?: RiskAssessment };
      };
      if (errorObj?.response?.status === 202 || errorObj?.status === 202) {
        const data = errorObj.response?.data || errorObj.data;
        if (data?.status === 'pending_human' && data.riskAssessment) {
          setOversightGate({
            isOpen: true,
            assessment: data.riskAssessment,
            transaction: { to, amount },
          });
          setStatus('Human oversight required. Review and approve the transaction.');
          return;
        }
      }
      setStatus('Operation failed. Check logs.');
    }
  };

  const handleOversightConfirm = async (reason: string) => {
    setOversightGate((prev) => ({ ...prev, isOpen: false }));
    setStatus(`Approved with reason: "${reason}". Transaction would proceed.`);
  };

  const handleOversightReject = (reason: string) => {
    setOversightGate((prev) => ({ ...prev, isOpen: false }));
    setStatus(`Rejected: "${reason}". Transaction cancelled.`);
  };

  return (
    <div className="bg-white rounded-xl shadow-md p-6">
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm font-medium text-gray-500">Actions</span>
        {lastDecision && (
          <AiTransparencyBadge decision={lastDecision} riskLevel={lastRiskLevel} />
        )}
      </div>
      <div className="flex space-x-4 mb-6 border-b border-gray-200">
        <button
          className={`pb-2 px-1 ${mode === 'TRANSFER' ? 'border-b-2 border-blue-500 text-blue-600 font-medium' : 'text-gray-500 hover:text-gray-700'}`}
          onClick={() => setMode('TRANSFER')}
        >
          Transfer
        </button>
        <button
          className={`pb-2 px-1 ${mode === 'WRAP' ? 'border-b-2 border-blue-500 text-blue-600 font-medium' : 'text-gray-500 hover:text-gray-700'}`}
          onClick={() => setMode('WRAP')}
        >
          Wrap ETH
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'TRANSFER' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Recipient Address
            </label>
            <input
              type="text"
              required
              placeholder="0x..."
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
          <input
            type="number"
            step="0.000000000000000001"
            required
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className={`w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white ${isLoading
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500'
            }`}
        >
          {isLoading ? 'Processing...' : mode === 'TRANSFER' ? 'Send Tokens' : 'Wrap ETH'}
        </button>

        {status && (
          <div
            className={`mt-4 p-3 rounded text-sm ${status.includes('Success') || status.includes('Approved') ? 'bg-green-50 text-green-700' : status.includes('oversight') ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'}`}
          >
            {status}
          </div>
        )}
      </form>

      {/* Human Oversight Gate (Art. 14) */}
      {oversightGate.assessment && (
        <HumanOversightGate
          isOpen={oversightGate.isOpen}
          assessment={oversightGate.assessment}
          transaction={oversightGate.transaction}
          onConfirm={handleOversightConfirm}
          onReject={handleOversightReject}
          onClose={() => setOversightGate((prev) => ({ ...prev, isOpen: false }))}
        />
      )}
    </div>
  );
};
