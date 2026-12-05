import React, { useState, useEffect } from 'react';
import { Plus, Check, Trash2, Calendar, Flag, CheckCircle2, Pencil, X, Repeat } from 'lucide-react';
const err = async (r) => { try { const j = await r.json(); return j.error || `HTTP ${r.status}`; } catch { return `HTTP ${r.status}`; } };
const RECUR = ['daily', 'weekly', 'monthly', 'yearly'];

export default function Tasks() {
  const [list, setList] = useState([]);
  const [nt, setNt] = useState({ title: '', priority: 'Medium', dueDate: '', recurring: false, recurringType: 'daily' });
  const [rm, setRm] = useState({ open: false, id: null, remark: '' });
  const [ed, setEd] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => { try { const r = await fetch(`/api/workspace/tasks?t=${Date.now()}`, { credentials: 'include' }); if (!r.ok) throw new Error(await err(r)); const d = await r.json(); if (Array.isArray(d)) setList(d); } catch (e) { alert(e.message); } };
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault(); if (!nt.title.trim()) return; setSaving(true);
    try { const r = await fetch('/api/workspace/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(nt) }); if (!r.ok) throw new Error(await err(r)); setNt({ title: '', priority: 'Medium', dueDate: '', recurring: false, recurringType: 'daily' }); load(); } catch (e) { alert(e.message); }
    setSaving(false);
  };
  const saveEd = async () => { try { const r = await fetch(`/api/workspace/tasks/${ed.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(ed) }); if (!r.ok) throw new Error(await err(r)); setEd(null); load(); } catch (e) { alert(e.message); } };
  const submitDone = async () => { try { const r = await fetch(`/api/workspace/tasks/${rm.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ status: 'Done', remark: rm.remark }) }); if (!r.ok) throw new Error(await err(r)); setRm({ open: false, id: null, remark: '' }); load(); } catch (e) { alert(e.message); } };
  const undo = async (t) => { try { const r = await fetch(`/api/workspace/tasks/${t.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ status: 'Pending', remark: '' }) }); if (r.ok) load(); } catch {} };
  const del = async (id) => { if (!confirm('Delete task?')) return; try { await fetch(`/api/workspace/tasks/${id}`, { method: 'DELETE', credentials: 'include' }); load(); } catch {} };

  const active = list.filter(t => t.status !== 'Done');
  const done = list.filter(t => t.status === 'Done');

  const Item = ({ t, d }) => (
    <div className={`bg-[#0c0f16] border ${d ? 'border-[#232838]/50' : 'border-[#232838]'} p-3 rounded-lg flex items-start justify-between group hover:border-[#f5c518]/50 transition`}>
      <div className="flex items-start gap-3">
        {d ? <button onClick={() => undo(t)} className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0"><Check className="w-3 h-3 text-white" /></button> : <button onClick={() => setRm({ open: true, id: t.id, remark: '' })} className="w-5 h-5 rounded-full border-2 border-gray-500 hover:border-green-500 flex items-center justify-center flex-shrink-0"><Check className="w-3 h-3 text-transparent" /></button>}
        <div>
          <h3 className={`text-white text-sm font-medium flex items-center gap-2 ${d ? 'line-through text-gray-500' : ''}`}>{t.title}{t.recurring && <Repeat className="w-3 h-3 text-yellow-500" title={`Repeats ${t.recurringType}`} />}</h3>
          <div className="flex gap-3 text-[10px] mt-1 text-gray-400">
            <span className="flex items-center gap-1"><Calendar className="w-3 h-3"/> {t.dueDate || 'No date'}</span>
            <span className={`flex items-center gap-1 ${t.priority === 'High' ? 'text-red-400' : t.priority === 'Medium' ? 'text-blue-400' : 'text-green-400'}`}><Flag className="w-3 h-3"/> {t.priority}</span>
            {t.recurring && <span className="text-yellow-500">{t.recurringType}</span>}
          </div>
          {d && t.remark && <div className="mt-1.5 text-xs text-gray-300 bg-[#191d2a] p-1.5 rounded"><span className="text-green-400 font-semibold">Remark: </span>{t.remark}</div>}
        </div>
      </div>
      <div className="flex gap-1 opacity-0 group-hover:opacity-100"><button onClick={() => setEd({ ...t })} className="text-yellow-500 p-1.5"><Pencil className="w-3 h-3" /></button><button onClick={() => del(t.id)} className="text-red-400 p-1.5"><Trash2 className="w-3 h-3" /></button></div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-[#0c0f16] border border-[#232838] rounded-xl p-5 mb-6">
        <h2 className="text-lg font-bold text-white mb-3 flex items-center gap-2"><Plus className="text-yellow-500 w-4 h-4"/> Add Task</h2>
        <form onSubmit={add} className="space-y-3">
          <div className="flex flex-col md:flex-row gap-2">
            <input type="text" placeholder="What needs to be done?" value={nt.title} onChange={e => setNt({ ...nt, title: e.target.value })} className="flex-1 bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm focus:outline-none focus:border-[#f5c518]" required />
            <select value={nt.priority} onChange={e => setNt({ ...nt, priority: e.target.value })} className="bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm"><option>High</option><option>Medium</option><option>Low</option></select>
            <input type="date" value={nt.dueDate} onChange={e => setNt({ ...nt, dueDate: e.target.value })} className="bg-[#07080c] border border-[#232838] text-gray-300 px-3 py-2 rounded-lg text-sm" />
          </div>
          <div className="flex gap-3 items-center">
            <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
              <input type="checkbox" checked={nt.recurring} onChange={e => setNt({ ...nt, recurring: e.target.checked })} className="accent-yellow-500" />
              <Repeat className="w-3 h-3 text-yellow-500" /> Recurring task
            </label>
            {nt.recurring && (
              <select value={nt.recurringType} onChange={e => setNt({ ...nt, recurringType: e.target.value })} className="bg-[#07080c] border border-[#232838] text-white px-2 py-1 rounded text-xs capitalize">
                {RECUR.map(r => <option key={r}>{r}</option>)}
              </select>
            )}
            <button type="submit" disabled={saving} className="ml-auto bg-[#f5c518] hover:bg-[#d4a017] text-black font-semibold px-4 py-1.5 rounded-lg text-sm disabled:opacity-50">{saving ? '...' : 'Add'}</button>
          </div>
        </form>
      </div>
      <div className="mb-8"><h3 className="text-xs font-semibold text-gray-400 mb-3 uppercase tracking-wider">Pending <span className="bg-yellow-500/20 text-yellow-400 text-[10px] px-2 py-0.5 rounded ml-1">{active.length}</span></h3><div className="space-y-2">{active.map(t => <Item key={t.id} t={t} d={false} />)}{active.length === 0 && <div className="text-center text-gray-500 py-6 border border-dashed border-[#232838] rounded-lg text-sm">All caught up! 🦇</div>}</div></div>
      <div><h3 className="text-xs font-semibold text-gray-400 mb-3 uppercase tracking-wider flex items-center gap-2"><CheckCircle2 className="w-3 h-3 text-green-500" /> Completed <span className="bg-green-500/20 text-green-400 text-[10px] px-2 py-0.5 rounded">{done.length}</span></h3><div className="space-y-2">{done.map(t => <Item key={t.id} t={t} d={true} />)}</div></div>

      {rm.open && (<div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"><div className="bg-[#0c0f16] border border-[#232838] rounded-xl p-5 w-96"><h3 className="text-lg font-bold text-white mb-2">Complete Task</h3><textarea value={rm.remark} onChange={e => setRm({ ...rm, remark: e.target.value })} className="w-full bg-[#07080c] border border-[#232838] text-white p-2 rounded-lg resize-none h-20 text-sm mb-3" placeholder="Remark (optional)..." /><div className="flex justify-end gap-2"><button onClick={() => setRm({ open: false, id: null, remark: '' })} className="px-3 py-1.5 text-gray-400 text-sm">Cancel</button><button onClick={submitDone} className="px-4 py-1.5 bg-green-600 text-white rounded-lg text-sm">Done</button></div></div></div>)}

      {ed && (<div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"><div className="bg-[#0c0f16] border border-[#232838] rounded-xl p-5 w-[26rem]"><div className="flex justify-between mb-3"><h3 className="text-lg font-bold text-white">Edit Task</h3><button onClick={() => setEd(null)}><X className="w-5 h-5 text-gray-400" /></button></div><div className="space-y-2"><input type="text" value={ed.title} onChange={e => setEd({ ...ed, title: e.target.value })} className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm" /><select value={ed.priority} onChange={e => setEd({ ...ed, priority: e.target.value })} className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm"><option>High</option><option>Medium</option><option>Low</option></select><input type="date" value={ed.dueDate || ''} onChange={e => setEd({ ...ed, dueDate: e.target.value })} className="w-full bg-[#07080c] border border-[#232838] text-gray-300 px-3 py-2 rounded-lg text-sm" /><label className="flex items-center gap-2 text-xs text-gray-300"><input type="checkbox" checked={!!ed.recurring} onChange={e => setEd({ ...ed, recurring: e.target.checked })} className="accent-yellow-500" /> Recurring</label>{ed.recurring && <select value={ed.recurringType} onChange={e => setEd({ ...ed, recurringType: e.target.value })} className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm capitalize">{RECUR.map(r => <option key={r}>{r}</option>)}</select>}</div><div className="flex justify-end gap-2 mt-4"><button onClick={() => setEd(null)} className="px-3 py-1.5 text-gray-400 text-sm">Cancel</button><button onClick={saveEd} className="px-4 py-1.5 bg-[#f5c518] text-black font-semibold rounded-lg text-sm">Update</button></div></div></div>)}
    </div>
  );
}
