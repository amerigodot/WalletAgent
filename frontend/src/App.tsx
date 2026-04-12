import { useState } from 'react';
import { Dashboard } from './components/Dashboard';
import { ActionPanel } from './components/ActionPanel';
import { AuditFeed } from './components/AuditFeed';
import { PolicyPanel } from './components/PolicyPanel';
import { ZKProofPanel } from './components/ZKProofPanel';
import { SimulationPanel } from './components/SimulationPanel';
import { QMSAuditPanel } from './components/qms/QMSAuditPanel';
import { BatchPanel } from './components/BatchPanel';

type Tab = 'wallet' | 'policies' | 'zk-proof' | 'simulate' | 'qms' | 'batch';

const TABS: { id: Tab; label: string }[] = [
  { id: 'wallet', label: 'Wallet' },
  { id: 'policies', label: 'Policies' },
  { id: 'zk-proof', label: 'ZK Proof' },
  { id: 'simulate', label: 'Simulate' },
  { id: 'qms', label: 'AI QMS' },
  { id: 'batch', label: 'ERC-8211' },
];

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('wallet');

  return (
    <div className="min-h-screen bg-gray-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <header className="mb-8 text-center">
          <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">Agentic Wallet</h1>
          <p className="mt-2 text-lg text-gray-600">Control Plane for Autonomous Agents</p>
        </header>

        <nav className="flex space-x-1 bg-white rounded-xl shadow-sm p-1 mb-6">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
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
