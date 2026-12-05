import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Home, Calendar, Edit3, BookOpen, CheckSquare, Briefcase, Wallet, BarChart3, GraduationCap, FolderOpen, Archive, LogOut, Terminal, RefreshCw } from 'lucide-react';
import BatLogo from './BatLogo';

export default function Layout({ setAuth }) {
  const navigate = useNavigate();
  const handleLogout = async () => {
    try { await fetch('/api/logout', { method: 'POST', credentials: 'include' }); } catch (e) {}
    setAuth(false); navigate('/login');
  };
  const hardRefresh = async () => {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map(r => r.unregister()));
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
    }
    window.location.reload();
  };
  const nav = [
    { path: '/', icon: Home, label: 'Dashboard', exact: true },
    { path: '/calendar', icon: Calendar, label: 'Calendar' },
    { path: '/notes', icon: Edit3, label: 'Notes' },
    { path: '/journal', icon: BookOpen, label: 'Journal' },
    { path: '/tasks', icon: CheckSquare, label: 'Personal Tasks' },
    { path: '/work-tasks', icon: Briefcase, label: 'Work Tasks' },
    { path: '/money', icon: Wallet, label: 'Money' },
    { path: '/analytics', icon: BarChart3, label: 'Analytics' },
    { path: '/learning', icon: GraduationCap, label: 'Learning' },
    { path: '/materials', icon: FolderOpen, label: 'Materials' },
    { path: '/backups', icon: Archive, label: 'Backups' }
  ];
  return (
    <div className="flex h-screen overflow-hidden bg-[#07080c]">
      <aside className="w-64 bg-[#0c0f16] border-r border-[#232838] flex flex-col h-full flex-shrink-0">
        <div className="p-5 flex items-center gap-3 border-b border-[#232838]">
          <div className="bg-[#f5c518] p-1.5 rounded-lg shadow-lg shadow-yellow-500/20"><BatLogo className="w-7 h-5" color="#07080c" /></div>
          <div>
            <h1 className="text-lg font-extrabold text-white tracking-widest">BATCAVE</h1>
            <p className="text-[10px] text-yellow-500 font-medium tracking-widest">WORKSPACE</p>
          </div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {nav.map(it => (
            <NavLink key={it.path} to={it.path} end={it.exact} className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-lg transition text-sm ${isActive ? 'bg-gradient-to-r from-[#f5c518] to-[#d4a017] text-black font-semibold shadow-lg shadow-yellow-500/20' : 'text-gray-400 hover:bg-[#191d2a] hover:text-white'}`}>
              <it.icon className="w-4 h-4 flex-shrink-0" /> {it.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-3 border-t border-[#232838] flex items-center gap-3">
          <BatLogo className="w-8 h-4" color="#f5c518" />
          <div><p className="text-xs font-semibold text-white">Private Workspace</p><p className="text-[10px] text-gray-500">Ubuntu Server</p></div>
        </div>
      </aside>
      <main className="flex-1 flex flex-col h-full overflow-hidden">
        <header className="h-16 bg-[#0c0f16] border-b border-[#232838] flex items-center justify-between px-6 flex-shrink-0">
          <div className="flex items-center gap-3">
            <BatLogo className="w-8 h-4" color="#f5c518" />
            <div><h2 className="text-lg font-bold text-white">BATCAVE</h2><p className="text-xs text-gray-500">Guardian of your data</p></div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2"><span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span><span className="text-xs text-gray-400">Online</span></div>
            <button onClick={hardRefresh} title="Clear cache & refresh" className="flex items-center gap-2 bg-[#191d2a] hover:bg-[#232838] text-gray-300 px-3 py-2 rounded-lg border border-[#232838] text-xs">
              <RefreshCw className="w-3 h-3" /> Refresh
            </button>
            <button onClick={handleLogout} className="flex items-center gap-2 bg-[#191d2a] hover:bg-[#232838] text-white px-3 py-2 rounded-lg border border-[#232838] text-xs">
              <LogOut className="w-3 h-3" /> Logout
            </button>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-6"><Outlet /></div>
      </main>
    </div>
  );
}
