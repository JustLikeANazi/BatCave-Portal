const express = require("express");
const compression = require("compression");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const zlib = require("zlib");
const { pipeline } = require("stream/promises");
const Database = require("better-sqlite3");
const multer = require("multer");
const store = require("./db");
const app = express();



const PORT = Number(process.env.PORT || 8080);
const DATA = "/app/data";
const UPLOADS = path.join(DATA, "uploads");
const BACKUPS = path.join(DATA, "backups");
fs.mkdirSync(UPLOADS, { recursive: true });
fs.mkdirSync(BACKUPS, { recursive: true });
const AUTH_USER = process.env.AUTH_USER;
const AUTH_PASSWORD = process.env.AUTH_PASSWORD;
const AUTH_SECRET = process.env.AUTH_SECRET;
if (!AUTH_USER || !AUTH_PASSWORD || !AUTH_SECRET) {
  throw new Error("Authentication environment variables missing");
}
app.disable("x-powered-by");
app.use(express.json());
app.use(compression());
app.use(express.json({ limit: "2mb" }));
// --- Workspace Custom API ---
app.use("/api/workspace", require("./workspace_api"));
// ----------------------------




function sign(value) {
  return crypto.createHmac("sha256", AUTH_SECRET)
    .update(value).digest("base64url");
}
function makeToken() {
  const payload = Buffer.from(JSON.stringify({
    user: AUTH_USER,
    exp: Date.now() + 12 * 60 * 60 * 1000
  })).toString("base64url");
  return payload + "." + sign(payload);
}
function validToken(token) {
  try {
    const [payload, signature] = token.split(".");
    if (!payload || !signature) return false;
    const expected = sign(payload);
    const a = Buffer.from(signature);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    return data.user === AUTH_USER && data.exp > Date.now();
  } catch {
    return false;
  }
}
function cookie(req) {
  const item = (req.headers.cookie || "")
    .split(";")
    .find(x => x.trim().startsWith("workspace_session="));
  return item ? decodeURIComponent(item.trim().slice(18)) : "";
}
function requireAuth(req, res, next) {
  if (!validToken(cookie(req))) {
    return res.status(401).json({ error: "Authentication required" });
  }
  next();
}
app.post("/api/login", (req, res) => {
  const { username, password } = req.body || {};
  const a = Buffer.from(String(password || ""));
  const b = Buffer.from(AUTH_PASSWORD);
  const validPassword = a.length === b.length &&
    crypto.timingSafeEqual(a, b);
  if (username !== AUTH_USER || !validPassword) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  res.setHeader("Set-Cookie",
    `workspace_session=${encodeURIComponent(makeToken())}; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200`
  );
  res.json({ success: true });
});
app.get("/api/session", (req, res) => {
  res.json({ authenticated: validToken(cookie(req)) });
});
app.post("/api/logout", (req, res) => {
  res.setHeader("Set-Cookie",
    "workspace_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0"
  );
  res.json({ success: true });
});
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});
// Public endpoints are registered before protected middleware.
app.use("/api", (req, res, next) => {
  if (req.path === "/login" ||
      req.path === "/session" ||
      req.path === "/health" || req.path.startsWith("/workspace")) return next();
  requireAuth(req, res, next);
});
const definitions = {
  tasks: ["title","description","category","status","priority","due_date"],
  learning: ["title","category","status","progress","resource","notes"],
  vms: [
    "name","operating_system","cpu","ram","source","target","status",
    "virtio_storage","virtio_network","qemu_agent",
    "risk_level","risk_notes","rollback_plan"
  ],
  notes: ["title","category","content"],
  migration_tasks: ["title","description","status","priority"]
};
for (const [table, fields] of Object.entries(definitions)) {
  app.get(`/api/${table}`, (req, res) => {
    res.json(store.db.prepare(`SELECT * FROM ${table} ORDER BY id DESC`).all());
  });
  app.post(`/api/${table}`, (req, res) => {
    const body = req.body || {};
    const selected = fields.filter(f => body[f] !== undefined);
    if (!body[fields[0]] || !selected.length) {
      return res.status(400).json({ error: "Required field missing" });
    }
    const sql = `INSERT INTO ${table} (${selected.join(",")})
      VALUES (${selected.map(() => "?").join(",")})`;
    const result = store.db.prepare(sql)
      .run(...selected.map(f => body[f]));
    res.status(201).json({ id: result.lastInsertRowid });
  });
  app.put(`/api/${table}/:id`, (req, res) => {
    const selected = fields.filter(f => req.body?.[f] !== undefined);
    if (!selected.length) return res.status(400).json({ error: "No fields supplied" });
    const result = store.db.prepare(
      `UPDATE ${table} SET ${selected.map(f => `${f}=?`).join(",")} WHERE id=?`
    ).run(...selected.map(f => req.body[f]), req.params.id);
    if (!result.changes) return res.status(404).json({ error: "Not found" });
    res.json({ success: true });
  });
  app.delete(`/api/${table}/:id`, (req, res) => {
    const result = store.db.prepare(`DELETE FROM ${table} WHERE id=?`)
      .run(req.params.id);
    if (!result.changes) return res.status(404).json({ error: "Not found" });
    res.json({ success: true });
  });
}
app.get("/api/dashboard", (req, res) => {
  const count = table => store.db.prepare(
    `SELECT COUNT(*) AS n FROM ${table}`
  ).get().n;
  res.json({
    tasks: count("tasks"),
    learning: count("learning"),
    vms: count("vms"),
    notes: count("notes"),
    migrationTasks: count("migration_tasks"),
    materials: count("materials")
  });
});
const upload = multer({
  dest: UPLOADS,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /\.(pdf|pptx?|docx?|xlsx?|zip|txt|md)$/i.test(file.originalname);
    cb(allowed ? null : new Error("Unsupported file type"), allowed);
  }
});
app.get("/api/materials", (req, res) => {
  res.json(store.db.prepare("SELECT * FROM materials ORDER BY id DESC").all());
});
app.post("/api/materials", upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Select an allowed file" });
  const result = store.db.prepare(`
    INSERT INTO materials (original_name,stored_name,mime_type,size)
    VALUES (?,?,?,?)
  `).run(
    path.basename(req.file.originalname),
    req.file.filename,
    req.file.mimetype,
    req.file.size
  );
  res.status(201).json({ id: result.lastInsertRowid });
});
app.get("/api/materials/:id/download", (req, res) => {
  const item = store.db.prepare("SELECT * FROM materials WHERE id=?")
    .get(req.params.id);
  if (!item) return res.status(404).json({ error: "File not found" });
  const file = path.join(UPLOADS, item.stored_name);
  if (!fs.existsSync(file)) return res.status(404).json({ error: "File missing" });
  res.download(file, item.original_name);
});
app.delete("/api/materials/:id", (req, res) => {
  const item = store.db.prepare("SELECT * FROM materials WHERE id=?")
    .get(req.params.id);
  if (!item) return res.status(404).json({ error: "File not found" });
  const file = path.join(UPLOADS, item.stored_name);
  if (fs.existsSync(file)) fs.unlinkSync(file);
  store.db.prepare("DELETE FROM materials WHERE id=?").run(req.params.id);
  res.json({ success: true });
});
async function createBackup() {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const temp = path.join(BACKUPS, `workspace-${stamp}.db`);
  const output = temp + ".gz";
  await store.db.backup(temp);
  await pipeline(
    fs.createReadStream(temp),
    zlib.createGzip({ level: 9 }),
    fs.createWriteStream(output)
  );
  fs.unlinkSync(temp);
  return output;
}
app.get("/api/backup", async (req, res) => {
  try {
    const file = await createBackup();
    res.download(file, path.basename(file));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Backup failed" });
  }
});
app.post("/api/restore", express.raw({
  type: "application/gzip",
  limit: "100mb"
}), async (req, res) => {
  const temp = path.join(DATA, "database", "restore-check.db");
  const replacement = store.dbPath + ".new";
  const previous = store.dbPath + ".previous";
  try {
    if (!req.body?.length) throw new Error("Empty backup");
    const raw = zlib.gunzipSync(req.body);
    if (raw.length > 200 * 1024 * 1024) throw new Error("Backup too large");
    fs.writeFileSync(temp, raw, { mode: 0o600 });
    const test = new Database(temp, { readonly: true });
    const integrity = test.pragma("integrity_check", { simple: true });
    const tables = test.prepare(
      "SELECT name FROM sqlite_master WHERE type='table'"
    ).all().map(x => x.name);
    test.close();
    const required = Object.keys(definitions).concat(["materials"]);
    if (integrity !== "ok" || !required.every(x => tables.includes(x))) {
      throw new Error("Invalid or incompatible backup");
    }
    await createBackup();
    store.close();
    fs.copyFileSync(temp, replacement);
    if (fs.existsSync(previous)) fs.unlinkSync(previous);
    fs.renameSync(store.dbPath, previous);
    fs.renameSync(replacement, store.dbPath);
    store.reopen();
    fs.unlinkSync(previous);
    fs.unlinkSync(temp);
    res.json({ success: true });
  } catch (error) {
    console.error("Restore failed:", error);
    try {
      if (!store.db) {
        if (fs.existsSync(previous)) {
          if (fs.existsSync(store.dbPath)) fs.unlinkSync(store.dbPath);
          fs.renameSync(previous, store.dbPath);
        }
        store.reopen();
      }
      if (fs.existsSync(replacement)) fs.unlinkSync(replacement);
      if (fs.existsSync(temp)) fs.unlinkSync(temp);
    } catch (recoveryError) {
      console.error("Recovery error:", recoveryError);
    }
    res.status(400).json({ error: "Restore failed; recovery attempted" });
  }
});
const dist = path.join(__dirname, "../frontend/dist");
app.use(express.static(dist));
app.get("/{*splat}", (req, res) => {
  res.sendFile(path.join(dist, "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`My Workspace listening on ${PORT}`);
});
