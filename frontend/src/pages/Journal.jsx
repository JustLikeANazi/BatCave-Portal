import React, { useState, useEffect } from 'react';
import { BookOpen, Plus, Trash2, X, Search, Pencil, Eye, Edit3, Calendar, Smile } from 'lucide-react';
import MarkdownView from '../components/MarkdownView';

const MOODS = ['🔥', '😊', '😐', '😔', '😴', '🤔', '💪', '🦇'];
const err = async (r) => { try { const j = await r.json(); return j.error || `HTTP ${r.status}`; } catch { return `HTTP ${r.status}`; } };

export default function Journal() {
  const [entries, setEntries] = useState([]);
  const [modal, setModal] = useState(null);
  const [q, setQ] = useState('');
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = async () => { try { const r = await fetch(`/api/workspace/journal?t=${Date.now()}`, { credentials: 'include' }); if (!r.ok) throw new Error(await err(r)); const d = await r.json(); if (Array.isArray(d)) setEntries(d.sort((a, b) => (b.date || '').localeCompare(a.date || ''))); } catch (e) { alert(e.message); } };
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      const isE = !!modal.data.id;
      const r = await fetch(isE ? `/api/workspace/journal/${modal.data.id}` : '/api/workspace/journal', { method: isE ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(modal.data) });
      if (!r.ok) throw new Error(await err(r));
      setModal(null); setPreview(false); load();
    } catch (e) { alert(e.message); }
    setSaving(false);
  };
  const del = async (id) => { if (!confirm('Delete entry?')) return; try { await fetch(`/api/workspace/journal/${id}`, { method: 'DELETE', credentials: 'include' }); load(); } catch {} };
  const newEntry = () => { const today = new Date().toISOString().slice(0, 10); const existing = entries.find(e => e.date === today); setModal({ data: existing || { date: today, mood: '😊', title: '', content: '' } }); setPreview(false); };

  const filtered = entries.filter(e => (e.title || '').toLowerCase().includes(q.toLowerCase()) || (e.content || '').toLowerCase().includes(q.toLowerCase()) || (e.date || '').includes(q));

  return (
    <div>
      <div className="flex justify-between items-center mb-6 gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2"><BookOpen className="w-6 h-6 text-yellow-500" /> Journal</h1>
          <p className="text-sm text-gray-400">Your daily log, thoughts, and reflections</p>
        </div>
        <button onClick={newEntry} className="flex items-center gap-2 bg-[#f5c518] hover:bg-[#d4a017] text-black font-semibold px-4 py-2 rounded-lg"><Plus className="w-4 h-4" /> Today's Entry</button>
      </div>

      <div className="relative w-72 mb-4"><Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-500" /><input type="text" placeholder="Search entries..." value={q} onChange={e => setQ(e.target.value)} className="w-full bg-[#0c0f16] border border-[#232838] text-sm text-white pl-10 pr-4 py-2 rounded-lg focus:outline-none focus:border-[#f5c518]" /></div>

      {filtered.length === 0 ? <div className="text-center text-gray-500 py-16 bg-[#0c0f16] border border-dashed border-[#232838] rounded-xl"><BookOpen className="w-12 h-12 mx-auto mb-3 text-gray-700" /><p>No journal entries yet. Start today!</p></div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map(e => (
            <div key={e.id} onClick={() => { setModal({ data: { ...e } }); setPreview(true); }} className="bg-[#0c0f16] border border-[#232838] hover:border-[#f5c518]/50 rounded-xl p-4 cursor-pointer group transition">
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2"><span className="text-2xl">{e.mood}</span><div><div className="text-xs text-gray-500 flex items-center gap-1"><Calendar className="w-3 h-3" /> {e.date}</div><div className="text-white font-semibold text-sm mt-0.5">{e.title || 'Untitled'}</div></div></div>
                <button onClick={(ev) => { ev.stopPropagation(); del(e.id); }} className="opacity-0 group-hover:opacity-100 text-red-400 p-1"><Trash2 className="w-3 h-3" /></button>
              </div>
              <p className="text-xs text-gray-400 line-clamp-3">{e.content?.replace(/[#*`_>]/g, '').slice(0, 150)}</p>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-2xl bg-[#0c0f16] border border-[#232838] rounded-2xl p-5 max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center mb-3"><h2 className="text-lg font-bold text-white">{modal.data.id ? 'Edit' : 'New'} Entry</h2><button onClick={() => { setModal(null); setPreview(false); }}><X className="w-5 h-5 text-gray-400" /></button></div>
            <form onSubmit={save} className="flex-1 flex flex-col gap-2 min-h-0">
              <div className="flex gap-2">
                <input type="date" value={modal.data.date} onChange={e => setModal({ ...modal, data: { ...modal.data, date: e.target.value } })} className="bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm" />
                <input type="text" placeholder="Title (optional)" value={modal.data.title || ''} onChange={e => setModal({ ...modal, data: { ...modal.data, title: e.target.value } })} className="flex-1 bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm" />
              </div>
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-xs text-gray-400 mr-1">Mood:</span>
                {MOODS.map(m => <button key={m} type="button" onClick={() => setModal({ ...modal, data: { ...modal.data, mood: m } })} className={`text-xl p-1 rounded ${modal.data.mood === m ? 'bg-yellow-500/30 ring-1 ring-yellow-500' : 'hover:bg-[#191d2a]'}`}>{m}</button>)}
              </div>
              <div className="flex gap-1 text-xs">
                <button type="button" onClick={() => setPreview(false)} className={`px-3 py-1 rounded flex items-center gap-1 ${!preview ? 'bg-[#f5c518] text-black' : 'bg-[#191d2a] text-gray-400'}`}><Edit3 className="w-3 h-3" /> Write</button>
                <button type="button" onClick={() => setPreview(true)} className={`px-3 py-1 rounded flex items-center gap-1 ${preview ? 'bg-[#f5c518] text-black' : 'bg-[#191d2a] text-gray-400'}`}><Eye className="w-3 h-3" /> Preview</button>
              </div>
              {preview ? (<div className="flex-1 bg-[#07080c] border border-[#232838] rounded-lg p-4 overflow-y-auto"><MarkdownView>{modal.data.content}</MarkdownView></div>) : (
                <textarea placeholder="How was your day? (Markdown supported)" value={modal.data.content || ''} onChange={e => setModal({ ...modal, data: { ...modal.data, content: e.target.value } })} className="flex-1 min-h-[300px] bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg resize-none text-sm font-mono focus:outline-none focus:border-[#f5c518]" />
              )}
              <div className="flex justify-end gap-2"><button type="button" onClick={() => { setModal(null); setPreview(false); }} className="px-3 py-1.5 text-gray-400 text-sm">Cancel</button><button type="submit" disabled={saving} className="px-4 py-1.5 bg-[#f5c518] hover:bg-[#d4a017] text-black font-semibold rounded-lg text-sm disabled:opacity-50">{saving ? 'Saving...' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
