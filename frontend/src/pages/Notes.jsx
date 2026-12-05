import React, { useState, useEffect } from 'react';
import { Plus, Trash2, X, Search, Pencil, Eye, Edit3 } from 'lucide-react';
import MarkdownView from '../components/MarkdownView';

const COLORS = ['bg-[#111520]', 'bg-red-900/40', 'bg-blue-900/40', 'bg-green-900/40', 'bg-purple-900/40', 'bg-yellow-900/40'];
const err = async (r) => { try { const j = await r.json(); return j.error || `HTTP ${r.status}`; } catch { return `HTTP ${r.status}`; } };

export default function Notes() {
  const [notes, setNotes] = useState([]);
  const [modal, setModal] = useState(null);
  const [q, setQ] = useState('');
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(false);

  const load = async () => {
    try { const r = await fetch(`/api/workspace/notes?t=${Date.now()}`, { credentials: 'include' }); if (!r.ok) throw new Error(await err(r)); const d = await r.json(); if (Array.isArray(d)) setNotes(d); } catch (e) { alert(e.message); }
  };
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      const isE = modal.mode === 'edit';
      const r = await fetch(isE ? `/api/workspace/notes/${modal.data.id}` : '/api/workspace/notes', { method: isE ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(modal.data) });
      if (!r.ok) throw new Error(await err(r));
      setModal(null); setPreview(false); load();
    } catch (e) { alert(e.message); }
    setSaving(false);
  };
  const del = async (id) => { if (!confirm('Delete note?')) return; try { const r = await fetch(`/api/workspace/notes/${id}`, { method: 'DELETE', credentials: 'include' }); if (!r.ok) throw new Error(await err(r)); load(); } catch (e) { alert(e.message); } };

  const filtered = notes.filter(n => (n.title || '').toLowerCase().includes(q.toLowerCase()) || (n.content || '').toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <div className="flex justify-between items-center mb-6 gap-3">
        <div className="relative w-72 max-w-full"><Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-500" /><input type="text" placeholder="Search notes..." value={q} onChange={e => setQ(e.target.value)} className="w-full bg-[#0c0f16] border border-[#232838] text-sm text-white pl-10 pr-4 py-2 rounded-lg focus:outline-none focus:border-[#f5c518]" /></div>
        <button onClick={() => { setModal({ mode: 'create', data: { title: '', content: '', color: 'bg-[#111520]' } }); setPreview(false); }} className="flex items-center gap-2 bg-[#f5c518] hover:bg-[#d4a017] text-black font-semibold px-4 py-2 rounded-lg"><Plus className="w-4 h-4" /> New Note</button>
      </div>
      <div className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4">
        {filtered.map(n => (
          <div key={n.id} className={`break-inside-avoid ${n.color} border border-[#232838] p-4 rounded-xl group hover:border-[#f5c518]/50 transition`}>
            <h3 className="text-white font-semibold mb-2 pr-14">{n.title || 'Untitled'}</h3>
            <div className="text-gray-300 text-xs max-h-32 overflow-hidden line-clamp-3">{n.content || <em className="text-gray-500">No content</em>}</div>
            <div className="mt-3 flex justify-between items-center text-[10px] text-gray-500">
              <span>{new Date(n.updatedAt || n.createdAt).toLocaleDateString()}</span>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
                <button onClick={() => { setModal({ mode: 'edit', data: { ...n } }); setPreview(true); }} className="text-yellow-500 p-1"><Pencil className="w-3 h-3" /></button>
                <button onClick={() => del(n.id)} className="text-red-400 p-1"><Trash2 className="w-3 h-3" /></button>
              </div>
            </div>
          </div>
        ))}
        {filtered.length === 0 && <div className="text-center text-gray-500 mt-20 col-span-full">No notes yet.</div>}
      </div>
      {modal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-2xl bg-[#0c0f16] border border-[#232838] rounded-2xl p-6 max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-lg font-bold text-white">{modal.mode === 'edit' ? 'Edit' : 'New'} Note</h2>
              <button onClick={() => { setModal(null); setPreview(false); }}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <form onSubmit={save} className="flex-1 flex flex-col gap-3 min-h-0">
              <input type="text" placeholder="Title" value={modal.data.title} onChange={e => setModal({ ...modal, data: { ...modal.data, title: e.target.value } })} className="w-full bg-[#07080c] border border-[#232838] text-white px-4 py-2 rounded-lg font-semibold focus:outline-none focus:border-[#f5c518]" />
              <div className="flex gap-2 text-xs">
                <button type="button" onClick={() => setPreview(false)} className={`px-3 py-1 rounded flex items-center gap-1 ${!preview ? 'bg-[#f5c518] text-black' : 'bg-[#191d2a] text-gray-400'}`}><Edit3 className="w-3 h-3" /> Write</button>
                <button type="button" onClick={() => setPreview(true)} className={`px-3 py-1 rounded flex items-center gap-1 ${preview ? 'bg-[#f5c518] text-black' : 'bg-[#191d2a] text-gray-400'}`}><Eye className="w-3 h-3" /> Preview</button>
                <span className="ml-auto text-gray-500 self-center">Markdown supported</span>
              </div>
              {preview ? (
                <div className="flex-1 bg-[#07080c] border border-[#232838] rounded-lg p-4 overflow-y-auto"><MarkdownView>{modal.data.content}</MarkdownView></div>
              ) : (
                <textarea placeholder="Write markdown... (# heading, **bold**, - list, `code`)" rows="12" value={modal.data.content} onChange={e => setModal({ ...modal, data: { ...modal.data, content: e.target.value } })} className="flex-1 bg-[#07080c] border border-[#232838] text-white px-4 py-2 rounded-lg resize-none font-mono text-sm focus:outline-none focus:border-[#f5c518]"></textarea>
              )}
              <div className="flex gap-2">{COLORS.map(c => <button key={c} type="button" onClick={() => setModal({ ...modal, data: { ...modal.data, color: c } })} className={`w-6 h-6 rounded-full ${c} border ${modal.data.color === c ? 'ring-2 ring-yellow-500' : 'border-gray-600'}`}></button>)}</div>
              <div className="flex justify-end gap-2"><button type="button" onClick={() => { setModal(null); setPreview(false); }} className="px-4 py-2 text-gray-400">Cancel</button><button type="submit" disabled={saving} className="px-6 py-2 bg-[#f5c518] hover:bg-[#d4a017] text-black font-semibold rounded-lg disabled:opacity-50">{saving ? 'Saving...' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
