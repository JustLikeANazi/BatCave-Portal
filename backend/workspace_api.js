const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const os = require('os');
const { randomUUID } = require('crypto');
const { execSync } = require('child_process');

let multer;
try { multer = require('multer'); } catch (e) {}

const dataDir = path.join(__dirname, '../data/database');
const uploadsDir = path.join(__dirname, '../data/uploads/materials');
[dataDir, uploadsDir].forEach(d => { if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true }); });

const files = {
    notes: path.join(dataDir, 'notes.json'),
    tasks: path.join(dataDir, 'tasks.json'),
    transactions: path.join(dataDir, 'transactions.json'),
    learning: path.join(dataDir, 'learning.json'),
    workTasks: path.join(dataDir, 'work-tasks.json'),
    materials: path.join(dataDir, 'materials.json'),
    journal: path.join(dataDir, 'journal.json'),
    materialCategories: path.join(dataDir, 'material-categories.json')
};

function ensureFile(f, def = []) {
    try {
        if (!fs.existsSync(f)) { fs.writeFileSync(f, JSON.stringify(def, null, 2)); return; }
        const c = fs.readFileSync(f, 'utf8');
        if (!c.trim()) { fs.writeFileSync(f, JSON.stringify(def, null, 2)); return; }
        const p = JSON.parse(c);
        if (!Array.isArray(p)) throw new Error('Root not array');
    } catch (e) {
        console.error(`[repair] ${f}: ${e.message}`);
        try { fs.copyFileSync(f, `${f}.corrupt.${Date.now()}`); } catch {}
        fs.writeFileSync(f, JSON.stringify(def, null, 2));
    }
}
Object.values(files).forEach(f => ensureFile(f));

function readJson(f, fb = []) {
    try { const c = fs.readFileSync(f, 'utf8'); if (!c.trim()) return fb; return JSON.parse(c); }
    catch (e) { console.error(`[read] ${f}: ${e.message}`); return fb; }
}
function writeJson(f, d) {
    const tmp = `${f}.tmp.${Date.now()}.${Math.random().toString(36).slice(2)}`;
    fs.writeFileSync(tmp, JSON.stringify(d, null, 2));
    fs.renameSync(tmp, f);
}
function handle(fn) {
    return (req, res) => {
        try { fn(req, res); }
        catch (e) { console.error(`[api] ${req.method} ${req.originalUrl}:`, e.message); res.status(500).json({ error: e.message }); }
    };
}
function addInterval(dateStr, type) {
    try {
        const d = dateStr ? new Date(dateStr) : new Date();
        if (isNaN(d)) return new Date().toISOString().slice(0, 10);
        if (type === 'daily') d.setDate(d.getDate() + 1);
        else if (type === 'weekly') d.setDate(d.getDate() + 7);
        else if (type === 'monthly') {
            const day = d.getDate();
            d.setDate(1);
            d.setMonth(d.getMonth() + 1);
            const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
            d.setDate(Math.min(day, last));
        } else if (type === 'yearly') d.setFullYear(d.getFullYear() + 1);
        return d.toISOString().slice(0, 10);
    } catch { return new Date().toISOString().slice(0, 10); }
}

router.get('/health', (req, res) => res.json({ ok: true, version: '9.5', time: new Date().toISOString() }));

// NOTES
router.get('/notes', handle((req, res) => res.json(readJson(files.notes))));
router.post('/notes', handle((req, res) => {
    const { title, content, color } = req.body || {};
    const list = readJson(files.notes);
    const now = new Date().toISOString();
    const n = { id: randomUUID(), title: title || '', content: content || '', color: color || 'bg-[#1e293b]', createdAt: now, updatedAt: now };
    list.unshift(n); writeJson(files.notes, list); res.json(n);
}));
router.put('/notes/:id', handle((req, res) => {
    const list = readJson(files.notes);
    const i = list.findIndex(n => n.id === req.params.id);
    if (i === -1) return res.status(404).json({ error: 'Not found' });
    ['title', 'content', 'color'].forEach(k => { if (req.body[k] !== undefined) list[i][k] = req.body[k]; });
    list[i].updatedAt = new Date().toISOString();
    writeJson(files.notes, list); res.json(list[i]);
}));
router.delete('/notes/:id', handle((req, res) => {
    writeJson(files.notes, readJson(files.notes).filter(n => n.id !== req.params.id)); res.json({ success: true });
}));

// TASKS (with recurring)
router.get('/tasks', handle((req, res) => res.json(readJson(files.tasks))));
router.post('/tasks', handle((req, res) => {
    const { title, priority, dueDate, recurring, recurringType } = req.body || {};
    const list = readJson(files.tasks);
    const now = new Date().toISOString();
    const t = {
        id: randomUUID(), title: title || '', priority: priority || 'Medium',
        dueDate: dueDate || '', status: 'Pending', remark: '',
        recurring: !!recurring, recurringType: recurringType || 'daily',
        createdAt: now, updatedAt: now, completedAt: null
    };
    list.unshift(t); writeJson(files.tasks, list); res.json(t);
}));
router.put('/tasks/:id', handle((req, res) => {
    const list = readJson(files.tasks);
    const i = list.findIndex(t => t.id === req.params.id);
    if (i === -1) return res.status(404).json({ error: 'Not found' });
    const task = list[i];
    const wasDone = task.status === 'Done';
    ['title', 'priority', 'dueDate', 'status', 'remark', 'recurring', 'recurringType'].forEach(k => {
        if (req.body[k] !== undefined) task[k] = req.body[k];
    });
    if (!wasDone && task.status === 'Done') task.completedAt = new Date().toISOString();
    else if (wasDone && task.status !== 'Done') task.completedAt = null;
    task.updatedAt = new Date().toISOString();
    list[i] = task;

    if (!wasDone && task.status === 'Done' && task.recurring) {
        const nextDate = addInterval(task.dueDate || task.completedAt.slice(0, 10), task.recurringType || 'daily');
        const spawn = {
            id: randomUUID(), title: task.title, priority: task.priority,
            dueDate: nextDate, status: 'Pending', remark: '',
            recurring: task.recurring, recurringType: task.recurringType,
            parentId: task.id,
            createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), completedAt: null
        };
        list.unshift(spawn);
    }
    writeJson(files.tasks, list); res.json(task);
}));
router.delete('/tasks/:id', handle((req, res) => {
    writeJson(files.tasks, readJson(files.tasks).filter(t => t.id !== req.params.id)); res.json({ success: true });
}));

// WORK TASKS
const WS = ['Todo', 'In Progress', 'Blocked', 'Done'];
router.get('/work-tasks', handle((req, res) => res.json(readJson(files.workTasks))));
router.post('/work-tasks', handle((req, res) => {
    const { title, description, category, priority, assignee, dueDate, tags, status } = req.body || {};
    if (!title) return res.status(400).json({ error: 'Title required' });
    const list = readJson(files.workTasks);
    const now = new Date().toISOString();
    const t = {
        id: randomUUID(), title, description: description || '',
        category: category || 'General', priority: priority || 'Medium',
        status: WS.includes(status) ? status : 'Todo',
        assignee: assignee || '', dueDate: dueDate || '',
        tags: Array.isArray(tags) ? tags : [],
        subtasks: [], comments: [], createdAt: now, updatedAt: now
    };
    list.unshift(t); writeJson(files.workTasks, list); res.json(t);
}));
router.put('/work-tasks/:id', handle((req, res) => {
    const list = readJson(files.workTasks);
    const i = list.findIndex(t => t.id === req.params.id);
    if (i === -1) return res.status(404).json({ error: 'Not found' });
    ['title', 'description', 'category', 'priority', 'assignee', 'dueDate', 'status'].forEach(k => {
        if (req.body[k] !== undefined) list[i][k] = req.body[k];
    });
    if (req.body.tags !== undefined) list[i].tags = Array.isArray(req.body.tags) ? req.body.tags : [];
    list[i].updatedAt = new Date().toISOString();
    writeJson(files.workTasks, list); res.json(list[i]);
}));
router.delete('/work-tasks/:id', handle((req, res) => {
    writeJson(files.workTasks, readJson(files.workTasks).filter(t => t.id !== req.params.id)); res.json({ success: true });
}));
router.post('/work-tasks/:id/subtasks', handle((req, res) => {
    const list = readJson(files.workTasks);
    const i = list.findIndex(t => t.id === req.params.id);
    if (i === -1) return res.status(404).json({ error: 'Not found' });
    const st = { id: randomUUID(), title: req.body.title || '', done: false, createdAt: new Date().toISOString() };
    list[i].subtasks = list[i].subtasks || []; list[i].subtasks.push(st);
    list[i].updatedAt = new Date().toISOString();
    writeJson(files.workTasks, list); res.json(st);
}));
router.put('/work-tasks/:id/subtasks/:sid', handle((req, res) => {
    const list = readJson(files.workTasks);
    const i = list.findIndex(t => t.id === req.params.id);
    if (i === -1) return res.status(404).json({ error: 'Not found' });
    const j = (list[i].subtasks || []).findIndex(s => s.id === req.params.sid);
    if (j === -1) return res.status(404).json({ error: 'Not found' });
    if (req.body.done !== undefined) list[i].subtasks[j].done = !!req.body.done;
    if (req.body.title !== undefined) list[i].subtasks[j].title = req.body.title;
    list[i].updatedAt = new Date().toISOString();
    writeJson(files.workTasks, list); res.json(list[i].subtasks[j]);
}));
router.delete('/work-tasks/:id/subtasks/:sid', handle((req, res) => {
    const list = readJson(files.workTasks);
    const i = list.findIndex(t => t.id === req.params.id);
    if (i === -1) return res.status(404).json({ error: 'Not found' });
    list[i].subtasks = (list[i].subtasks || []).filter(s => s.id !== req.params.sid);
    list[i].updatedAt = new Date().toISOString();
    writeJson(files.workTasks, list); res.json({ success: true });
}));
router.post('/work-tasks/:id/comments', handle((req, res) => {
    const list = readJson(files.workTasks);
    const i = list.findIndex(t => t.id === req.params.id);
    if (i === -1) return res.status(404).json({ error: 'Not found' });
    const c = { id: randomUUID(), text: req.body.text || '', createdAt: new Date().toISOString() };
    list[i].comments = list[i].comments || []; list[i].comments.unshift(c);
    list[i].updatedAt = new Date().toISOString();
    writeJson(files.workTasks, list); res.json(c);
}));
router.delete('/work-tasks/:id/comments/:cid', handle((req, res) => {
    const list = readJson(files.workTasks);
    const i = list.findIndex(t => t.id === req.params.id);
    if (i === -1) return res.status(404).json({ error: 'Not found' });
    list[i].comments = (list[i].comments || []).filter(c => c.id !== req.params.cid);
    list[i].updatedAt = new Date().toISOString();
    writeJson(files.workTasks, list); res.json({ success: true });
}));

// MONEY
router.get('/transactions', handle((req, res) => res.json(readJson(files.transactions))));
router.post('/transactions', handle((req, res) => {
    const { type, category, amount, description, date } = req.body || {};
    if (!['income', 'expense'].includes(type)) return res.status(400).json({ error: 'Invalid type' });
    const amt = parseFloat(amount);
    if (!Number.isFinite(amt) || amt <= 0) return res.status(400).json({ error: 'Invalid amount' });
    const list = readJson(files.transactions);
    const now = new Date().toISOString();
    const t = { id: randomUUID(), type, category: category || 'Other', amount: amt, description: description || '', date: date || now.slice(0, 10), createdAt: now, updatedAt: now };
    list.unshift(t); writeJson(files.transactions, list); res.json(t);
}));
router.put('/transactions/:id', handle((req, res) => {
    const list = readJson(files.transactions);
    const i = list.findIndex(t => t.id === req.params.id);
    if (i === -1) return res.status(404).json({ error: 'Not found' });
    if (req.body.type !== undefined) {
        if (!['income', 'expense'].includes(req.body.type)) return res.status(400).json({ error: 'Invalid type' });
        list[i].type = req.body.type;
    }
    if (req.body.amount !== undefined) {
        const a = parseFloat(req.body.amount);
        if (!Number.isFinite(a) || a <= 0) return res.status(400).json({ error: 'Invalid amount' });
        list[i].amount = a;
    }
    ['category', 'description', 'date'].forEach(k => { if (req.body[k] !== undefined) list[i][k] = req.body[k]; });
    list[i].updatedAt = new Date().toISOString();
    writeJson(files.transactions, list); res.json(list[i]);
}));
router.delete('/transactions/:id', handle((req, res) => {
    writeJson(files.transactions, readJson(files.transactions).filter(t => t.id !== req.params.id)); res.json({ success: true });
}));
router.get('/money-stats', handle((req, res) => {
    const list = readJson(files.transactions);
    const mk = req.query.month || new Date().toISOString().slice(0, 7);
    let ti = 0, te = 0, mi = 0, me = 0;
    list.forEach(t => {
        const a = Number(t.amount) || 0;
        const isM = (t.date || '').startsWith(mk);
        if (t.type === 'income') { ti += a; if (isM) mi += a; }
        else { te += a; if (isM) me += a; }
    });
    const months = [...new Set(list.map(t => (t.date || '').slice(0, 7)).filter(Boolean))].sort().reverse();
    res.json({ balance: ti - te, totalIncome: ti, totalExpense: te, monthIncome: mi, monthExpense: me, monthBalance: mi - me, savings: mi - me, monthKey: mk, availableMonths: months, transactionCount: list.length });
}));

// LEARNING
function recomputeTrack(t) {
    const labs = t.labs || [], books = t.books || [];
    const total = labs.length + books.length;
    let done = 0;
    labs.forEach(l => { if (l.status === 'Done') done++; });
    books.forEach(b => { if (b.status === 'Finished') done++; });
    t.progress = total > 0 ? Math.round((done / total) * 100) : 0;
    if (total === 0) t.status = t.status || 'Not Started';
    else if (t.progress === 100) t.status = 'Completed';
    else if (done > 0 || labs.some(l => l.status === 'In Progress') || books.some(b => b.status === 'Reading')) t.status = 'In Progress';
    else t.status = 'Not Started';
    return t;
}
router.get('/learning', handle((req, res) => res.json(readJson(files.learning).map(recomputeTrack))));
router.post('/learning', handle((req, res) => {
    const { title, description, category, color, startDate, targetDate, notes } = req.body || {};
    if (!title) return res.status(400).json({ error: 'Title required' });
    const tracks = readJson(files.learning);
    const now = new Date().toISOString();
    const tr = { id: randomUUID(), title, description: description || '', category: category || 'General', color: color || 'blue', status: 'Not Started', progress: 0, startDate: startDate || now.slice(0, 10), targetDate: targetDate || '', notes: notes || '', labs: [], books: [], createdAt: now, updatedAt: now };
    tracks.unshift(tr); writeJson(files.learning, tracks); res.json(tr);
}));
router.put('/learning/:id', handle((req, res) => {
    const tracks = readJson(files.learning);
    const i = tracks.findIndex(t => t.id === req.params.id);
    if (i === -1) return res.status(404).json({ error: 'Not found' });
    ['title', 'description', 'category', 'color', 'startDate', 'targetDate', 'notes'].forEach(k => {
        if (req.body[k] !== undefined) tracks[i][k] = req.body[k];
    });
    tracks[i].updatedAt = new Date().toISOString();
    recomputeTrack(tracks[i]);
    writeJson(files.learning, tracks); res.json(tracks[i]);
}));
router.delete('/learning/:id', handle((req, res) => {
    writeJson(files.learning, readJson(files.learning).filter(t => t.id !== req.params.id)); res.json({ success: true });
}));
router.post('/learning/:id/labs', handle((req, res) => {
    const tracks = readJson(files.learning);
    const i = tracks.findIndex(t => t.id === req.params.id);
    if (i === -1) return res.status(404).json({ error: 'Not found' });
    const lab = { id: randomUUID(), title: req.body.title || '', difficulty: req.body.difficulty || 'Medium', status: 'Pending', notes: req.body.notes || '', completedAt: null, createdAt: new Date().toISOString() };
    tracks[i].labs = tracks[i].labs || []; tracks[i].labs.push(lab);
    tracks[i].updatedAt = new Date().toISOString();
    recomputeTrack(tracks[i]);
    writeJson(files.learning, tracks); res.json(lab);
}));
router.put('/learning/:id/labs/:lid', handle((req, res) => {
    const tracks = readJson(files.learning);
    const i = tracks.findIndex(t => t.id === req.params.id);
    if (i === -1) return res.status(404).json({ error: 'Not found' });
    const j = (tracks[i].labs || []).findIndex(l => l.id === req.params.lid);
    if (j === -1) return res.status(404).json({ error: 'Not found' });
    ['title', 'difficulty', 'status', 'notes'].forEach(k => {
        if (req.body[k] !== undefined) tracks[i].labs[j][k] = req.body[k];
    });
    if (tracks[i].labs[j].status === 'Done' && !tracks[i].labs[j].completedAt) tracks[i].labs[j].completedAt = new Date().toISOString();
    if (tracks[i].labs[j].status !== 'Done') tracks[i].labs[j].completedAt = null;
    tracks[i].updatedAt = new Date().toISOString();
    recomputeTrack(tracks[i]);
    writeJson(files.learning, tracks); res.json(tracks[i].labs[j]);
}));
router.delete('/learning/:id/labs/:lid', handle((req, res) => {
    const tracks = readJson(files.learning);
    const i = tracks.findIndex(t => t.id === req.params.id);
    if (i === -1) return res.status(404).json({ error: 'Not found' });
    tracks[i].labs = (tracks[i].labs || []).filter(l => l.id !== req.params.lid);
    tracks[i].updatedAt = new Date().toISOString();
    recomputeTrack(tracks[i]);
    writeJson(files.learning, tracks); res.json({ success: true });
}));
router.post('/learning/:id/books', handle((req, res) => {
    const tracks = readJson(files.learning);
    const i = tracks.findIndex(t => t.id === req.params.id);
    if (i === -1) return res.status(404).json({ error: 'Not found' });
    const b = { id: randomUUID(), title: req.body.title || '', author: req.body.author || '', totalPages: parseInt(req.body.totalPages) || 0, currentPage: 0, status: 'Not Started', link: req.body.link || '', notes: req.body.notes || '', createdAt: new Date().toISOString() };
    tracks[i].books = tracks[i].books || []; tracks[i].books.push(b);
    tracks[i].updatedAt = new Date().toISOString();
    recomputeTrack(tracks[i]);
    writeJson(files.learning, tracks); res.json(b);
}));
router.put('/learning/:id/books/:bid', handle((req, res) => {
    const tracks = readJson(files.learning);
    const i = tracks.findIndex(t => t.id === req.params.id);
    if (i === -1) return res.status(404).json({ error: 'Not found' });
    const j = (tracks[i].books || []).findIndex(b => b.id === req.params.bid);
    if (j === -1) return res.status(404).json({ error: 'Not found' });
    const b = tracks[i].books[j];
    ['title', 'author', 'link', 'notes'].forEach(k => { if (req.body[k] !== undefined) b[k] = req.body[k]; });
    if (req.body.totalPages !== undefined) b.totalPages = parseInt(req.body.totalPages) || 0;
    if (req.body.currentPage !== undefined) {
        b.currentPage = Math.max(0, parseInt(req.body.currentPage) || 0);
        if (b.totalPages > 0) b.currentPage = Math.min(b.totalPages, b.currentPage);
    }
    if (req.body.status !== undefined) b.status = req.body.status;
    else if (b.totalPages > 0) {
        if (b.currentPage >= b.totalPages) b.status = 'Finished';
        else if (b.currentPage > 0) b.status = 'Reading';
        else b.status = 'Not Started';
    }
    tracks[i].updatedAt = new Date().toISOString();
    recomputeTrack(tracks[i]);
    writeJson(files.learning, tracks); res.json(b);
}));
router.delete('/learning/:id/books/:bid', handle((req, res) => {
    const tracks = readJson(files.learning);
    const i = tracks.findIndex(t => t.id === req.params.id);
    if (i === -1) return res.status(404).json({ error: 'Not found' });
    tracks[i].books = (tracks[i].books || []).filter(b => b.id !== req.params.bid);
    tracks[i].updatedAt = new Date().toISOString();
    recomputeTrack(tracks[i]);
    writeJson(files.learning, tracks); res.json({ success: true });
}));
router.get('/learning-stats', handle((req, res) => {
    const tracks = readJson(files.learning).map(recomputeTrack);
    const labs = tracks.flatMap(t => t.labs || []);
    const books = tracks.flatMap(t => t.books || []);
    res.json({ totalTracks: tracks.length, activeTracks: tracks.filter(t => t.status === 'In Progress').length, completedTracks: tracks.filter(t => t.status === 'Completed').length, notStartedTracks: tracks.filter(t => t.status === 'Not Started').length, totalLabs: labs.length, doneLabs: labs.filter(l => l.status === 'Done').length, totalBooks: books.length, finishedBooks: books.filter(b => b.status === 'Finished').length, readingBooks: books.filter(b => b.status === 'Reading').length, averageProgress: tracks.length > 0 ? Math.round(tracks.reduce((s, t) => s + t.progress, 0) / tracks.length) : 0 });
}));

// JOURNAL
router.get('/journal', handle((req, res) => res.json(readJson(files.journal))));
router.post('/journal', handle((req, res) => {
    const { date, mood, title, content, tags } = req.body || {};
    if (!date) return res.status(400).json({ error: 'date required' });
    const list = readJson(files.journal);
    const now = new Date().toISOString();
    const existing = list.find(j => j.date === date);
    if (existing) {
        existing.mood = mood !== undefined ? mood : existing.mood;
        existing.title = title !== undefined ? title : existing.title;
        existing.content = content !== undefined ? content : existing.content;
        if (tags !== undefined) existing.tags = Array.isArray(tags) ? tags : [];
        existing.updatedAt = now;
        writeJson(files.journal, list);
        return res.json(existing);
    }
    const entry = { id: randomUUID(), date, mood: mood || '😐', title: title || '', content: content || '', tags: Array.isArray(tags) ? tags : [], createdAt: now, updatedAt: now };
    list.unshift(entry);
    writeJson(files.journal, list);
    res.json(entry);
}));
router.put('/journal/:id', handle((req, res) => {
    const list = readJson(files.journal);
    const i = list.findIndex(j => j.id === req.params.id);
    if (i === -1) return res.status(404).json({ error: 'Not found' });
    ['date', 'mood', 'title', 'content'].forEach(k => { if (req.body[k] !== undefined) list[i][k] = req.body[k]; });
    if (req.body.tags !== undefined) list[i].tags = Array.isArray(req.body.tags) ? req.body.tags : [];
    list[i].updatedAt = new Date().toISOString();
    writeJson(files.journal, list); res.json(list[i]);
}));
router.delete('/journal/:id', handle((req, res) => {
    writeJson(files.journal, readJson(files.journal).filter(j => j.id !== req.params.id)); res.json({ success: true });
}));

// MATERIALS (with categories)
const DEFAULT_CATS = [
    { id: 'general', name: 'General', color: 'gray', order: 0 },
    { id: 'documents', name: 'Documents', color: 'blue', order: 1 },
    { id: 'books', name: 'Books', color: 'yellow', order: 2 },
    { id: 'tutorials', name: 'Tutorials', color: 'purple', order: 3 },
    { id: 'reference', name: 'Reference', color: 'green', order: 4 },
    { id: 'code', name: 'Code', color: 'cyan', order: 5 },
    { id: 'design', name: 'Design', color: 'pink', order: 6 }
];

function ensureCategories() {
    if (!fs.existsSync(files.materialCategories)) {
        fs.writeFileSync(files.materialCategories, JSON.stringify(DEFAULT_CATS, null, 2));
    }
    const existing = readJson(files.materialCategories);
    let changed = false;
    DEFAULT_CATS.forEach(d => {
        if (!existing.find(c => c.id === d.id)) { existing.push(d); changed = true; }
    });
    if (changed) writeJson(files.materialCategories, existing);
}
ensureCategories();

function getCatName(catId) {
    const cats = readJson(files.materialCategories);
    const c = cats.find(x => x.id === catId);
    return c ? c.name : 'General';
}

router.get('/materials/categories', handle((req, res) => {
    const cats = readJson(files.materialCategories);
    const mats = readJson(files.materials);
    const withStats = cats.map(c => {
        const items = mats.filter(m =>
            m.categoryId === c.id ||
            (!m.categoryId && (m.category || '').toLowerCase() === c.name.toLowerCase())
        );
        return { ...c, count: items.length, totalSize: items.reduce((s, m) => s + (Number(m.size) || 0), 0) };
    }).sort((a, b) => (a.order || 0) - (b.order || 0));
    res.json(withStats);
}));

router.post('/materials/categories', handle((req, res) => {
    const { name, color } = req.body || {};
    if (!name || !name.trim()) return res.status(400).json({ error: 'Name required' });
    const cats = readJson(files.materialCategories);
    if (cats.find(c => c.name.toLowerCase() === name.trim().toLowerCase())) {
        return res.status(400).json({ error: 'Category already exists' });
    }
    const cat = {
        id: randomUUID(),
        name: name.trim(),
        color: color || 'gray',
        order: cats.length,
        createdAt: new Date().toISOString()
    };
    cats.push(cat);
    writeJson(files.materialCategories, cats);
    res.json(cat);
}));

router.put('/materials/categories/:id', handle((req, res) => {
    const cats = readJson(files.materialCategories);
    const i = cats.findIndex(c => c.id === req.params.id);
    if (i === -1) return res.status(404).json({ error: 'Not found' });
    if (req.body.name !== undefined) {
        if (!req.body.name.trim()) return res.status(400).json({ error: 'Name required' });
        cats[i].name = req.body.name.trim();
    }
    if (req.body.color !== undefined) cats[i].color = req.body.color;
    writeJson(files.materialCategories, cats);
    res.json(cats[i]);
}));

router.delete('/materials/categories/:id', handle((req, res) => {
    const cats = readJson(files.materialCategories);
    const cat = cats.find(c => c.id === req.params.id);
    if (!cat) return res.status(404).json({ error: 'Not found' });
    if (cat.id === 'general') return res.status(400).json({ error: 'Cannot delete the default General category' });

    const moveTo = req.query.moveTo || 'general';
    const mats = readJson(files.materials);

    if (moveTo === 'delete-all') {
        mats.forEach(m => {
            if (m.categoryId === cat.id || (m.category || '').toLowerCase() === cat.name.toLowerCase()) {
                if (m.type === 'file' && m.fileName) {
                    try { fs.unlinkSync(path.join(uploadsDir, m.fileName)); } catch {}
                }
            }
        });
        writeJson(files.materials, mats.filter(m => !(m.categoryId === cat.id || (m.category || '').toLowerCase() === cat.name.toLowerCase())));
    } else {
        mats.forEach(m => {
            if (m.categoryId === cat.id || (m.category || '').toLowerCase() === cat.name.toLowerCase()) {
                m.categoryId = moveTo;
                m.category = getCatName(moveTo);
            }
        });
        writeJson(files.materials, mats);
    }
    writeJson(files.materialCategories, cats.filter(c => c.id !== cat.id));
    res.json({ success: true });
}));

if (multer) {
    const storage = multer.diskStorage({
        destination: (req, f, cb) => cb(null, uploadsDir),
        filename: (req, f, cb) => cb(null, `${randomUUID()}${path.extname(f.originalname || '')}`)
    });
    const upload = multer({ storage, limits: { fileSize: 100 * 1024 * 1024 } });

    router.post('/materials/upload', upload.single('file'), handle((req, res) => {
        if (!req.file) return res.status(400).json({ error: 'No file' });
        const { title, description, categoryId, category, tags } = req.body || {};
        const catId = categoryId || 'general';
        const catName = category || getCatName(catId);
        const list = readJson(files.materials);
        const now = new Date().toISOString();
        const m = {
            id: randomUUID(), type: 'file',
            title: title || req.file.originalname || 'Untitled',
            description: description || '',
            categoryId: catId, category: catName,
            tags: tags ? String(tags).split(',').map(s => s.trim()).filter(Boolean) : [],
            fileName: req.file.filename, originalName: req.file.originalname,
            mimeType: req.file.mimetype, size: req.file.size,
            createdAt: now, updatedAt: now
        };
        list.unshift(m);
        writeJson(files.materials, list);
        res.json(m);
    }));

    router.post('/materials/upload-bulk', upload.array('files', 100), handle((req, res) => {
        if (!req.files || req.files.length === 0) return res.status(400).json({ error: 'No files' });
        const { categoryId, category, tags } = req.body || {};
        const catId = categoryId || 'general';
        const catName = category || getCatName(catId);
        const list = readJson(files.materials);
        const now = new Date().toISOString();
        const tagArr = tags ? String(tags).split(',').map(s => s.trim()).filter(Boolean) : [];
        const added = req.files.map(f => ({
            id: randomUUID(), type: 'file',
            title: f.originalname || 'Untitled',
            description: '',
            categoryId: catId, category: catName,
            tags: tagArr,
            fileName: f.filename, originalName: f.originalname,
            mimeType: f.mimetype, size: f.size,
            createdAt: now, updatedAt: now
        }));
        list.unshift(...added);
        writeJson(files.materials, list);
        res.json({ success: true, count: added.length, items: added });
    }));
} else {
    router.post('/materials/upload', (req, res) => res.status(501).json({ error: 'Multer not installed' }));
    router.post('/materials/upload-bulk', (req, res) => res.status(501).json({ error: 'Multer not installed' }));
}

router.get('/materials', handle((req, res) => res.json(readJson(files.materials))));

router.post('/materials', handle((req, res) => {
    const { type, title, description, categoryId, category, tags, url, content } = req.body || {};
    if (!title) return res.status(400).json({ error: 'Title required' });
    if (!['link', 'note'].includes(type)) return res.status(400).json({ error: 'Invalid type' });
    const catId = categoryId || 'general';
    const catName = category || getCatName(catId);
    const list = readJson(files.materials);
    const now = new Date().toISOString();
    const m = {
        id: randomUUID(), type, title,
        description: description || '',
        categoryId: catId, category: catName,
        tags: Array.isArray(tags) ? tags : [],
        url: url || '', content: content || '',
        createdAt: now, updatedAt: now
    };
    list.unshift(m);
    writeJson(files.materials, list);
    res.json(m);
}));

router.put('/materials/:id', handle((req, res) => {
    const list = readJson(files.materials);
    const i = list.findIndex(m => m.id === req.params.id);
    if (i === -1) return res.status(404).json({ error: 'Not found' });
    ['title', 'description', 'url', 'content'].forEach(k => {
        if (req.body[k] !== undefined) list[i][k] = req.body[k];
    });
    if (req.body.categoryId !== undefined) {
        list[i].categoryId = req.body.categoryId;
        list[i].category = getCatName(req.body.categoryId);
    } else if (req.body.category !== undefined) {
        list[i].category = req.body.category;
    }
    if (req.body.tags !== undefined) {
        list[i].tags = Array.isArray(req.body.tags) ? req.body.tags : String(req.body.tags).split(',').map(s => s.trim()).filter(Boolean);
    }
    list[i].updatedAt = new Date().toISOString();
    writeJson(files.materials, list);
    res.json(list[i]);
}));

router.delete('/materials/:id', handle((req, res) => {
    const list = readJson(files.materials);
    const m = list.find(x => x.id === req.params.id);
    if (m && m.type === 'file' && m.fileName) {
        const fp = path.join(uploadsDir, m.fileName);
        try { if (fs.existsSync(fp)) fs.unlinkSync(fp); } catch {}
    }
    writeJson(files.materials, list.filter(x => x.id !== req.params.id));
    res.json({ success: true });
}));

router.get('/materials/:id/download', handle((req, res) => {
    const m = readJson(files.materials).find(x => x.id === req.params.id);
    if (!m || m.type !== 'file') return res.status(404).json({ error: 'Not found' });
    const fp = path.join(uploadsDir, m.fileName);
    if (!fs.existsSync(fp)) return res.status(404).json({ error: 'File missing' });
    res.download(fp, m.originalName || m.title);
}));

router.get('/materials/:id/preview', handle((req, res) => {
    const m = readJson(files.materials).find(x => x.id === req.params.id);
    if (!m || m.type !== 'file') return res.status(404).json({ error: 'Not found' });
    const fp = path.join(uploadsDir, m.fileName);
    if (!fs.existsSync(fp)) return res.status(404).json({ error: 'File missing' });
    const mt = m.mimeType || 'application/octet-stream';
    const safe = mt.startsWith('image/') || mt.startsWith('audio/') || mt.startsWith('video/') || mt === 'application/pdf' || mt.startsWith('text/');
    if (!safe) return res.download(fp, m.originalName || m.title);
    res.setHeader('Content-Type', mt);
    res.setHeader('Content-Disposition', 'inline');
    fs.createReadStream(fp).pipe(res);
}));

// ANALYTICS
router.get('/analytics', handle((req, res) => {
    const money = readJson(files.transactions);
    const tasks = readJson(files.tasks);
    const tracks = readJson(files.learning).map(recomputeTrack);
    const now = new Date();

    const monthly = [];
    for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const mTx = money.filter(t => (t.date || '').startsWith(key));
        monthly.push({
            month: key,
            income: mTx.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0),
            expense: mTx.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0)
        });
    }

    const currKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const currExp = money.filter(t => t.type === 'expense' && (t.date || '').startsWith(currKey));
    const catMap = {};
    currExp.forEach(t => { catMap[t.category] = (catMap[t.category] || 0) + Number(t.amount || 0); });
    const categories = Object.entries(catMap).map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total);

    const dailyCompleted = [];
    for (let i = 29; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const dateStr = d.toISOString().slice(0, 10);
        const count = tasks.filter(t => t.completedAt && t.completedAt.slice(0, 10) === dateStr).length;
        dailyCompleted.push({ date: dateStr, count });
    }

    res.json({
        money: { monthly, categories },
        tasks: { dailyCompleted },
        learning: tracks.map(t => ({ id: t.id, title: t.title, progress: t.progress, status: t.status, color: t.color }))
    });
}));

// BACKUPS
function bb() { const d = path.join(__dirname, '../data/backups'); if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true }); return d; }
router.get('/backups', handle((req, res) => {
    const base = bb();
    const entries = [];
    fs.readdirSync(base).forEach(cat => {
        const cd = path.join(base, cat);
        if (!fs.statSync(cd).isDirectory()) return;
        fs.readdirSync(cd).forEach(file => {
            const fp = path.join(cd, file);
            const s = fs.statSync(fp);
            if (s.isFile()) entries.push({ category: cat, file, size: s.size, modified: s.mtime.toISOString() });
        });
    });
    entries.sort((a, b) => new Date(b.modified) - new Date(a.modified));
    res.json({ entries, totalSize: entries.reduce((s, e) => s + e.size, 0), categories: [...new Set(entries.map(e => e.category))], count: entries.length });
}));
router.post('/backups/create', handle((req, res) => {
    const base = bb();
    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    const map = [
        { src: files.notes, folder: 'Note', prefix: 'notes' },
        { src: files.tasks, folder: 'Personal Task', prefix: 'tasks' },
        { src: files.transactions, folder: 'Money', prefix: 'transactions' },
        { src: files.learning, folder: 'Learning', prefix: 'learning' },
        { src: files.workTasks, folder: 'Work Task', prefix: 'work-tasks' },
        { src: files.materials, folder: 'Materials', prefix: 'materials' },
        { src: files.journal, folder: 'Journal', prefix: 'journal' }
    ];
    map.forEach(g => {
        const dir = path.join(base, g.folder);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.copyFileSync(g.src, path.join(dir, `${g.prefix}-${ts}.json`));
    });
    res.json({ success: true, timestamp: ts });
}));
const PREFIX_MAP = {
    'notes': files.notes, 'tasks': files.tasks, 'transactions': files.transactions,
    'learning': files.learning, 'work-tasks': files.workTasks, 'materials': files.materials, 'journal': files.journal
};
router.post('/backups/restore', handle((req, res) => {
    const { category, file } = req.body || {};
    if (!category || !file) return res.status(400).json({ error: 'Required' });
    if (category.includes('..') || file.includes('..') || category.includes('/') || file.includes('/')) return res.status(400).json({ error: 'Invalid path' });
    const src = path.join(bb(), category, file);
    if (!fs.existsSync(src)) return res.status(404).json({ error: 'Not found' });
    const cleanPrefix = file.replace(/-\d{4}-\d{2}-\d{2}.*$/, '');
    let targetKey = null;
    for (const k of Object.keys(PREFIX_MAP)) {
        if (cleanPrefix === k || cleanPrefix.startsWith(k)) { targetKey = k; break; }
    }
    if (!targetKey) return res.status(400).json({ error: 'Cannot map file' });
    let parsed;
    try { parsed = JSON.parse(fs.readFileSync(src, 'utf8')); }
    catch (e) { return res.status(400).json({ error: 'Corrupt: ' + e.message }); }
    if (!Array.isArray(parsed)) return res.status(400).json({ error: 'Not array' });
    const sts = new Date().toISOString().replace(/[:.]/g, '-');
    const sd = path.join(bb(), 'Safety');
    if (!fs.existsSync(sd)) fs.mkdirSync(sd, { recursive: true });
    fs.copyFileSync(PREFIX_MAP[targetKey], path.join(sd, `${targetKey}-prerestore-${sts}.json`));
    const tmp = `${PREFIX_MAP[targetKey]}.restore.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(parsed, null, 2));
    fs.renameSync(tmp, PREFIX_MAP[targetKey]);
    res.json({ success: true, restored: targetKey, safetyBackup: `Safety/${targetKey}-prerestore-${sts}.json` });
}));
router.delete('/backups/:category/:file', handle((req, res) => {
    const { category, file } = req.params;
    if (category.includes('..') || file.includes('..')) return res.status(400).json({ error: 'Invalid' });
    const fp = path.join(bb(), category, file);
    if (!fs.existsSync(fp)) return res.status(404).json({ error: 'Not found' });
    fs.unlinkSync(fp);
    try { const cd = path.join(bb(), category); if (fs.readdirSync(cd).length === 0) fs.rmdirSync(cd); } catch {}
    res.json({ success: true });
}));

// SYSTEM
router.get('/system', handle((req, res) => {
    const tm = os.totalmem(), fm = os.freemem();
    let st = 'N/A';
    try { st = execSync('df -h /app/data').toString().split('\n')[1].match(/\d+%/)[0]; } catch {}
    res.json({ cpu: ((os.loadavg()[0] / os.cpus().length) * 100).toFixed(1), ram: (((tm - fm) / tm) * 100).toFixed(1), storage: st, uptime: os.uptime() });
}));

// STATS
router.get('/stats', handle((req, res) => {
    const notes = readJson(files.notes);
    const tasks = readJson(files.tasks);
    const money = readJson(files.transactions);
    const tracks = readJson(files.learning).map(recomputeTrack);
    const work = readJson(files.workTasks);
    const mats = readJson(files.materials);
    const journal = readJson(files.journal);
    const mk = new Date().toISOString().slice(0, 7);
    const today = new Date().toISOString().slice(0, 10);
    let mi = 0, me = 0;
    money.forEach(t => { if ((t.date || '').startsWith(mk)) { const a = Number(t.amount) || 0; if (t.type === 'income') mi += a; else me += a; } });
    res.json({
        notesCount: notes.length,
        totalTasks: tasks.length, pendingTasks: tasks.filter(t => t.status !== 'Done').length, doneTasks: tasks.filter(t => t.status === 'Done').length,
        monthIncome: mi, monthExpense: me, monthBalance: mi - me,
        learningTracks: tracks.length, activeLearning: tracks.filter(t => t.status === 'In Progress').length,
        completedLearning: tracks.filter(t => t.status === 'Completed').length,
        learningLabsDone: tracks.reduce((s, t) => s + (t.labs || []).filter(l => l.status === 'Done').length, 0),
        learningBooksFinished: tracks.reduce((s, t) => s + (t.books || []).filter(b => b.status === 'Finished').length, 0),
        workTotal: work.length, workTodo: work.filter(t => t.status === 'Todo').length,
        workInProgress: work.filter(t => t.status === 'In Progress').length, workBlocked: work.filter(t => t.status === 'Blocked').length,
        workDone: work.filter(t => t.status === 'Done').length,
        materialsCount: mats.length,
        journalCount: journal.length,
        todayJournal: journal.some(j => j.date === today)
    });
}));

module.exports = router;
