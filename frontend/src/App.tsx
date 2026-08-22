import { useState } from 'react';
import { Activity, Cpu, Zap, Settings, LayoutDashboard, MapPin, Target, Sliders, Wallet, Layers } from 'lucide-react';
import {
  ExecutiveOverviewTab,
  ZoneMapTab,
  MarketSuitabilityTab,
  ExpansionSimulatorTab,
  LiveMonitorTab,
  ModelDiagnosticsTab
} from './components/DashboardTabs';
import { FamilyExpenseApp } from './components/FamilyExpenseApp';

const STATES: Record<string, string> = {
  'KA': 'Karnataka',
  'MH': 'Maharashtra',
  'GJ': 'Gujarat',
  'TN': 'Tamil Nadu',
  'UP': 'Uttar Pradesh',
};

type Tab = 'executive' | 'map' | 'market' | 'simulator' | 'monitor' | 'audit';
type ProjectMode = 'grid' | 'family_expense';

function App() {
  const [projectMode, setProjectMode] = useState<ProjectMode>('family_expense'); // Default to new Family Expense AI App
  const [selectedState, setSelectedState] = useState('KA');
  const [activeTab, setActiveTab] = useState<Tab>('executive');

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'executive', label: '🏛️ State Executive Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'map', label: '🗺️ Micro-Zone Grid Map', icon: <MapPin className="w-4 h-4" /> },
    { id: 'market', label: '📊 Market & Investment Planner', icon: <Target className="w-4 h-4" /> },
    { id: 'simulator', label: '🎛️ What-If Expansion Simulator', icon: <Sliders className="w-4 h-4" /> },
    { id: 'monitor', label: '📡 Live Renewable Monitor', icon: <Activity className="w-4 h-4" /> },
    { id: 'audit', label: '🔬 ML Engine & Data Audit', icon: <Cpu className="w-4 h-4" /> },
  ];

  return (
    <div className="flex h-screen bg-transparent overflow-hidden text-slate-200">

      {/* Sidebar */}
      <aside className="w-72 glass-card m-4 rounded-2xl flex flex-col shadow-2xl z-10">
        <div className="p-6 border-b border-white/10">
          <div className="flex items-center gap-3 text-electric-blue mb-1">
            <Zap className="w-8 h-8 text-cyan-400" />
            <h1 className="text-xl font-bold tracking-tight text-white">AI Studio</h1>
          </div>
          <p className="text-xs text-slate-400 leading-snug">Multi-Domain AI & Automation Engine</p>
        </div>

        <div className="p-5 flex-1 space-y-6 overflow-y-auto custom-scrollbar">
          
          {/* PROJECT MODE SELECTOR */}
          <div className="space-y-2">
            <h2 className="text-xs font-semibold text-slate-400 flex items-center gap-2 uppercase tracking-wider">
              <Layers className="w-3.5 h-3.5 text-cyan-400" /> Active AI Suite
            </h2>
            <div className="space-y-1 bg-slate-900/80 p-1.5 rounded-xl border border-slate-800">
              <button
                onClick={() => setProjectMode('family_expense')}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                  projectMode === 'family_expense'
                    ? 'bg-cyan-400 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Wallet className="w-4 h-4" /> Family Expense AI (n8n)
              </button>
              <button
                onClick={() => setProjectMode('grid')}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                  projectMode === 'grid'
                    ? 'bg-amber-400 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Zap className="w-4 h-4" /> Bharat Grid Intelligence
              </button>
            </div>
          </div>

          {/* GRID DASHBOARD NAVIGATION (Visible when Grid mode active) */}
          {projectMode === 'grid' && (
            <>
              <div className="space-y-2">
                <h2 className="text-xs font-semibold text-slate-400 flex items-center gap-2 uppercase tracking-wider">
                  <Settings className="w-3.5 h-3.5" /> Target Region
                </h2>
                <div className="space-y-1">
                  <select
                    value={selectedState}
                    onChange={(e) => setSelectedState(e.target.value)}
                    className="w-full bg-slate-800/80 border border-slate-700 rounded-lg p-2.5 text-sm font-semibold text-white focus:ring-2 focus:ring-electric-blue focus:border-transparent outline-none transition-all cursor-pointer"
                  >
                    {Object.entries(STATES).map(([code, name]) => (
                      <option key={code} value={code}>{name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <nav className="space-y-1">
                {tabs.map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all text-left ${
                      activeTab === tab.id
                        ? 'bg-electric-blue/20 text-electric-blue border border-electric-blue/40 shadow-lg'
                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {tab.icon}
                    <span className="leading-tight">{tab.label}</span>
                  </button>
                ))}
              </nav>
            </>
          )}

          {/* FAMILY EXPENSE INFO (Visible when Family Expense mode active) */}
          {projectMode === 'family_expense' && (
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3 text-xs">
              <span className="font-bold text-cyan-400 block">📱 System Status</span>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                Automated SMS & Email Webhook Receiver Active. Listening on port 8000.
              </p>
              <div className="pt-2 border-t border-slate-800 flex items-center gap-2 text-[10px] text-emerald-400 font-mono">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />
                SQLite Local Storage Synced
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-white/10 bg-slate-900/40 rounded-b-2xl">
          <p className="text-[11px] text-slate-500 text-center font-mono">
            Antigravity Multi-Agent Suite<br />v2.4 Production Engine
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col p-4 pl-0 h-screen overflow-hidden">
        <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
          {projectMode === 'family_expense' ? (
            <FamilyExpenseApp />
          ) : (
            <>
              {activeTab === 'executive' && <ExecutiveOverviewTab stateName={STATES[selectedState]} stateCode={selectedState} />}
              {activeTab === 'map' && <ZoneMapTab stateName={STATES[selectedState]} stateCode={selectedState} />}
              {activeTab === 'market' && <MarketSuitabilityTab stateName={STATES[selectedState]} stateCode={selectedState} />}
              {activeTab === 'simulator' && <ExpansionSimulatorTab stateName={STATES[selectedState]} stateCode={selectedState} />}
              {activeTab === 'monitor' && <LiveMonitorTab stateName={STATES[selectedState]} stateCode={selectedState} />}
              {activeTab === 'audit' && <ModelDiagnosticsTab stateName={STATES[selectedState]} stateCode={selectedState} />}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
