import React, { useState, useEffect } from 'react';
import { walletApi } from '../api/client';
import type { Policy, PolicyType } from '../types';

const POLICY_TYPE_LABELS: Record<PolicyType, string> = {
  SPEND_LIMIT: 'Spend Limit',
  ALLOWLIST: 'Allowlist',
  BLOCKLIST: 'Blocklist',
  TIME_WINDOW: 'Time Window',
  REQUIRE_ZK_PROOF: 'ZK Proof Required',
  MAX_GAS: 'Max Gas',
};

export const PolicyPanel: React.FC = () => {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const fetchPolicies = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await walletApi.getPolicies();
      setPolicies(data.policies);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load policies';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPolicies();
  }, []);

  const togglePolicy = async (policyId: string) => {
    const updated = policies.map((p) =>
      p.id === policyId ? { ...p, enabled: !p.enabled } : p,
    );
    setError(null);
    setSuccess(null);
    try {
      await walletApi.updatePolicies(updated);
      setPolicies(updated);
      const toggled = updated.find((p) => p.id === policyId);
      setSuccess(`${toggled?.name} ${toggled?.enabled ? 'enabled' : 'disabled'}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update policy';
      setError(message);
    }
  };

  const renderConfig = (policy: Policy) => {
    const config = policy.config;
    switch (policy.type) {
      case 'SPEND_LIMIT':
        return (
          <span className="text-xs text-gray-500">
            Max/tx: {(config as { maxPerTx: string }).maxPerTx} ETH | Daily: {(config as { maxPerDay: string }).maxPerDay} ETH
          </span>
        );
      case 'ALLOWLIST':
        return (
          <span className="text-xs text-gray-500">
            {((config as { addresses: string[] }).addresses || []).length} addresses
          </span>
        );
      case 'BLOCKLIST':
        return (
          <span className="text-xs text-gray-500">
            {((config as { addresses: string[] }).addresses || []).length} blocked
          </span>
        );
      case 'TIME_WINDOW':
        return (
          <span className="text-xs text-gray-500">
            {(config as { startHourUTC: number }).startHourUTC}:00-{(config as { endHourUTC: number }).endHourUTC}:00 UTC
          </span>
        );
      case 'REQUIRE_ZK_PROOF':
        return (
          <span className="text-xs text-gray-500">
            Threshold: {(config as { thresholdETH: string }).thresholdETH} ETH
          </span>
        );
      case 'MAX_GAS':
        return (
          <span className="text-xs text-gray-500">
            Max: {(config as { maxGwei: string }).maxGwei} Gwei
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-md p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-800">Policy Engine</h3>
        <button
          onClick={fetchPolicies}
          disabled={loading}
          className="text-sm text-blue-600 hover:text-blue-800"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 px-3 py-2 rounded text-sm mb-4">{error}</div>
      )}
      {success && (
        <div className="bg-green-50 text-green-700 px-3 py-2 rounded text-sm mb-4">{success}</div>
      )}

      {loading && policies.length === 0 ? (
        <div className="animate-pulse space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-gray-100 rounded-lg" />
          ))}
        </div>
      ) : policies.length === 0 ? (
        <p className="text-gray-500 text-sm text-center py-4">No policies configured.</p>
      ) : (
        <div className="space-y-3">
          {policies.map((policy) => (
            <div
              key={policy.id}
              className={`flex items-center justify-between p-3 rounded-lg border ${
                policy.enabled
                  ? 'bg-blue-50 border-blue-200'
                  : 'bg-gray-50 border-gray-200'
              }`}
            >
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-gray-900 text-sm">{policy.name}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-gray-200 text-gray-600">
                    {POLICY_TYPE_LABELS[policy.type] || policy.type}
                  </span>
                </div>
                <div className="mt-1">{renderConfig(policy)}</div>
              </div>
              <button
                onClick={() => togglePolicy(policy.id)}
                className={`ml-4 px-3 py-1 rounded text-xs font-medium ${
                  policy.enabled
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-gray-300 text-gray-700 hover:bg-gray-400'
                }`}
              >
                {policy.enabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
