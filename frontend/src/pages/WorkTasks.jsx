import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Pencil, X, Search, Briefcase, Flag, Calendar, User, List, Columns, Check, MessageSquare, Tag, Clock } from 'lucide-react';

const STATUSES = ['Todo', 'In Progress', 'Blocked', 'Done'];
const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];
const CATEGORIES = ['General', 'Development', 'Design', 'Operations', 'Research', 'Meeting', 'Review'];
const err = async (r) => { try { const j = await r.json(); return j.error || `HTTP ${r.status}`; } catch { return `HTTP ${r.status}`; } };
const statusStyle = (s) => ({ 'Todo': 'bg-gray-500/20 text-gray-300 border-gray-600', 'In Progress': 'bg-yellow-500/20 text-yellow-300 border-yellow-600', 'Blocked': 'bg-red-500/20 text-red-300 border-red-600', 'Done': 'bg-green-500/20 text-green-300 border-green-600' }[s] || 'bg-gray-500/20 text-gray-300');
const priorityStyle = (p) => ({ 'Critical': 'text-red-400', 'High': 'text-orange-400', 'Medium': 'text-yellow-400', 'Low': 'text-blue-400' }[p] || 'text-gray-400');

export default function WorkTasks() {
  const [tasks, setTasks] = useState([]);
  const [view, setView] = useState('kanban');
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [modal, setModal] = useState(null);
  const [detail, setDetail] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => { try { const r = await fetch(`/api/workspace/work-tasks?t=${Date.now()}`, { credentials: 'include' }); if (!r.ok) throw new Error(await err(r)); const d = await r.json(); if (Array.isArray(d)) setTasks(d); } catch (e) { alert(e.message); } };
  useEffect(() => { load(); }, []);

  const filtered = tasks.filter(t => {
    if (filterCat !== 'All' && t.category !== filterCat) return false;
    if (filterStatus !== 'All' && t.status !== filterStatus) return false;
    if (search) { const s = search.toLowerCase(); if (!(t.title || '').toLowerCase().includes(s) && !(t.description || '').toLowerCase().includes(s)) return false; }
    return true;
  });

  const save = async () => {
    if (!modal.data.title?.trim()) return alert('Title required');
    setSaving(true);
    try {
      const isE = modal.mode === 'edit';
      const r = await fetch(isE ? `/api/workspace/work-tasks/${modal.data.id}` : '/api/workspace/work-tasks', { method: isE ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(modal.data) });
      if (!r.ok) throw new Error(await err(r));
      setModal(null); await load();
    } catch (e) { alert(e.message); }
    setSaving(false);
  };
  const del = async (id) => { if (!confirm('Delete task?')) return; try { await fetch(`/api/workspace/work-tasks/${id}`, { method: 'DELETE', credentials: 'include' }); if (detail?.id === id) setDetail(null); await load(); } catch (e) { alert(e.message); } };
  const moveStatus = async (task, status) => { try { const r = await fetch(`/api/workspace/work-tasks/${task.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ status }) }); if (!r.ok) throw new Error(await err(r)); await load(); } catch (e) { alert(e.message); } };

  const card = (t) => (
    <div key={t.id} onClick={() => setDetail(t)} className="bg-[#07080c] border border-[#232838] hover:border-[#f5c518]/50 rounded-lg p-2.5 cursor-pointer group">
      <div className="flex justify-between items-start mb-1.5"><h4 className="text-white text-xs font-medium flex-1 pr-1.5">{t.title}</h4><span className={`text-[10px] ${priorityStyle(t.priority)}`}><Flag className="w-2.5 h-2.5" /></span></div>
      {t.description && <p className="text-[10px] text-gray-500 line-clamp-2 mb-1.5">{t.description}</p>}
      <div className="flex items-center justify-between text-[10px]">
        <span className="text-gray-500">{t.category}</span>
        <div className="flex items-center gap-1.5 text-gray-500">
          {(t.subtasks || []).length > 0 && <span className="flex items-center gap-0.5"><Check className="w-2.5 h-2.5" />{(t.subtasks || []).filter(s => s.done).length}/{(t.subtasks || []).length}</span>}
          {(t.comments || []).length > 0 && <span className="flex items-center gap-0.5"><MessageSquare className="w-2.5 h-2.5" />{(t.comments || []).length}</span>}
        </div>
      </div>
    </div>
  );

  return (
    <div>
      <div className="flex flex-wrap gap-2 items-center justify-between mb-4">
        <div className="flex flex-wrap gap-2 items-center flex-1">
          <h1 className="text-2xl font-bold text-white flex items-center gap-2 mr-2"><Briefcase className="w-6 h-6 text-yellow-500" /> Work Tasks</h1>
          <div className="relative w-56"><Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-gray-500" /><input type="text" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} className="w-full bg-[#0c0f16] border border-[#232838] text-xs text-white pl-8 pr-3 py-1.5 rounded-lg" /></div>
          <select value={filterCat} onChange={e => setFilterCat(e.target.value)} className="bg-[#0c0f16] border border-[#232838] text-xs text-gray-300 px-2.5 py-1.5 rounded-lg"><option value="All">All Categories</option>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="bg-[#0c0f16] border border-[#232838] text-xs text-gray-300 px-2.5 py-1.5 rounded-lg"><option value="All">All Statuses</option>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
        </div>
        <div className="flex gap-2">
          <div className="flex bg-[#0c0f16] border border-[#232838] rounded-lg overflow-hidden">
            <button onClick={() => setView('kanban')} className={`px-2.5 py-1.5 ${view === 'kanban' ? 'bg-[#f5c518] text-black' : 'text-gray-400'}`}><Columns className="w-3.5 h-3.5" /></button>
            <button onClick={() => setView('list')} className={`px-2.5 py-1.5 ${view === 'list' ? 'bg-[#f5c518] text-black' : 'text-gray-400'}`}><List className="w-3.5 h-3.5" /></button>
          </div>
          <button onClick={() => setModal({ mode: 'create', data: { title: '', description: '', category: 'General', priority: 'Medium', status: 'Todo', assignee: '', dueDate: '', tags: [] } })} className="flex items-center gap-1.5 bg-[#f5c518] hover:bg-[#d4a017] text-black font-semibold px-3 py-1.5 rounded-lg text-sm"><Plus className="w-4 h-4" /> New</button>
        </div>
      </div>

      {view === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {STATUSES.map(st => (
            <div key={st} className="bg-[#0c0f16] border border-[#232838] rounded-xl p-2.5 min-h-[180px]">
              <div className="flex justify-between items-center mb-2.5"><h3 className={`text-xs font-semibold px-2 py-0.5 rounded border ${statusStyle(st)}`}>{st}</h3><span className="text-xs text-gray-500">{filtered.filter(t => t.status === st).length}</span></div>
              <div className="space-y-1.5">
                {filtered.filter(t => t.status === st).map(card)}
                {filtered.filter(t => t.status === st).length === 0 && <div className="text-center text-[10px] text-gray-600 py-3 border border-dashed border-[#232838] rounded-lg">Empty</div>}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-[#0c0f16] border border-[#232838] rounded-xl overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#07080c] text-gray-400"><tr><th className="px-3 py-2.5">Title</th><th className="px-3 py-2.5">Category</th><th className="px-3 py-2.5">Priority</th><th className="px-3 py-2.5">Assignee</th><th className="px-3 py-2.5">Due</th><th className="px-3 py-2.5">Status</th></tr></thead>
            <tbody className="text-gray-300">
              {filtered.length === 0 && <tr><td colSpan="6" className="text-center py-6 text-gray-500">No tasks.</td></tr>}
              {filtered.map(t => <tr key={t.id} onClick={() => setDetail(t)} className="border-t border-[#232838] hover:bg-[#191d2a] cursor-pointer"><td className="px-3 py-2.5 text-white">{t.title}</td><td className="px-3 py-2.5 text-gray-400">{t.category}</td><td className={`px-3 py-2.5 ${priorityStyle(t.priority)}`}>{t.priority}</td><td className="px-3 py-2.5 text-gray-400">{t.assignee || '-'}</td><td className="px-3 py-2.5 text-gray-400">{t.dueDate || '-'}</td><td className="px-3 py-2.5"><span className={`text-[10px] px-1.5 py-0.5 rounded border ${statusStyle(t.status)}`}>{t.status}</span></td></tr>)}
            </tbody>
          </table>
        </div>
      )}

      {modal && <TaskModal modal={modal} setModal={setModal} save={save} saving={saving} />}
      {detail && <TaskDetail task={tasks.find(t => t.id === detail.id) || detail} onClose={() => setDetail(null)} onRefresh={load} onEdit={(t) => setModal({ mode: 'edit', data: { ...t } })} onDelete={del} onMoveStatus={moveStatus} />}
    </div>
  );
}

function TaskModal({ modal, setModal, save, saving }) {
  const d = modal.data; const set = (k, v) => setModal({ ...modal, data: { ...d, [k]: v } });
  const [tagInput, setTagInput] = useState('');
  const addTag = () => { if (tagInput.trim() && !(d.tags || []).includes(tagInput.trim())) { set('tags', [...(d.tags || []), tagInput.trim()]); setTagInput(''); } };
  const removeTag = (tg) => set('tags', (d.tags || []).filter(x => x !== tg));
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-[#0c0f16] border border-[#232838] rounded-2xl p-5 w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-3"><h3 className="text-lg font-bold text-white flex items-center gap-2"><Briefcase className="w-4 h-4 text-yellow-500" /> {modal.mode === 'edit' ? 'Edit' : 'New'} Task</h3><button onClick={() => setModal(null)}><X className="w-5 h-5 text-gray-400" /></button></div>
        <div className="space-y-2">
          <input type="text" value={d.title} onChange={e => set('title', e.target.value)} className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm" placeholder="Task title *" />
          <textarea rows="2" value={d.description || ''} onChange={e => set('description', e.target.value)} className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm resize-none" placeholder="Description" />
          <div className="grid grid-cols-2 gap-2">
            <select value={d.category} onChange={e => set('category', e.target.value)} className="bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm">{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select>
            <select value={d.priority} onChange={e => set('priority', e.target.value)} className="bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm">{PRIORITIES.map(p => <option key={p}>{p}</option>)}</select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select value={d.status} onChange={e => set('status', e.target.value)} className="bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm">{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
            <input type="date" value={d.dueDate || ''} onChange={e => set('dueDate', e.target.value)} className="bg-[#07080c] border border-[#232838] text-gray-300 px-3 py-2 rounded-lg text-sm" />
          </div>
          <input type="text" value={d.assignee || ''} onChange={e => set('assignee', e.target.value)} className="w-full bg-[#07080c] border border-[#232838] text-white px-3 py-2 rounded-lg text-sm" placeholder="Assignee" />
          <div><div className="flex gap-1 flex-wrap mb-1">{(d.tags || []).map(tg => <span key={tg} className="bg-yellow-500/20 text-yellow-300 text-xs px-2 py-0.5 rounded flex items-center gap-1"><Tag className="w-3 h-3" />{tg}<button onClick={() => removeTag(tg)}><X className="w-3 h-3" /></button></span>)}</div><div className="flex gap-1"><input type="text" value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addTag())} className="flex-1 bg-[#07080c] border border-[#232838] text-white px-3 py-1.5 rounded-lg text-xs" placeholder="Add tag" /><button onClick={addTag} className="bg-[#f5c518] text-black px-3 rounded-lg text-xs font-semibold">+</button></div></div>
        </div>
        <div className="flex justify-end gap-2 mt-4"><button onClick={() => setModal(null)} className="px-3 py-1.5 text-gray-400 text-sm">Cancel</button><button onClick={save} disabled={saving} className="px-4 py-1.5 bg-[#f5c518] hover:bg-[#d4a017] text-black font-semibold rounded-lg text-sm disabled:opacity-50">{saving ? 'Saving...' : (modal.mode === 'edit' ? 'Update' : 'Create')}</button></div>
      </div>
    </div>
  );
}

function TaskDetail({ task, onClose, onRefresh, onEdit, onDelete, onMoveStatus }) {
  const [newSub, setNewSub] = useState('');
  const [newComment, setNewComment] = useState('');
  const addSub = async () => { if (!newSub.trim()) return; try { const r = await fetch(`/api/workspace/work-tasks/${task.id}/subtasks`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ title: newSub }) }); if (!r.ok) throw new Error(await err(r)); setNewSub(''); await onRefresh(); } catch (e) { alert(e.message); } };
  const toggleSub = async (st) => { try { await fetch(`/api/workspace/work-tasks/${task.id}/subtasks/${st.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ done: !st.done }) }); await onRefresh(); } catch (e) { alert(e.message); } };
  const delSub = async (id) => { try { await fetch(`/api/workspace/work-tasks/${task.id}/subtasks/${id}`, { method: 'DELETE', credentials: 'include' }); await onRefresh(); } catch (e) {} };
  const addComment = async () => { if (!newComment.trim()) return; try { const r = await fetch(`/api/workspace/work-tasks/${task.id}/comments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ text: newComment }) }); if (!r.ok) throw new Error(await err(r)); setNewComment(''); await onRefresh(); } catch (e) { alert(e.message); } };
  const delComment = async (id) => { try { await fetch(`/api/workspace/work-tasks/${task.id}/comments/${id}`, { method: 'DELETE', credentials: 'include' }); await onRefresh(); } catch (e) {} };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-[#0c0f16] border border-[#232838] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="p-5 border-b border-[#232838]">
          <div className="flex justify-between items-start mb-2">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                <span className={`text-[10px] px-1.5 py-0.5 rounded border ${statusStyle(task.status)}`}>{task.status}</span>
                <span className={`text-[10px] ${priorityStyle(task.priority)} flex items-center gap-1`}><Flag className="w-2.5 h-2.5" />{task.priority}</span>
                <span className="text-[10px] text-gray-500">{task.category}</span>
              </div>
              <h2 className="text-lg font-bold text-white mb-1">{task.title}</h2>
              {task.description && <p className="text-gray-300 text-xs">{task.description}</p>}
            </div>
            <div className="flex gap-0.5">
              <button onClick={() => onEdit(task)} className="text-yellow-500 p-1.5"><Pencil className="w-4 h-4" /></button>
              <button onClick={() => onDelete(task.id)} className="text-red-400 p-1.5"><Trash2 className="w-4 h-4" /></button>
              <button onClick={onClose} className="text-gray-400 p-1.5"><X className="w-4 h-4" /></button>
            </div>
          </div>
          <div className="flex flex-wrap gap-1 mb-2">{STATUSES.map(s => <button key={s} onClick={() => onMoveStatus(task, s)} disabled={task.status === s} className={`text-[10px] px-1.5 py-0.5 rounded ${task.status === s ? 'bg-[#f5c518] text-black font-semibold' : 'bg-[#07080c] text-gray-400 hover:text-white'} border border-[#232838] disabled:opacity-60`}>{s}</button>)}</div>
          <div className="flex flex-wrap gap-3 text-[10px] text-gray-400">
            {task.assignee && <span className="flex items-center gap-1"><User className="w-2.5 h-2.5" />{task.assignee}</span>}
            {task.dueDate && <span className="flex items-center gap-1"><Calendar className="w-2.5 h-2.5" />{task.dueDate}</span>}
            <span className="flex items-center gap-1"><Clock className="w-2.5 h-2.5" />{new Date(task.updatedAt || task.createdAt).toLocaleString()}</span>
            {(task.tags || []).map(tg => <span key={tg} className="bg-yellow-500/20 text-yellow-300 px-1.5 py-0.5 rounded flex items-center gap-0.5"><Tag className="w-2.5 h-2.5" />{tg}</span>)}
          </div>
        </div>
        <div className="p-5 border-b border-[#232838]">
          <h3 className="text-xs font-semibold text-white mb-2 flex items-center gap-1.5"><Check className="w-3 h-3 text-green-400" /> Subtasks ({(task.subtasks || []).filter(s => s.done).length}/{(task.subtasks || []).length})</h3>
          <div className="space-y-0.5 mb-2">
            {(task.subtasks || []).length === 0 && <div className="text-[10px] text-gray-500 py-1">No subtasks.</div>}
            {(task.subtasks || []).map(st => <div key={st.id} className="flex items-center gap-2 group"><button onClick={() => toggleSub(st)} className={`w-4 h-4 rounded flex items-center justify-center flex-shrink-0 ${st.done ? 'bg-green-500' : 'border border-gray-600 hover:border-green-500'}`}>{st.done && <Check className="w-2.5 h-2.5 text-white" />}</button><span className={`text-xs flex-1 ${st.done ? 'line-through text-gray-500' : 'text-gray-300'}`}>{st.title}</span><button onClick={() => delSub(st.id)} className="opacity-0 group-hover:opacity-100 text-red-400 p-0.5"><Trash2 className="w-2.5 h-2.5" /></button></div>)}
          </div>
          <div className="flex gap-1"><input type="text" value={newSub} onChange={e => setNewSub(e.target.value)} onKeyDown={e => e.key === 'Enter' && addSub()} className="flex-1 bg-[#07080c] border border-[#232838] text-white px-2.5 py-1 rounded-lg text-xs" placeholder="Add subtask..." /><button onClick={addSub} className="bg-emerald-600 text-white px-2.5 py-1 rounded-lg text-xs">+</button></div>
        </div>
        <div className="p-5">
          <h3 className="text-xs font-semibold text-white mb-2 flex items-center gap-1.5"><MessageSquare className="w-3 h-3 text-purple-400" /> Comments ({(task.comments || []).length})</h3>
          <div className="space-y-1.5 mb-2">
            {(task.comments || []).length === 0 && <div className="text-[10px] text-gray-500 py-1">No comments.</div>}
            {(task.comments || []).map(c => <div key={c.id} className="bg-[#07080c] border border-[#232838] rounded-lg p-2 group"><div className="flex justify-between text-[10px] text-gray-500 mb-0.5"><span>{new Date(c.createdAt).toLocaleString()}</span><button onClick={() => delComment(c.id)} className="opacity-0 group-hover:opacity-100 text-red-400"><Trash2 className="w-2.5 h-2.5" /></button></div><p className="text-xs text-gray-300 whitespace-pre-wrap">{c.text}</p></div>)}
          </div>
          <div className="flex gap-1"><textarea rows="2" value={newComment} onChange={e => setNewComment(e.target.value)} className="flex-1 bg-[#07080c] border border-[#232838] text-white px-2.5 py-1.5 rounded-lg text-xs resize-none" placeholder="Add comment..." /><button onClick={addComment} className="bg-purple-600 text-white px-3 rounded-lg text-xs font-semibold">Post</button></div>
        </div>
      </div>
    </div>
  );
}
