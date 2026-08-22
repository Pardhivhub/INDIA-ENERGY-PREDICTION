import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import {
  IndianRupee, Leaf, AlertTriangle, ShieldCheck, BatteryCharging, Clock, Cpu, Layers,
  Target, DollarSign, Award, Sparkles, Sliders, Sun, Wind, Activity, Zap, CheckCircle2,
  Thermometer, Calculator, ArrowRight, Search, MapPin, Printer, FileText, X
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip as RechartsTooltip,
  BarChart, Bar, Legend, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts';

// Helpers
function roundNum(val: number | undefined) {
  if (val === undefined || val === null) return 0;
  return Math.round(val * 10) / 10;
}

const STATE_CENTERS: Record<string, [number, number]> = {
  'KA': [14.5000, 75.9000],
  'MH': [19.7515, 75.7139],
  'GJ': [22.2587, 71.1924],
  'TN': [11.1271, 78.6569],
  'UP': [26.8467, 80.9462],
  'ALL': [20.5937, 78.9629]
};

function ChangeMapView({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  map.setView(center, zoom);
  return null;
}

const createZoneIcon = (type: string) => {
  let color = '#38bdf8';
  let pulseClass = 'zone-pulse-hybrid';
  let symbol = '⚡';

  if (type === 'SOLAR_GENERATION') {
    color = '#fbbf24'; pulseClass = 'zone-pulse-solar'; symbol = '☀️';
  } else if (type === 'WIND_GENERATION') {
    color = '#22d3ee'; pulseClass = 'zone-pulse-wind'; symbol = '🌬️';
  } else if (type === 'URBAN_DEMAND') {
    color = '#ef4444'; pulseClass = 'zone-pulse-urban'; symbol = '🏙️';
  } else if (type === 'SEARCHED_LOCATION') {
    color = '#a855f7'; pulseClass = 'zone-pulse-search'; symbol = '📍';
  }

  const svgHtml = `
    <div class="zone-pulse-pin ${pulseClass}">
      <div style="background-color: ${color}; width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #ffffff; font-weight: bold; font-size: 15px; border: 2.5px solid #ffffff; box-shadow: 0 4px 16px rgba(0,0,0,0.6);">
        ${symbol}
      </div>
    </div>
  `;

  return L.divIcon({ html: svgHtml, className: '', iconSize: [34, 34], iconAnchor: [17, 17] });
};

// =====================================================================
// 1. EXECUTIVE OVERVIEW TAB
// =====================================================================
export function ExecutiveOverviewTab({ stateName, stateCode }: { stateName: string; stateCode: string }) {
  const [pulse, setPulse] = useState<any>(null);
  const [hourlyData, setHourlyData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch(`http://127.0.0.1:8000/grid/live-pulse/?state=${stateCode}`).then(r => r.json()),
      fetch(`http://127.0.0.1:8000/grid/hourly-forecast/?state=${stateCode}`).then(r => r.json())
    ])
      .then(([pulseRes, hourlyRes]) => {
        setPulse(pulseRes); setHourlyData(hourlyRes); setLoading(false);
      })
      .catch(err => { console.error("Executive Overview error:", err); setLoading(false); });
  }, [stateCode]);

  if (loading) return <div className="flex items-center justify-center h-64"><p className="text-slate-400 animate-pulse font-medium">Gathering state grid telematics & 24h ML forecasts...</p></div>;
  if (!pulse || pulse.error) return <div className="glass-card p-6 rounded-2xl text-center text-slate-400">Unable to load grid data for {stateName}. Please verify backend status.</div>;

  const { policy, grid, zone_breakdown } = pulse;
  const { forecast_24h, bess_summary, peak_alert, dispatcher_directives } = hourlyData || {};
  const blackoutRisk = grid.blackout_risk || 'LOW';

  const riskBadgeColor = blackoutRisk === 'LOW' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
    : blackoutRisk === 'MODERATE' ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
    : 'bg-rose-500/20 text-rose-400 border-rose-500/40';

  return (
    <div className="space-y-6">
      <div className="glass-card p-5 rounded-2xl flex flex-wrap justify-between items-center gap-4 border-l-4 border-l-electric-blue">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h2 className="text-lg font-bold text-white">{stateName} Energy Policy Command Center</h2>
            <span className={`px-3 py-0.5 text-xs font-semibold rounded-full border ${riskBadgeColor}`}>
              {blackoutRisk === 'LOW' ? '🟢 Grid Stable' : blackoutRisk === 'MODERATE' ? '🟡 Watchlist' : '🔴 Critical Peak Deficit'}
            </span>
          </div>
          <p className="text-xs text-slate-400">Real-time assessment combining CEA installed capacity, Open-Meteo 24h weather telematics, and XGBoost/LGBM grid load models.</p>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <div className="text-right"><span className="text-slate-400 block">Clean Power Penetration</span><span className="text-lg font-bold text-emerald-400">{policy.clean_energy_share_pct.toFixed(1)}%</span></div>
          <div className="h-8 w-px bg-white/10" />
          <div className="text-right"><span className="text-slate-400 block">Peak Deficit Window</span><span className="text-lg font-bold text-amber-400">{peak_alert?.peak_hour || '19:00'} ({roundNum(peak_alert?.peak_deficit_mw)} MW)</span></div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <ExecutiveKPICard title="Daily Fiscal Savings" value={`₹${policy.daily_financial_savings_cr.toFixed(2)} Cr`} sub="Saved vs pure coal generation" icon={<IndianRupee className="text-emerald-400 w-5 h-5" />} highlight />
        <ExecutiveKPICard title="Carbon Offset Today" value={`${policy.daily_carbon_offset_tons.toLocaleString()} Tons`} sub="CO₂ emissions avoided today" icon={<Leaf className="text-emerald-400 w-5 h-5" />} />
        <ExecutiveKPICard title="Blackout Risk Level" value={blackoutRisk} sub={`Peak Deficit: ${roundNum(grid.deficit_mw).toLocaleString()} MW`} icon={blackoutRisk === 'LOW' ? <ShieldCheck className="text-emerald-400 w-5 h-5" /> : <AlertTriangle className="text-amber-400 w-5 h-5" />} risk={blackoutRisk} />
        <ExecutiveKPICard title="BESS Arbitrage Profit" value={bess_summary ? `+₹${bess_summary.daily_arbitrage_savings_cr.toFixed(2)} Cr` : '—'} sub={`Grid Battery Discharged: ${bess_summary?.total_discharged_mwh || 0} MWh`} icon={<BatteryCharging className="text-cyan-400 w-5 h-5" />} />
      </div>

      <div className="glass-card rounded-2xl p-5 shadow-xl">
        <div className="flex flex-wrap justify-between items-center mb-4">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2"><Clock className="w-4 h-4 text-electric-blue" /> 24-Hour Solar & Wind Generation vs Peak Demand Forecast</h3>
            <p className="text-xs text-slate-400 mt-0.5">Highlighting the <span className="text-amber-400 font-semibold">Solar Collapse Window ({peak_alert?.solar_collapse_hour})</span> when evening demand peaks.</p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1 text-slate-300"><span className="w-3 h-3 rounded-full bg-rose-500 inline-block"/> Predicted Load (MW)</span>
            <span className="flex items-center gap-1 text-slate-300"><span className="w-3 h-3 rounded-full bg-emerald-400 inline-block"/> Solar Output (MW)</span>
            <span className="flex items-center gap-1 text-slate-300"><span className="w-3 h-3 rounded-full bg-cyan-400 inline-block"/> Wind Output (MW)</span>
          </div>
        </div>

        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={forecast_24h} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorDemand24" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/><stop offset="95%" stopColor="#ef4444" stopOpacity={0}/></linearGradient>
                <linearGradient id="colorSolar24" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#34d399" stopOpacity={0.5}/><stop offset="95%" stopColor="#34d399" stopOpacity={0}/></linearGradient>
                <linearGradient id="colorWind24" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#22d3ee" stopOpacity={0.5}/><stop offset="95%" stopColor="#22d3ee" stopOpacity={0}/></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="hour" stroke="#94a3b8" tick={{ fontSize: 11 }} />
              <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} tickFormatter={(v) => (v / 1000).toFixed(0) + 'k MW'} width={50} />
              <RechartsTooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '12px' }} formatter={(val: any, name: any) => [`${roundNum(val).toLocaleString()} MW`, name]} />
              <Area type="monotone" name="Peak Demand" dataKey="demand_mw" stroke="#ef4444" strokeWidth={2.5} fillOpacity={1} fill="url(#colorDemand24)" />
              <Area type="monotone" name="Solar Generation" dataKey="solar_mw" stroke="#34d399" strokeWidth={2} fillOpacity={1} fill="url(#colorSolar24)" />
              <Area type="monotone" name="Wind Generation" dataKey="wind_mw" stroke="#22d3ee" strokeWidth={2} fillOpacity={1} fill="url(#colorWind24)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {zone_breakdown && zone_breakdown.length > 0 && (
        <div className="glass-card rounded-2xl p-5">
          <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-4"><Layers className="w-4 h-4 text-amber-400" /> Area-Wise Generation & Consumption Breakdown ({stateName})</h3>
          <div className="grid grid-cols-3 gap-6">
            <div className="col-span-2 h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={zone_breakdown.slice(0, 10)} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 9 }} tickFormatter={(n) => n.split(' ')[0]} />
                  <YAxis stroke="#94a3b8" tick={{ fontSize: 10 }} tickFormatter={(v) => (v / 1000).toFixed(0) + 'k MW'} />
                  <RechartsTooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '11px' }} />
                  <Legend />
                  <Bar dataKey="solar_mw" name="Solar MW" fill="#fbbf24" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="wind_mw" name="Wind MW" fill="#22d3ee" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="demand_mw" name="Demand MW" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-1.5 text-xs max-h-[220px] overflow-y-auto custom-scrollbar pr-1">
              <span className="text-slate-400 font-semibold block mb-2">Area Highlights ({zone_breakdown.length} Total Areas):</span>
              {zone_breakdown.map((z: any, idx: number) => (
                <div key={idx} className="p-2 rounded-lg bg-slate-900/60 border border-slate-800 flex justify-between items-center text-[11px]">
                  <span className="text-white font-medium line-clamp-1">{z.name.split(' ')[0]}</span>
                  <span className="font-mono text-[11px] text-emerald-400">+{(z.solar_mw + z.wind_mw).toLocaleString()} MW</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-5 gap-6">
        <div className="col-span-3 glass-card p-5 rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2"><Cpu className="w-4 h-4 text-emerald-400" /> AI Dispatcher & Automated Grid Directives</h3>
              <span className="text-[11px] font-mono bg-emerald-500/20 text-emerald-400 px-2.5 py-0.5 rounded-full border border-emerald-500/30">ACTIVE AI AGENT</span>
            </div>
            <div className="space-y-3">
              {dispatcher_directives && dispatcher_directives.map((dir: any, idx: number) => (
                <div key={idx} className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 flex items-start gap-3 transition-all hover:border-slate-700">
                  <div className="text-xs font-mono font-bold text-electric-blue pt-0.5 min-w-[60px]">{dir.time}</div>
                  <div className="flex-1 text-xs">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-bold text-white">{dir.title}</span>
                      <span className={`px-2 py-0.2 text-[10px] font-mono rounded border ${dir.type === 'CRITICAL' ? 'bg-rose-500/20 text-rose-400 border-rose-500/40' : dir.type === 'WARNING' ? 'bg-amber-500/20 text-amber-400 border-amber-500/40' : dir.type === 'OPTIMIZATION' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40' : 'bg-slate-800 text-slate-400'}`}>{dir.type}</span>
                    </div>
                    <p className="text-slate-300 mb-1 leading-snug">{dir.action}</p>
                    <span className="text-[11px] text-slate-500 block">💡 Impact: {dir.impact}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-span-2 glass-card p-5 rounded-2xl flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-4"><BatteryCharging className="w-4 h-4 text-cyan-400" /> BESS Battery Arbitrage Optimizer</h3>
            {bess_summary && (
              <div className="space-y-4 text-xs">
                <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                  <div className="flex justify-between items-center"><span className="text-slate-400">Battery Sizing</span><span className="font-bold text-white font-mono">{bess_summary.capacity_mwh} MWh / {bess_summary.max_output_mw} MW</span></div>
                  <div className="flex justify-between items-center"><span className="text-slate-400">Total Battery Discharged</span><span className="font-bold text-cyan-400 font-mono">{bess_summary.total_discharged_mwh} MWh</span></div>
                  <div className="flex justify-between items-center pt-2 border-t border-white/5"><span className="text-slate-300 font-semibold">Daily Arbitrage Savings</span><span className="font-extrabold text-emerald-400 text-sm font-mono">+₹{bess_summary.daily_arbitrage_savings_cr.toFixed(2)} Cr</span></div>
                </div>
                <div className="p-4 rounded-xl bg-cyan-950/20 border border-cyan-500/20 space-y-2">
                  <span className="font-semibold text-cyan-400 block">⚡ Arbitrage Strategy</span>
                  <p className="text-slate-300 leading-relaxed text-[11px]">Charges battery during solar peak at <strong>₹2.40/kWh</strong> and discharges during evening peak, displacing thermal peakers at <strong>₹8.50/kWh</strong>.</p>
                </div>
              </div>
            )}
          </div>
          <div className="p-3 rounded-xl bg-slate-900/40 text-[11px] text-slate-500 text-center border border-white/5">Optimized via Real-Time Linear Programming (LP)</div>
        </div>
      </div>
    </div>
  );
}

function ExecutiveKPICard({ title, value, sub, icon, highlight = false, risk = 'LOW' }: any) {
  const borderColor = highlight ? 'border-emerald-500/40 bg-emerald-500/10 shadow-[0_0_15px_rgba(16,185,129,0.15)]'
    : risk === 'HIGH' ? 'border-rose-500/40 bg-rose-500/10'
    : risk === 'MODERATE' ? 'border-amber-500/40 bg-amber-500/10'
    : 'border-white/10';

  return (
    <div className={`glass-card p-5 rounded-2xl border ${borderColor} transition-all`}>
      <div className="flex items-center justify-between mb-3"><span className="text-xs font-semibold text-slate-400">{title}</span><div className="p-2 bg-slate-800/60 rounded-xl">{icon}</div></div>
      <div className="text-2xl font-extrabold text-white mb-1 tracking-tight">{value}</div>
      <div className="text-xs text-slate-400">{sub}</div>
    </div>
  );
}

// =====================================================================
// 2. HYPER-LOCAL AREA MAP & DYNAMIC SEARCH TAB WITH LIVE CUSTOM PLANT SIMULATOR
// =====================================================================
export function ZoneMapTab({ stateName, stateCode }: { stateName: string; stateCode: string }) {
  const [zones, setZones] = useState<any[]>([]);
  const [selectedZone, setSelectedZone] = useState<any>(null);
  const [zonePulse, setZonePulse] = useState<any>(null);
  const [filterType, setFilterType] = useState<string>('ALL');

  // Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [customAnalysis, setCustomAnalysis] = useState<any>(null);
  const [customCenter, setCustomCenter] = useState<[number, number] | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  // Custom Area Plant Simulation Sliders & State
  const [customSolarMW, setCustomSolarMW] = useState<number>(50);
  const [customWindMW, setCustomWindMW] = useState<number>(20);
  const [customBessMWh, setCustomBessMWh] = useState<number>(100);
  const [customSimResult, setCustomSimResult] = useState<any>(null);
  const [showReportModal, setShowReportModal] = useState(false);

  const center = customCenter || STATE_CENTERS[stateCode] || [14.5000, 75.9000];
  const zoom = customCenter ? 11 : (stateCode === 'KA' ? 7 : 6);

  useEffect(() => {
    fetch(`http://127.0.0.1:8000/grid/zones/?state=${stateCode}`)
      .then(res => res.json()).then(data => { setZones(data); if (data.length > 0) setSelectedZone(data[0]); })
      .catch(err => console.error("Fetch zones error:", err));
  }, [stateCode]);

  useEffect(() => {
    if (selectedZone) {
      fetch(`http://127.0.0.1:8000/grid/zones/${selectedZone.zone_id}/pulse/`)
        .then(res => res.json()).then(pulseData => setZonePulse(pulseData))
        .catch(err => console.error("Zone pulse error:", err));
    }
  }, [selectedZone]);

  // Search Autocomplete Effect
  useEffect(() => {
    if (searchQuery.trim().length >= 2) {
      setIsSearching(true);
      const timer = setTimeout(() => {
        fetch(`http://127.0.0.1:8000/grid/area-search/?q=${encodeURIComponent(searchQuery)}`)
          .then(res => res.json())
          .then(data => {
            setSearchResults(data);
            setIsSearching(false);
            if (data.length > 0) setShowDropdown(true);
          })
          .catch(() => setIsSearching(false));
      }, 300);
      return () => clearTimeout(timer);
    } else {
      setSearchResults([]);
      setShowDropdown(false);
    }
  }, [searchQuery]);

  // Handle Search Selection
  const handleSelectArea = (result: any) => {
    setShowDropdown(false);
    setSearchResults([]);
    setSearchQuery(result.display_label);
    const newCoords: [number, number] = [result.lat, result.lon];
    setCustomCenter(newCoords);

    fetch(`http://127.0.0.1:8000/grid/analyze-coords/?lat=${result.lat}&lon=${result.lon}&name=${encodeURIComponent(result.display_label)}`)
      .then(res => res.json())
      .then(analysisData => {
        setCustomAnalysis(analysisData);
        setSelectedZone(null);
      })
      .catch(err => console.error("Custom analysis error:", err));
  };

  // Submit Search (Enter Key or Button Click)
  const handlePerformSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    fetch(`http://127.0.0.1:8000/grid/area-search/?q=${encodeURIComponent(searchQuery)}`)
      .then(res => res.json())
      .then(data => {
        setIsSearching(false);
        if (data && data.length > 0) {
          handleSelectArea(data[0]);
        }
      })
      .catch(() => setIsSearching(false));
  };

  // Re-run Live Custom Plant Simulation when Sliders change for Searched Area
  useEffect(() => {
    if (customAnalysis && customAnalysis.lat && customAnalysis.lon) {
      fetch(`http://127.0.0.1:8000/grid/simulate-custom-area/?lat=${customAnalysis.lat}&lon=${customAnalysis.lon}&add_solar_mw=${customSolarMW}&add_wind_mw=${customWindMW}&add_bess_mwh=${customBessMWh}&name=${encodeURIComponent(customAnalysis.area_name)}`)
        .then(res => res.json())
        .then(simData => setCustomSimResult(simData))
        .catch(err => console.error("Custom simulation error:", err));
    }
  }, [customAnalysis, customSolarMW, customWindMW, customBessMWh]);

  const filteredZones = zones.filter(z => filterType === 'ALL' || z.type === filterType);

  return (
    <div className="space-y-6">

      {/* SEARCH BAR & BANNER HEADER */}
      <div className="glass-card p-5 rounded-2xl space-y-4 border-l-4 border-l-amber-400">
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1"><Layers className="w-5 h-5 text-amber-400" /><h2 className="text-lg font-bold text-white">Hyper-Local Area Search & Deep Telematics Inspector ({stateName})</h2></div>
            <p className="text-xs text-slate-400">Search <strong>ANY taluk, neighborhood, or area in India</strong> (e.g. Indiranagar, Electronic City, Pavagada, Marathahalli) for instant live telematics & micro-grid feasibility.</p>
          </div>

          <div className="flex items-center gap-2 bg-slate-900/60 p-1.5 rounded-xl border border-slate-800 text-xs">
            <button onClick={() => setFilterType('ALL')} className={`px-3 py-1 rounded-lg font-medium transition-all ${filterType === 'ALL' ? 'bg-electric-blue text-slate-950 font-bold' : 'text-slate-400 hover:text-white'}`}>All Areas ({zones.length})</button>
            <button onClick={() => setFilterType('SOLAR_GENERATION')} className={`px-3 py-1 rounded-lg font-medium transition-all ${filterType === 'SOLAR_GENERATION' ? 'bg-amber-400 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'}`}>☀️ Solar</button>
            <button onClick={() => setFilterType('WIND_GENERATION')} className={`px-3 py-1 rounded-lg font-medium transition-all ${filterType === 'WIND_GENERATION' ? 'bg-cyan-400 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'}`}>🌬️ Wind</button>
          </div>
        </div>

        {/* Dynamic Search Form */}
        <form onSubmit={handlePerformSearch} className="relative z-[9999]">
          <div className="relative flex items-center">
            <Search className="w-5 h-5 text-electric-blue absolute left-4 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (e.target.value.trim().length >= 2) setShowDropdown(true);
              }}
              onFocus={() => { if (searchResults.length > 0) setShowDropdown(true); }}
              placeholder="🔍 Search ANY area, taluk, neighborhood, or landmark (e.g. Indiranagar, Marathahalli, Electronic City, Pavagada)..."
              className="w-full bg-slate-900/90 border border-slate-700 rounded-xl pl-12 pr-32 py-3 text-sm text-white font-medium placeholder-slate-500 focus:ring-2 focus:ring-electric-blue focus:border-transparent outline-none transition-all shadow-xl"
            />
            <button
              type="submit"
              className="absolute right-2 px-4 py-1.5 bg-electric-blue text-slate-950 font-bold rounded-lg text-xs hover:bg-cyan-300 transition-all cursor-pointer shadow-md flex items-center gap-1"
            >
              {isSearching ? <span className="animate-pulse">Searching...</span> : <>Search Area</>}
            </button>
          </div>

          {/* Autocomplete Dropdown (z-[9999] so it floats OVER Leaflet map panes) */}
          {showDropdown && searchResults.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-slate-950 border-2 border-electric-blue/50 rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.9)] z-[9999] overflow-hidden divide-y divide-slate-800 backdrop-blur-xl">
              <div className="p-2 bg-slate-900/80 text-[10px] font-mono text-electric-blue font-bold tracking-wider uppercase px-3.5 border-b border-slate-800">
                📍 {searchResults.length} Matching Area Suggestions Found (Click to select)
              </div>
              {searchResults.map((res, idx) => (
                <div
                  key={idx}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelectArea(res);
                  }}
                  className="p-3.5 hover:bg-electric-blue/20 cursor-pointer flex items-center gap-3 transition-all text-xs border-l-2 border-l-transparent hover:border-l-electric-blue bg-slate-950"
                >
                  <MapPin className="w-4 h-4 text-electric-blue flex-shrink-0" />
                  <div>
                    <span className="font-bold text-white block text-sm">{res.display_label || res.name}</span>
                    <span className="text-slate-400 text-[11px]">State: {res.state || 'India'} · Coords: ({res.lat.toFixed(3)}, {res.lon.toFixed(3)})</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </form>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 glass-card rounded-2xl p-2 relative shadow-2xl h-[540px] overflow-hidden border border-slate-800">
          <MapContainer center={center} zoom={zoom} style={{ width: '100%', height: '100%', borderRadius: '1rem' }}>
            <ChangeMapView center={center} zoom={zoom} />
            <TileLayer attribution='&copy; CARTO' url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
            
            {/* Hardcoded Area Pins */}
            {filteredZones.map(zone => (
              <Marker key={zone.zone_id} position={[zone.lat, zone.lon]} icon={createZoneIcon(zone.type)} eventHandlers={{ click: () => { setSelectedZone(zone); setCustomAnalysis(null); } }}>
                <Popup>
                  <div className="text-xs space-y-1">
                    <p className="font-bold text-white text-sm">{zone.name}</p>
                    <p className="text-slate-400">{zone.description}</p>
                    <div className="pt-1 flex gap-2 font-mono text-[11px]"><span className="text-amber-400">Solar: {zone.solar_cap_mw} MW</span><span className="text-cyan-400">Wind: {zone.wind_cap_mw} MW</span></div>
                  </div>
                </Popup>
              </Marker>
            ))}

            {/* Custom Searched Pin */}
            {customAnalysis && (
              <Marker position={[customAnalysis.lat, customAnalysis.lon]} icon={createZoneIcon('SEARCHED_LOCATION')}>
                <Popup>
                  <div className="text-xs space-y-1">
                    <p className="font-bold text-purple-400 text-sm">📍 {customAnalysis.area_name}</p>
                    <p className="text-slate-300">Searched Target Location</p>
                  </div>
                </Popup>
              </Marker>
            )}
          </MapContainer>
        </div>

        {/* SIDE INSPECTOR PANEL (SUPPORTING SEARCHED LOCATIONS OR PINNED AREAS) */}
        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between border border-slate-800 h-[540px] overflow-y-auto custom-scrollbar">
          {customAnalysis ? (
            /* DEEP SEARCHED AREA ANALYSIS + INTERACTIVE CUSTOM PLANT SIMULATOR */
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-purple-950/30 border border-purple-500/30">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 font-bold">
                    📍 SEARCHED AREA INSPECTOR
                  </span>
                  <button
                    onClick={() => setShowReportModal(true)}
                    className="flex items-center gap-1 text-[11px] font-bold bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 px-2.5 py-1 rounded-lg border border-emerald-500/40 transition-all cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" /> Export Report
                  </button>
                </div>
                <h3 className="text-base font-bold text-white leading-tight">{customAnalysis.area_name}</h3>
                <p className="text-xs text-slate-400 mt-1">Live satellite telematics & micro-grid feasibility for coordinates ({customAnalysis.lat.toFixed(3)}, {customAnalysis.lon.toFixed(3)}).</p>
              </div>

              {/* LIVE TELEMATICS SUMMARY */}
              <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2 text-xs">
                <span className="text-xs font-semibold text-slate-300 block mb-1">Live Satellite Weather</span>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="bg-slate-800/40 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">Temp</span><span className="font-bold text-white">{customAnalysis.telemetry.temperature_c}°C</span></div>
                  <div className="bg-slate-800/40 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">GHI Radiation</span><span className="font-bold text-amber-400">{customAnalysis.telemetry.solar_ghi_wm2} W/m²</span></div>
                  <div className="bg-slate-800/40 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">Wind Speed (120m)</span><span className="font-bold text-cyan-400">{customAnalysis.telemetry.wind_speed_120m_kmh} km/h</span></div>
                  <div className="bg-slate-800/40 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">Cloud Cover</span><span className="font-bold text-slate-300">{customAnalysis.telemetry.cloud_cover_pct}%</span></div>
                </div>
              </div>

              {/* INTERACTIVE CUSTOM PLANT SIMULATOR SLIDERS */}
              <div className="p-3.5 rounded-xl bg-slate-900/80 border border-electric-blue/40 space-y-3 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-electric-blue flex items-center gap-1.5">⚡ Deploy Custom Plant Here</span>
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">LIVE RE-SIMULATION</span>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]"><span className="text-amber-400 font-semibold">Solar MW</span><span className="font-mono font-bold text-white">+{customSolarMW} MW</span></div>
                  <input type="range" min="0" max="500" step="10" value={customSolarMW} onChange={(e) => setCustomSolarMW(Number(e.target.value))} className="w-full accent-amber-400 cursor-pointer h-1.5" />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]"><span className="text-cyan-400 font-semibold">Wind MW</span><span className="font-mono font-bold text-white">+{customWindMW} MW</span></div>
                  <input type="range" min="0" max="300" step="10" value={customWindMW} onChange={(e) => setCustomWindMW(Number(e.target.value))} className="w-full accent-cyan-400 cursor-pointer h-1.5" />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]"><span className="text-emerald-400 font-semibold">Battery Storage (BESS)</span><span className="font-mono font-bold text-white">+{customBessMWh} MWh</span></div>
                  <input type="range" min="0" max="500" step="25" value={customBessMWh} onChange={(e) => setCustomBessMWh(Number(e.target.value))} className="w-full accent-emerald-400 cursor-pointer h-1.5" />
                </div>
              </div>

              {/* CUSTOM SIMULATION FINANCIAL & IMPACT RESULT */}
              {customSimResult && customSimResult.financials && (
                <div className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-500/30 space-y-2 text-xs">
                  <span className="font-bold text-emerald-400 block">📊 Simulated Plant Feasibility Impact</span>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="bg-slate-900/60 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">Total CAPEX</span><span className="font-bold text-white">₹{customSimResult.financials.total_capex_cr} Cr</span></div>
                    <div className="bg-slate-900/60 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">Daily Savings</span><span className="font-bold text-emerald-400">+₹{customSimResult.financials.daily_savings_lakhs} L/day</span></div>
                    <div className="bg-slate-900/60 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">CO₂ Displaced</span><span className="font-bold text-white">{customSimResult.environmental.annual_co2_offset_tons.toLocaleString()} T/yr</span></div>
                    <div className="bg-slate-900/60 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">Payback Period</span><span className="font-bold text-amber-400">{customSimResult.financials.payback_years} Years</span></div>
                  </div>
                </div>
              )}

              {/* AI NATURAL LANGUAGE REASONING SYNTHESIS */}
              {customSimResult && customSimResult.ai_reasoning && (
                <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1 text-xs">
                  <span className="text-[11px] font-bold text-cyan-400 flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5" /> AI Diagnostic Reasoning Synthesis</span>
                  <p className="text-[11px] text-slate-300 leading-relaxed">{customSimResult.ai_reasoning}</p>
                </div>
              )}
            </div>
          ) : selectedZone ? (
            /* PINNED AREA INSPECTOR */
            <div className="space-y-4">
              <div>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-800 text-electric-blue border border-slate-700">{selectedZone.zone_id} · {selectedZone.type}</span>
                <h3 className="text-base font-bold text-white mt-2 leading-tight">{selectedZone.name}</h3>
                <p className="text-xs text-slate-400 mt-1">{selectedZone.description}</p>
              </div>
              {zonePulse && zonePulse.generation && (
                <div className="space-y-3 pt-2">
                  <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                    <span className="text-xs font-semibold text-slate-300 block mb-2">Live Weather & Radiation</span>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-slate-800/40 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">Temp</span><span className="font-bold text-white">{zonePulse.weather.temperature_c}°C</span></div>
                      <div className="bg-slate-800/40 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">GHI Radiation</span><span className="font-bold text-amber-400">{zonePulse.weather.solar_ghi_wm2} W/m²</span></div>
                      <div className="bg-slate-800/40 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">Wind Speed (120m)</span><span className="font-bold text-cyan-400">{zonePulse.weather.wind_speed_120m_kmh} km/h</span></div>
                      <div className="bg-slate-800/40 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">Cloud Cover</span><span className="font-bold text-slate-300">{zonePulse.weather.cloud_cover_pct}%</span></div>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                    <span className="text-xs font-semibold text-slate-300 block">Live Generation Output</span>
                    <div className="flex justify-between items-center text-xs"><span className="text-amber-400 font-medium">☀️ Solar Potential</span><span className="font-mono font-bold text-white">{zonePulse.generation.solar_potential_mw} MW ({zonePulse.generation.solar_capacity_factor_pct}% CF)</span></div>
                    <div className="flex justify-between items-center text-xs"><span className="text-cyan-400 font-medium">🌬️ Wind Potential</span><span className="font-mono font-bold text-white">{zonePulse.generation.wind_potential_mw} MW ({zonePulse.generation.wind_capacity_factor_pct}% CF)</span></div>
                    <div className="pt-2 border-t border-white/5 flex justify-between items-center text-xs"><span className="text-slate-300 font-semibold">Estimated Local Demand</span><span className="font-mono font-bold text-rose-400">{zonePulse.demand.estimated_demand_mw} MW</span></div>
                  </div>
                </div>
              )}
            </div>
          ) : <div className="text-center py-12 text-slate-500 text-xs">Search any area above or click a map marker to inspect.</div>}
          <div className="p-3 rounded-xl bg-slate-900/40 text-[11px] text-slate-500 text-center border border-white/5 mt-4">Coordinates: {customAnalysis ? `${customAnalysis.lat.toFixed(4)}, ${customAnalysis.lon.toFixed(4)}` : selectedZone ? `${selectedZone.lat}, ${selectedZone.lon}` : '—'}</div>
        </div>
      </div>

      {/* 24-HOUR HOURLY SIMULATION CHART FOR SEARCHED AREA */}
      {customSimResult && customSimResult.timeline_24h && (
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2"><Clock className="w-4 h-4 text-electric-blue" /> 24-Hour Projected Generation & Battery Dispatch ({customAnalysis.area_name})</h3>
              <p className="text-xs text-slate-400 mt-0.5">Live Open-Meteo satellite weather projected for custom plant deployment (+{customSolarMW}MW Solar, +{customWindMW}MW Wind, +{customBessMWh}MWh BESS).</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="text-amber-400 flex items-center gap-1"><span className="w-3 h-3 rounded bg-amber-400 inline-block"/> Solar MW</span>
              <span className="text-cyan-400 flex items-center gap-1"><span className="w-3 h-3 rounded bg-cyan-400 inline-block"/> Wind MW</span>
              <span className="text-rose-400 flex items-center gap-1"><span className="w-3 h-3 rounded bg-rose-400 inline-block"/> Deficit MW</span>
            </div>
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={customSimResult.timeline_24h} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="customSolarGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#fbbf24" stopOpacity={0.5}/><stop offset="95%" stopColor="#fbbf24" stopOpacity={0}/></linearGradient>
                  <linearGradient id="customWindGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#22d3ee" stopOpacity={0.5}/><stop offset="95%" stopColor="#22d3ee" stopOpacity={0}/></linearGradient>
                  <linearGradient id="customDeficitGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/><stop offset="95%" stopColor="#ef4444" stopOpacity={0}/></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="hour" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} />
                <RechartsTooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '11px' }} />
                <Area type="monotone" name="Solar MW" dataKey="solar_mw" stroke="#fbbf24" strokeWidth={2} fillOpacity={1} fill="url(#customSolarGrad)" />
                <Area type="monotone" name="Wind MW" dataKey="wind_mw" stroke="#22d3ee" strokeWidth={2} fillOpacity={1} fill="url(#customWindGrad)" />
                <Area type="monotone" name="Net Grid Deficit" dataKey="net_deficit_mw" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#customDeficitGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* PRINTABLE EXECUTIVE FEASIBILITY REPORT MODAL */}
      {showReportModal && customAnalysis && customSimResult && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full p-6 space-y-6 shadow-2xl text-slate-200">
            <div className="flex justify-between items-center border-b border-slate-800 pb-4">
              <div>
                <span className="text-[10px] font-mono bg-electric-blue/20 text-electric-blue px-2.5 py-0.5 rounded border border-electric-blue/30 font-bold uppercase">OFFICIAL FEASIBILITY AUDIT REPORT</span>
                <h2 className="text-xl font-bold text-white mt-1">Bharat Grid Intelligence (BGI v2.0)</h2>
                <p className="text-xs text-slate-400">Target Area: {customAnalysis.area_name} · Coords: ({customAnalysis.lat.toFixed(4)}, {customAnalysis.lon.toFixed(4)})</p>
              </div>
              <button onClick={() => setShowReportModal(false)} className="p-2 hover:bg-slate-800 rounded-xl text-slate-400 hover:text-white cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <span className="font-bold text-amber-400 block">1. Live Satellite Telematics Snapshot</span>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="bg-slate-900 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">Ambient Temp</span><span className="font-bold text-white text-sm">{customSimResult.telemetry_summary.avg_temp_c}°C</span></div>
                  <div className="bg-slate-900 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">GHI Radiation</span><span className="font-bold text-amber-400 text-sm">{customSimResult.telemetry_summary.avg_ghi_wm2} W/m²</span></div>
                  <div className="bg-slate-900 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">Wind Speed (120m)</span><span className="font-bold text-cyan-400 text-sm">{customSimResult.telemetry_summary.avg_wind_kmh} km/h</span></div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <span className="font-bold text-electric-blue block">2. Deployed Plant Configuration & CAPEX</span>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="bg-slate-900 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">Solar Capacity</span><span className="font-bold text-amber-400">{customSolarMW} MW</span></div>
                  <div className="bg-slate-900 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">Wind Capacity</span><span className="font-bold text-cyan-400">{customWindMW} MW</span></div>
                  <div className="bg-slate-900 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">BESS Storage</span><span className="font-bold text-emerald-400">{customBessMWh} MWh</span></div>
                </div>
                <div className="pt-2 flex justify-between border-t border-slate-800"><span className="text-slate-400">Total Estimated Infrastructure CAPEX:</span><span className="font-bold text-white font-mono">₹{customSimResult.financials.total_capex_cr} Cr</span></div>
              </div>

              <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/30 space-y-2">
                <span className="font-bold text-emerald-400 block">3. Financial Return & CO₂ Offset Projections</span>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="bg-slate-900 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">Daily Savings</span><span className="font-bold text-emerald-400 text-sm">+₹{customSimResult.financials.daily_savings_lakhs} L/day</span></div>
                  <div className="bg-slate-900 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">Annual CO₂ Offset</span><span className="font-bold text-white text-sm">{customSimResult.environmental.annual_co2_offset_tons.toLocaleString()} T/yr</span></div>
                  <div className="bg-slate-900 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">Payback Period</span><span className="font-bold text-amber-400 text-sm">{customSimResult.financials.payback_years} Years</span></div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <span className="font-bold text-cyan-400 block">4. AI Grid Diagnostic Synthesis</span>
                <p className="text-slate-300 leading-relaxed">{customSimResult.ai_reasoning}</p>
              </div>
            </div>

            <div className="flex justify-between items-center border-t border-slate-800 pt-4">
              <span className="text-[10px] text-slate-500 font-mono">Generated by Bharat Grid Intelligence (BGI v2.0) AI Engine</span>
              <button
                onClick={() => window.print()}
                className="flex items-center gap-2 bg-electric-blue text-slate-950 font-bold px-4 py-2 rounded-xl text-xs hover:bg-cyan-300 transition-all cursor-pointer"
              >
                <Printer className="w-4 h-4" /> Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-4 gap-4">
        {filteredZones.map(zone => (
          <div key={zone.zone_id} onClick={() => { setSelectedZone(zone); setCustomAnalysis(null); }} className={`glass-card p-4 rounded-2xl cursor-pointer border transition-all ${selectedZone?.zone_id === zone.zone_id && !customAnalysis ? 'border-electric-blue bg-electric-blue/10' : 'border-white/10 hover:border-slate-700'}`}>
            <div className="flex justify-between items-start mb-2"><span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">{zone.zone_id}</span><span className="text-xs font-bold text-white">{zone.primary_resource}</span></div>
            <h4 className="text-xs font-bold text-white mb-1 line-clamp-1">{zone.name}</h4>
            <p className="text-[11px] text-slate-400 line-clamp-2 mb-3">{zone.description}</p>
            <div className="flex justify-between text-[11px] font-mono border-t border-white/5 pt-2"><span className="text-amber-400">☀️ {zone.solar_cap_mw} MW</span><span className="text-cyan-400">🌬️ {zone.wind_cap_mw} MW</span></div>
          </div>
        ))}
      </div>
    </div>
  );
}

// =====================================================================
// 3. MARKET & INVESTMENT PLANNER TAB
// =====================================================================
export function MarketSuitabilityTab({ stateName, stateCode }: { stateName: string; stateCode: string }) {
  const [marketData, setMarketData] = useState<any>(null);
  const [budgetCr, setBudgetCr] = useState<number>(1000);
  const [optResult, setOptResult] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`http://127.0.0.1:8000/grid/market-suitability/?state=${stateCode}`)
      .then(res => res.json()).then(data => { setMarketData(data); setLoading(false); })
      .catch(err => { console.error("Market suitability error:", err); setLoading(false); });
  }, [stateCode]);

  useEffect(() => {
    fetch(`http://127.0.0.1:8000/grid/investment-optimizer/?state=${stateCode}&budget_cr=${budgetCr}`)
      .then(res => res.json()).then(data => setOptResult(data))
      .catch(err => console.error("Optimization error:", err));
  }, [stateCode, budgetCr]);

  if (loading) return <div className="flex items-center justify-center h-64"><p className="text-slate-400 animate-pulse font-medium">Evaluating solar & wind market suitability per micro-zone...</p></div>;

  const { top_solar_market, top_wind_market, zone_evaluations } = marketData || {};
  const radarData = (zone_evaluations || []).slice(0, 8).map((z: any) => ({
    zone_short: z.name.split(' ')[0], SolarScore: z.solar_score, WindScore: z.wind_score
  }));

  return (
    <div className="space-y-6">
      <div className="glass-card p-5 rounded-2xl border-l-4 border-l-emerald-400 flex flex-wrap justify-between items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1"><Target className="w-5 h-5 text-emerald-400" /><h2 className="text-lg font-bold text-white">Renewable Market Suitability & Investment Planner</h2></div>
          <p className="text-xs text-slate-400">Evaluating {zone_evaluations?.length || 0} hyper-local areas in {stateName}: <em>Where is the market for solar? Where for wind?</em></p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <div className="bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded-xl"><span className="text-amber-400 block font-semibold">Top Solar Market</span><span className="text-white font-bold">{top_solar_market?.zone_name || '—'} ({top_solar_market?.score || 0}/100)</span></div>
          <div className="bg-cyan-500/10 border border-cyan-500/30 px-3 py-1.5 rounded-xl"><span className="text-cyan-400 block font-semibold">Top Wind Market</span><span className="text-white font-bold">{top_wind_market?.zone_name || '—'} ({top_wind_market?.score || 0}/100)</span></div>
        </div>
      </div>

      {optResult && optResult.ai_recommendation && (
        <div className="glass-card p-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 space-y-2">
          <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm"><Sparkles className="w-4 h-4" /> AI Strategic Investment Recommendation</div>
          <p className="text-xs text-slate-200 leading-relaxed font-medium">{optResult.ai_recommendation}</p>
        </div>
      )}

      <div className="grid grid-cols-5 gap-6">
        <div className="col-span-2 glass-card p-5 rounded-2xl flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-2"><Award className="w-4 h-4 text-electric-blue" /> Area Suitability Radar (0-100)</h3>
            <p className="text-[11px] text-slate-400 mb-4">Comparing Solar Yield vs Wind Capacity Factor across key Karnataka districts.</p>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="75%" data={radarData}>
                  <PolarGrid stroke="#1e293b" />
                  <PolarAngleAxis dataKey="zone_short" stroke="#94a3b8" tick={{ fontSize: 9 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#475569" tick={{ fontSize: 9 }} />
                  <Radar name="Solar Score" dataKey="SolarScore" stroke="#fbbf24" fill="#fbbf24" fillOpacity={0.4} />
                  <Radar name="Wind Score" dataKey="WindScore" stroke="#22d3ee" fill="#22d3ee" fillOpacity={0.4} />
                  <RechartsTooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '11px' }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="flex justify-center gap-6 text-xs border-t border-white/5 pt-3">
            <span className="flex items-center gap-1.5 text-amber-400 font-semibold">☀️ Solar Score</span>
            <span className="flex items-center gap-1.5 text-cyan-400 font-semibold">🌬️ Wind Score</span>
          </div>
        </div>

        <div className="col-span-3 glass-card p-5 rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2"><DollarSign className="w-4 h-4 text-emerald-400" /> Optimal Budget Allocator (Greedy Knapsack)</h3>
              <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-lg">Input Budget: ₹{budgetCr.toLocaleString()} Cr</span>
            </div>
            <div className="space-y-2 mb-4">
              <input type="range" min="200" max="5000" step="100" value={budgetCr} onChange={(e) => setBudgetCr(Number(e.target.value))} className="w-full accent-emerald-400 cursor-pointer" />
              <div className="flex justify-between text-[10px] text-slate-500"><span>₹200 Cr</span><span>₹2,500 Cr</span><span>₹5,000 Cr</span></div>
            </div>

            {optResult && optResult.allocations && (
              <div className="space-y-2 max-h-[200px] overflow-y-auto custom-scrollbar pr-1">
                {optResult.allocations.map((alloc: any, idx: number) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 flex justify-between items-center text-xs">
                    <div>
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-bold text-white">{alloc.zone_name}</span>
                        <span className={`px-2 py-0.2 text-[10px] font-mono rounded border ${alloc.technology === 'SOLAR' ? 'bg-amber-500/20 text-amber-400' : alloc.technology === 'WIND' ? 'bg-cyan-500/20 text-cyan-400' : 'bg-emerald-500/20 text-emerald-400'}`}>{alloc.technology}</span>
                      </div>
                      <span className="text-[11px] text-slate-400">Adds +{alloc.capacity_added} {alloc.unit} · Annual ROI: <strong className="text-emerald-400">{alloc.projected_roi_pct}%</strong></span>
                    </div>
                    <div className="text-right font-mono"><span className="font-bold text-white block">₹{alloc.allocated_capex_cr} Cr</span><span className="text-[10px] text-emerald-400">+₹{alloc.annual_savings_cr} Cr/yr</span></div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {optResult && (
            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-white/5 text-center text-xs">
              <div className="bg-slate-900/40 p-2 rounded-xl"><span className="text-slate-400 block text-[10px]">Total Annual Savings</span><span className="font-bold text-emerald-400">₹{optResult.total_annual_savings_cr} Cr</span></div>
              <div className="bg-slate-900/40 p-2 rounded-xl"><span className="text-slate-400 block text-[10px]">Annual CO₂ Offset</span><span className="font-bold text-white">{(optResult.total_co2_reduction_tons / 1000).toFixed(1)}k Tons</span></div>
              <div className="bg-slate-900/40 p-2 rounded-xl"><span className="text-slate-400 block text-[10px]">Payback Period</span><span className="font-bold text-amber-400">{optResult.payback_years} Years</span></div>
            </div>
          )}
        </div>
      </div>

      <div className="glass-card p-5 rounded-2xl">
        <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-4">Detailed Area Market Evaluations ({stateName} - {zone_evaluations?.length} Total Areas)</h3>
        <div className="overflow-x-auto max-h-[350px] custom-scrollbar">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/60 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800 sticky top-0 bg-slate-900 z-10">
              <tr>
                <th className="p-3">Area Node</th>
                <th className="p-3">Primary Resource</th>
                <th className="p-3">Solar Score</th>
                <th className="p-3">Wind Score</th>
                <th className="p-3">Recommendation</th>
                <th className="p-3 text-right">CO₂ Impact / 100MW</th>
                <th className="p-3 text-right">Annual Savings / 100MW</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {(zone_evaluations || []).map((zone: any) => (
                <tr key={zone.zone_id} className="hover:bg-white/5 transition-all">
                  <td className="p-3 font-semibold text-white">{zone.name}<span className="block text-[10px] text-slate-500 font-mono">{zone.zone_id} · {zone.type}</span></td>
                  <td className="p-3"><span className={`px-2 py-0.5 rounded text-[10px] font-bold ${zone.primary_resource === 'SOLAR' ? 'bg-amber-500/20 text-amber-400' : zone.primary_resource === 'WIND' ? 'bg-cyan-500/20 text-cyan-400' : 'bg-slate-800 text-slate-300'}`}>{zone.primary_resource}</span></td>
                  <td className="p-3 font-mono font-bold text-amber-400">{zone.solar_score} / 100</td>
                  <td className="p-3 font-mono font-bold text-cyan-400">{zone.wind_score} / 100</td>
                  <td className="p-3 font-semibold text-emerald-400">{zone.recommendation}</td>
                  <td className="p-3 text-right font-mono text-slate-200">{(zone.impact_per_100mw.annual_co2_offset_tons / 1000).toFixed(1)}k Tons</td>
                  <td className="p-3 text-right font-mono font-bold text-emerald-400">₹{zone.impact_per_100mw.annual_savings_cr} Cr</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// =====================================================================
// 4. EXPANSION SIMULATOR TAB
// =====================================================================
export function ExpansionSimulatorTab({ stateName, stateCode }: { stateName: string; stateCode: string }) {
  const [addSolarMW, setAddSolarMW] = useState(1000);
  const [addWindMW, setAddWindMW] = useState(500);
  const [addBessMWh, setAddBessMWh] = useState(1000);
  const [simulation, setSimulation] = useState<any>(null);

  useEffect(() => {
    fetch(`http://127.0.0.1:8000/grid/simulate/?state=${stateCode}&add_solar_mw=${addSolarMW}&add_wind_mw=${addWindMW}&add_bess_mwh=${addBessMWh}`)
      .then(res => res.json()).then(res => setSimulation(res))
      .catch(err => console.error("Simulation API error:", err));
  }, [stateCode, addSolarMW, addWindMW, addBessMWh]);

  const { current_grid, simulated_grid, impact } = simulation || {};

  return (
    <div className="space-y-6">
      <div className="glass-card p-5 rounded-2xl border-l-4 border-l-cyan-400">
        <div className="flex items-center gap-2 mb-1"><Sliders className="w-5 h-5 text-cyan-400" /><h2 className="text-lg font-bold text-white">State Energy & Battery Expansion Simulator</h2></div>
        <p className="text-xs text-slate-400">Simulate the financial, environmental, and grid-stability impact of deploying new Solar, Wind, and Battery Storage (BESS) across {stateName}.</p>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="glass-card p-6 rounded-2xl space-y-6 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-6 flex items-center gap-2"><Calculator className="w-4 h-4 text-electric-blue" /> Investment Inputs</h3>

            <div className="space-y-3 mb-6">
              <div className="flex justify-between items-center text-xs"><span className="font-medium text-amber-400 flex items-center gap-1.5"><Sun className="w-4 h-4" /> Additional Solar</span><span className="font-bold text-white bg-slate-800 px-2.5 py-1 rounded-md">+{addSolarMW.toLocaleString()} MW</span></div>
              <input type="range" min="0" max="5000" step="100" value={addSolarMW} onChange={(e) => setAddSolarMW(Number(e.target.value))} className="w-full accent-amber-400 cursor-pointer" />
            </div>

            <div className="space-y-3 mb-6">
              <div className="flex justify-between items-center text-xs"><span className="font-medium text-cyan-400 flex items-center gap-1.5"><Wind className="w-4 h-4" /> Additional Wind</span><span className="font-bold text-white bg-slate-800 px-2.5 py-1 rounded-md">+{addWindMW.toLocaleString()} MW</span></div>
              <input type="range" min="0" max="5000" step="100" value={addWindMW} onChange={(e) => setAddWindMW(Number(e.target.value))} className="w-full accent-cyan-400 cursor-pointer" />
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center text-xs"><span className="font-medium text-emerald-400 flex items-center gap-1.5"><BatteryCharging className="w-4 h-4" /> Battery Storage (BESS)</span><span className="font-bold text-white bg-slate-800 px-2.5 py-1 rounded-md">+{addBessMWh.toLocaleString()} MWh</span></div>
              <input type="range" min="0" max="5000" step="250" value={addBessMWh} onChange={(e) => setAddBessMWh(Number(e.target.value))} className="w-full accent-emerald-400 cursor-pointer" />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/60 border border-white/5 text-xs text-slate-400">
            <span className="text-slate-300 font-semibold block mb-1">CAPEX Benchmark:</span>
            Solar: ~₹0.45 Cr/MW · Wind: ~₹0.65 Cr/MW · BESS: ~₹0.85 Cr/MWh
          </div>
        </div>

        <div className="col-span-2 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <SimulatedMetricCard title="Projected Annual Savings" value={impact ? `₹${impact.annual_savings_cr.toFixed(2)} Cr / yr` : '—'} sub="Saved via fuel displacement & arbitrage" icon={<IndianRupee className="w-5 h-5 text-emerald-400" />} highlight />
            <SimulatedMetricCard title="Projected CO₂ Reduction" value={impact ? `${(impact.annual_co2_reduction_tons / 1000).toFixed(1)}k Tons / yr` : '—'} sub="Annual carbon displacement" icon={<Leaf className="w-5 h-5 text-emerald-400" />} />
            <SimulatedMetricCard title="Estimated Total CAPEX" value={impact ? `₹${impact.capex_cr.toFixed(2)} Cr` : '—'} sub="Solar + Wind + BESS infrastructure" icon={<Calculator className="w-5 h-5 text-cyan-400" />} />
            <SimulatedMetricCard title="Estimated Payback Period" value={impact && impact.payback_years ? `${impact.payback_years} Years` : '—'} sub="Time to recover initial CAPEX" icon={<ShieldCheck className="text-amber-400 w-5 h-5" />} />
          </div>

          <div className="glass-card p-5 rounded-2xl h-[270px] flex flex-col">
            <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-4">Grid Clean Power Share: Current vs Simulated</h3>
            {simulation && (
              <div className="flex items-center gap-6 mb-4 text-xs">
                <div className="flex items-center gap-2"><span className="text-slate-400">Current Clean Share:</span><span className="font-bold text-slate-200">{current_grid.coverage_pct}%</span></div>
                <ArrowRight className="w-4 h-4 text-slate-500" />
                <div className="flex items-center gap-2"><span className="text-slate-400">Simulated Clean Share:</span><span className="font-bold text-emerald-400 text-sm">{simulated_grid.coverage_pct}%</span></div>
              </div>
            )}
            <div className="flex-1 min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[{ name: 'Solar (MW)', Current: current_grid?.solar_mw || 0, Simulated: simulated_grid?.solar_mw || 0 }, { name: 'Wind (MW)', Current: current_grid?.wind_mw || 0, Simulated: simulated_grid?.wind_mw || 0 }, { name: 'BESS (MWh)', Current: current_grid?.bess_mwh || 0, Simulated: simulated_grid?.bess_mwh || 0 }]} margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} tickFormatter={(v) => (v / 1000).toFixed(0) + 'k'} />
                  <RechartsTooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b' }} />
                  <Legend />
                  <Bar dataKey="Current" fill="#475569" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Simulated" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SimulatedMetricCard({ title, value, sub, icon, highlight = false }: any) {
  return (
    <div className={`glass-card p-5 rounded-2xl border ${highlight ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-white/10'}`}>
      <div className="flex items-center justify-between mb-2"><span className="text-xs font-semibold text-slate-400">{title}</span><div className="p-2 bg-slate-800/60 rounded-xl">{icon}</div></div>
      <div className="text-2xl font-extrabold text-white mb-1 tracking-tight">{value}</div>
      <div className="text-xs text-slate-400">{sub}</div>
    </div>
  );
}

// =====================================================================
// 5. LIVE MONITOR TAB
// =====================================================================
export function LiveMonitorTab({ stateName, stateCode }: { stateName: string; stateCode: string }) {
  const [isStreaming, setIsStreaming] = useState(false);
  const [data, setData] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => { setHistory([]); setData(null); setIsStreaming(false); }, [stateCode]);

  useEffect(() => {
    let interval: any;
    if (isStreaming) {
      const fetchData = async () => {
        try {
          const res = await fetch(`http://127.0.0.1:8000/grid/live-pulse/?state=${stateCode}`);
          const pulse = await res.json();
          setData(pulse);
          setHistory(prev => {
            const next = [...prev, { time: new Date().toLocaleTimeString(), solar: pulse.generation?.solar_potential_mw || 0, wind: pulse.generation?.wind_potential_mw || 0, demand: pulse.demand?.current_estimated_mw || 0 }];
            if (next.length > 20) next.shift();
            return next;
          });
        } catch (err) { console.error("Live telemetry error:", err); }
      };
      fetchData();
      interval = setInterval(fetchData, 5000);
    }
    return () => clearInterval(interval);
  }, [isStreaming, stateCode]);

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex justify-between items-center mt-2">
        <div>
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            Real-Time Renewable Potential
            {isStreaming && <span className="flex h-3 w-3 relative ml-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span><span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span></span>}
          </h2>
          <p className="text-sm text-slate-400">Powered by Open-Meteo Live API & ML Forecasts for {stateName}</p>
        </div>
        <button onClick={() => setIsStreaming(!isStreaming)} className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all shadow-lg ${isStreaming ? 'bg-rose-500/20 text-rose-400 border border-rose-500/50 hover:bg-rose-500/30' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50 hover:bg-emerald-500/30'}`}>
          {isStreaming ? <Activity size={18} /> : <Zap size={18} />}
          {isStreaming ? 'Disconnect Stream' : 'Connect Live Stream'}
        </button>
      </div>

      {!data && !isStreaming && (
        <div className="glass-card flex-1 rounded-2xl flex items-center justify-center min-h-[400px]">
          <div className="text-center"><Zap className="w-12 h-12 text-slate-500 mx-auto mb-4" /><p className="text-slate-400 font-medium">Stream Offline</p><p className="text-slate-500 text-sm mt-1">Connect to view live renewable telemetry.</p></div>
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-4 gap-4">
            <LiveMetricCard title="Solar Potential" value={`${data.generation.solar_potential_mw.toLocaleString()} MW`} sub={`CF: ${data.generation.solar_capacity_factor_pct}%`} icon={<Sun className="text-amber-400" />} />
            <LiveMetricCard title="Wind Potential" value={`${data.generation.wind_potential_mw.toLocaleString()} MW`} sub={`CF: ${data.generation.wind_capacity_factor_pct}%`} icon={<Wind className="text-cyan-400" />} />
            <LiveMetricCard title="Renewable Coverage" value={`${data.grid.renewable_coverage_pct}%`} sub={`Of ${data.demand.current_estimated_mw.toLocaleString()} MW Demand`} icon={<CheckCircle2 className="text-emerald-400" />} highlight />
            <LiveMetricCard title="Live Weather" value={`${data.weather.temperature_c}°C`} sub={`GHI: ${data.weather.solar_ghi_wm2} W/m²`} icon={<Thermometer className="text-rose-400" />} />
          </div>

          <div className="grid grid-cols-2 gap-4 flex-1 min-h-[350px]">
            <div className="glass-card rounded-2xl p-6 shadow-xl flex flex-col">
              <h3 className="text-sm font-semibold text-slate-400 mb-6 uppercase tracking-wider">Demand vs Renewable Supply (MW)</h3>
              <div className="flex-1 min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={history} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorDemand" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/><stop offset="95%" stopColor="#ef4444" stopOpacity={0}/></linearGradient>
                      <linearGradient id="colorRenew" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10b981" stopOpacity={0.5}/><stop offset="95%" stopColor="#10b981" stopOpacity={0}/></linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis dataKey="time" hide />
                    <YAxis stroke="#475569" domain={['auto', 'auto']} width={60} tickFormatter={(v) => (v/1000).toFixed(1) + 'k'} />
                    <RechartsTooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b' }} />
                    <Legend />
                    <Area type="monotone" name="Total Demand" dataKey="demand" stroke="#ef4444" fillOpacity={1} fill="url(#colorDemand)" isAnimationActive={false} />
                    <Area type="monotone" name="Total Renewable" dataKey={(d) => d.solar + d.wind} stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorRenew)" isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-card rounded-2xl p-6 shadow-xl flex flex-col">
              <h3 className="text-sm font-semibold text-slate-400 mb-6 uppercase tracking-wider">Generation Mix (Solar vs Wind)</h3>
              <div className="flex-1 min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={history} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis dataKey="time" hide />
                    <YAxis stroke="#475569" width={60} tickFormatter={(v) => (v/1000).toFixed(1) + 'k'} />
                    <RechartsTooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b' }} cursor={{fill: '#1e293b'}} />
                    <Legend />
                    <Bar dataKey="solar" name="Solar (MW)" stackId="a" fill="#fbbf24" isAnimationActive={false} />
                    <Bar dataKey="wind" name="Wind (MW)" stackId="a" fill="#22d3ee" isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function LiveMetricCard({ title, value, sub, icon, highlight = false }: any) {
  return (
    <div className={`glass-card p-5 rounded-2xl ${highlight ? 'border-emerald-500/50 bg-emerald-500/10' : ''}`}>
      <div className="flex items-center gap-3 mb-2"><span className="p-2 bg-slate-800/50 rounded-lg">{icon}</span><span className="text-sm font-medium text-slate-400">{title}</span></div>
      <div className="text-3xl font-bold text-white mb-1">{value}</div>
      <div className="text-xs text-slate-400 font-medium">{sub}</div>
    </div>
  );
}

// =====================================================================
// 6. MODEL DIAGNOSTICS & DATA AUDIT TAB
// =====================================================================
export function ModelDiagnosticsTab({ stateName, stateCode }: { stateName: string; stateCode: string }) {
  const [metrics, setMetrics] = useState<any>(null);

  useEffect(() => {
    fetch(`http://127.0.0.1:8000/grid/model-metrics/?state=${stateCode}`)
      .then(res => res.json()).then(data => setMetrics(data))
      .catch(err => console.error("Metrics error:", err));
  }, [stateCode]);

  return (
    <div className="space-y-6">
      <div className="glass-card p-5 rounded-2xl border-l-4 border-l-electric-blue">
        <h2 className="text-lg font-bold text-white flex items-center gap-2"><Cpu className="w-5 h-5 text-electric-blue" /> Machine Learning Engine & Data Architecture Audit</h2>
        <p className="text-xs text-slate-400 mt-1">Audit model accuracy metrics, feature store schema, and dataset provenance for {stateName}.</p>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="glass-card p-5 rounded-2xl space-y-3">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Model Performance Metrics</span>
          {metrics && (
            <div className="space-y-3 pt-2">
              <div className="flex justify-between items-center p-3 rounded-xl bg-slate-900/60 border border-slate-800"><span className="text-xs text-slate-300">MAPE (Mean Absolute % Error)</span><span className="font-mono font-bold text-emerald-400 text-sm">{metrics.MAPE}%</span></div>
              <div className="flex justify-between items-center p-3 rounded-xl bg-slate-900/60 border border-slate-800"><span className="text-xs text-slate-300">MAE (Mean Absolute Error)</span><span className="font-mono font-bold text-white text-sm">{metrics.MAE} MU</span></div>
              <div className="flex justify-between items-center p-3 rounded-xl bg-slate-900/60 border border-slate-800"><span className="text-xs text-slate-300">R² Determination Score</span><span className="font-mono font-bold text-cyan-400 text-sm">{metrics.R2}</span></div>
            </div>
          )}
        </div>

        <div className="col-span-2 glass-card p-5 rounded-2xl space-y-4">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Ensemble Model Architecture & Pipeline</span>
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
              <span className="font-bold text-white block">1. XGBoost Regressor</span>
              <p className="text-slate-400 text-[11px]">Depth: 6 · Learning Rate: 0.05 · Subsample: 0.8. Handles non-linear feature interactions.</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
              <span className="font-bold text-white block">2. LightGBM Regressor</span>
              <p className="text-slate-400 text-[11px]">Leaves: 31 · Feature Fraction: 0.8. Fast gradient boosting over histogram bins.</p>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-electric-blue/10 border border-electric-blue/30 text-xs text-slate-300">
            <strong className="text-electric-blue">Stacking Meta-Regressor:</strong> Base model predictions are stacked using Ridge Regression ($\alpha=1.0$) to minimize variance and over-fitting across seasonal transitions.
          </div>
        </div>
      </div>
    </div>
  );
}
