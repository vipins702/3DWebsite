import { readFileSync, readdirSync } from "node:fs";
import { openDb } from "./db.js";

export function seed(db) {
  const up = db.prepare(`INSERT INTO section_types(key,name,schema) VALUES(?,?,?)
    ON CONFLICT(key) DO UPDATE SET name=excluded.name, schema=excluded.schema, updated_at=datetime('now')`);
  const dir = new URL("../seeds/", import.meta.url);
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
    const t = JSON.parse(readFileSync(new URL(f, dir), "utf8"));
    up.run(t.key, t.name, JSON.stringify(t.schema));
  }
  if (!db.prepare("SELECT 1 FROM sites").get()) db.prepare("INSERT INTO sites(name) VALUES('Demo store')").run();
}

if (import.meta.url === `file://${process.argv[1]}`) { seed(openDb()); console.log("seeded"); }
