import React, { useState, useEffect } from 'react';
import { BookOpen, FlaskConical, BookMarked, LayoutDashboard, Plus, Pencil, Trash2, X, ArrowLeft, Check, Target, Award, ChevronRight, PlayCircle } from 'lucide-react';
const err = async (r) => { try { const j = await r.json(); return j.error || `HTTP ${r.status}`; } catch { return `HTTP ${r.status}`; } };
const TCOLORS = ['yellow', 'purple', 'emerald', 'amber', 'pink', 'cyan', 'red', 'indigo'];
const sc = (s) => s === 'Completed' || s === 'Done' || s === 'Finished' ? 'bg-green-500/20 text-green-400' : (s === 'In Progress' || s === 'Reading' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-gray-500/20 text-gray-400');
const dc = (d) => d === 'Hard' ? 'text-red-400' : d === 'Medium' ? 'text-yellow-400' : 'text-green-400';

function TopTabs({ tabs, active, onChange }) {
  return (
    <div className="flex border-b border-[#232838] mb-5 overflow-x-auto">
      {tabs.map(t => (
        <button key={t.key} onClick={() => onChange(t.key)} className={`px-4 py-2.5 font-medium text-sm whitespace-nowrap border-b-2 -mb-px flex items-center gap-1.5 ${active === t.key ? 'border-[#f5c518] text-white' : 'border-transparent text-gray-400 hover:text-gray-200'}`}>
          {t.icon && <t.icon className="w-3.5 h-3.5" />}{t.label}
        </button>
      ))}
    </div>
  );
}
function PB({ value, color = 'yellow' }) {
  return <div className="w-full bg-[#07080c] rounded-full h-1.5 overflow-hidden"><div className={`h-full bg-${color === 'yellow' ? '[#f5c518]' : color + '-500'} transition-all`} style={{ width: `${Math.min(100, value || 0)}%` }} /></div>;
}

export default function Learning() {
  const [tracks, setTracks] = useState([]);
  const [stats, setStats] = useState({});
  const [view, setView] = useState('overview');
  const [selId, setSelId] = useState(null);
  const [initTab, setInitTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);

  const load = async () => {
    try {
      const [a, b] = await Promise.all([fetch(`/api/workspace/learning?t=${Date.now()}`, { credentials: 'include' }), fetch(`/api/workspace/learning-stats?t=${Date.now()}`, { credentials: 'include' })]);
      if (a.ok) { const d = await a.json(); if (Array.isArray(d)) setTracks(d); }
      if (b.ok) setStats(await b.json());
    } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  if (loading) return <div className="text-gray-400">Loading...</div>;
  const sel = selId ? tracks.find(t => t.id === selId) : null;
  if (view === 'track-detail' && sel) return <TrackDetail track={sel} initialTab={initTab} onBack={() => { setSelId(null); setView('overview'); load(); }} onRefresh={load} />;
  const open = (id, tab = 'overview') => { setSelId(id); setInitTab(tab); setView('track-detail'); };
  const tabs = [{ key: 'overview', label: 'Overview', icon: LayoutDashboard }, { key: 'tracks', label: 'Tracks', icon: BookOpen }, { key: 'labs', label: 'Labs', icon: FlaskConical }, { key: 'books', label: 'Books', icon: BookMarked }];
  const save = async () => { try { const r = await fetch('/api/workspace/learning', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(modal) }); if (!r.ok) throw new Error(await err(r)); setModal(null); load(); } catch (e) { alert(e.message); } };

  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <div><h1 className="text-2xl font-bold text-white flex items-center gap-2"><BookOpen className="w-6 h-6 text-yellow-500" /> Learning Portal</h1><p className="text-sm text-gray-400">Tracks · Labs · Books</p></div>
        <button onClick={() => setModal({ title: '', description: '', category: 'General', color: 'yellow', startDate: new Date().toISOString().slice(0, 10), targetDate: '', notes: '' })} className="flex items-center gap-2 bg-[#f5c518] hover:bg-[#d4a017] text-black font-semibold px-4 py-2 rounded-lg"><Plus className="w-4 h-4" /> New Track</button>
      </div>
      <TopTabs tabs={tabs} active={view} onChange={setView} />
      {view === 'overview' && <Overview tracks={tracks} stats={stats} onOpen={open} />}
      {view === 'tracks' && <TracksV tracks={tracks} onOpen={open} />}
      {view === 'labs' && <LabsV tracks={tracks} onOpen={open} />}
      {view === 'books' && <BooksV tracks={tracks} onOpen={open} />}
      {modal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#0c0f16] border border-[#232838] rounded-2xl p-5 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between mb-3"><h3 className="text-lg font-bold text-white">New Track</h3><button onClick={() => setModal(null)}><X className="w-5 h-5 text-gray-400" /></button></div>
            <div className="space-y-2">
              <input type="text" placeholder="Title *" value={modal.title} onChange={e => setModal({ ...modal, title: e.target.value })} className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm" />
              <textarea rows="2" placeholder="Description" value={modal.description} onChange={e => setModal({ ...modal, description: e.target.value })} className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm resize-none" />
              <div className="grid grid-cols-2 gap-2">
                <input type="text" placeholder="Category" value={modal.category} onChange={e => setModal({ ...modal, category: e.target.value })} className="bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm" />
                <select value={modal.color} onChange={e => setModal({ ...modal, color: e.target.value })} className="bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm capitalize">{TCOLORS.map(c => <option key={c}>{c}</option>)}</select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="date" value={modal.startDate} onChange={e => setModal({ ...modal, startDate: e.target.value })} className="bg-[#07080c] border border-[#232838] text-gray-300 px-3 py-2 rounded-lg text-sm" />
                <input type="date" value={modal.targetDate} onChange={e => setModal({ ...modal, targetDate: e.target.value })} className="bg-[#07080c] border border-[#232838] text-gray-300 px-3 py-2 rounded-lg text-sm" />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4"><button onClick={() => setModal(null)} className="px-3 py-1.5 text-gray-400 text-sm">Cancel</button><button onClick={save} className="px-4 py-1.5 bg-[#f5c518] text-black font-semibold rounded-lg text-sm">Create</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

function Overview({ tracks, stats, onOpen }) {
  const ip = tracks.filter(t => t.status === 'In Progress');
  const cards = [{ l: 'Active', v: stats.activeTracks || 0, s: `${stats.totalTracks || 0} total`, c: 'yellow', i: Target }, { l: 'Labs', v: `${stats.doneLabs || 0}/${stats.totalLabs || 0}`, s: 'done', c: 'purple', i: FlaskConical }, { l: 'Books', v: `${stats.finishedBooks || 0}/${stats.totalBooks || 0}`, s: 'finished', c: 'emerald', i: BookMarked }, { l: 'Avg', v: `${stats.averageProgress || 0}%`, s: 'progress', c: 'amber', i: Award }];
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {cards.map((c, i) => <div key={i} className="bg-[#0c0f16] border border-[#232838] rounded-xl p-4"><div className="flex items-center gap-2 mb-2"><div className={`p-1.5 rounded bg-${c.c}-500/20`}><c.i className={`w-4 h-4 text-${c.c}-500`} /></div><span className="text-xs text-gray-400">{c.l}</span></div><div className="text-xl font-bold text-white">{c.v}</div><div className="text-[10px] text-gray-500 mt-1">{c.s}</div></div>)}
      </div>
      <div>
        <h2 className="text-sm font-semibold text-white mb-3 flex items-center gap-2"><PlayCircle className="w-4 h-4 text-yellow-500" /> Continue Learning</h2>
        {ip.length > 0 ? <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{ip.map(t => <div key={t.id} onClick={() => onOpen(t.id)} className="bg-[#0c0f16] border border-[#232838] hover:border-[#f5c518]/50 rounded-xl p-4 cursor-pointer"><div className="flex justify-between mb-2"><div><h3 className="text-white font-semibold text-sm">{t.title}</h3><p className="text-xs text-gray-500">{t.category}</p></div><ChevronRight className="text-gray-500 w-4 h-4" /></div><div className="flex justify-between text-xs text-gray-400 mb-1.5"><span>{t.progress}%</span><span>{(t.labs || []).filter(l => l.status === 'Done').length}/{t.labs?.length || 0}L · {(t.books || []).filter(b => b.status === 'Finished').length}/{t.books?.length || 0}B</span></div><PB value={t.progress} /></div>)}</div> : <div className="text-center text-gray-500 py-6 bg-[#0c0f16] border border-dashed border-[#232838] rounded-xl text-sm">No tracks in progress.</div>}
      </div>
    </div>
  );
}
function TracksV({ tracks, onOpen }) {
  if (tracks.length === 0) return <div className="text-center text-gray-500 py-16 text-sm">No tracks yet.</div>;
  return <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">{tracks.map(t => <div key={t.id} onClick={() => onOpen(t.id)} className="bg-[#0c0f16] border border-[#232838] hover:border-[#f5c518]/50 rounded-xl p-4 cursor-pointer"><div className="flex justify-between mb-2"><div><h3 className="text-white font-semibold text-sm">{t.title}</h3><p className="text-xs text-gray-500 mt-1">{t.category} · {t.startDate}</p></div><span className={`text-xs px-2 py-0.5 rounded ${sc(t.status)}`}>{t.status}</span></div>{t.description && <p className="text-xs text-gray-400 line-clamp-2 mb-2">{t.description}</p>}<div className="flex justify-between text-xs text-gray-400 mb-1.5"><span>{t.progress}%</span><span>{(t.labs || []).length}L · {(t.books || []).length}B</span></div><PB value={t.progress} /></div>)}</div>;
}
function LabsV({ tracks, onOpen }) {
  const all = tracks.flatMap(t => (t.labs || []).map(l => ({ ...l, tid: t.id, ttitle: t.title })));
  if (all.length === 0) return <div className="text-center text-gray-500 py-16 text-sm">No labs.</div>;
  const ord = { 'Pending': 0, 'In Progress': 1, 'Done': 2 };
  const sorted = [...all].sort((a, b) => (ord[a.status] ?? 9) - (ord[b.status] ?? 9));
  return <div className="bg-[#0c0f16] border border-[#232838] rounded-xl overflow-hidden"><table className="w-full text-sm text-left"><thead className="bg-[#07080c] text-gray-400"><tr><th className="px-4 py-2.5 text-xs">Lab</th><th className="px-4 py-2.5 text-xs">Track</th><th className="px-4 py-2.5 text-xs">Difficulty</th><th className="px-4 py-2.5 text-xs">Status</th></tr></thead><tbody className="text-gray-300">{sorted.map(l => <tr key={l.id} onClick={() => onOpen(l.tid, 'labs')} className="border-t border-[#232838] hover:bg-[#191d2a] cursor-pointer"><td className="px-4 py-2.5 flex items-center gap-2 text-xs"><FlaskConical className="w-3.5 h-3.5 text-purple-400" />{l.title}</td><td className="px-4 py-2.5 text-gray-400 text-xs">{l.ttitle}</td><td className={`px-4 py-2.5 text-xs ${dc(l.difficulty)}`}>{l.difficulty}</td><td className="px-4 py-2.5"><span className={`text-[10px] px-2 py-0.5 rounded ${sc(l.status)}`}>{l.status}</span></td></tr>)}</tbody></table></div>;
}
function BooksV({ tracks, onOpen }) {
  const all = tracks.flatMap(t => (t.books || []).map(b => ({ ...b, tid: t.id, ttitle: t.title })));
  if (all.length === 0) return <div className="text-center text-gray-500 py-16 text-sm">No books.</div>;
  return <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">{all.map(b => { const p = b.totalPages > 0 ? Math.round((b.currentPage / b.totalPages) * 100) : 0; return <div key={b.id} onClick={() => onOpen(b.tid, 'books')} className="bg-[#0c0f16] border border-[#232838] hover:border-emerald-500/50 rounded-xl p-4 cursor-pointer"><div className="flex items-start gap-2.5 mb-2"><BookMarked className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" /><div className="flex-1 min-w-0"><h3 className="text-white font-semibold text-sm truncate">{b.title}</h3><p className="text-xs text-gray-500 truncate">{b.author || 'Unknown'} · {b.ttitle}</p></div></div><div className="flex justify-between text-xs text-gray-400 mb-1.5"><span>{b.currentPage}/{b.totalPages || '?'}</span><span>{b.status}</span></div><PB value={p} color="emerald" /></div>; })}</div>;
}

function TrackDetail({ track, initialTab = 'overview', onBack, onRefresh }) {
  const [tab, setTab] = useState(initialTab);
  const [em, setEm] = useState(false);
  const [ed, setEd] = useState({ ...track });
  const [labM, setLabM] = useState(null);
  const [bookM, setBookM] = useState(null);
  const [editLab, setEditLab] = useState(null);
  const [editBook, setEditBook] = useState(null);

  const saveTrack = async () => { try { const r = await fetch(`/api/workspace/learning/${track.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(ed) }); if (!r.ok) throw new Error(await err(r)); setEm(false); await onRefresh(); } catch (e) { alert(e.message); } };
  const del = async () => { if (!confirm('Delete track?')) return; try { await fetch(`/api/workspace/learning/${track.id}`, { method: 'DELETE', credentials: 'include' }); onBack(); } catch (e) { alert(e.message); } };
  const addLab = async () => { try { const r = await fetch(`/api/workspace/learning/${track.id}/labs`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(labM) }); if (!r.ok) throw new Error(await err(r)); setLabM(null); await onRefresh(); } catch (e) { alert(e.message); } };
  const updLab = async (l, p) => { try { const r = await fetch(`/api/workspace/learning/${track.id}/labs/${l.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(p) }); if (!r.ok) throw new Error(await err(r)); await onRefresh(); } catch (e) { alert(e.message); } };
  const delLab = async (id) => { if (!confirm('Delete lab?')) return; try { await fetch(`/api/workspace/learning/${track.id}/labs/${id}`, { method: 'DELETE', credentials: 'include' }); await onRefresh(); } catch (e) { alert(e.message); } };
  const addBook = async () => { try { const r = await fetch(`/api/workspace/learning/${track.id}/books`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(bookM) }); if (!r.ok) throw new Error(await err(r)); setBookM(null); await onRefresh(); } catch (e) { alert(e.message); } };
  const updBook = async (b, p) => { try { const r = await fetch(`/api/workspace/learning/${track.id}/books/${b.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(p) }); if (!r.ok) throw new Error(await err(r)); await onRefresh(); } catch (e) { alert(e.message); } };
  const delBook = async (id) => { if (!confirm('Delete book?')) return; try { await fetch(`/api/workspace/learning/${track.id}/books/${id}`, { method: 'DELETE', credentials: 'include' }); await onRefresh(); } catch (e) { alert(e.message); } };
  const saveNotes = async () => { try { const r = await fetch(`/api/workspace/learning/${track.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ notes: ed.notes }) }); if (!r.ok) throw new Error(await err(r)); await onRefresh(); alert('Saved'); } catch (e) { alert(e.message); } };

  const labsDone = (track.labs || []).filter(l => l.status === 'Done').length;
  const booksFin = (track.books || []).filter(b => b.status === 'Finished').length;
  const tabs = [{ key: 'overview', label: 'Overview', icon: LayoutDashboard }, { key: 'labs', label: `Labs (${labsDone}/${(track.labs || []).length})`, icon: FlaskConical }, { key: 'books', label: `Books (${booksFin}/${(track.books || []).length})`, icon: BookMarked }, { key: 'notes', label: 'Notes', icon: BookOpen }];

  return (
    <div>
      <button onClick={onBack} className="flex items-center gap-2 text-gray-400 hover:text-white mb-3 text-sm"><ArrowLeft className="w-4 h-4" /> Back</button>
      <div className="bg-[#0c0f16] border border-[#232838] rounded-xl p-5 mb-5">
        <div className="flex justify-between items-start mb-3">
          <div className="flex-1">
            {em ? <div className="space-y-2"><input type="text" value={ed.title} onChange={e => setEd({ ...ed, title: e.target.value })} className="text-lg font-bold bg-[#07080c] border border-[#232838] text-white px-3 py-1.5 rounded-lg w-full" /><textarea rows="2" value={ed.description} onChange={e => setEd({ ...ed, description: e.target.value })} className="bg-[#07080c] border border-[#232838] text-white px-3 py-1.5 rounded-lg w-full resize-none text-sm" /><div className="grid grid-cols-2 gap-2"><input type="text" value={ed.category} onChange={e => setEd({ ...ed, category: e.target.value })} className="bg-[#07080c] border border-[#232838] text-white px-3 py-1.5 rounded-lg text-sm" /><select value={ed.color} onChange={e => setEd({ ...ed, color: e.target.value })} className="bg-[#07080c] border border-[#232838] text-white px-3 py-1.5 rounded-lg text-sm capitalize">{TCOLORS.map(c => <option key={c}>{c}</option>)}</select></div></div> : <><h1 className="text-xl font-bold text-white">{track.title}</h1><p className="text-xs text-gray-400 mt-1">{track.category} · {track.startDate}</p>{track.description && <p className="text-gray-300 mt-2 text-sm">{track.description}</p>}</>}
          </div>
          <div className="flex flex-col items-end gap-2">
            <span className={`text-xs px-2 py-0.5 rounded ${sc(track.status)}`}>{track.status}</span>
            {em ? <div className="flex gap-1"><button onClick={() => { setEm(false); setEd({ ...track }); }} className="text-gray-400 px-2 text-xs">Cancel</button><button onClick={saveTrack} className="bg-[#f5c518] text-black px-2.5 py-1 rounded text-xs font-semibold">Save</button></div> : <div className="flex gap-1"><button onClick={() => { setEm(true); setEd({ ...track }); }} className="text-yellow-500 p-1.5"><Pencil className="w-3.5 h-3.5" /></button><button onClick={del} className="text-red-400 p-1.5"><Trash2 className="w-3.5 h-3.5" /></button></div>}
          </div>
        </div>
        <div className="flex justify-between text-xs text-gray-400 mb-1"><span>Progress</span><span className="text-white font-semibold">{track.progress}%</span></div>
        <PB value={track.progress} />
      </div>
      <TopTabs tabs={tabs} active={tab} onChange={setTab} />
      {tab === 'overview' && <div className="grid grid-cols-1 md:grid-cols-3 gap-3"><div className="bg-[#0c0f16] border border-[#232838] rounded-xl p-4"><div className="flex items-center gap-2 mb-1"><FlaskConical className="w-4 h-4 text-purple-400" /><span className="text-xs text-gray-400">Labs</span></div><div className="text-xl font-bold text-white">{labsDone}/{track.labs?.length || 0}</div></div><div className="bg-[#0c0f16] border border-[#232838] rounded-xl p-4"><div className="flex items-center gap-2 mb-1"><BookMarked className="w-4 h-4 text-emerald-400" /><span className="text-xs text-gray-400">Books</span></div><div className="text-xl font-bold text-white">{booksFin}/{track.books?.length || 0}</div></div><div className="bg-[#0c0f16] border border-[#232838] rounded-xl p-4"><div className="flex items-center gap-2 mb-1"><Target className="w-4 h-4 text-yellow-500" /><span className="text-xs text-gray-400">Completion</span></div><div className="text-xl font-bold text-white">{track.progress}%</div></div></div>}
      {tab === 'labs' && (<div><div className="flex justify-between mb-3"><h3 className="text-sm font-semibold text-white">Labs</h3><button onClick={() => setLabM({ title: '', difficulty: 'Medium', notes: '' })} className="flex items-center gap-1.5 bg-purple-600 hover:bg-purple-700 text-white px-2.5 py-1.5 rounded-lg text-xs"><Plus className="w-3 h-3" /> Add Lab</button></div><div className="space-y-1.5">{(track.labs || []).length === 0 && <div className="text-center text-gray-500 py-6 border border-dashed border-[#232838] rounded-lg text-xs">No labs.</div>}{(track.labs || []).map(l => <div key={l.id} className="bg-[#0c0f16] border border-[#232838] rounded-lg p-3 flex items-center gap-2.5 group"><button onClick={() => updLab(l, { status: l.status === 'Done' ? 'Pending' : 'Done' })} className={`w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center ${l.status === 'Done' ? 'bg-green-500' : 'border-2 border-gray-500'}`}>{l.status === 'Done' && <Check className="w-3 h-3 text-white" />}</button><div className="flex-1"><h4 className={`text-white font-medium text-sm ${l.status === 'Done' ? 'line-through text-gray-500' : ''}`}>{l.title}</h4><div className="flex gap-2 text-[10px] text-gray-500 mt-0.5"><span className={dc(l.difficulty)}>{l.difficulty}</span><select value={l.status} onChange={e => updLab(l, { status: e.target.value })} className="bg-transparent border border-[#232838] rounded px-1 text-gray-300 text-[10px]"><option>Pending</option><option>In Progress</option><option>Done</option></select></div>{l.notes && <p className="text-[10px] text-gray-400 mt-0.5">{l.notes}</p>}</div><div className="flex gap-0.5 opacity-0 group-hover:opacity-100"><button onClick={() => setEditLab({ ...l })} className="text-yellow-500 p-1"><Pencil className="w-3 h-3" /></button><button onClick={() => delLab(l.id)} className="text-red-400 p-1"><Trash2 className="w-3 h-3" /></button></div></div>)}</div></div>)}
      {tab === 'books' && (<div><div className="flex justify-between mb-3"><h3 className="text-sm font-semibold text-white">Books</h3><button onClick={() => setBookM({ title: '', author: '', totalPages: '', link: '' })} className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 rounded-lg text-xs"><Plus className="w-3 h-3" /> Add Book</button></div><div className="space-y-1.5">{(track.books || []).length === 0 && <div className="text-center text-gray-500 py-6 border border-dashed border-[#232838] rounded-lg text-xs">No books.</div>}{(track.books || []).map(b => { const p = b.totalPages > 0 ? Math.round((b.currentPage / b.totalPages) * 100) : 0; return <div key={b.id} className="bg-[#0c0f16] border border-[#232838] rounded-lg p-3 group"><div className="flex justify-between mb-1.5"><div className="flex gap-2 flex-1"><BookMarked className="w-4 h-4 text-emerald-400 mt-0.5" /><div className="flex-1 min-w-0"><h4 className="text-white font-medium text-sm">{b.title}</h4><p className="text-[10px] text-gray-500">{b.author || 'Unknown'}</p>{b.link && <a href={b.link} target="_blank" rel="noopener" className="text-[10px] text-yellow-500 hover:underline">Open</a>}</div></div><div className="flex items-center gap-0.5"><span className={`text-[10px] px-1.5 py-0.5 rounded ${sc(b.status)}`}>{b.status}</span><div className="opacity-0 group-hover:opacity-100 flex gap-0.5"><button onClick={() => setEditBook({ ...b })} className="text-yellow-500 p-1"><Pencil className="w-3 h-3" /></button><button onClick={() => delBook(b.id)} className="text-red-400 p-1"><Trash2 className="w-3 h-3" /></button></div></div></div>{b.totalPages > 0 && <div><div className="flex justify-between text-[10px] text-gray-400 mb-0.5"><span>{b.currentPage}/{b.totalPages}</span><span>{p}%</span></div><input type="range" min="0" max={b.totalPages} value={b.currentPage} onChange={e => updBook(b, { currentPage: parseInt(e.target.value) })} className="w-full accent-emerald-500 h-1.5" /></div>}</div>; })}</div></div>)}
      {tab === 'notes' && <div><div className="flex justify-between mb-2"><h3 className="text-sm font-semibold text-white">Notes</h3><button onClick={saveNotes} className="bg-[#f5c518] text-black font-semibold px-3 py-1.5 rounded-lg text-xs">Save</button></div><textarea value={ed.notes || ''} onChange={e => setEd({ ...ed, notes: e.target.value })} rows="12" className="w-full bg-[#0c0f16] border border-[#232838] text-white p-3 rounded-xl resize-none text-sm" placeholder="Notes, resources..." /></div>}

      {(labM || editLab) && (<div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"><div className="bg-[#0c0f16] border border-[#232838] rounded-xl p-5 w-full max-w-md"><div className="flex justify-between mb-3"><h3 className="text-lg font-bold text-white">{editLab ? 'Edit' : 'Add'} Lab</h3><button onClick={() => { setLabM(null); setEditLab(null); }}><X className="w-5 h-5 text-gray-400" /></button></div><div className="space-y-2"><input type="text" placeholder="Title" value={(editLab || labM).title} onChange={e => editLab ? setEditLab({ ...editLab, title: e.target.value }) : setLabM({ ...labM, title: e.target.value })} className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm" /><select value={(editLab || labM).difficulty} onChange={e => editLab ? setEditLab({ ...editLab, difficulty: e.target.value }) : setLabM({ ...labM, difficulty: e.target.value })} className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm"><option>Easy</option><option>Medium</option><option>Hard</option></select><textarea rows="2" value={(editLab || labM).notes || ''} onChange={e => editLab ? setEditLab({ ...editLab, notes: e.target.value }) : setLabM({ ...labM, notes: e.target.value })} className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm resize-none" placeholder="Notes" /></div><div className="flex justify-end gap-2 mt-4"><button onClick={() => { setLabM(null); setEditLab(null); }} className="px-3 py-1.5 text-gray-400 text-sm">Cancel</button><button onClick={async () => { if (editLab) { await updLab(editLab, { title: editLab.title, difficulty: editLab.difficulty, notes: editLab.notes }); setEditLab(null); } else await addLab(); }} className="px-4 py-1.5 bg-purple-600 text-white rounded-lg text-sm font-semibold">{editLab ? 'Update' : 'Add'}</button></div></div></div>)}
      {(bookM || editBook) && (<div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"><div className="bg-[#0c0f16] border border-[#232838] rounded-xl p-5 w-full max-w-md"><div className="flex justify-between mb-3"><h3 className="text-lg font-bold text-white">{editBook ? 'Edit' : 'Add'} Book</h3><button onClick={() => { setBookM(null); setEditBook(null); }}><X className="w-5 h-5 text-gray-400" /></button></div><div className="space-y-2"><input type="text" placeholder="Title" value={(editBook || bookM).title} onChange={e => editBook ? setEditBook({ ...editBook, title: e.target.value }) : setBookM({ ...bookM, title: e.target.value })} className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm" /><input type="text" placeholder="Author" value={(editBook || bookM).author || ''} onChange={e => editBook ? setEditBook({ ...editBook, author: e.target.value }) : setBookM({ ...bookM, author: e.target.value })} className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm" /><input type="number" placeholder="Total pages" value={(editBook || bookM).totalPages || ''} onChange={e => editBook ? setEditBook({ ...editBook, totalPages: e.target.value }) : setBookM({ ...bookM, totalPages: e.target.value })} className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm" /><input type="url" placeholder="Link" value={(editBook || bookM).link || ''} onChange={e => editBook ? setEditBook({ ...editBook, link: e.target.value }) : setBookM({ ...bookM, link: e.target.value })} className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm" /></div><div className="flex justify-end gap-2 mt-4"><button onClick={() => { setBookM(null); setEditBook(null); }} className="px-3 py-1.5 text-gray-400 text-sm">Cancel</button><button onClick={async () => { if (editBook) { await updBook(editBook, { title: editBook.title, author: editBook.author, totalPages: editBook.totalPages, link: editBook.link }); setEditBook(null); } else await addBook(); }} className="px-4 py-1.5 bg-emerald-600 text-white rounded-lg text-sm font-semibold">{editBook ? 'Update' : 'Add'}</button></div></div></div>)}
    </div>
  );
}
