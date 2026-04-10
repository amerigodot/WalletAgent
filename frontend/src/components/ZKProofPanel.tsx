import React, { useState } from 'react';
import { walletApi } from '../api/client';
import type { ProofPackage } from '../types';

interface ProofHistoryEntry {
  timestamp: string;
  threshold: string;
  nullifier: string;
  verified?: boolean;
}

export const ZKProofPanel: React.FC = () => {
  const [threshold, setThreshold] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastProof, setLastProof] = useState<ProofPackage | null>(null);
  const [verifyResult, setVerifyResult] = useState<{ valid: boolean; message: string } | null>(null);
  const [history, setHistory] = useState<ProofHistoryEntry[]>([]);

  const generateProof = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setVerifyResult(null);

    try {
      const response = await walletApi.proveWealth(threshold);
      setLastProof(response.proof);
      setHistory((prev) => [
        {
          timestamp: response.proof.generatedAt,
          threshold,
          nullifier: response.nullifier.slice(0, 18) + '...',
        },
        ...prev,
      ]);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Proof generation failed';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const verifyProof = async () => {
    if (!lastProof) return;
    setLoading(true);
    setError(null);

    try {
      const response = await walletApi.verifyWealth(lastProof);
      setVerifyResult({
        valid: response.valid,
        message: response.valid
          ? `Proof valid: balance >= ${response.signals.threshold} wei`
          : 'Proof verification failed',
      });
      // Update the most recent history entry
      setHistory((prev) => {
        const updated = [...prev];
        if (updated.length > 0) {
          updated[0] = { ...updated[0], verified: response.valid };
        }
        return updated;
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Verification failed';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-md p-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">ZK Proof-of-Wealth</h3>

      {error && (
        <div className="bg-red-50 text-red-700 px-3 py-2 rounded text-sm mb-4">{error}</div>
      )}

      <form onSubmit={generateProof} className="space-y-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Minimum Balance Threshold (ETH)
          </label>
          <input
            type="number"
            step="0.000000000000000001"
            required
            placeholder="0.01"
            value={threshold}
            onChange={(e) => setThreshold(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500"
          />
          <p className="mt-1 text-xs text-gray-500">
            Prove your balance exceeds this threshold without revealing the exact amount.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className={`flex-1 py-2 px-4 rounded-md shadow-sm text-sm font-medium text-white ${
              loading
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500'
            }`}
          >
            {loading ? 'Processing...' : 'Generate Proof'}
          </button>

          {lastProof && (
            <button
              type="button"
              onClick={verifyProof}
              disabled={loading}
              className={`flex-1 py-2 px-4 rounded-md shadow-sm text-sm font-medium ${
                loading
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-green-100 text-green-800 hover:bg-green-200 border border-green-300'
              }`}
            >
              Verify Last Proof
            </button>
          )}
        </div>
      </form>

      {verifyResult && (
        <div
          className={`px-4 py-3 rounded mb-4 text-sm ${
            verifyResult.valid ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
          }`}
        >
          {verifyResult.valid ? 'Valid' : 'Invalid'}: {verifyResult.message}
        </div>
      )}

      {lastProof && (
        <div className="bg-gray-50 rounded-lg p-3 mb-4">
          <p className="text-xs font-medium text-gray-600 mb-1">Last Proof</p>
          <div className="text-xs font-mono text-gray-500 space-y-1">
            <p>Nullifier: {lastProof.publicSignals.nullifierHash.slice(0, 22)}...</p>
            <p>Threshold: {lastProof.publicSignals.threshold} wei</p>
            <p>Protocol: {lastProof.proof.protocol} / {lastProof.proof.curve}</p>
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div>
          <p className="text-sm font-medium text-gray-700 mb-2">Proof History</p>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {history.map((entry, i) => (
              <div
                key={i}
                className="flex items-center justify-between text-xs p-2 bg-gray-50 rounded border border-gray-100"
              >
                <div>
                  <span className="text-gray-600">{entry.threshold} ETH</span>
                  <span className="ml-2 font-mono text-gray-400">{entry.nullifier}</span>
                </div>
                {entry.verified !== undefined && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      entry.verified
                        ? 'bg-green-100 text-green-700'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {entry.verified ? 'Valid' : 'Invalid'}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
