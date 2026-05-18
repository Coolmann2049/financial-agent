import Database from "better-sqlite3"
import path from "path"

const DB_PATH = path.join(process.cwd(), "financial_agent.db")

let _db: Database.Database | null = null

export function getDb(): Database.Database {
  if (!_db) {
    _db = new Database(DB_PATH)
    _db.pragma("journal_mode = WAL")
    _db.pragma("foreign_keys = ON")
    // Run migrations inline so no custom server startup is required
    _db.exec(`
      CREATE TABLE IF NOT EXISTS analyses (
        id           TEXT PRIMARY KEY,
        job_id       TEXT NOT NULL,
        filename     TEXT NOT NULL,
        document_type TEXT NOT NULL DEFAULT 'unknown',
        fiscal_period TEXT,
        currency     TEXT,
        entity_name  TEXT,
        insights     TEXT NOT NULL DEFAULT '',
        summary      TEXT NOT NULL DEFAULT '',
        charts       TEXT NOT NULL DEFAULT '[]',
        schema_json  TEXT NOT NULL DEFAULT '[]',
        is_partial   INTEGER NOT NULL DEFAULT 0,
        failed_at    TEXT,
        created_at   INTEGER NOT NULL
      );
    `)
  }
  return _db
}
