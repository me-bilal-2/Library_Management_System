const path = require('path');
const fs = require('fs');
const initSqlJs = require('sql.js');

// Database file under project-level `data` folder
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
const dbPath = path.join(dataDir, 'library.db');

let SQL = null;
let DB = null;

function exportToFile() {
  try {
    const buf = Buffer.from(DB.export());
    fs.writeFileSync(dbPath, buf);
  } catch (e) {
    console.error('Failed to export DB', e);
  }
}

async function init() {
  if (DB) return;
  SQL = await initSqlJs({ locateFile: file => path.join(__dirname, 'node_modules', 'sql.js', 'dist', file) });

  let filebuffer = null;
  if (fs.existsSync(dbPath)) filebuffer = fs.readFileSync(dbPath);

  if (filebuffer) {
    DB = new SQL.Database(new Uint8Array(filebuffer));
  } else {
    DB = new SQL.Database();
  }

  // Create schema if not exists
  DB.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT UNIQUE,
    password TEXT,
    role TEXT DEFAULT 'user',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );`);

  DB.run(`CREATE TABLE IF NOT EXISTS books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    author TEXT,
    isbn TEXT,
    genre TEXT,
    publisher TEXT,
    total_copies INTEGER DEFAULT 1,
    available_copies INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );`);

  DB.run(`CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT UNIQUE,
    phone TEXT,
    address TEXT,
    membership_type TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );`);

  DB.run(`CREATE TABLE IF NOT EXISTS loans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id INTEGER,
    book_id INTEGER,
    issue_date TEXT,
    due_date TEXT,
    return_date TEXT,
    fine INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );`);

  // Ensure `status` column exists on loans for request/approval workflow
  try {
    const info = DB.exec("PRAGMA table_info(loans);")[0];
    const cols = info ? info.values.map(r => r[1]) : [];
    if (!cols.includes('status')) {
      DB.run("ALTER TABLE loans ADD COLUMN status TEXT DEFAULT 'active';");
    }
  } catch (e) {
    // ignore
  }

  DB.run(`CREATE TABLE IF NOT EXISTS activity (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    action TEXT,
    details TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );`);

  exportToFile();
}

function run(sql, params = []) {
  const stmt = DB.prepare(sql);
  stmt.bind(params);
  stmt.step();
  stmt.free();
  exportToFile();
  // get last insert id
  const res = DB.exec("SELECT last_insert_rowid() AS id");
  if (res && res[0] && res[0].values && res[0].values[0]) return res[0].values[0][0];
  return null;
}

function all(sql, params = []) {
  const stmt = DB.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    const obj = stmt.getAsObject ? stmt.getAsObject() : toObject(stmt);
    rows.push(obj);
  }
  stmt.free();
  return rows;
}

function get(sql, params = []) {
  const stmt = DB.prepare(sql);
  stmt.bind(params);
  let obj = null;
  if (stmt.step()) {
    obj = stmt.getAsObject ? stmt.getAsObject() : toObject(stmt);
  }
  stmt.free();
  return obj;
}

function toObject(stmt) {
  const cols = stmt.getColumnNames();
  const values = stmt.get();
  const obj = {};
  for (let i = 0; i < cols.length; i++) obj[cols[i]] = values[i];
  return obj;
}

module.exports = { init, run, all, get, dbPath };
