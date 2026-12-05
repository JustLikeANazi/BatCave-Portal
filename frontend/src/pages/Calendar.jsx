import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalIcon, CheckSquare, Briefcase, Wallet, BookOpen, X, ArrowRight, Plus } from 'lucide-react';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const pad = (n) => String(n).padStart(2, '0');

export default function Calendar() {
  const [cursor, setCursor] = useState(new Date());
  const [tasks, setTasks] = useState([]);
  const [workTasks, setWorkTasks] = useState([]);
  const [txs, setTxs] = useState([]);
  const [journal, setJournal] = useState([]);
  const [selDay, setSelDay] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [a, b, c, d] = await Promise.all([
        fetch('/api/workspace/tasks', { credentials: 'include' }),
        fetch('/api/workspace/work-tasks', { credentials: 'include' }),
        fetch('/api/workspace/transactions', { credentials: 'include' }),
        fetch('/api/workspace/journal', { credentials: 'include' })
      ]);
      if (a.ok) { const x = await a.json(); if (Array.isArray(x)) setTasks(x); }
      if (b.ok) { const x = await b.json(); if (Array.isArray(x)) setWorkTasks(x); }
      if (c.ok) { const x = await c.json(); if (Array.isArray(x)) setTxs(x); }
      if (d.ok) { const x = await d.json(); if (Array.isArray(x)) setJournal(x); }
    } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const y = cursor.getFullYear();
  const m = cursor.getMonth();
  const firstDay = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const dateStr = (d) => `${y}-${pad(m + 1)}-${pad(d)}`;
  const eventsFor = (ds) => {
    const tk = tasks.filter(t => t.dueDate === ds);
    const wt = workTasks.filter(t => t.dueDate === ds);
    const tx = txs.filter(t => t.date === ds);
    const jn = journal.find(j => j.date === ds);
    return { tasks: tk, work: wt, txs: tx, journal: jn };
  };
  const txTotal = (ds) => {
    const list = txs.filter(t => t.date === ds);
    let inc = 0, exp = 0;
    list.forEach(t => { const a = Number(t.amount) || 0; if (t.type === 'income') inc += a; else exp += a; });
    return { inc, exp };
  };

  const todayStr = `${new Date().getFullYear()}-${pad(new Date().getMonth() + 1)}-${pad(new Date().getDate())}`;

  const prev = () => setCursor(new Date(y, m - 1, 1));
  const next = () => setCursor(new Date(y, m + 1, 1));
  const goToday = () => setCursor(new Date());

  const selEvents = selDay ? eventsFor(selDay) : null;

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2"><CalIcon className="w-6 h-6 text-yellow-500" /> Calendar</h1>
          <p className="text-sm text-gray-400">All your events in one view</p>
        </div>
        <button onClick={goToday} className="bg-[#f5c518] hover:bg-[#d4a017] text-black font-semibold px-4 py-2 rounded-lg text-sm">Today</button>
      </div>

      <div className="bg-[#0c0f16] border border-[#232838] rounded-xl overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-[#232838]">
          <button onClick={prev} className="text-gray-400 hover:text-white p-2 rounded hover:bg-[#191d2a]"><ChevronLeft className="w-5 h-5" /></button>
          <h2 className="text-lg font-bold text-white">{MONTHS[m]} {y}</h2>
          <button onClick={next} className="text-gray-400 hover:text-white p-2 rounded hover:bg-[#191d2a]"><ChevronRight className="w-5 h-5" /></button>
        </div>
        <div className="grid grid-cols-7 border-b border-[#232838]">
          {DOW.map(d => <div key={d} className="p-2 text-center text-xs font-semibold text-gray-500 uppercase">{d}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((d, i) => {
            if (d === null) return <div key={i} className="min-h-[100px] border-b border-r border-[#232838]/50"></div>;
            const ds = dateStr(d);
            const ev = eventsFor(ds);
            const total = txTotal(ds);
            const isToday = ds === todayStr;
            const hasItems = ev.tasks.length || ev.work.length || ev.txs.length || ev.journal;
            return (
              <div key={i} onClick={() => setSelDay(ds)} className={`min-h-[100px] border-b border-r border-[#232838]/50 p-1.5 cursor-pointer hover:bg-[#191d2a] transition ${isToday ? 'bg-yellow-500/5 ring-1 ring-inset ring-yellow-500/30' : ''}`}>
                <div className={`text-xs font-semibold mb-1 ${isToday ? 'text-yellow-400' : 'text-gray-400'}`}>{d}</div>
                <div className="space-y-0.5">
                  {ev.tasks.slice(0, 2).map(t => <div key={t.id} className="text-[10px] text-yellow-300 truncate flex items-center gap-0.5"><CheckSquare className="w-2 h-2 flex-shrink-0" /> {t.title}</div>)}
                  {ev.work.slice(0, 2).map(t => <div key={t.id} className="text-[10px] text-purple-300 truncate flex items-center gap-0.5"><Briefcase className="w-2 h-2 flex-shrink-0" /> {t.title}</div>)}
                  {(ev.txs.length > 0 || total.inc > 0 || total.exp > 0) && (
                    <div className="text-[10px] text-emerald-400 flex items-center gap-0.5"><Wallet className="w-2 h-2 flex-shrink-0" /> {total.exp > 0 ? `-${total.exp.toLocaleString()}` : `+${total.inc.toLocaleString()}`}</div>
                  )}
                  {ev.journal && <div className="text-[10px] text-cyan-400 flex items-center gap-0.5"><BookOpen className="w-2 h-2 flex-shrink-0" /> Journal</div>}
                  {hasItems && (ev.tasks.length + ev.work.length + ev.txs.length) > 4 && <div className="text-[9px] text-gray-500">+more</div>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selDay && selEvents && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setSelDay(null)}>
          <div className="bg-[#0c0f16] border border-[#232838] rounded-2xl p-5 w-full max-w-md max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-3"><h3 className="text-lg font-bold text-white">{selDay}</h3><button onClick={() => setSelDay(null)}><X className="w-5 h-5 text-gray-400" /></button></div>

            {selEvents.tasks.length > 0 && (
              <div className="mb-3">
                <h4 className="text-xs font-semibold text-gray-400 uppercase mb-1 flex items-center gap-1"><CheckSquare className="w-3 h-3" /> Tasks ({selEvents.tasks.length})</h4>
                <div className="space-y-1">{selEvents.tasks.map(t => <div key={t.id} className="bg-[#191d2a] p-2 rounded text-xs text-white flex justify-between"><span>{t.title}</span><span className={`text-[10px] ${t.status === 'Done' ? 'text-green-400' : 'text-yellow-400'}`}>{t.status}</span></div>)}</div>
              </div>
            )}
            {selEvents.work.length > 0 && (
              <div className="mb-3">
                <h4 className="text-xs font-semibold text-gray-400 uppercase mb-1 flex items-center gap-1"><Briefcase className="w-3 h-3" /> Work Tasks ({selEvents.work.length})</h4>
                <div className="space-y-1">{selEvents.work.map(t => <div key={t.id} className="bg-[#191d2a] p-2 rounded text-xs text-white flex justify-between"><span>{t.title}</span><span className="text-[10px] text-purple-400">{t.status}</span></div>)}</div>
              </div>
            )}
            {selEvents.txs.length > 0 && (
              <div className="mb-3">
                <h4 className="text-xs font-semibold text-gray-400 uppercase mb-1 flex items-center gap-1"><Wallet className="w-3 h-3" /> Transactions ({selEvents.txs.length})</h4>
                <div className="space-y-1">{selEvents.txs.map(t => <div key={t.id} className="bg-[#191d2a] p-2 rounded text-xs text-white flex justify-between"><span>{t.category} {t.description && <span className="text-gray-500">· {t.description}</span>}</span><span className={t.type === 'income' ? 'text-green-400' : 'text-red-400'}>{t.type === 'income' ? '+' : '-'}{Number(t.amount).toLocaleString()}</span></div>)}</div>
              </div>
            )}
            {selEvents.journal && (
              <div className="mb-3">
                <h4 className="text-xs font-semibold text-gray-400 uppercase mb-1 flex items-center gap-1"><BookOpen className="w-3 h-3" /> Journal</h4>
                <div className="bg-[#191d2a] p-2 rounded text-xs text-white">{selEvents.journal.mood} {selEvents.journal.title || 'Entry'}</div>
              </div>
            )}
            {!selEvents.tasks.length && !selEvents.work.length && !selEvents.txs.length && !selEvents.journal && <p className="text-gray-500 text-sm text-center py-6">Nothing on this day.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
