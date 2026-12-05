import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Notes from './pages/Notes';
import Tasks from './pages/Tasks';
import Money from './pages/Money';
import Learning from './pages/Learning';
import WorkTasks from './pages/WorkTasks';
import Materials from './pages/Materials';
import Backups from './pages/Backups';
import Calendar from './pages/Calendar';
import Analytics from './pages/Analytics';
import Journal from './pages/Journal';

export default function App() {
  const [isAuth, setIsAuth] = useState(false);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    fetch('/api/session', { credentials: 'include' }).then(r => { if (r.ok) setIsAuth(true); }).catch(() => {}).finally(() => setLoading(false));
  }, []);
  if (loading) return <div className="h-screen flex items-center justify-center bg-[#07080c] text-white">Loading BatCave...</div>;
  return (
    <Routes>
      <Route path="/login" element={!isAuth ? <Login setAuth={setIsAuth} /> : <Navigate to="/" />} />
      <Route path="/" element={isAuth ? <Layout setAuth={setIsAuth} /> : <Navigate to="/login" />}>
        <Route index element={<Dashboard />} />
        <Route path="calendar" element={<Calendar />} />
        <Route path="notes" element={<Notes />} />
        <Route path="journal" element={<Journal />} />
        <Route path="tasks" element={<Tasks />} />
        <Route path="work-tasks" element={<WorkTasks />} />
        <Route path="money" element={<Money />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="learning" element={<Learning />} />
        <Route path="materials" element={<Materials />} />
        <Route path="backups" element={<Backups />} />
      </Route>
    </Routes>
  );
}
