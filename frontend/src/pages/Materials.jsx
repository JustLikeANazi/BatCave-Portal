import React, { useState, useEffect, useRef } from 'react';
import {
  Upload, Link2, FileText, X, Trash2, Pencil, Search, Download, ExternalLink, Tag,
  FolderOpen, File, Image as ImageIcon, Music, Video, Folder, Plus, ArrowUpDown,
  Grid, List, MoreVertical, Check, AlertCircle, FolderPlus, ChevronRight, HardDrive
} from 'lucide-react';

const err = async (r) => { try { const j = await r.json(); return j.error || `HTTP ${r.status}`; } catch { return `HTTP ${r.status}`; } };
const fSize = (b) => { if (!b) return '0 B'; const u = ['B','KB','MB','GB','TB']; let i=0,v=b; while(v>=1024&&i<u.length-1){v/=1024;i++;} return `${v.toFixed(1)} ${u[i]}`; };

const COLORS = {
  gray:   { bg: 'bg-gray-500/20',   text: 'text-gray-400',   ring: 'ring-gray-500/50' },
  blue:   { bg: 'bg-blue-500/20',   text: 'text-blue-400',   ring: 'ring-blue-500/50' },
  yellow: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', ring: 'ring-yellow-500/50' },
  purple: { bg: 'bg-purple-500/20', text: 'text-purple-400', ring: 'ring-purple-500/50' },
  green:  { bg: 'bg-green-500/20',  text: 'text-green-400',  ring: 'ring-green-500/50' },
  cyan:   { bg: 'bg-cyan-500/20',   text: 'text-cyan-400',   ring: 'ring-cyan-500/50' },
  pink:   { bg: 'bg-pink-500/20',   text: 'text-pink-400',   ring: 'ring-pink-500/50' },
  red:    { bg: 'bg-red-500/20',    text: 'text-red-400',    ring: 'ring-red-500/50' }
};

const COLOR_KEYS = Object.keys(COLORS);

function typeIcon(m, size = 'w-5 h-5') {
  if (m.type === 'link') return <Link2 className={`${size} text-blue-400`} />;
  if (m.type === 'note') return <FileText className={`${size} text-yellow-400`} />;
  const mt = m.mimeType || '';
  if (mt.startsWith('image/')) return <ImageIcon className={`${size} text-purple-400`} />;
  if (mt.startsWith('audio/')) return <Music className={`${size} text-pink-400`} />;
  if (mt.startsWith('video/')) return <Video className={`${size} text-red-400`} />;
  if (mt === 'application/pdf') return <File className={`${size} text-red-400`} />;
  return <File className={`${size} text-gray-400`} />;
}

function fileMatchesCategory(m, catId, catName) {
  if (m.categoryId) return m.categoryId === catId;
  return (m.category || '').toLowerCase() === (catName || '').toLowerCase();
}

export default function Materials() {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [activeCat, setActiveCat] = useState(null); // null = "All Files"
  const [view, setView] = useState('grid');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [sortBy, setSortBy] = useState('date-desc');
  const [modal, setModal] = useState(null);
  const [preview, setPreview] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({ cur: 0, total: 0 });
  const dragCounter = useRef(0);

  const load = async () => {
    try {
      const [cR, mR] = await Promise.all([
        fetch(`/api/workspace/materials/categories?t=${Date.now()}`, { credentials: 'include' }),
        fetch(`/api/workspace/materials?t=${Date.now()}`, { credentials: 'include' })
      ]);
      if (cR.ok) { const d = await cR.json(); if (Array.isArray(d)) setCategories(d); }
      if (mR.ok) { const d = await mR.json(); if (Array.isArray(d)) setItems(d); }
    } catch (e) { alert('Load failed: ' + e.message); }
  };
  useEffect(() => { load(); }, []);

  const currentCat = activeCat ? categories.find(c => c.id === activeCat) : null;

  let filtered = items.filter(m => {
    if (activeCat) {
      if (!currentCat) return false;
      if (!fileMatchesCategory(m, currentCat.id, currentCat.name)) return false;
    }
    if (typeFilter !== 'All' && m.type !== typeFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      return (m.title || '').toLowerCase().includes(s) ||
             (m.description || '').toLowerCase().includes(s) ||
             (m.tags || []).some(t => t.toLowerCase().includes(s));
    }
    return true;
  });

  filtered = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'date-desc': return new Date(b.createdAt) - new Date(a.createdAt);
      case 'date-asc': return new Date(a.createdAt) - new Date(b.createdAt);
      case 'name-asc': return (a.title || '').localeCompare(b.title || '');
      case 'name-desc': return (b.title || '').localeCompare(a.title || '');
      case 'size-desc': return (b.size || 0) - (a.size || 0);
      case 'size-asc': return (a.size || 0) - (b.size || 0);
      default: return 0;
    }
  });

  // Drag & Drop handlers
  const onDragEnter = (e) => {
    e.preventDefault();
    dragCounter.current++;
    if (e.dataTransfer?.types?.includes('Files')) setDragging(true);
  };
  const onDragLeave = (e) => {
    e.preventDefault();
    dragCounter.current--;
    if (dragCounter.current === 0) setDragging(false);
  };
  const onDragOver = (e) => e.preventDefault();
  const onDrop = async (e) => {
    e.preventDefault();
    dragCounter.current = 0;
    setDragging(false);
    const files = Array.from(e.dataTransfer?.files || []);
    if (files.length === 0) return;
    await uploadFiles(files, activeCat || 'general');
  };

  const uploadFiles = async (files, catId) => {
    setUploading(true);
    setProgress({ cur: 0, total: files.length });
    const catName = categories.find(c => c.id === catId)?.name || 'General';
    let ok = 0, fail = 0;
    for (let i = 0; i < files.length; i++) {
      setProgress({ cur: i + 1, total: files.length });
      try {
        const fd = new FormData();
        fd.append('file', files[i]);
        fd.append('title', files[i].name);
        fd.append('description', '');
        fd.append('categoryId', catId);
        fd.append('category', catName);
        fd.append('tags', '');
        const r = await fetch('/api/workspace/materials/upload', { method: 'POST', credentials: 'include', body: fd });
        if (r.ok) ok++; else fail++;
      } catch { fail++; }
    }
    setUploading(false);
    setProgress({ cur: 0, total: 0 });
    await load();
    if (fail > 0) alert(`Uploaded ${ok}/${files.length} files. ${fail} failed.`);
  };

  const deleteItem = async (id) => {
    if (!confirm('Delete this file permanently?')) return;
    try {
      const r = await fetch(`/api/workspace/materials/${id}`, { method: 'DELETE', credentials: 'include' });
      if (!r.ok) throw new Error(await err(r));
      setPreview(null);
      await load();
    } catch (e) { alert(e.message); }
  };

  const moveItem = async (m, newCatId) => {
    try {
      const r = await fetch(`/api/workspace/materials/${m.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ categoryId: newCatId })
      });
      if (!r.ok) throw new Error(await err(r));
      await load();
    } catch (e) { alert(e.message); }
  };

  return (
    <div
      className="relative -m-6 h-[calc(100vh-4rem)] flex"
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {/* ============ CATEGORY SIDEBAR ============ */}
      <aside className="w-60 bg-[#0c0f16] border-r border-[#232838] flex flex-col flex-shrink-0">
        <div className="p-3 border-b border-[#232838] flex items-center justify-between">
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Categories</h2>
          <button onClick={() => setModal({ type: 'category-create' })} title="New category" className="text-yellow-500 hover:text-yellow-400 p-1 rounded hover:bg-[#191d2a]">
            <FolderPlus className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
          <button
            onClick={() => setActiveCat(null)}
            className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-sm transition ${activeCat === null ? 'bg-[#f5c518] text-black font-semibold' : 'text-gray-400 hover:bg-[#191d2a] hover:text-white'}`}
          >
            <FolderOpen className="w-4 h-4 flex-shrink-0" />
            <span className="flex-1 truncate">All Files</span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded ${activeCat === null ? 'bg-black/20 text-black' : 'bg-[#191d2a] text-gray-500'}`}>{items.length}</span>
          </button>
          <div className="my-2 border-t border-[#232838]" />
          {categories.map(c => {
            const col = COLORS[c.color] || COLORS.gray;
            const isActive = activeCat === c.id;
            const cnt = items.filter(m => fileMatchesCategory(m, c.id, c.name)).length;
            return (
              <div key={c.id} className="group relative">
                <button
                  onClick={() => setActiveCat(c.id)}
                  className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-sm transition ${isActive ? 'bg-[#f5c518] text-black font-semibold' : 'text-gray-400 hover:bg-[#191d2a] hover:text-white'}`}
                >
                  <Folder className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-black' : col.text}`} />
                  <span className="flex-1 truncate">{c.name}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded ${isActive ? 'bg-black/20 text-black' : 'bg-[#191d2a] text-gray-500'}`}>{cnt}</span>
                </button>
                {c.id !== 'general' && (
                  <div className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 flex gap-0.5 bg-[#0c0f16] rounded">
                    <button onClick={(e) => { e.stopPropagation(); setModal({ type: 'category-rename', cat: c }); }} className="text-yellow-500 p-1 rounded hover:bg-[#191d2a]" title="Rename"><Pencil className="w-3 h-3" /></button>
                    <button onClick={(e) => { e.stopPropagation(); setModal({ type: 'category-delete', cat: c }); }} className="text-red-400 p-1 rounded hover:bg-[#191d2a]" title="Delete"><Trash2 className="w-3 h-3" /></button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="p-3 border-t border-[#232838] text-[10px] text-gray-500 space-y-1">
          <div className="flex justify-between"><span>Total files</span><span className="text-gray-300">{items.length}</span></div>
          <div className="flex justify-between"><span>Total size</span><span className="text-gray-300">{fSize(items.reduce((s, m) => s + (Number(m.size) || 0), 0))}</span></div>
        </div>
      </aside>

      {/* ============ MAIN AREA ============ */}
      <div className="flex-1 flex flex-col overflow-hidden bg-[#07080c]">
        {/* Header */}
        <div className="p-4 border-b border-[#232838]">
          <div className="flex items-center gap-2 mb-3">
            <FolderOpen className="w-5 h-5 text-yellow-500" />
            <h1 className="text-xl font-bold text-white">{currentCat ? currentCat.name : 'All Materials'}</h1>
            <span className="text-xs text-gray-500">({filtered.length} {currentCat ? 'in folder' : 'total'})</span>
            {currentCat && <button onClick={() => setActiveCat(null)} className="ml-2 text-xs text-gray-500 hover:text-gray-300 flex items-center gap-0.5"><ChevronRight className="w-3 h-3" /> View all</button>}
            <div className="ml-auto flex gap-2">
              <button
                onClick={() => setModal({ type: 'upload', categoryId: activeCat || 'general' })}
                className="flex items-center gap-1.5 bg-[#f5c518] hover:bg-[#d4a017] text-black font-semibold px-3 py-2 rounded-lg text-sm"
              >
                <Upload className="w-4 h-4" /> Upload
              </button>
              <button onClick={() => setModal({ type: 'link', categoryId: activeCat || 'general' })} className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-sm"><Link2 className="w-4 h-4" /> Link</button>
              <button onClick={() => setModal({ type: 'note', categoryId: activeCat || 'general' })} className="flex items-center gap-1.5 bg-purple-600 hover:bg-purple-700 text-white px-3 py-2 rounded-lg text-sm"><FileText className="w-4 h-4" /> Note</button>
            </div>
          </div>

          {/* Filters row */}
          <div className="flex flex-wrap gap-2 items-center">
            <div className="relative flex-1 min-w-[180px] max-w-md">
              <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-gray-500" />
              <input
                type="text"
                placeholder={currentCat ? `Search in ${currentCat.name}...` : 'Search all files...'}
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full bg-[#0c0f16] border border-[#232838] text-sm text-white pl-8 pr-3 py-2 rounded-lg focus:outline-none focus:border-[#f5c518]"
              />
            </div>
            <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="bg-[#0c0f16] border border-[#232838] text-xs text-gray-300 px-2.5 py-2 rounded-lg">
              <option value="All">All Types</option>
              <option value="file">Files</option>
              <option value="link">Links</option>
              <option value="note">Notes</option>
            </select>
            <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="bg-[#0c0f16] border border-[#232838] text-xs text-gray-300 px-2.5 py-2 rounded-lg">
              <option value="date-desc">Newest first</option>
              <option value="date-asc">Oldest first</option>
              <option value="name-asc">Name A→Z</option>
              <option value="name-desc">Name Z→A</option>
              <option value="size-desc">Largest first</option>
              <option value="size-asc">Smallest first</option>
            </select>
            <div className="flex bg-[#0c0f16] border border-[#232838] rounded-lg overflow-hidden ml-auto">
              <button onClick={() => setView('grid')} className={`px-2.5 py-2 ${view === 'grid' ? 'bg-[#f5c518] text-black' : 'text-gray-400'}`} title="Grid view"><Grid className="w-4 h-4" /></button>
              <button onClick={() => setView('list')} className={`px-2.5 py-2 ${view === 'list' ? 'bg-[#f5c518] text-black' : 'text-gray-400'}`} title="List view"><List className="w-4 h-4" /></button>
            </div>
          </div>
        </div>

        {/* Upload progress banner */}
        {uploading && (
          <div className="bg-[#f5c518]/10 border-b border-[#f5c518]/30 px-4 py-2 flex items-center gap-3">
            <div className="animate-spin w-4 h-4 border-2 border-[#f5c518] border-t-transparent rounded-full" />
            <span className="text-sm text-yellow-400">Uploading {progress.cur} / {progress.total}...</span>
            <div className="flex-1 bg-[#07080c] h-1.5 rounded-full overflow-hidden">
              <div className="h-full bg-[#f5c518] transition-all" style={{ width: `${progress.total ? (progress.cur / progress.total) * 100 : 0}%` }} />
            </div>
          </div>
        )}

        {/* File list */}
        <div className="flex-1 overflow-y-auto p-4">
          {filtered.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-500 py-16">
              <FolderOpen className="w-16 h-16 mb-3 text-gray-800" />
              <p className="text-sm mb-1">No files in {currentCat ? currentCat.name : 'materials'}.</p>
              <p className="text-xs">Click "Upload" or drag files here to add.</p>
            </div>
          ) : view === 'grid' ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
              {filtered.map(m => (
                <div key={m.id} onClick={() => setPreview(m)} className="bg-[#0c0f16] border border-[#232838] hover:border-[#f5c518]/50 rounded-xl cursor-pointer group overflow-hidden transition">
                  <div className="aspect-square bg-[#07080c] flex items-center justify-center overflow-hidden relative">
                    {(m.mimeType || '').startsWith('image/') ? (
                      <img src={`/api/workspace/materials/${m.id}/preview`} alt={m.title} className="w-full h-full object-cover" loading="lazy" onError={(e) => { e.target.style.display = 'none'; }} />
                    ) : (
                      <div className="flex flex-col items-center gap-1.5">{typeIcon(m, 'w-10 h-10')}</div>
                    )}
                    <div className="absolute top-1.5 right-1.5 flex gap-0.5 opacity-0 group-hover:opacity-100 transition" onClick={e => e.stopPropagation()}>
                      <button onClick={() => setModal({ type: 'edit', data: { ...m } })} className="bg-black/70 backdrop-blur rounded p-1 text-yellow-400" title="Edit"><Pencil className="w-3 h-3" /></button>
                      <button onClick={() => deleteItem(m.id)} className="bg-black/70 backdrop-blur rounded p-1 text-red-400" title="Delete"><Trash2 className="w-3 h-3" /></button>
                    </div>
                  </div>
                  <div className="p-2">
                    <h3 className="text-white text-xs font-medium truncate" title={m.title}>{m.title}</h3>
                    <div className="flex justify-between items-center text-[10px] text-gray-500 mt-0.5">
                      <span className="truncate">{m.category || 'General'}</span>
                      <span className="flex-shrink-0">{m.type === 'file' ? fSize(m.size) : m.type}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-[#0c0f16] border border-[#232838] rounded-xl overflow-hidden">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#07080c] text-gray-400">
                  <tr>
                    <th className="px-3 py-2.5 text-xs">Name</th>
                    <th className="px-3 py-2.5 text-xs">Category</th>
                    <th className="px-3 py-2.5 text-xs">Type</th>
                    <th className="px-3 py-2.5 text-xs">Size</th>
                    <th className="px-3 py-2.5 text-xs">Date</th>
                    <th className="px-3 py-2.5 text-xs text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="text-gray-300">
                  {filtered.map(m => (
                    <tr key={m.id} onClick={() => setPreview(m)} className="border-t border-[#232838] hover:bg-[#191d2a] cursor-pointer group">
                      <td className="px-3 py-2.5 flex items-center gap-2">{typeIcon(m, 'w-4 h-4')}<span className="text-white truncate max-w-xs">{m.title}</span></td>
                      <td className="px-3 py-2.5 text-gray-400 text-xs">{m.category || 'General'}</td>
                      <td className="px-3 py-2.5 text-gray-400 text-xs capitalize">{m.type}</td>
                      <td className="px-3 py-2.5 text-gray-400 text-xs">{m.type === 'file' ? fSize(m.size) : '-'}</td>
                      <td className="px-3 py-2.5 text-gray-400 text-xs">{new Date(m.createdAt).toLocaleDateString()}</td>
                      <td className="px-3 py-2.5 text-right">
                        <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100" onClick={e => e.stopPropagation()}>
                          <button onClick={() => setModal({ type: 'edit', data: { ...m } })} className="text-yellow-500 p-1"><Pencil className="w-3.5 h-3.5" /></button>
                          <button onClick={() => deleteItem(m.id)} className="text-red-400 p-1"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ============ DRAG OVERLAY ============ */}
      {dragging && (
        <div className="fixed inset-0 bg-[#f5c518]/10 backdrop-blur-sm border-4 border-dashed border-[#f5c518] z-[60] flex items-center justify-center pointer-events-none">
          <div className="bg-[#0c0f16] border border-[#f5c518] rounded-2xl p-8 text-center shadow-2xl">
            <Upload className="w-16 h-16 text-[#f5c518] mx-auto mb-4" />
            <h2 className="text-xl font-bold text-white mb-1">Drop files here</h2>
            <p className="text-sm text-gray-400">They'll be uploaded to <span className="text-yellow-400 font-semibold">{currentCat ? currentCat.name : 'General'}</span></p>
          </div>
        </div>
      )}

      {/* ============ MODALS ============ */}
      {modal && <Modal state={modal} setModal={setModal} categories={categories} onDone={load} uploadFiles={uploadFiles} />}
      {preview && <PreviewModal item={preview} categories={categories} onClose={() => setPreview(null)} onDelete={deleteItem} onMove={moveItem} />}
    </div>
  );
}

// ============ PREVIEW MODAL ============
function PreviewModal({ item, categories, onClose, onDelete, onMove }) {
  const mt = item.mimeType || '';
  const src = `/api/workspace/materials/${item.id}/preview`;
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-[#0c0f16] border border-[#232838] rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="p-4 border-b border-[#232838] flex justify-between items-start sticky top-0 bg-[#0c0f16] z-10">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            {typeIcon(item, 'w-6 h-6')}
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-white truncate">{item.title}</h2>
              <p className="text-xs text-gray-400">{item.category || 'General'} · {new Date(item.createdAt).toLocaleDateString()}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white flex-shrink-0"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-4">
          {item.description && <p className="text-gray-300 text-sm mb-3">{item.description}</p>}
          {(item.tags || []).length > 0 && (
            <div className="flex flex-wrap gap-1 mb-3">
              {item.tags.map(t => <span key={t} className="bg-yellow-500/20 text-yellow-300 text-xs px-2 py-0.5 rounded flex items-center gap-1"><Tag className="w-3 h-3" />{t}</span>)}
            </div>
          )}

          <div className="mb-4">
            <label className="text-xs text-gray-400 block mb-1">Move to category</label>
            <select
              value={item.categoryId || 'general'}
              onChange={(e) => { onMove(item, e.target.value); }}
              className="bg-[#07080c] border border-[#232838] text-white px-3 py-1.5 rounded-lg text-sm"
            >
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          {item.type === 'note' && <div className="bg-[#07080c] border border-[#232838] rounded-lg p-4 whitespace-pre-wrap text-gray-300 text-sm max-h-96 overflow-y-auto">{item.content}</div>}

          {item.type === 'link' && <a href={item.url} target="_blank" rel="noopener" className="inline-flex items-center gap-2 bg-[#f5c518] hover:bg-[#d4a017] text-black font-semibold px-4 py-2 rounded-lg text-sm"><ExternalLink className="w-4 h-4" /> Open Link</a>}

          {item.type === 'file' && (
            <div>
              {mt.startsWith('image/') && <img src={src} alt={item.title} className="max-w-full rounded-lg border border-[#232838]" />}
              {mt.startsWith('audio/') && <audio controls src={src} className="w-full" />}
              {mt.startsWith('video/') && <video controls src={src} className="w-full rounded-lg border border-[#232838]" />}
              {mt === 'application/pdf' && <iframe src={src} className="w-full h-[65vh] rounded-lg border border-[#232838]" title={item.title} />}
              {!mt.startsWith('image/') && !mt.startsWith('audio/') && !mt.startsWith('video/') && mt !== 'application/pdf' && (
                <div className="flex items-center gap-3 bg-[#07080c] border border-[#232838] rounded-lg p-4">
                  <File className="w-10 h-10 text-gray-500" />
                  <div><p className="text-white font-medium text-sm">{item.originalName}</p><p className="text-xs text-gray-500">{fSize(item.size)} · {mt}</p></div>
                </div>
              )}
              <div className="mt-3 flex gap-2">
                <a href={`/api/workspace/materials/${item.id}/download`} className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm"><Download className="w-4 h-4" /> Download</a>
                <button onClick={() => onDelete(item.id)} className="inline-flex items-center gap-2 bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-600/50 px-4 py-2 rounded-lg text-sm"><Trash2 className="w-4 h-4" /> Delete</button>
              </div>
            </div>
          )}

          {item.type === 'note' || item.type === 'link' ? (
            <button onClick={() => onDelete(item.id)} className="mt-4 inline-flex items-center gap-2 bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-600/50 px-4 py-2 rounded-lg text-sm"><Trash2 className="w-4 h-4" /> Delete</button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

// ============ MODALS (Upload / Link / Note / Edit / Category) ============
function Modal({ state, setModal, categories, onDone, uploadFiles }) {
  const close = () => setModal(null);
  const [tagIn, setTagIn] = useState('');

  // Category create/rename/delete
  if (state.type === 'category-create') {
    return <CategoryModal state={state} close={close} onDone={onDone} mode="create" />;
  }
  if (state.type === 'category-rename') {
    return <CategoryModal state={state} close={close} onDone={onDone} mode="rename" />;
  }
  if (state.type === 'category-delete') {
    return <CategoryDeleteModal state={state} categories={categories} close={close} onDone={onDone} />;
  }

  // Upload modal (multi-file)
  if (state.type === 'upload') {
    return <UploadModal state={state} categories={categories} close={close} uploadFiles={uploadFiles} />;
  }

  // Link / Note / Edit
  return <ItemModal state={state} categories={categories} close={close} onDone={onDone} />;
}

function UploadModal({ state, categories, close, uploadFiles }) {
  const [files, setFiles] = useState([]);
  const [catId, setCatId] = useState(state.categoryId || 'general');
  const [tags, setTags] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef();

  const onPick = (e) => { setFiles(Array.from(e.target.files || [])); };

  const submit = async () => {
    if (files.length === 0) return alert('Select files first');
    setBusy(true);
    await uploadFiles(files, catId);
    setBusy(false);
    close();
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-[#0c0f16] border border-[#232838] rounded-2xl p-5 w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-lg font-bold text-white flex items-center gap-2"><Upload className="w-5 h-5 text-yellow-500" /> Upload Files</h3>
          <button onClick={close}><X className="w-5 h-5 text-gray-400" /></button>
        </div>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-gray-400 block mb-1">Category</label>
            <select value={catId} onChange={e => setCatId(e.target.value)} className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm">
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Files (multiple allowed)</label>
            <div onClick={() => fileRef.current?.click()} className="border-2 border-dashed border-[#232838] hover:border-[#f5c518] rounded-lg p-6 text-center cursor-pointer transition">
              <Upload className="w-8 h-8 text-gray-500 mx-auto mb-2" />
              <p className="text-sm text-gray-400">Click to select files</p>
              <p className="text-[10px] text-gray-500 mt-1">Max 100 MB per file · {files.length} selected</p>
              <input ref={fileRef} type="file" multiple onChange={onPick} className="hidden" />
            </div>
            {files.length > 0 && (
              <div className="mt-2 bg-[#07080c] border border-[#232838] rounded-lg p-2 max-h-32 overflow-y-auto">
                {files.map((f, i) => (
                  <div key={i} className="flex justify-between items-center text-xs py-0.5">
                    <span className="text-gray-300 truncate">{f.name}</span>
                    <span className="text-gray-500 flex-shrink-0 ml-2">{fSize(f.size)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Tags (comma-separated, optional)</label>
            <input type="text" value={tags} onChange={e => setTags(e.target.value)} placeholder="e.g., important, 2026" className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm" />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <button onClick={close} className="px-3 py-1.5 text-gray-400 text-sm">Cancel</button>
          <button onClick={submit} disabled={busy || files.length === 0} className="px-4 py-1.5 bg-[#f5c518] hover:bg-[#d4a017] text-black font-semibold rounded-lg text-sm disabled:opacity-50">
            {busy ? `Uploading ${files.length}...` : `Upload ${files.length} file${files.length !== 1 ? 's' : ''}`}
          </button>
        </div>
      </div>
    </div>
  );
}

function ItemModal({ state, categories, close, onDone }) {
  const isEdit = state.type === 'edit';
  const [data, setData] = useState(isEdit ? { ...state.data } : {
    type: state.type,
    title: '',
    description: '',
    categoryId: state.categoryId || 'general',
    tags: [],
    url: '',
    content: ''
  });
  const [saving, setSaving] = useState(false);

  const set = (k, v) => setData({ ...data, [k]: v });

  const submit = async () => {
    if (!data.title?.trim()) return alert('Title required');
    setSaving(true);
    try {
      const payload = {
        title: data.title,
        description: data.description || '',
        categoryId: data.categoryId || 'general',
        tags: data.tags || []
      };
      if (data.type === 'link') payload.url = data.url || '';
      if (data.type === 'note') payload.content = data.content || '';
      if (!isEdit) payload.type = data.type;

      const r = await fetch(
        isEdit ? `/api/workspace/materials/${data.id}` : '/api/workspace/materials',
        {
          method: isEdit ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(payload)
        }
      );
      if (!r.ok) throw new Error(await err(r));
      await onDone();
      close();
    } catch (e) { alert(e.message); }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-[#0c0f16] border border-[#232838] rounded-2xl p-5 w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-lg font-bold text-white capitalize">{isEdit ? 'Edit' : 'Add'} {data.type}</h3>
          <button onClick={close}><X className="w-5 h-5 text-gray-400" /></button>
        </div>
        <div className="space-y-2">
          <input type="text" value={data.title} onChange={e => set('title', e.target.value)} placeholder="Title *" className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm" />
          <textarea rows="2" value={data.description || ''} onChange={e => set('description', e.target.value)} placeholder="Description" className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm resize-none" />
          <select value={data.categoryId || 'general'} onChange={e => set('categoryId', e.target.value)} className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm">
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          {data.type === 'link' && <input type="url" value={data.url || ''} onChange={e => set('url', e.target.value)} placeholder="https://..." className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm" />}
          {data.type === 'note' && <textarea rows="6" value={data.content || ''} onChange={e => set('content', e.target.value)} placeholder="Note content..." className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm resize-none" />}
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <button onClick={close} className="px-3 py-1.5 text-gray-400 text-sm">Cancel</button>
          <button onClick={submit} disabled={saving} className="px-4 py-1.5 bg-[#f5c518] hover:bg-[#d4a017] text-black font-semibold rounded-lg text-sm disabled:opacity-50">{saving ? 'Saving...' : (isEdit ? 'Update' : 'Add')}</button>
        </div>
      </div>
    </div>
  );
}

function CategoryModal({ state, close, onDone, mode }) {
  const [name, setName] = useState(mode === 'rename' ? state.cat.name : '');
  const [color, setColor] = useState(mode === 'rename' ? state.cat.color : 'blue');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!name.trim()) return alert('Name required');
    setSaving(true);
    try {
      const r = await fetch(
        mode === 'rename' ? `/api/workspace/materials/categories/${state.cat.id}` : '/api/workspace/materials/categories',
        {
          method: mode === 'rename' ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ name, color })
        }
      );
      if (!r.ok) throw new Error(await err(r));
      await onDone();
      close();
    } catch (e) { alert(e.message); }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-[#0c0f16] border border-[#232838] rounded-2xl p-5 w-full max-w-sm">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-lg font-bold text-white flex items-center gap-2"><FolderPlus className="w-5 h-5 text-yellow-500" /> {mode === 'rename' ? 'Rename' : 'New'} Category</h3>
          <button onClick={close}><X className="w-5 h-5 text-gray-400" /></button>
        </div>
        <div className="space-y-2">
          <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Category name" className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm" autoFocus />
          <div>
            <label className="text-xs text-gray-400 block mb-1">Color</label>
            <div className="flex gap-1.5 flex-wrap">
              {COLOR_KEYS.map(k => (
                <button key={k} type="button" onClick={() => setColor(k)} className={`w-7 h-7 rounded-full ${COLORS[k].bg} border-2 ${color === k ? 'border-[#f5c518]' : 'border-transparent'}`} title={k}>
                  <Folder className={`w-4 h-4 mx-auto ${COLORS[k].text}`} />
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <button onClick={close} className="px-3 py-1.5 text-gray-400 text-sm">Cancel</button>
          <button onClick={submit} disabled={saving} className="px-4 py-1.5 bg-[#f5c518] hover:bg-[#d4a017] text-black font-semibold rounded-lg text-sm disabled:opacity-50">{saving ? 'Saving...' : (mode === 'rename' ? 'Update' : 'Create')}</button>
        </div>
      </div>
    </div>
  );
}

function CategoryDeleteModal({ state, categories, close, onDone }) {
  const [moveTo, setMoveTo] = useState('general');
  const [del, setDel] = useState(false);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    try {
      const target = del ? 'delete-all' : moveTo;
      const r = await fetch(`/api/workspace/materials/categories/${state.cat.id}?moveTo=${encodeURIComponent(target)}`, { method: 'DELETE', credentials: 'include' });
      if (!r.ok) throw new Error(await err(r));
      await onDone();
      close();
    } catch (e) { alert(e.message); }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-[#0c0f16] border border-red-600/50 rounded-2xl p-5 w-full max-w-md">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-lg font-bold text-white flex items-center gap-2"><AlertCircle className="w-5 h-5 text-red-500" /> Delete "{state.cat.name}"</h3>
          <button onClick={close}><X className="w-5 h-5 text-gray-400" /></button>
        </div>
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-2.5 mb-3 text-xs text-red-200">
          <p className="font-semibold mb-0.5">This category has {state.cat.count} file(s) ({fSize(state.cat.totalSize)}).</p>
        </div>
        <div className="space-y-2 mb-3">
          <label className="flex items-center gap-2 bg-[#07080c] border border-[#232838] rounded-lg p-2.5 cursor-pointer">
            <input type="radio" checked={!del} onChange={() => setDel(false)} className="accent-yellow-500" />
            <span className="text-sm text-gray-300 flex-1">Move all files to</span>
            <select value={moveTo} onChange={e => setMoveTo(e.target.value)} disabled={del} className="bg-[#0c0f16] border border-[#232838] text-white px-2 py-1 rounded text-xs">
              {categories.filter(c => c.id !== state.cat.id).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2 bg-[#07080c] border border-red-600/30 rounded-lg p-2.5 cursor-pointer">
            <input type="radio" checked={del} onChange={() => setDel(true)} className="accent-red-500" />
            <span className="text-sm text-red-400">Permanently delete all files</span>
          </label>
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={close} className="px-3 py-1.5 text-gray-400 text-sm">Cancel</button>
          <button onClick={submit} disabled={saving} className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-semibold disabled:opacity-50">{saving ? 'Deleting...' : 'Delete Category'}</button>
        </div>
      </div>
    </div>
  );
}
