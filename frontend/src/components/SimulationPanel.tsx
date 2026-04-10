import React, { useState } from 'react';
import { walletApi } from '../api/client';
import type { PolicyDecision } from '../types';

export const SimulationPanel: React.FC = () => {
  const [to, setTo] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [decision, setDecision] = useState<PolicyDecision | null>(null);

  const simulate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setDecision(null);

    try {
      const response = await walletApi.simulate(to, amount);
      setDecision(response.decision);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Simulation failed';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-md p-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">Transaction Simulator</h3>
      <p className="text-sm text-gray-500 mb-4">
        Test transactions against active policies without executing them on-chain.
      </p>

      {error && (
        <div className="bg-red-50 text-red-700 px-3 py-2 rounded text-sm mb-4">{error}</div>
      )}

      <form onSubmit={simulate} className="space-y-4 mb-4">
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
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-amber-500 focus:border-amber-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Amount (ETH)</label>
          <input
            type="number"
            step="0.000000000000000001"
            required
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-amber-500 focus:border-amber-500"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`w-full py-2 px-4 rounded-md shadow-sm text-sm font-medium text-white ${
            loading
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-amber-600 hover:bg-amber-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500'
          }`}
        >
          {loading ? 'Simulating...' : 'Simulate Transaction'}
        </button>
      </form>

      {decision && (
        <div
          className={`rounded-lg p-4 ${
            decision.allowed ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
          }`}
        >
          <div className="flex items-center gap-2 mb-2">
            <span
              className={`text-lg font-bold ${decision.allowed ? 'text-green-700' : 'text-red-700'}`}
            >
              {decision.allowed ? 'ALLOWED' : 'BLOCKED'}
            </span>
          </div>

          <p className="text-xs text-gray-500 mb-2">
            Policies checked: {decision.appliedPolicies.join(', ') || 'none'}
          </p>

          {decision.violations.length > 0 && (
            <div className="space-y-2 mt-3">
              <p className="text-sm font-medium text-red-700">Violations:</p>
              {decision.violations.map((v, i) => (
                <div key={i} className="text-sm bg-white rounded p-2 border border-red-100">
                  <span className="font-medium text-red-800">{v.policyName}</span>
                  <p className="text-red-600 text-xs mt-0.5">{v.reason}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
