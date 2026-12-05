import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, User } from 'lucide-react';
import BatLogo from '../components/BatLogo';

export default function Login({ setAuth }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const submit = async (e) => {
    e.preventDefault();
    try {
      const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ username, password }) });
      if (r.ok) { setAuth(true); navigate('/'); } else setError('Invalid credentials');
    } catch { setError('Connection error'); }
  };
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#07080c] relative overflow-hidden">
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none flex items-center justify-center"><BatLogo className="w-[800px] h-[400px]" /></div>
      <div className="relative bg-[#0c0f16] border border-[#232838] p-8 rounded-2xl shadow-2xl shadow-yellow-500/5 w-96">
        <div className="flex flex-col items-center mb-8">
          <div className="bg-[#f5c518] p-4 rounded-2xl mb-4 shadow-lg shadow-yellow-500/30"><BatLogo className="w-14 h-7" color="#07080c" /></div>
          <h2 className="text-2xl font-extrabold text-white tracking-widest">BATCAVE</h2>
          <p className="text-xs text-yellow-500 tracking-widest mt-1">WORKSPACE</p>
        </div>
        {error && <div className="bg-red-500/20 text-red-400 p-3 rounded-lg mb-4 text-sm text-center border border-red-500/30">{error}</div>}
        <form onSubmit={submit} className="space-y-4">
          <div><label className="text-xs text-gray-400 mb-1 block">Username</label><div className="relative"><User className="absolute left-3 top-3 w-5 h-5 text-gray-500" /><input type="text" value={username} onChange={e => setUsername(e.target.value)} className="w-full bg-[#07080c] border border-[#232838] text-white pl-10 pr-4 py-2.5 rounded-lg focus:outline-none focus:border-[#f5c518]" required /></div></div>
          <div><label className="text-xs text-gray-400 mb-1 block">Password</label><div className="relative"><Lock className="absolute left-3 top-3 w-5 h-5 text-gray-500" /><input type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full bg-[#07080c] border border-[#232838] text-white pl-10 pr-4 py-2.5 rounded-lg focus:outline-none focus:border-[#f5c518]" required /></div></div>
          <button type="submit" className="w-full bg-[#f5c518] hover:bg-[#d4a017] text-black font-bold py-2.5 rounded-lg mt-4 transition">ENTER THE CAVE</button>
        </form>
      </div>
    </div>
  );
}
