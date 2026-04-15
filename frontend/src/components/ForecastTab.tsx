import { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, ReferenceLine, Scatter } from 'recharts';

export default function ForecastTab({ stateName, year, data }: { stateName: string, year: number, data: any }) {
  
  const annualHistory = useMemo(() => {
    const agg: Record<number, number> = {};
    data.history.forEach((row: any) => {
      agg[row.year] = (agg[row.year] || 0) + row.consumption_mu;
    });
    return Object.entries(agg).map(([yr, val]) => ({
      year: parseInt(yr),
      historical: val
    })).sort((a, b) => a.year - b.year);
  }, [data.history]);

  const { predictions } = data;
  const currentBaseline = predictions.lastYearVal;
  
  // Create chart data including historical and full trajectory
  const chartData = useMemo(() => {
    const historical = annualHistory;
    const trajectory = predictions.trajectory.map((p: any) => ({
      year: p.year,
      arima: p.arima,
      prophet: p.prophet,
      lstm: p.lstm,
      hybrid: p.hybrid
    }));
    
    // Connect historical to predictions at the last historical point
    const lastHist = historical[historical.length - 1];
    if (lastHist && trajectory.length > 0) {
      trajectory[0] = {
        ...trajectory[0],
        historical: lastHist.historical, // This helps connect the lines if needed
        arima: lastHist.historical,
        prophet: lastHist.historical,
        lstm: lastHist.historical,
        hybrid: lastHist.historical,
      };
    }

    return [...historical, ...trajectory];
  }, [annualHistory, predictions]);

  return (
    <div className="space-y-6">
      
      {/* KPI Cards */}
      <h2 className="text-lg font-semibold text-slate-200 mt-2">Annual Consumption Predictions ({year})</h2>
      <div className="grid grid-cols-4 gap-4">
        <KPICard title="ARIMA (Conservative)" color="#ef4444" data={predictions.ARIMA} baseline={currentBaseline} />
        <KPICard title="Prophet (Trend Model)" color="#8b5cf6" data={predictions.Prophet} baseline={currentBaseline} />
        <KPICard title="LSTM (High Growth)" color="#06b6d4" data={predictions.LSTM} baseline={currentBaseline} />
        <KPICard title="Hybrid (Expected)" color="#10b981" data={predictions.Hybrid} baseline={currentBaseline} highlight />
      </div>

      {/* Chart */}
      <div className="glass-card p-6 rounded-2xl shadow-xl mt-6">
        <h3 className="text-sm font-semibold text-slate-400 mb-6 uppercase tracking-wider">{stateName} — Consumption Trajectory</h3>
        <div className="h-[400px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis dataKey="year" stroke="#94a3b8" tick={{fill: '#94a3b8'}} tickMargin={15} />
              <YAxis 
                stroke="#94a3b8" 
                tick={{fill: '#94a3b8'}}
                tickFormatter={(val) => `${(val / 1000).toFixed(0)}k MU`}
                width={80}
              />
              <RechartsTooltip 
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#fff' }}
                itemStyle={{ color: '#fff' }}
                formatter={(value: number) => [`${Math.round(value).toLocaleString()} MU`, 'Consumption']}
                labelStyle={{ color: '#94a3b8', marginBottom: '8px' }}
              />
              <ReferenceLine x={predictions.lastYear} stroke="#64748b" strokeDasharray="3 3">
              </ReferenceLine>
              
              <Line type="monotone" dataKey="historical" stroke="#94a3b8" strokeWidth={3} dot={{r: 4}} activeDot={{r: 6}} name="Historical" />
              <Line type="monotone" dataKey="arima" stroke="#ef4444" strokeWidth={2} strokeDasharray="5 5" connectNulls />
              <Line type="monotone" dataKey="prophet" stroke="#8b5cf6" strokeWidth={2} strokeDasharray="5 5" connectNulls />
              <Line type="monotone" dataKey="lstm" stroke="#06b6d4" strokeWidth={2} strokeDasharray="5 5" connectNulls />
              <Line type="monotone" dataKey="hybrid" stroke="#10b981" strokeWidth={3} strokeDasharray="5 5" connectNulls name="Hybrid Forecast" activeDot={{r: 8, strokeWidth: 0}} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
      
    </div>
  );
}

function KPICard({ title, color, data, baseline, highlight = false }: any) {
  const growth = ((data.forecast / baseline) - 1) * 100;
  
  return (
    <div className={`glass-card p-5 rounded-2xl flex flex-col justify-between ${highlight ? 'border-emerald-500/30 bg-emerald-900/10' : ''}`}>
      <div className="flex justify-between items-start mb-4">
        <span className="text-sm font-medium text-slate-400">{title}</span>
        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
      </div>
      
      <div>
        <div className="text-3xl font-bold text-white mb-1">
          {Math.round(data.forecast).toLocaleString()} <span className="text-lg text-slate-500 font-normal">MU</span>
        </div>
        <div className="flex justify-between items-center text-sm mb-3">
          <span className={`font-semibold ${growth >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {growth > 0 ? '+' : ''}{growth.toFixed(1)}% vs Last
          </span>
          <span className="text-slate-500">
            ±{Math.round(data.upper - data.forecast).toLocaleString()} (Range)
          </span>
        </div>
        
        {/* Error Metrics Section */}
        {data.mae !== undefined && (
          <div className="pt-3 border-t border-white/5 grid grid-cols-2 gap-2 text-xs">
            <div className="flex flex-col">
              <span className="text-slate-500 font-medium tracking-wide">TEST MAE</span>
              <span className="text-slate-300 font-mono">{Math.round(data.mae).toLocaleString()} MU</span>
            </div>
            <div className="flex flex-col">
              <span className="text-slate-500 font-medium tracking-wide">TEST RMSE</span>
              <span className="text-slate-300 font-mono">{Math.round(data.rmse).toLocaleString()} MU</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
