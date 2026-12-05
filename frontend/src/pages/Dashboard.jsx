import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckSquare, BookOpen, FileText, Briefcase, Folder, RefreshCw, ArrowUpRight, Activity, Clock, List, ArrowRight, Zap, DownloadCloud, Calendar, BarChart3, Wallet, Laptop, Cpu, HardDrive, MemoryStick, Shield } from 'lucide-react';
import BatLogo from '../components/BatLogo';

export default function Dashboard() {
  const [refresh, setRefresh] = useState(false);
  const [stats, setStats] = useState({});
  const [sys, setSys] = useState({ cpu: '0', ram: '0', storage: '0%', uptime: 0 });
  const [recentTasks, setRecentTasks] = useState([]);
  const navigate = useNavigate();

  const load = async () => {
    setRefresh(true);
    try {
      const [sR, syR, tR] = await Promise.all([
        fetch(`/api/workspace/stats?t=${Date.now()}`, { credentials: 'include' }),
        fetch(`/api/workspace/system?t=${Date.now()}`, { credentials: 'include' }),
        fetch(`/api/workspace/tasks?t=${Date.now()}`, { credentials: 'include' })
      ]);
      if (sR.ok) setStats(await sR.json());
      if (syR.ok) setSys(await syR.json());
      if (tR.ok) { const t = await tR.json(); if (Array.isArray(t)) setRecentTasks(t.slice(0, 5)); }
    } catch {}
    setTimeout(() => setRefresh(false), 500);
  };
  useEffect(() => { load(); }, []);

  const backup = async () => {
    try { const r = await fetch('/api/workspace/backups/create', { method: 'POST', credentials: 'include' }); const d = await r.json(); alert('Backup created: ' + d.timestamp); } catch { alert('Failed'); }
  };
  const fmt = (n) => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 0 });
  const up = (s) => `${Math.floor(s/3600)}h ${Math.floor((s%3600)/60)}m`;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">🦇 Welcome back</h1>
          <p className="text-sm text-gray-400">The night is dark, but your data is safe.</p>
        </div>
        <button onClick={load} className="flex items-center gap-2 bg-[#f5c518] hover:bg-[#d4a017] text-black px-4 py-2 rounded-lg shadow-lg shadow-yellow-500/20 font-medium text-sm">
          <RefreshCw className={`w-4 h-4 ${refresh ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { l: 'Personal Tasks', v: stats.pendingTasks || 0, s: `${stats.doneTasks || 0} done`, i: CheckSquare, c: 'yellow', g: '/tasks' },
          { l: 'Work In Progress', v: stats.workInProgress || 0, s: `${stats.workTodo || 0} todo`, i: Briefcase, c: 'purple', g: '/work-tasks' },
          { l: 'This Month', v: fmt(stats.monthBalance), s: 'Balance MMK', i: Wallet, c: 'emerald', g: '/money' },
          { l: 'Learning', v: stats.activeLearning || 0, s: `${stats.learningTracks || 0} tracks`, i: BookOpen, c: 'blue', g: '/learning' },
          { l: 'Materials', v: stats.materialsCount || 0, s: 'Files/Links', i: Folder, c: 'amber', g: '/materials' },
          { l: 'Journal', v: stats.journalCount || 0, s: stats.todayJournal ? '✓ Today done' : 'Entry pending', i: FileText, c: 'teal', g: '/journal' }
        ].map((s, i) => (
          <div key={i} onClick={() => navigate(s.g)} className="bg-[#0c0f16] border border-[#232838] p-4 rounded-xl hover:border-[#f5c518]/50 cursor-pointer transition group">
            <div className="flex items-center gap-2 mb-2">
              <div className={`bg-${s.c}-500/20 p-1.5 rounded-lg group-hover:scale-110 transition`}><s.i className={`text-${s.c}-500 w-4 h-4`} /></div>
              <span className="text-xs text-gray-400 truncate">{s.l}</span>
            </div>
            <div className="text-2xl font-bold text-white">{s.v}</div>
            <div className="text-[10px] text-gray-500 mt-1 flex items-center gap-1"><ArrowUpRight className="w-3 h-3" /> {s.s}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-gradient-to-br from-[#0c0f16] to-[#1a1520] border border-[#232838] rounded-xl p-8 relative overflow-hidden">
          <div className="absolute right-0 top-0 bottom-0 flex items-center opacity-10 pointer-events-none pr-8"><BatLogo className="w-80 h-40" /></div>
          <div className="relative z-10">
            <h3 className="text-2xl font-extrabold text-white mb-2">🦇 The Batcave</h3>
            <p className="text-gray-400 mb-6 max-w-lg text-sm">Your private command center. Tasks, notes, money, learning, and everything else — guarded in darkness.</p>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => navigate('/calendar')} className="flex items-center gap-1.5 bg-[#191d2a] hover:bg-[#232838] text-yellow-400 border border-[#232838] px-3 py-2 rounded-lg text-sm"><Calendar className="w-4 h-4" /> Calendar</button>
              <button onClick={() => navigate('/analytics')} className="flex items-center gap-1.5 bg-[#191d2a] hover:bg-[#232838] text-yellow-400 border border-[#232838] px-3 py-2 rounded-lg text-sm"><BarChart3 className="w-4 h-4" /> Analytics</button>
              <button onClick={() => navigate('/journal')} className="flex items-center gap-1.5 bg-[#191d2a] hover:bg-[#232838] text-yellow-400 border border-[#232838] px-3 py-2 rounded-lg text-sm"><FileText className="w-4 h-4" /> Today's Journal</button>
            </div>
          </div>
        </div>

        <div className="bg-[#0c0f16] border border-[#232838] rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2"><Activity className="text-green-500 w-4 h-4" /> System</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center text-xs"><span className="text-gray-400 flex items-center gap-1"><Cpu className="w-3 h-3"/> CPU</span><span className={parseFloat(sys.cpu) > 80 ? 'text-red-400' : 'text-green-400'}>{sys.cpu}%</span></div>
            <div className="flex justify-between items-center text-xs"><span className="text-gray-400 flex items-center gap-1"><MemoryStick className="w-3 h-3"/> RAM</span><span className={parseFloat(sys.ram) > 80 ? 'text-red-400' : 'text-green-400'}>{sys.ram}%</span></div>
            <div className="flex justify-between items-center text-xs"><span className="text-gray-400 flex items-center gap-1"><HardDrive className="w-3 h-3"/> Disk</span><span className="text-gray-300">{sys.storage}</span></div>
            <div className="flex justify-between items-center text-xs pt-2 border-t border-[#232838]"><span className="text-gray-400 flex items-center gap-1"><Clock className="w-3 h-3"/> Uptime</span><span className="text-gray-300">{up(sys.uptime)}</span></div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-[#0c0f16] border border-[#232838] rounded-xl p-5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2"><List className="text-yellow-500 w-4 h-4" /> Recent Tasks</h3>
            <button onClick={() => navigate('/tasks')} className="text-xs text-yellow-500 hover:text-yellow-400 flex items-center gap-1">View All <ArrowRight className="w-3 h-3" /></button>
          </div>
          <table className="w-full text-left text-xs">
            <thead><tr className="text-gray-500 border-b border-[#232838]"><th className="pb-2 font-medium">Title</th><th className="pb-2 font-medium">Status</th><th className="pb-2 font-medium">Priority</th><th className="pb-2 font-medium text-right">Due</th></tr></thead>
            <tbody className="text-gray-300">
              {recentTasks.length > 0 ? recentTasks.map(t => (
                <tr key={t.id} className="border-b border-[#232838]/50 hover:bg-[#191d2a] transition">
                  <td className="py-2.5 flex items-center gap-2"><CheckSquare className="w-3 h-3 text-gray-500" /> {t.title}</td>
                  <td className="py-2.5"><span className={`px-2 py-0.5 rounded text-[10px] ${t.status === 'Done' ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}`}>{t.status || 'Pending'}</span></td>
                  <td className="py-2.5"><span className={`px-2 py-0.5 rounded text-[10px] ${t.priority === 'High' ? 'bg-red-500/20 text-red-400' : t.priority === 'Medium' ? 'bg-blue-500/20 text-blue-400' : 'bg-green-500/20 text-green-400'}`}>{t.priority}</span></td>
                  <td className="py-2.5 text-right text-gray-500">{t.dueDate || '-'}</td>
                </tr>
              )) : <tr><td colSpan="4" className="text-center py-4 text-gray-500">No tasks yet.</td></tr>}
            </tbody>
          </table>
        </div>

        <div className="bg-[#0c0f16] border border-[#232838] rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2"><Zap className="text-yellow-500 w-4 h-4" /> Quick Actions</h3>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={backup} className="flex flex-col items-center gap-1 bg-[#f5c518] hover:bg-[#d4a017] text-black p-3 rounded-lg text-xs font-medium"><DownloadCloud className="w-5 h-5" /> Backup</button>
            <button onClick={() => navigate('/materials')} className="flex flex-col items-center gap-1 bg-purple-600 hover:bg-purple-700 text-white p-3 rounded-lg text-xs"><Folder className="w-5 h-5" /> Materials</button>
            <button onClick={() => navigate('/work-tasks')} className="flex flex-col items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white p-3 rounded-lg text-xs"><Briefcase className="w-5 h-5" /> Work</button>
            <button onClick={() => navigate('/learning')} className="flex flex-col items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-lg text-xs"><BookOpen className="w-5 h-5" /> Learning</button>
          </div>
        </div>
      </div>
    </div>
  );
}
