import { useState } from 'react';
import { Dashboard } from './components/Dashboard';
import { ActionPanel } from './components/ActionPanel';
import { AuditFeed } from './components/AuditFeed';
import { PolicyPanel } from './components/PolicyPanel';
import { ZKProofPanel } from './components/ZKProofPanel';
import { SimulationPanel } from './components/SimulationPanel';
import { QMSAuditPanel } from './components/qms/QMSAuditPanel';
import { EvidenceIntegrityConsole } from './components/qms/EvidenceIntegrityConsole';
import { BatchPanel } from './components/BatchPanel';

type Tab = 'wallet' | 'policies' | 'zk-proof' | 'simulate' | 'qms' | 'evidence-console' | 'batch';

const TABS: { id: Tab; label: string }[] = [
  { id: 'wallet', label: 'Wallet' },
  { id: 'evidence-console', label: 'Evidence Console' },
  { id: 'policies', label: 'Policies' },
  { id: 'zk-proof', label: 'ZK Proof' },
  { id: 'simulate', label: 'Simulate' },
  { id: 'qms', label: 'AI QMS' },
  { id: 'batch', label: 'ERC-8211' },
];

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('wallet');

  return (
    <div className="min-h-screen bg-gray-100 py-8 px-3 sm:px-6 lg:px-8">
      <div className={`${activeTab === 'evidence-console' ? 'max-w-6xl' : 'max-w-3xl'} mx-auto transition-all duration-200`}>
        <header className="mb-6 text-center">
          <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">Agentic Wallet</h1>
          <p className="mt-1 text-base text-gray-600">Control Plane for Autonomous Agents</p>
        </header>

        <nav className="flex space-x-1 bg-white rounded-xl shadow-sm p-1 mb-6 overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 min-w-24 py-2 px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <main className="space-y-6">
          {activeTab === 'wallet' && (
            <>
              <Dashboard />
              <ActionPanel />
              <AuditFeed />
            </>
          )}

          {activeTab === 'evidence-console' && <EvidenceIntegrityConsole />}

          {activeTab === 'policies' && <PolicyPanel />}

          {activeTab === 'zk-proof' && <ZKProofPanel />}

          {activeTab === 'simulate' && <SimulationPanel />}

          {activeTab === 'qms' && <QMSAuditPanel />}

          {activeTab === 'batch' && <BatchPanel />}
        </main>

        <footer className="mt-12 text-center text-sm text-gray-500">
          <p>Powered by Agent Wallet Protocol</p>
        </footer>
      </div>
    </div>
  );
}

export default App;
