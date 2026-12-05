import React, { useState, useEffect } from 'react';
import { Archive, Download, RefreshCw, Trash2, Plus, AlertTriangle, HardDrive, FileJson, RotateCcw, X } from 'lucide-react';

const err = async (r) => { try { const j = await r.json(); return j.error || `HTTP ${r.status}`; } catch { return `HTTP ${r.status}`; } };
const fSize = (b) => { if (!b) return '0 B'; const u = ['B','KB','MB','GB']; let i=0,v=b; while(v>=1024&&i<u.length-1){v/=1024;i++;} return `${v.toFixed(1)} ${u[i]}`; };

export default function Backups() {
  const [data, setData] = useState({ entries: [], totalSize: 0, categories: [], count: 0 });
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(false);
  const [restoreModal, setRestoreModal] = useState(null);
  const [restoring, setRestoring] = useState(false);

  const load = async () => { setLoading(true); try { const r = await fetch(`/api/workspace/backups?t=${Date.now()}`, { credentials: 'include' }); if (!r.ok) throw new Error(await err(r)); setData(await r.json()); } catch (e) { alert(e.message); } setLoading(false); };
  useEffect(() => { load(); }, []);

  const createBackup = async () => { try { const r = await fetch('/api/workspace/backups/create', { method: 'POST', credentials: 'include' }); if (!r.ok) throw new Error(await err(r)); const d = await r.json(); alert('Backup created: ' + d.timestamp); await load(); } catch (e) { alert(e.message); } };
  const del = async (category, file) => { if (!confirm(`Delete "${file}"?`)) return; try { const r = await fetch(`/api/workspace/backups/${encodeURIComponent(category)}/${encodeURIComponent(file)}`, { method: 'DELETE', credentials: 'include' }); if (!r.ok) throw new Error(await err(r)); await load(); } catch (e) { alert(e.message); } };
  const restore = async () => {
    if (!restoreModal) return; setRestoring(true);
    try { const r = await fetch('/api/workspace/backups/restore', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ category: restoreModal.category, file: restoreModal.file }) }); if (!r.ok) throw new Error(await err(r)); const d = await r.json(); alert(`Restored "${d.restored}"\nSafety: ${d.safetyBackup}`); setRestoreModal(null); await load(); } catch (e) { alert(e.message); }
    setRestoring(false);
  };

  const filtered = data.entries.filter(e => filter === 'All' || e.category === filter);

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2"><Archive className="w-6 h-6 text-yellow-500" /> Backups</h1>
          <p className="text-xs text-gray-400">{data.count} backups · {fSize(data.totalSize)} total</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} disabled={loading} className="flex items-center gap-1.5 bg-[#0c0f16] hover:bg-[#191d2a] text-white px-3 py-2 rounded-lg border border-[#232838] text-sm disabled:opacity-50"><RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh</button>
          <button onClick={createBackup} className="flex items-center gap-1.5 bg-[#f5c518] hover:bg-[#d4a017] text-black font-semibold px-3 py-2 rounded-lg text-sm"><Plus className="w-4 h-4" /> Create</button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-3">
        <button onClick={() => setFilter('All')} className={`px-2.5 py-1 text-xs rounded ${filter === 'All' ? 'bg-[#f5c518] text-black font-semibold' : 'bg-[#0c0f16] text-gray-400 border border-[#232838]'}`}>All ({data.count})</button>
        {data.categories.map(c => { const cnt = data.entries.filter(e => e.category === c).length; return <button key={c} onClick={() => setFilter(c)} className={`px-2.5 py-1 text-xs rounded ${filter === c ? 'bg-[#f5c518] text-black font-semibold' : 'bg-[#0c0f16] text-gray-400 border border-[#232838]'}`}>{c} ({cnt})</button>; })}
      </div>

      {filtered.length === 0 ? <div className="text-center text-gray-500 py-16 bg-[#0c0f16] border border-dashed border-[#232838] rounded-xl"><HardDrive className="w-12 h-12 mx-auto mb-3 text-gray-700" /><p className="text-sm">No backups yet.</p></div> : (
        <div className="bg-[#0c0f16] border border-[#232838] rounded-xl overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#07080c] text-gray-400"><tr><th className="px-3 py-2.5">File</th><th className="px-3 py-2.5">Category</th><th className="px-3 py-2.5">Size</th><th className="px-3 py-2.5">Date</th><th className="px-3 py-2.5 text-right">Actions</th></tr></thead>
            <tbody className="text-gray-300">
              {filtered.map((e, i) => <tr key={i} className="border-t border-[#232838] hover:bg-[#191d2a] group"><td className="px-3 py-2.5 flex items-center gap-1.5"><FileJson className="w-3.5 h-3.5 text-yellow-500" /><span className="text-white">{e.file}</span></td><td className="px-3 py-2.5 text-gray-400">{e.category}</td><td className="px-3 py-2.5 text-gray-400">{fSize(e.size)}</td><td className="px-3 py-2.5 text-gray-400">{new Date(e.modified).toLocaleString()}</td><td className="px-3 py-2.5 text-right"><div className="flex justify-end gap-1"><button onClick={() => setRestoreModal(e)} className="flex items-center gap-0.5 text-[10px] bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 px-1.5 py-0.5 rounded"><RotateCcw className="w-2.5 h-2.5" /> Restore</button><button onClick={() => del(e.category, e.file)} className="text-red-400 p-0.5 opacity-0 group-hover:opacity-100"><Trash2 className="w-3 h-3" /></button></div></td></tr>)}
            </tbody>
          </table>
        </div>
      )}

      {restoreModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#0c0f16] border border-amber-600/50 rounded-xl p-5 w-full max-w-md">
            <div className="flex justify-between mb-3"><h3 className="text-lg font-bold text-white flex items-center gap-2"><AlertTriangle className="text-amber-500 w-4 h-4" /> Restore Backup</h3><button onClick={() => setRestoreModal(null)}><X className="w-5 h-5 text-gray-400" /></button></div>
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-2.5 mb-3 text-xs text-amber-200"><p className="font-semibold mb-0.5">This will overwrite current data!</p><p className="text-[10px]">Safety backup will be created automatically.</p></div>
            <div className="bg-[#07080c] border border-[#232838] rounded-lg p-2.5 mb-3 text-xs space-y-0.5"><p className="text-gray-300"><span className="text-gray-500">File:</span> {restoreModal.file}</p><p className="text-gray-300"><span className="text-gray-500">Category:</span> {restoreModal.category}</p><p className="text-gray-300"><span className="text-gray-500">Size:</span> {fSize(restoreModal.size)}</p><p className="text-gray-300"><span className="text-gray-500">Date:</span> {new Date(restoreModal.modified).toLocaleString()}</p></div>
            <div className="flex justify-end gap-2"><button onClick={() => setRestoreModal(null)} className="px-3 py-1.5 text-gray-400 text-sm">Cancel</button><button onClick={restore} disabled={restoring} className="px-4 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-semibold disabled:opacity-50">{restoring ? 'Restoring...' : 'Confirm'}</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
