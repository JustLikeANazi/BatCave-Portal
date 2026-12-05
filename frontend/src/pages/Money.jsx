import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Wallet, TrendingUp, TrendingDown, PiggyBank, Calendar, Pencil, X } from 'lucide-react';
const INC = ['Salary', 'Bonus', 'Freelance', 'Investment', 'Gift', 'Other'];
const EXP = ['Food', 'Transport', 'Bills', 'Shopping', 'Health', 'Entertainment', 'Education', 'Rent', 'Other'];
const err = async (r) => { try { const j = await r.json(); return j.error || `HTTP ${r.status}`; } catch { return `HTTP ${r.status}`; } };

export default function Money() {
  const [txs, setTxs] = useState([]);
  const [stats, setStats] = useState({});
  const [nt, setNt] = useState({ type: 'expense', category: 'Food', amount: '', description: '', date: new Date().toISOString().slice(0, 10) });
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [filter, setFilter] = useState('month');
  const [ed, setEd] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const [a, b] = await Promise.all([
        fetch(`/api/workspace/transactions?t=${Date.now()}`, { credentials: 'include' }),
        fetch(`/api/workspace/money-stats?month=${month}&t=${Date.now()}`, { credentials: 'include' })
      ]);
      if (a.ok) { const d = await a.json(); if (Array.isArray(d)) setTxs(d); }
      if (b.ok) setStats(await b.json());
    } catch {}
  };
  useEffect(() => { load(); }, [month]);

  const add = async (e) => {
    e.preventDefault(); const a = parseFloat(nt.amount); if (!a) return alert('Amount required');
    setSaving(true);
    try { const r = await fetch('/api/workspace/transactions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ ...nt, amount: a }) }); if (!r.ok) throw new Error(await err(r)); setNt({ ...nt, amount: '', description: '' }); load(); } catch (e) { alert(e.message); }
    setSaving(false);
  };
  const saveEd = async () => { try { const r = await fetch(`/api/workspace/transactions/${ed.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(ed) }); if (!r.ok) throw new Error(await err(r)); setEd(null); load(); } catch (e) { alert(e.message); } };
  const del = async (id) => { if (!confirm('Delete?')) return; try { await fetch(`/api/workspace/transactions/${id}`, { method: 'DELETE', credentials: 'include' }); load(); } catch {} };

  const filt = txs.filter(t => { if (filter === 'all') return true; if (!(t.date || '').startsWith(month)) return false; if (filter === 'income') return t.type === 'income'; if (filter === 'expense') return t.type === 'expense'; return true; });
  const fmt = (n) => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
  const cats = nt.type === 'income' ? INC : EXP;
  const ecats = ed ? (ed.type === 'income' ? INC : EXP) : [];
  const cards = [
    { l: 'Balance', v: stats.balance, i: Wallet, c: 'yellow' },
    { l: 'Income', v: stats.monthIncome, i: TrendingUp, c: 'green' },
    { l: 'Expense', v: stats.monthExpense, i: TrendingDown, c: 'red' },
    { l: 'Savings', v: stats.monthBalance, i: PiggyBank, c: 'purple' }
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2"><Wallet className="w-6 h-6 text-yellow-500" /> Money</h1>
        <div className="ml-auto flex items-center gap-2"><label className="text-xs text-gray-400">Month:</label><input type="month" value={month} onChange={e => setMonth(e.target.value)} className="bg-[#0c0f16] border border-[#232838] text-white px-3 py-1.5 rounded-lg text-sm" /></div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {cards.map((c, i) => (
          <div key={i} className="bg-[#0c0f16] border border-[#232838] rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2"><div className={`p-1.5 rounded bg-${c.c}-500/20`}><c.i className={`w-4 h-4 text-${c.c}-500`} /></div><span className="text-xs text-gray-400">{c.l}</span></div>
            <div className={`text-xl font-bold ${c.v < 0 ? 'text-red-400' : 'text-white'}`}>{fmt(c.v)} <span className="text-xs text-gray-500">MMK</span></div>
          </div>
        ))}
      </div>

      <div className="bg-[#0c0f16] border border-[#232838] rounded-xl p-5">
        <h2 className="text-sm font-bold text-white mb-3 flex items-center gap-2"><Plus className="text-yellow-500 w-4 h-4" /> Add Transaction</h2>
        <form onSubmit={add} className="grid grid-cols-1 md:grid-cols-6 gap-2">
          <div className="md:col-span-1 flex bg-[#07080c] border border-[#232838] rounded-lg overflow-hidden text-xs">
            <button type="button" onClick={() => setNt({ ...nt, type: 'expense', category: 'Food' })} className={`flex-1 py-2 ${nt.type === 'expense' ? 'bg-red-600 text-white' : 'text-gray-400'}`}>Exp</button>
            <button type="button" onClick={() => setNt({ ...nt, type: 'income', category: 'Salary' })} className={`flex-1 py-2 ${nt.type === 'income' ? 'bg-green-600 text-white' : 'text-gray-400'}`}>Inc</button>
          </div>
          <select value={nt.category} onChange={e => setNt({ ...nt, category: e.target.value })} className="bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm">{cats.map(c => <option key={c}>{c}</option>)}</select>
          <input type="number" step="0.01" placeholder="Amount" value={nt.amount} onChange={e => setNt({ ...nt, amount: e.target.value })} className="bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm" required />
          <input type="text" placeholder="Description" value={nt.description} onChange={e => setNt({ ...nt, description: e.target.value })} className="bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm" />
          <input type="date" value={nt.date} onChange={e => setNt({ ...nt, date: e.target.value })} className="bg-[#07080c] border border-[#232838] text-gray-300 px-3 py-2 rounded-lg text-sm" />
          <button type="submit" disabled={saving} className="bg-[#f5c518] hover:bg-[#d4a017] text-black font-semibold px-4 py-2 rounded-lg text-sm disabled:opacity-50">{saving ? '...' : 'Add'}</button>
        </form>
      </div>

      <div className="bg-[#0c0f16] border border-[#232838] rounded-xl p-5">
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-sm font-bold text-white">Transactions</h2>
          <div className="flex gap-1">{['month', 'income', 'expense', 'all'].map(f => <button key={f} onClick={() => setFilter(f)} className={`px-2.5 py-1 text-xs rounded capitalize ${filter === f ? 'bg-[#f5c518] text-black font-semibold' : 'bg-[#191d2a] text-gray-400'}`}>{f}</button>)}</div>
        </div>
        <div className="space-y-1.5">
          {filt.length === 0 && <div className="text-center text-gray-500 py-6 text-sm">No transactions.</div>}
          {filt.map(t => (
            <div key={t.id} className="bg-[#07080c] border border-[#232838] rounded-lg p-2.5 flex items-center justify-between group">
              <div className="flex items-center gap-2.5">
                <div className={`p-1.5 rounded ${t.type === 'income' ? 'bg-green-500/20' : 'bg-red-500/20'}`}>{t.type === 'income' ? <TrendingUp className="w-3.5 h-3.5 text-green-400" /> : <TrendingDown className="w-3.5 h-3.5 text-red-400" />}</div>
                <div>
                  <div className="text-xs text-white font-medium">{t.category} {t.description && <span className="text-gray-500">— {t.description}</span>}</div>
                  <div className="text-[10px] text-gray-500 flex items-center gap-1"><Calendar className="w-2.5 h-2.5" /> {t.date}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-sm font-bold ${t.type === 'income' ? 'text-green-400' : 'text-red-400'}`}>{t.type === 'income' ? '+' : '-'}{fmt(t.amount)} MMK</span>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100">
                  <button onClick={() => setEd({ ...t })} className="text-yellow-500 p-1"><Pencil className="w-3 h-3" /></button>
                  <button onClick={() => del(t.id)} className="text-red-400 p-1"><Trash2 className="w-3 h-3" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {ed && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#0c0f16] border border-[#232838] rounded-xl p-5 w-[26rem]">
            <div className="flex justify-between mb-3"><h3 className="text-lg font-bold text-white">Edit Transaction</h3><button onClick={() => setEd(null)}><X className="w-5 h-5 text-gray-400" /></button></div>
            <div className="space-y-2">
              <div className="flex bg-[#07080c] border border-[#232838] rounded-lg overflow-hidden text-xs"><button type="button" onClick={() => setEd({ ...ed, type: 'expense', category: 'Food' })} className={`flex-1 py-2 ${ed.type === 'expense' ? 'bg-red-600 text-white' : 'text-gray-400'}`}>Expense</button><button type="button" onClick={() => setEd({ ...ed, type: 'income', category: 'Salary' })} className={`flex-1 py-2 ${ed.type === 'income' ? 'bg-green-600 text-white' : 'text-gray-400'}`}>Income</button></div>
              <select value={ed.category} onChange={e => setEd({ ...ed, category: e.target.value })} className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm">{ecats.map(c => <option key={c}>{c}</option>)}</select>
              <input type="number" step="0.01" value={ed.amount} onChange={e => setEd({ ...ed, amount: e.target.value })} className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm" />
              <input type="text" value={ed.description || ''} onChange={e => setEd({ ...ed, description: e.target.value })} className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm" placeholder="Description" />
              <input type="date" value={ed.date || ''} onChange={e => setEd({ ...ed, date: e.target.value })} className="w-full bg-[#07080c] border border-[#232838] text-gray-300 px-3 py-2 rounded-lg text-sm" />
            </div>
            <div className="flex justify-end gap-2 mt-4"><button onClick={() => setEd(null)} className="px-3 py-1.5 text-gray-400 text-sm">Cancel</button><button onClick={saveEd} className="px-4 py-1.5 bg-[#f5c518] text-black font-semibold rounded-lg text-sm">Update</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
