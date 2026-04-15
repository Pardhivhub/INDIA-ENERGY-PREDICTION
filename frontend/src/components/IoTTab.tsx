import { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts';
import { Wifi, WifiOff, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function IoTTab({ stateName, stateCode }: { stateName: string, stateCode: string }) {
  const [isStreaming, setIsStreaming] = useState(false);
  const [data, setData] = useState<any[]>([]);
  const [metrics, setMetrics] = useState({ currentMw: 0, activeMeters: 0, status: 'Offline', freq: 50.0 });

  useEffect(() => {
    // Reset data on mount or state change
    setData(Array.from({ length: 20 }).map((_, i) => ({ time: i, mw: 0 })));
    setMetrics({ currentMw: 0, activeMeters: 0, status: 'Offline', freq: 50.0 });
    setIsStreaming(false);
  }, [stateCode]);

  useEffect(() => {
    let interval: any;
    if (isStreaming) {
      let timeStep = 20;
      
      interval = setInterval(async () => {
        try {
          const res = await fetch(`http://127.0.0.1:8000/grid/iot-pulse/?state=${stateCode}`);
          const pulse = await res.json();
          timeStep++;
          
          setData(prev => {
            const next = [...prev, { time: timeStep, mw: pulse.currentMw }];
            if (next.length > 25) next.shift(); // Keep last 25 ticks
            return next;
          });
          
          setMetrics({
            currentMw: pulse.currentMw,
            activeMeters: pulse.activeMeters,
            status: pulse.status,
            freq: pulse.freq
          });
        } catch (err) {
          console.error("IoT telemetry fetch error:", err);
        }
      }, 1200);
    }
    
    return () => clearInterval(interval);
  }, [isStreaming, stateCode]);

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex justify-between items-center mt-2">
        <div>
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            Real-Time Edge Telemetry
            {isStreaming && (
              <span className="flex h-3 w-3 relative ml-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
            )}
          </h2>
          <p className="text-sm text-slate-400">Simulating live MQTT stream from {stateName} smart meters</p>
        </div>
        
        <button
          onClick={() => setIsStreaming(!isStreaming)}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all shadow-lg ${
            isStreaming 
            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/50 hover:bg-rose-500/30' 
            : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50 hover:bg-emerald-500/30'
          }`}
        >
          {isStreaming ? <WifiOff size={18} /> : <Wifi size={18} />}
          {isStreaming ? 'Disconnect Stream' : 'Connect Edge Stream'}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <MetricCard title="Instantaneous Demand" value={metrics.currentMw > 0 ? `${metrics.currentMw.toFixed(1)} MW` : '—'} 
                    sub={isStreaming ? `Real-time pulse` : `Awaiting connection`} icon="⚡" />
        <MetricCard title="Responding Sensors" value={metrics.activeMeters > 0 ? metrics.activeMeters.toLocaleString() : '—'} 
                    sub={isStreaming ? "99.4% Uptime" : "—"} icon="📡" />
        <MetricCard title="Grid Frequency" value={metrics.freq > 0 && isStreaming ? `${metrics.freq.toFixed(3)} Hz` : '—'} 
                    sub={metrics.status} icon={metrics.status === 'Stable' ? '✅' : '⚠️'} 
                    alert={metrics.status !== 'Stable'} />
      </div>

      <div className="glass-card flex-1 rounded-2xl p-6 shadow-xl relative overflow-hidden min-h-[400px]">
        <h3 className="text-sm font-semibold text-slate-400 mb-6 uppercase tracking-wider">Live Aggregated Draw (MW)</h3>
        
        {!isStreaming && data.length > 0 && data[data.length-1]?.mw === 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/60 z-10 backdrop-blur-sm">
            <div className="text-center">
              <WifiOff className="w-12 h-12 text-slate-500 mx-auto mb-4" />
              <p className="text-slate-400 font-medium">Stream Offline</p>
              <p className="text-slate-500 text-sm mt-1">Connect to edge network to view live telemetry.</p>
            </div>
          </div>
        )}

        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
            <defs>
              <linearGradient id="colorMw" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis dataKey="time" hide />
            <YAxis stroke="#475569" domain={['auto', 'auto']} width={60} tickFormatter={(v) => v.toFixed(0)} />
            <RechartsTooltip 
              contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b' }}
              labelFormatter={() => "Current Pulse"}
            />
            <Area 
              type="monotone" 
              dataKey="mw" 
              stroke="#22d3ee" 
              strokeWidth={3}
              fillOpacity={1} 
              fill="url(#colorMw)" 
              isAnimationActive={false} // Disable default animation for smooth streaming
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function MetricCard({ title, value, sub, icon, alert = false }: any) {
  return (
    <div className={`glass-card p-5 rounded-2xl ${alert ? 'border-amber-500/50 bg-amber-500/10' : ''}`}>
      <div className="flex items-center gap-3 mb-2">
        <span className="text-xl">{icon}</span>
        <span className="text-sm font-medium text-slate-400">{title}</span>
      </div>
      <div className="text-3xl font-bold text-white mb-1">{value}</div>
      <div className={`text-xs ${alert ? 'text-amber-400 font-bold' : 'text-slate-500'}`}>{sub}</div>
    </div>
  );
}
