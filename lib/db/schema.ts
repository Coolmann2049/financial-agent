import { getDb } from "./client"

/**
 * Runs CREATE TABLE IF NOT EXISTS migration.
 * Import this file once at server startup.
 */
export function runMigrations() {
  const db = getDb()

  db.exec(`
    CREATE TABLE IF NOT EXISTS analyses (
      id          TEXT    PRIMARY KEY,
      job_id      TEXT    NOT NULL,
      filename    TEXT    NOT NULL,
      created_at  INTEGER NOT NULL,
      summary     TEXT    DEFAULT '',
      insights    TEXT    DEFAULT '',
      charts      TEXT    DEFAULT '[]',
      schema_json TEXT    DEFAULT '[]',
      context_json TEXT   DEFAULT '{}',
      row_count   INTEGER DEFAULT 0,
      is_partial  INTEGER DEFAULT 0,
      failed_at   TEXT    DEFAULT NULL
    )
  `)
}
