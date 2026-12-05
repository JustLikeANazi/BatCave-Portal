const Database = require("better-sqlite3");
const fs = require("fs");
const path = require("path");
const folder = "/app/data/database";
fs.mkdirSync(folder, { recursive: true });
const dbPath = path.join(folder, "workspace.db");
let db;
function open() {
  db = new Database(dbPath);
  db.pragma("journal_mode = DELETE");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      category TEXT DEFAULT 'Personal',
      status TEXT DEFAULT 'Pending',
      priority TEXT DEFAULT 'Medium',
      due_date TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS learning (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT DEFAULT 'General',
      status TEXT DEFAULT 'Not Started',
      progress INTEGER DEFAULT 0,
      resource TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS vms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      operating_system TEXT DEFAULT '',
      cpu INTEGER DEFAULT 2,
      ram INTEGER DEFAULT 4,
      source TEXT DEFAULT 'ESXi',
      target TEXT DEFAULT 'Proxmox',
      status TEXT DEFAULT 'Discovered',
      virtio_storage TEXT DEFAULT 'Not Checked',
      virtio_network TEXT DEFAULT 'Not Checked',
      qemu_agent TEXT DEFAULT 'Not Checked',
      risk_level TEXT DEFAULT 'Medium',
      risk_notes TEXT DEFAULT '',
      rollback_plan TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT DEFAULT 'General',
      content TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS migration_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      status TEXT DEFAULT 'Pending',
      priority TEXT DEFAULT 'Medium',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS materials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      original_name TEXT NOT NULL,
      stored_name TEXT NOT NULL,
      mime_type TEXT DEFAULT '',
      size INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);
}
open();
module.exports = {
  get db() { return db; },
  dbPath,
  close() { if (db) db.close(); db = null; },
  reopen() { if (db) db.close(); db = null; open(); }
};
