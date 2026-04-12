/**
 * ERC-8211 Smart Batching Panel
 * Dashboard tab for building, simulating, and submitting ERC-8211 smart batches.
 * Sections: Preset Builder, Step Editor, Simulation Result, Submit.
 */

import React, { useState } from 'react';

const API_BASE = '/agent';

type PresetType = 'recurring' | 'zk-gated' | 'a2a';

interface BatchStep {
  label: string;
  to: string | null;
  value: string;
  data: string;
  parameters: Array<{
    fetcherType: string;
    source: Record<string, unknown>;
    routeTo: string;
    constraint?: {
      op: string;
      value: string;
      value2?: string;
      revertMessage: string;
    };
  }>;
  isPredicate: boolean;
}

interface SmartBatch {
  id: string;
  label: string;
  steps: BatchStep[];
  policyDecision?: { allowed: boolean; violations: Array<{ reason: string }>; appliedPolicies: string[] };
  riskAssessment?: Record<string, unknown>;
  status: string;
  txHash?: string;
}

interface SimulationResult {
  willSucceed: boolean;
  estimatedGas: string;
  resolvedSteps: Array<{
    stepIndex: number;
    label: string;
    resolvedParameters: Record<string, string>;
    estimatedGasForStep: string;
  }>;
  constraintFailures: Array<{
    stepIndex: number;
    parameterIndex: number;
    resolvedValue: string;
    expectedConstraint: string;
    revertMessage: string;
  }>;
  policyViolations: string[];
}

/** Fetcher type badge colors and labels */
const FETCHER_LABELS: Record<string, { label: string; color: string }> = {
  literal: { label: 'Static', color: 'bg-gray-100 text-gray-600' },
  staticCall: { label: 'On-chain Read', color: 'bg-blue-100 text-blue-700' },
  onchainBalance: { label: 'Live Balance', color: 'bg-green-100 text-green-700' },
  zkProof: { label: 'ZK Verified', color: 'bg-purple-100 text-purple-700' },
};

export const BatchPanel: React.FC = () => {
  const [presetType, setPresetType] = useState<PresetType>('recurring');
  const [presetParams, setPresetParams] = useState({
    to: '',
    amountEth: '',
    balanceFloorEth: '',
    zkThreshold: '',
    jobContractAddress: '',
    specialistAddress: '',
    paymentEth: '',
  });

  const [batch, setBatch] = useState<SmartBatch | null>(null);
  const [simulation, setSimulation] = useState<SimulationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [pendingHuman, setPendingHuman] = useState<Record<string, unknown> | null>(null);

  const updateParam = (key: string, value: string) => {
    setPresetParams(prev => ({ ...prev, [key]: value }));
  };

  const buildPreset = async () => {
    setIsLoading(true);
    setError(null);
    setSimulation(null);
    setStatus(null);
    setPendingHuman(null);

    try {
      let body: Record<string, string> = {};
      switch (presetType) {
        case 'recurring':
          body = { to: presetParams.to, amountEth: presetParams.amountEth, balanceFloorEth: presetParams.balanceFloorEth };
          break;
        case 'zk-gated':
          body = { to: presetParams.to, amountEth: presetParams.amountEth, zkThreshold: presetParams.zkThreshold };
          break;
        case 'a2a':
          body = { jobContractAddress: presetParams.jobContractAddress, specialistAddress: presetParams.specialistAddress, paymentEth: presetParams.paymentEth };
          break;
      }

      const res = await fetch(`${API_BASE}/batch/preset/${presetType}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setBatch(data.batch);
      setStatus('Batch created from preset');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to build preset');
    } finally {
      setIsLoading(false);
    }
  };

  const simulateBatch = async () => {
    if (!batch) return;
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/batch/simulate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batch }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSimulation(data.simulation);
      setStatus('Simulation complete');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Simulation failed');
    } finally {
      setIsLoading(false);
    }
  };

  const submitBatch = async () => {
    if (!batch) return;
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/batch/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batch }),
      });
      const data = await res.json();

      if (res.status === 202) {
        setPendingHuman(data);
        setStatus('Awaiting human approval');
        return;
      }

      if (!res.ok) throw new Error(data.error);
      setBatch({ ...batch, txHash: data.txHash, status: 'confirmed' });
      setStatus(`Submitted! Tx: ${(data.txHash as string).slice(0, 12)}...`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* ─── Section 1: Preset Builder ─── */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">ERC-8211 Preset Builder</h3>
        <div className="flex space-x-2 mb-4">
          {(['recurring', 'zk-gated', 'a2a'] as PresetType[]).map(type => (
            <button
              key={type}
              onClick={() => setPresetType(type)}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                presetType === type
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {type === 'recurring' ? 'Recurring' : type === 'zk-gated' ? 'ZK-Gated' : 'A2A Settlement'}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3">
          {(presetType === 'recurring' || presetType === 'zk-gated') && (
            <>
              <input type="text" placeholder="Recipient (0x...)" value={presetParams.to}
                onChange={e => updateParam('to', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
              <input type="text" placeholder="Amount (ETH)" value={presetParams.amountEth}
                onChange={e => updateParam('amountEth', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
            </>
          )}
          {presetType === 'recurring' && (
            <input type="text" placeholder="Balance Floor (ETH)" value={presetParams.balanceFloorEth}
              onChange={e => updateParam('balanceFloorEth', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
          )}
          {presetType === 'zk-gated' && (
            <input type="text" placeholder="ZK Threshold (wei)" value={presetParams.zkThreshold}
              onChange={e => updateParam('zkThreshold', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
          )}
          {presetType === 'a2a' && (
            <>
              <input type="text" placeholder="Job Contract Address (0x...)" value={presetParams.jobContractAddress}
                onChange={e => updateParam('jobContractAddress', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
              <input type="text" placeholder="Specialist Address (0x...)" value={presetParams.specialistAddress}
                onChange={e => updateParam('specialistAddress', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
              <input type="text" placeholder="Payment (ETH)" value={presetParams.paymentEth}
                onChange={e => updateParam('paymentEth', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
            </>
          )}
          <button onClick={buildPreset} disabled={isLoading}
            className="w-full py-2 px-4 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed">
            {isLoading ? 'Building...' : 'Build Batch'}
          </button>
        </div>
      </div>

      {/* ─── Section 2: Step Editor ─── */}
      {batch && (
        <div className="bg-white rounded-xl shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Batch Steps <span className="text-sm text-gray-400 font-normal">({batch.steps.length} steps)</span>
          </h3>
          <div className="space-y-2">
            {batch.steps.map((step, i) => (
              <div key={i} className={`p-3 rounded-lg text-sm border ${
                step.isPredicate ? 'bg-yellow-50 border-yellow-200' : 'bg-gray-50 border-gray-200'
              }`}>
                <div className="font-medium text-gray-800">
                  {step.isPredicate ? 'Predicate' : `Step ${i + 1}`}: {step.label}
                </div>
                <div className="mt-1 space-y-1">
                  {step.parameters.map((param, pi) => {
                    const fetcher = FETCHER_LABELS[param.fetcherType] ?? { label: param.fetcherType, color: 'bg-gray-100 text-gray-600' };
                    return (
                      <div key={pi} className="flex items-center space-x-2 text-xs text-gray-500">
                        <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${fetcher.color}`}
                          title={`AI-resolved via ${param.fetcherType}`}>
                          {fetcher.label}
                        </span>
                        <span className="text-gray-400">-&gt;</span>
                        <span>{param.routeTo}</span>
                        {param.constraint && (
                          <span className="text-orange-600">
                            ({param.constraint.op} {param.constraint.value})
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <button onClick={simulateBatch} disabled={isLoading}
            className="mt-3 w-full py-2 px-4 bg-indigo-600 text-white rounded-md text-sm font-medium hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed">
            {isLoading ? 'Simulating...' : 'Simulate Batch'}
          </button>
        </div>
      )}

      {/* ─── Section 3: Simulation Result ─── */}
      {simulation && (
        <div className="bg-white rounded-xl shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Simulation Result</h3>
          <div className={`p-4 rounded-lg border ${
            simulation.willSucceed ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
          }`}>
            <div className="flex items-center justify-between mb-3">
              <span className={`text-sm font-semibold ${simulation.willSucceed ? 'text-green-700' : 'text-red-700'}`}>
                {simulation.willSucceed ? 'Simulation Passed' : 'Simulation Failed'}
              </span>
              <span className="text-xs text-gray-500">Gas: {simulation.estimatedGas}</span>
            </div>

            <div className="space-y-2">
              {simulation.resolvedSteps.map((rs) => (
                <div key={rs.stepIndex} className="p-2 bg-white rounded border border-gray-100 text-xs">
                  <div className="font-medium text-gray-700">{rs.label}</div>
                  {Object.entries(rs.resolvedParameters).map(([key, val]) => {
                    const step = batch?.steps[rs.stepIndex];
                    const param = step?.parameters[parseInt(key)];
                    const fetcher = param ? (FETCHER_LABELS[param.fetcherType] ?? { label: param.fetcherType, color: 'bg-gray-100 text-gray-600' }) : null;
                    return (
                      <div key={key} className="flex items-center space-x-2 mt-1">
                        <span className="text-gray-400">Param {key}:</span>
                        <span className="font-mono text-gray-600">{val}</span>
                        {fetcher && (
                          <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${fetcher.color}`}
                            title={`Resolved via ${param!.fetcherType}: ${val}`}>
                            {fetcher.label}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            {simulation.constraintFailures.length > 0 && (
              <div className="mt-3">
                <h5 className="text-xs font-semibold text-red-700 mb-1">Constraint Failures</h5>
                {simulation.constraintFailures.map((cf, i) => (
                  <div key={i} className="text-xs text-red-600 p-1">
                    Step {cf.stepIndex}, Param {cf.parameterIndex}: {cf.revertMessage}
                  </div>
                ))}
              </div>
            )}

            {simulation.policyViolations.length > 0 && (
              <div className="mt-3">
                <h5 className="text-xs font-semibold text-red-700 mb-1">Policy Violations</h5>
                {simulation.policyViolations.map((pv, i) => (
                  <div key={i} className="text-xs text-red-600 p-1">{pv}</div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── Section 4: Submit ─── */}
      {batch && simulation?.willSucceed && (
        <div className="bg-white rounded-xl shadow-md p-6">
          <button onClick={submitBatch} disabled={isLoading}
            className="w-full py-2 px-4 bg-green-600 text-white rounded-md text-sm font-medium hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed">
            {isLoading ? 'Submitting...' : 'Submit Batch'}
          </button>
        </div>
      )}

      {/* PENDING_HUMAN notice */}
      {pendingHuman && (
        <div className="bg-white rounded-xl shadow-md p-6 border-2 border-amber-300">
          <h3 className="text-lg font-semibold text-amber-800 mb-2">Human Oversight Required</h3>
          <p className="text-sm text-gray-600 mb-3">
            This batch requires human approval before execution (EU AI Act Art. 14).
          </p>
          <pre className="text-xs bg-gray-50 p-3 rounded overflow-auto max-h-40">
            {JSON.stringify(pendingHuman, null, 2)}
          </pre>
          <div className="flex space-x-3 mt-4">
            <button onClick={() => setPendingHuman(null)}
              className="flex-1 py-2 px-4 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50">
              Reject
            </button>
            <button onClick={() => { setPendingHuman(null); setStatus('Approved — resubmit to execute'); }}
              className="flex-1 py-2 px-4 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700">
              Approve
            </button>
          </div>
        </div>
      )}

      {/* Status/Error */}
      {status && (
        <div className={`p-3 rounded text-sm ${status.toLowerCase().includes('fail') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
          {status}
        </div>
      )}
      {error && <div className="p-3 rounded text-sm bg-red-50 text-red-700">{error}</div>}
    </div>
  );
};
