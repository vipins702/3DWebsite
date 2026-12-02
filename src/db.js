import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

export function openDb(file = process.env.DB_FILE || "data/swatch.db") {
  if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    -- metadata: one row per kind of section, its fields described as JSON
    CREATE TABLE IF NOT EXISTS section_types (
      key        TEXT PRIMARY KEY,
      name       TEXT NOT NULL,
      schema     TEXT NOT NULL,          -- {settings:[...], blocks:[{type,name,settings:[...]}], max_blocks}
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    -- tenants (the SaaS part)
    CREATE TABLE IF NOT EXISTS sites (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT NOT NULL,
      shop       TEXT UNIQUE,            -- e.g. my-store.myshopify.com
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    -- an instance of a section type, with its setting values
    CREATE TABLE IF NOT EXISTS sections (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      site_id    INTEGER NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
      type_key   TEXT NOT NULL REFERENCES section_types(key),
      name       TEXT NOT NULL,
      settings   TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    -- blocks (for sw-colour-stage: one per colourway)
    CREATE TABLE IF NOT EXISTS section_blocks (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      section_id INTEGER NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
      type       TEXT NOT NULL,
      settings   TEXT NOT NULL DEFAULT '{}',
      position   INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_sections_site ON sections(site_id);
    CREATE INDEX IF NOT EXISTS idx_blocks_section ON section_blocks(section_id, position);
  `);
  return db;
}
