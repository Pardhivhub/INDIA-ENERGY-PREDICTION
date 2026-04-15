import { useState, useEffect } from 'react';
import { Activity, Cpu, Zap, Settings, Download } from 'lucide-react';
import ForecastTab from './components/ForecastTab';
import IoTTab from './components/IoTTab';

const STATES: Record<string, string> = {
  'MH': 'Maharashtra', 'DL': 'Delhi', 'RJ': 'Rajasthan', 'GJ': 'Gujarat',
  'KA': 'Karnataka', 'TN': 'Tamil Nadu', 'UP': 'Uttar Pradesh', 'AP': 'Andhra Pradesh',
  'TG': 'Telangana', 'WB': 'West Bengal', 'HR': 'Haryana', 'PB': 'Punjab',
  'KL': 'Kerala', 'OR': 'Odisha', 'JH': 'Jharkhand', 'AS': 'Assam',
  'CG': 'Chhattisgarh', 'MP': 'Madhya Pradesh', 'BR': 'Bihar', 'GA': 'Goa',
  'UK': 'Uttarakhand', 'HP': 'Himachal Pradesh', 'SK': 'Sikkim', 'TR': 'Tripura',
  'ML': 'Meghalaya', 'MN': 'Manipur', 'NL': 'Nagaland', 'MZ': 'Mizoram',
  'AR': 'Arunachal Pradesh', 'JK': 'Jammu & Kashmir', 'LA': 'Ladakh',
  'CH': 'Chandigarh', 'DD': 'Dadra & Nagar Haveli', 'DN': 'Daman & Diu',
  'LD': 'Lakshadweep', 'PY': 'Puducherry'
};

function App() {
  const [selectedState, setSelectedState] = useState('MH');
  const [targetYear, setTargetYear] = useState(2030);
  const [activeTab, setActiveTab] = useState<'forecast' | 'iot'>('forecast');
  const [forecastData, setForecastData] = useState<any>(null);

  useEffect(() => {
    fetch(`http://127.0.0.1:8000/grid/forecast/?state=${selectedState}&year=${targetYear}`)
      .then(res => res.json())
      .then(data => setForecastData(data))
      .catch(err => console.error("Forecast API error:", err));
  }, [selectedState, targetYear]);

  const stateOptions = Object.entries(STATES).map(([code, name]) => (
    <option key={code} value={code}>{name}</option>
  ));

  return (
    <div className="flex h-screen bg-transparent overflow-hidden text-slate-200">
      
      {/* Sidebar */}
      <aside className="w-80 glass-card m-4 rounded-2xl flex flex-col shadow-2xl z-10">
        <div className="p-6 border-b border-white/10">
          <div className="flex items-center gap-3 text-electric-blue mb-2">
            <Zap className="w-8 h-8" />
            <h1 className="text-xl font-bold tracking-tight text-white">GridIntel</h1>
          </div>
          <p className="text-sm text-slate-400">AI Predictions & Edge Telemetry</p>
        </div>

        <div className="p-6 flex-1 space-y-8">
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
              <Settings className="w-4 h-4" /> Configuration
            </h2>
            
            <div className="space-y-1">
              <label className="text-xs text-slate-500 uppercase font-semibold">Target State</label>
              <select 
                value={selectedState} 
                onChange={(e) => setSelectedState(e.target.value)}
                className="w-full bg-slate-800/50 border border-slate-700 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-electric-blue focus:border-transparent outline-none transition-all"
              >
                {stateOptions}
              </select>
            </div>

            <div className="space-y-1 pt-4">
              <label className="text-xs text-slate-500 uppercase font-semibold flex justify-between">
                <span>Forecast Horizon</span>
                <span className="text-electric-blue font-bold">{targetYear}</span>
              </label>
              <input 
                type="range" 
                min="2024" max="2035" 
                value={targetYear}
                onChange={(e) => setTargetYear(parseInt(e.target.value))}
                className="w-full accent-electric-blue"
              />
              <div className="flex justify-between text-xs text-slate-500">
                <span>2024</span>
                <span>2035</span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-white/10 bg-slate-900/30 rounded-b-2xl">
          <p className="text-xs text-slate-500 text-center">
            Powered by ARIMA, Prophet, LSTM<br/> & Local Edge Nodes
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col p-4 pl-0 h-screen overflow-hidden">
        
        {/* Top Navbar / Tabs */}
        <header className="glass-card mb-4 rounded-2xl p-2 flex justify-between items-center shadow-lg">
          <div className="flex p-1 bg-slate-900/50 rounded-xl">
            <button 
              onClick={() => setActiveTab('forecast')}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'forecast' 
                  ? 'bg-electric-blue text-slate-900 shadow-md transform scale-105' 
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Cpu className="w-4 h-4" />
              Long-Term AI Forecast
            </button>
            <button 
              onClick={() => setActiveTab('iot')}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'iot' 
                  ? 'bg-electric-blue text-slate-900 shadow-md transform scale-105' 
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Activity className="w-4 h-4" />
              Live Edge Telemetry
            </button>
          </div>
          
          {activeTab === 'forecast' && (
            <button className="flex items-center gap-2 px-4 py-2 text-sm text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg border border-white/10 transition-colors mr-2">
              <Download className="w-4 h-4" /> Export CSV
            </button>
          )}
        </header>

        {/* Tab Content Area */}
        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar pb-8">
          {activeTab === 'forecast' ? (
            forecastData ? (
               <ForecastTab 
                  stateName={STATES[selectedState]} 
                  year={targetYear} 
                  data={forecastData} 
               />
            ) : (
              <div className="flex items-center justify-center h-full">
                <p className="text-slate-400">Loading forecast models...</p>
              </div>
            )
          ) : (
             <IoTTab stateName={STATES[selectedState]} stateCode={selectedState} />
          )}
        </div>

      </main>
    </div>
  );
}

export default App;
