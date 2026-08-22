import { useState, useEffect } from 'react';
import {
  Wallet, Users, ShoppingBag, PieChart, Send, Cpu, Download, Sparkles, AlertTriangle,
  Smartphone, Layers, Copy, Check, RefreshCw
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip as RechartsTooltip,
  PieChart as RechartsPieChart, Pie, Cell
} from 'recharts';

export function FamilyExpenseApp() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'simulator' | 'ai_planner' | 'n8n_studio'>('dashboard');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Simulator state
  const [selectedMember, setSelectedMember] = useState('YOU');
  const [customSms, setCustomSms] = useState('Rs 850.00 paid to Swiggy via GPay on 22-Aug-26');
  const [simResult, setSimResult] = useState<any>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [copied, setCopied] = useState(false);

  const fetchAnalytics = () => {
    setLoading(true);
    fetch('http://127.0.0.1:8000/grid/family-expense/analytics/')
      .then(res => res.json())
      .then(resData => {
        setData(resData);
        setLoading(false);
      })
      .catch(err => {
        console.error("Fetch family expense error:", err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  // Handle Simulation Webhook Post
  const handleRunSimulation = (smsPayload?: string) => {
    const textToSubmit = smsPayload || customSms;
    if (!textToSubmit.trim()) return;

    setIsSimulating(true);
    setSimResult(null);

    fetch('http://127.0.0.1:8000/grid/family-expense/webhook/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        raw_sms: textToSubmit,
        member_id: selectedMember
      })
    })
      .then(res => res.json())
      .then(result => {
        setSimResult(result);
        setIsSimulating(false);
        fetchAnalytics(); // Refresh live analytics dashboard
      })
      .catch(err => {
        console.error("Simulation webhook error:", err);
        setIsSimulating(false);
      });
  };

  // Download n8n JSON Template
  const handleDownloadN8nJson = () => {
    fetch('http://127.0.0.1:8000/grid/family-expense/n8n-export/')
      .then(res => res.json())
      .then(jsonObj => {
        const blob = new Blob([JSON.stringify(jsonObj, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'family_expense_n8n_workflow.json';
        a.click();
      });
  };

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-slate-400 animate-pulse font-medium">Initializing Family Expense & n8n AI Engine...</p>
      </div>
    );
  }

  const { summary, members = [], categories = [], recent_transactions = [], ai_advisor_text = '' } = data || {};

  const PIE_COLORS = ['#fbbf24', '#22d3ee', '#38bdf8', '#a855f7', '#10b981', '#ef4444', '#94a3b8'];

  return (
    <div className="space-y-6">

      {/* APP TITLE & NAVIGATION BAR */}
      <div className="glass-card p-5 rounded-2xl flex flex-wrap justify-between items-center gap-4 border-l-4 border-l-cyan-400">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Wallet className="w-5 h-5 text-cyan-400" />
            <h1 className="text-lg font-bold text-white">Family Expense AI & n8n Automation Studio</h1>
            <span className="text-[10px] font-mono bg-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded border border-cyan-500/30">
              STANDALONE ENGINE
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Real-time SMS ingestion, multi-device budget sync, category AI taxonomy, and n8n workflow hub.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-900/80 p-1.5 rounded-xl border border-slate-800 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${activeTab === 'dashboard' ? 'bg-cyan-400 text-slate-950 font-bold shadow-md' : 'text-slate-400 hover:text-white'}`}
          >
            <PieChart className="w-4 h-4" /> Family Dashboard
          </button>
          <button
            onClick={() => setActiveTab('simulator')}
            className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${activeTab === 'simulator' ? 'bg-amber-400 text-slate-950 font-bold shadow-md' : 'text-slate-400 hover:text-white'}`}
          >
            <Smartphone className="w-4 h-4" /> Multi-Device Simulator
          </button>
          <button
            onClick={() => setActiveTab('ai_planner')}
            className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${activeTab === 'ai_planner' ? 'bg-emerald-400 text-slate-950 font-bold shadow-md' : 'text-slate-400 hover:text-white'}`}
          >
            <Sparkles className="w-4 h-4" /> AI Budget Planner
          </button>
          <button
            onClick={() => setActiveTab('n8n_studio')}
            className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${activeTab === 'n8n_studio' ? 'bg-purple-400 text-slate-950 font-bold shadow-md' : 'text-slate-400 hover:text-white'}`}
          >
            <Cpu className="w-4 h-4" /> n8n Studio
          </button>
        </div>
      </div>

      {/* =====================================================================
          TAB 1: FAMILY DASHBOARD OVERVIEW
         ===================================================================== */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">

          {/* FAMILY SUMMARY KPIS */}
          <div className="grid grid-cols-4 gap-4">
            <div className="glass-card p-5 rounded-2xl border border-cyan-500/30 bg-cyan-500/10">
              <span className="text-xs font-semibold text-slate-400 block mb-1">Total Family Monthly Spend</span>
              <div className="text-2xl font-extrabold text-white tracking-tight">₹{summary?.total_spend_inr?.toLocaleString()}</div>
              <div className="text-xs text-cyan-400 mt-1 font-medium">Of ₹{summary?.total_budget_inr?.toLocaleString()} Monthly Cap</div>
            </div>

            <div className="glass-card p-5 rounded-2xl border border-white/10">
              <span className="text-xs font-semibold text-slate-400 block mb-1">Remaining Family Buffer</span>
              <div className="text-2xl font-extrabold text-emerald-400 tracking-tight">₹{summary?.remaining_budget_inr?.toLocaleString()}</div>
              <div className="text-xs text-slate-400 mt-1">Available for remaining month</div>
            </div>

            <div className="glass-card p-5 rounded-2xl border border-white/10">
              <span className="text-xs font-semibold text-slate-400 block mb-1">Budget Usage</span>
              <div className="text-2xl font-extrabold text-white tracking-tight">{summary?.budget_usage_pct}%</div>
              <div className="w-full bg-slate-800 rounded-full h-1.5 mt-2">
                <div className="bg-cyan-400 h-1.5 rounded-full" style={{ width: `${Math.min(100, summary?.budget_usage_pct || 0)}%` }} />
              </div>
            </div>

            <div className="glass-card p-5 rounded-2xl border border-purple-500/30 bg-purple-500/10">
              <span className="text-xs font-semibold text-slate-400 block mb-1">Active Family Devices</span>
              <div className="text-2xl font-extrabold text-purple-300 tracking-tight">{members.length} Phones</div>
              <div className="text-xs text-slate-400 mt-1">Connected via Webhook SMS</div>
            </div>
          </div>

          {/* MEMBER SPENDING BREAKDOWN CARDS */}
          <div className="glass-card p-5 rounded-2xl space-y-4">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-cyan-400" /> Member Spending & Individual Budget Progress
            </h2>
            <div className="grid grid-cols-4 gap-4">
              {members.map((m: any) => (
                <div key={m.member_id} className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="font-bold text-white block text-sm">{m.name}</span>
                      <span className="text-[11px] text-slate-400 font-mono">{m.relation}</span>
                    </div>
                    <div className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs text-slate-950" style={{ backgroundColor: m.avatar_color }}>
                      {m.name[0]}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-slate-400">Spent: <strong className="text-white">₹{m.total_spent_inr.toLocaleString()}</strong></span>
                      <span className="text-slate-400">Cap: ₹{m.monthly_budget_inr.toLocaleString()}</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2">
                      <div
                        className="h-2 rounded-full transition-all"
                        style={{
                          width: `${Math.min(100, m.budget_usage_pct)}%`,
                          backgroundColor: m.budget_usage_pct > 90 ? '#ef4444' : m.budget_usage_pct > 75 ? '#fbbf24' : m.avatar_color
                        }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-500 pt-0.5">
                      <span>{m.tx_count} Transactions</span>
                      <span className="font-bold" style={{ color: m.avatar_color }}>{m.budget_usage_pct}% used</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* CATEGORY CHARTS & AI INSIGHT */}
          <div className="grid grid-cols-3 gap-6">

            {/* BAR CHART: CATEGORY SPEND VS LIMIT */}
            <div className="col-span-2 glass-card p-5 rounded-2xl h-[320px] flex flex-col">
              <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-amber-400" /> Category Breakdown vs Monthly Limits
              </h3>
              <div className="flex-1 min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categories} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis dataKey="category" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                    <RechartsTooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '11px' }} />
                    <Bar dataKey="total_spent_inr" name="Spent (₹)" fill="#22d3ee" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="monthly_limit_inr" name="Monthly Limit (₹)" fill="#334155" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* PIE CHART: CATEGORY DISTRIBUTION */}
            <div className="glass-card p-5 rounded-2xl h-[320px] flex flex-col">
              <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-2">
                <PieChart className="w-4 h-4 text-purple-400" /> Spend Share %
              </h3>
              <div className="flex-1 min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPieChart>
                    <Pie data={categories} dataKey="total_spent_inr" nameKey="category" cx="50%" cy="50%" outerRadius={70} label={({ name, percent }: any) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}>
                      {categories.map((_: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b' }} />
                  </RechartsPieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* RECENT TRANSACTIONS TABLE */}
          <div className="glass-card p-5 rounded-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-400" /> Live Ingested Transactions Log ({recent_transactions.length})
              </h3>
              <button onClick={fetchAnalytics} className="flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 font-semibold cursor-pointer">
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
            </div>

            <div className="overflow-x-auto max-h-[350px] custom-scrollbar">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/80 text-slate-400 uppercase text-[10px] tracking-wider sticky top-0 bg-slate-900">
                  <tr>
                    <th className="p-3">Family Member</th>
                    <th className="p-3">Merchant / Vendor</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Payment Method</th>
                    <th className="p-3 text-right">Amount (₹)</th>
                    <th className="p-3 text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {recent_transactions.map((tx: any) => (
                    <tr key={tx.tx_id} className="hover:bg-white/5 transition-all">
                      <td className="p-3 font-semibold text-white">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-cyan-300 mr-2">{tx.member_id}</span>
                        {tx.member_name}
                      </td>
                      <td className="p-3 font-bold text-slate-200">{tx.merchant}</td>
                      <td className="p-3">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                          {tx.category}
                        </span>
                      </td>
                      <td className="p-3 text-slate-400 font-mono text-[11px]">{tx.payment_method}</td>
                      <td className="p-3 text-right font-mono font-bold text-emerald-400 text-sm">₹{tx.amount_inr.toLocaleString()}</td>
                      <td className="p-3 text-right text-slate-500 text-[11px] font-mono">{tx.timestamp}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: MULTI-DEVICE WEBHOOK & SMS SIMULATOR
         ===================================================================== */}
      {activeTab === 'simulator' && (
        <div className="space-y-6">

          <div className="glass-card p-5 rounded-2xl border-l-4 border-l-amber-400">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-amber-400" /> Multi-Device SMS Webhook Simulator
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Simulate incoming bank SMS notifications from any family member's phone (Dad, Mom, Sister, You) to test real-time AI parsing and budget updates.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-6">

            {/* INPUT PANEL */}
            <div className="col-span-2 glass-card p-5 rounded-2xl space-y-5">
              
              {/* Select Device Owner */}
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-2">1. Select Target Family Device:</label>
                <div className="grid grid-cols-4 gap-3">
                  {members.map((m: any) => (
                    <button
                      key={m.member_id}
                      onClick={() => setSelectedMember(m.member_id)}
                      className={`p-3 rounded-xl border text-xs text-left transition-all cursor-pointer ${selectedMember === m.member_id ? 'border-amber-400 bg-amber-400/10 font-bold' : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-white'}`}
                    >
                      <span className="block font-bold text-white">{m.name}</span>
                      <span className="text-[10px] font-mono text-slate-400">{m.relation}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Presets */}
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-2">2. Quick Preset Payment SMS Samples:</label>
                <div className="flex flex-wrap gap-2 text-xs">
                  <button
                    onClick={() => setCustomSms('Rs 450.00 paid to Swiggy via GPay on 22-Aug-26')}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-300 transition-all cursor-pointer"
                  >
                    🍔 ₹450 Swiggy (Dining)
                  </button>
                  <button
                    onClick={() => setCustomSms('Rs 4820.00 spent on HDFC Credit Card at D-Mart Koramangala')}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 transition-all cursor-pointer"
                  >
                    🛒 ₹4,820 D-Mart (Groceries)
                  </button>
                  <button
                    onClick={() => setCustomSms('Rs 3450.00 debited from A/C XX4921 to BESCOM Electricity bill')}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-emerald-300 transition-all cursor-pointer"
                  >
                    ⚡ ₹3,450 BESCOM (Utilities)
                  </button>
                  <button
                    onClick={() => setCustomSms('Rs 649.00 debited via UPI to Netflix Entertainment')}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-purple-300 transition-all cursor-pointer"
                  >
                    🎬 ₹649 Netflix (Subscriptions)
                  </button>
                </div>
              </div>

              {/* Raw SMS Payload Textarea */}
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-2">3. Raw Bank SMS Notification Text:</label>
                <textarea
                  rows={3}
                  value={customSms}
                  onChange={(e) => setCustomSms(e.target.value)}
                  placeholder="Paste or type any bank SMS text here..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-slate-200 font-mono focus:ring-2 focus:ring-amber-400 outline-none"
                />
              </div>

              <button
                onClick={() => handleRunSimulation()}
                disabled={isSimulating}
                className="w-full py-3 bg-amber-400 text-slate-950 font-bold rounded-xl text-xs hover:bg-amber-300 transition-all cursor-pointer shadow-lg flex items-center justify-center gap-2"
              >
                {isSimulating ? <span className="animate-pulse">Parsing with AI...</span> : <><Send className="w-4 h-4" /> Simulate Device Ingestion Webhook</>}
              </button>
            </div>

            {/* LIVE EXECUTION PIPELINE RESULT */}
            <div className="glass-card p-5 rounded-2xl space-y-4 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
                  <Cpu className="w-4 h-4 text-cyan-400" /> Live AI Pipeline Execution
                </h3>

                {simResult ? (
                  <div className="space-y-3 text-xs">
                    <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/30 space-y-1">
                      <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase block">✔ WEBHOOK PROCESSED SUCCESS</span>
                      <div className="text-slate-200 font-bold">{simResult.member_name}</div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                      <span className="text-[11px] font-semibold text-slate-300 block">AI Structured Extraction</span>
                      <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                        <div className="bg-slate-950 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">Merchant</span><span className="font-bold text-white">{simResult.merchant}</span></div>
                        <div className="bg-slate-950 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">Amount</span><span className="font-bold text-emerald-400">₹{simResult.amount_inr}</span></div>
                        <div className="bg-slate-950 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">Category</span><span className="font-bold text-cyan-400">{simResult.category}</span></div>
                        <div className="bg-slate-950 p-2 rounded-lg"><span className="text-slate-400 block text-[10px]">Method</span><span className="font-bold text-white">{simResult.payment_method}</span></div>
                      </div>
                    </div>

                    {simResult.alert_triggered && (
                      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px]">
                        {simResult.alert_message}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-16 text-slate-500 text-xs">
                    Trigger a simulation on the left to view the live AI extraction pipeline.
                  </div>
                )}
              </div>

              <div className="p-3 rounded-xl bg-slate-900/60 text-[10px] text-slate-400 font-mono text-center border border-white/5">
                FastAPI /grid/family-expense/webhook/
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: AI BUDGET PLANNER
         ===================================================================== */}
      {activeTab === 'ai_planner' && (
        <div className="space-y-6">

          <div className="glass-card p-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 space-y-3">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
              <Sparkles className="w-5 h-5" /> AI Strategic Financial Advisor
            </div>
            <p className="text-xs text-slate-200 leading-relaxed font-medium">
              {ai_advisor_text}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6">
            
            {/* MEMBER BUDGET ALLOCATOR */}
            <div className="glass-card p-5 rounded-2xl space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-cyan-400" /> Member Monthly Budget Limits
              </h3>
              <div className="space-y-3">
                {members.map((m: any) => (
                  <div key={m.member_id} className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-white">{m.name}</span>
                      <span className="font-mono font-bold text-cyan-400">₹{m.monthly_budget_inr.toLocaleString()} / month</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-1.5 mt-1">
                      <div className="h-1.5 rounded-full" style={{ width: `${Math.min(100, m.budget_usage_pct)}%`, backgroundColor: m.avatar_color }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* CATEGORY THRESHOLD ALERTS */}
            <div className="glass-card p-5 rounded-2xl space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" /> Category Budget Guard Thresholds
              </h3>
              <div className="space-y-3">
                {categories.map((c: any) => (
                  <div key={c.category} className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex justify-between items-center text-xs">
                    <div>
                      <span className="font-bold text-white block">{c.icon} {c.category}</span>
                      <span className="text-[11px] text-slate-400">Spent: ₹{c.total_spent_inr.toLocaleString()} of ₹{c.monthly_limit_inr.toLocaleString()}</span>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded text-[11px] font-mono font-bold ${c.usage_pct > 80 ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'}`}>
                      {c.usage_pct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 4: N8N AUTOMATION STUDIO & WORKFLOW EXPORTER
         ===================================================================== */}
      {activeTab === 'n8n_studio' && (
        <div className="space-y-6">

          <div className="glass-card p-5 rounded-2xl border-l-4 border-l-purple-400 flex justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Cpu className="w-5 h-5 text-purple-400" /> n8n Automation Studio & Export Hub
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Visual n8n automation flow. You can run this app standalone or download the JSON template to import into any external n8n instance.
              </p>
            </div>
            <button
              onClick={handleDownloadN8nJson}
              className="flex items-center gap-2 bg-purple-500 text-white font-bold px-4 py-2.5 rounded-xl text-xs hover:bg-purple-400 transition-all cursor-pointer shadow-lg"
            >
              <Download className="w-4 h-4" /> Download n8n Workflow (.json)
            </button>
          </div>

          {/* VISUAL N8N DIAGRAM */}
          <div className="glass-card p-6 rounded-2xl space-y-6">
            <h3 className="text-sm font-bold text-white">Visual n8n Automation Diagram</h3>
            <div className="grid grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-2 text-xs">
                <span className="text-[10px] font-mono text-purple-400 uppercase font-bold block">1. TRIGGER NODE</span>
                <div className="font-bold text-white">Incoming SMS Webhook</div>
                <p className="text-slate-400 text-[11px]">Listens for HTTP POST from Android MacroDroid / Tasker SMS forwarder.</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-2 text-xs">
                <span className="text-[10px] font-mono text-purple-400 uppercase font-bold block">2. AI NODE</span>
                <div className="font-bold text-white">AI LLM Parser</div>
                <p className="text-slate-400 text-[11px]">Extracts amount, vendor, category, and device owner into structured JSON.</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-2 text-xs">
                <span className="text-[10px] font-mono text-purple-400 uppercase font-bold block">3. DB NODE</span>
                <div className="font-bold text-white">SQLite / Postgres Storage</div>
                <p className="text-slate-400 text-[11px]">Persists transactions and updates monthly family budget balance.</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-2 text-xs">
                <span className="text-[10px] font-mono text-purple-400 uppercase font-bold block">4. ALERT NODE</span>
                <div className="font-bold text-white">Telegram / WhatsApp Bot</div>
                <p className="text-slate-400 text-[11px]">Triggers notification if a family member exceeds category budget threshold.</p>
              </div>
            </div>

            {/* WEBHOOK URL COPY BOX */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <span className="text-xs font-semibold text-slate-300 block">Webhook Ingestion Endpoint URL (For Mobile SMS Forwarders):</span>
              <div className="flex items-center gap-3">
                <code className="flex-1 bg-slate-900 p-2.5 rounded-lg text-xs font-mono text-cyan-400 border border-slate-800">
                  http://127.0.0.1:8000/grid/family-expense/webhook/
                </code>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText('http://127.0.0.1:8000/grid/family-expense/webhook/');
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5"
                >
                  {copied ? <><Check className="w-4 h-4 text-emerald-400" /> Copied!</> : <><Copy className="w-4 h-4" /> Copy URL</>}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
