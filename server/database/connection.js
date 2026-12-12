
import { DatabaseSync } from "node:sqlite";
import path from "node:path";

const dbPath = process.env.DB_PATH || path.join(import.meta.dirname, "models.db");

const db = new DatabaseSync(dbPath);

// Models table
db.exec(`
  CREATE TABLE IF NOT EXISTS models (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    provider TEXT NOT NULL,
    input_price REAL NOT NULL,
    output_price REAL NOT NULL,
    context_window INTEGER NOT NULL,
    max_output INTEGER NOT NULL,
    speed TEXT NOT NULL,
    capabilities TEXT NOT NULL
  );
`);

// Submissions table
db.exec(`
  CREATE TABLE IF NOT EXISTS submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    model_name TEXT NOT NULL,
    provider TEXT NOT NULL,
    input_price REAL,
    output_price REAL,
    notes TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);

export default db;
