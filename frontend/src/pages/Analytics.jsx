import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, TrendingDown, Activity, Target } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const COLORS = ['#f5c518', '#ef4444', '#3b82f6', '#10b981', '#a855f7', '#f97316', '#06b6d4', '#ec4899', '#8b5cf6'];

export default function Analytics() {
  const [data, setData] = useState({ money: { monthly: [], categories: [] }, tasks: { dailyCompleted: [] }, learning: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch(`/api/workspace/analytics?t=${Date.now()}`, { credentials: 'include' });
        if (r.ok) setData(await r.json());
      } catch {}
      setLoading(false);
    })();
  }, []);

  if (loading) return <div className="text-gray-400">Loading analytics...</div>;

  const moneyData = (data.money?.monthly || []).map(m => ({
    ...m,
    label: m.month.slice(5),
    balance: m.income - m.expense
  }));
  const totalIncome = (data.money?.monthly || []).reduce((s, m) => s + m.income, 0);
  const totalExpense = (data.money?.monthly || []).reduce((s, m) => s + m.expense, 0);
  const totalBalance = totalIncome - totalExpense;

  const taskData = (data.tasks?.dailyCompleted || []).slice(-14).map(d => ({ ...d, label: d.date.slice(5) }));
  const totalDone = (data.tasks?.dailyCompleted || []).reduce((s, d) => s + d.count, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2"><BarChart3 className="w-6 h-6 text-yellow-500" /> Analytics</h1>
        <p className="text-sm text-gray-400">Insights into your productivity and finances</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { l: 'Total Income (12m)', v: totalIncome.toLocaleString('en-US', { maximumFractionDigits: 0 }) + ' MMK', i: TrendingUp, c: 'green' },
          { l: 'Total Expense (12m)', v: totalExpense.toLocaleString('en-US', { maximumFractionDigits: 0 }) + ' MMK', i: TrendingDown, c: 'red' },
          { l: 'Net Balance', v: totalBalance.toLocaleString('en-US', { maximumFractionDigits: 0 }) + ' MMK', i: Activity, c: totalBalance >= 0 ? 'yellow' : 'red' },
          { l: 'Tasks Done (30d)', v: totalDone, i: Target, c: 'blue' }
        ].map((s, i) => (
          <div key={i} className="bg-[#0c0f16] border border-[#232838] rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2"><div className={`bg-${s.c}-500/20 p-1.5 rounded`}><s.i className={`w-4 h-4 text-${s.c}-500`} /></div><span className="text-xs text-gray-400">{s.l}</span></div>
            <div className="text-xl font-bold text-white">{s.v}</div>
          </div>
        ))}
      </div>

      <div className="bg-[#0c0f16] border border-[#232838] rounded-xl p-5">
        <h2 className="text-sm font-semibold text-white mb-4">💰 Money Trend (Last 12 Months)</h2>
        <div style={{ width: '100%', height: 280 }}>
          <ResponsiveContainer>
            <LineChart data={moneyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#232838" />
              <XAxis dataKey="label" stroke="#8b949e" fontSize={11} />
              <YAxis stroke="#8b949e" fontSize={11} />
              <Tooltip contentStyle={{ backgroundColor: '#0c0f16', border: '1px solid #232838', borderRadius: 8, color: '#e6edf3' }} />
              <Legend wrapperStyle={{ fontSize: 12, color: '#8b949e' }} />
              <Line type="monotone" dataKey="income" stroke="#10b981" strokeWidth={2} name="Income" dot={{ r: 3 }} />
              <Line type="monotone" dataKey="expense" stroke="#ef4444" strokeWidth={2} name="Expense" dot={{ r: 3 }} />
              <Line type="monotone" dataKey="balance" stroke="#f5c518" strokeWidth={2} name="Balance" dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#0c0f16] border border-[#232838] rounded-xl p-5">
          <h2 className="text-sm font-semibold text-white mb-4">📊 Expense by Category (This Month)</h2>
          {data.money?.categories?.length > 0 ? (
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={data.money.categories} dataKey="total" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={({ name, value }) => `${name}: ${value.toLocaleString()}`}>
                    {data.money.categories.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#0c0f16', border: '1px solid #232838', borderRadius: 8, color: '#e6edf3' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : <div className="text-gray-500 text-center py-12 text-sm">No expenses this month.</div>}
        </div>

        <div className="bg-[#0c0f16] border border-[#232838] rounded-xl p-5">
          <h2 className="text-sm font-semibold text-white mb-4">✅ Tasks Completed (Last 14 Days)</h2>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={taskData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#232838" />
                <XAxis dataKey="label" stroke="#8b949e" fontSize={11} />
                <YAxis stroke="#8b949e" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#0c0f16', border: '1px solid #232838', borderRadius: 8, color: '#e6edf3' }} />
                <Bar dataKey="count" fill="#f5c518" name="Completed" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-[#0c0f16] border border-[#232838] rounded-xl p-5">
        <h2 className="text-sm font-semibold text-white mb-4">🎓 Learning Progress</h2>
        {data.learning?.length > 0 ? (
          <div className="space-y-3">
            {data.learning.map(t => (
              <div key={t.id}>
                <div className="flex justify-between text-xs mb-1"><span className="text-white">{t.title}</span><span className="text-gray-400">{t.progress}% · {t.status}</span></div>
                <div className="w-full bg-[#07080c] rounded-full h-2 overflow-hidden"><div className="h-full bg-gradient-to-r from-[#f5c518] to-[#d4a017] transition-all" style={{ width: `${t.progress}%` }} /></div>
              </div>
            ))}
          </div>
        ) : <div className="text-gray-500 text-center py-6 text-sm">No learning tracks yet.</div>}
      </div>
    </div>
  );
}
