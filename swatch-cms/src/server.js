import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { openDb } from "./db.js";
import { seed } from "./seed.js";
import { applySection, toShopify } from "./validate.js";

const TOKEN = process.env.ADMIN_TOKEN || "";
const page = readFileSync(new URL("../public/index.html", import.meta.url));

export function makeApp(db) {
  const q = (sql, ...a) => db.prepare(sql).all(...a);
  const one = (sql, ...a) => db.prepare(sql).get(...a);
  const J = (s) => JSON.parse(s);

  const typeOf = (key) => { const t = one("SELECT * FROM section_types WHERE key=?", key); return t && { ...t, schema: J(t.schema) }; };
  const load = (id) => {
    const s = one("SELECT * FROM sections WHERE id=?", id);
    if (!s) return null;
    const blocks = q("SELECT type,settings FROM section_blocks WHERE section_id=? ORDER BY position", id)
      .map((b) => ({ type: b.type, settings: J(b.settings) }));
    return { ...s, settings: J(s.settings), blocks };
  };
  function save(id, siteId, typeKey, name, body) {
    const t = typeOf(typeKey);
    if (!t) return { status: 400, data: { error: "unknown section type" } };
    const r = applySection(t.schema, body);
    if (r.errors.length) return { status: 422, data: { errors: r.errors } };
    db.exec("BEGIN");
    try {
      if (id) {
        db.prepare("UPDATE sections SET name=?, settings=?, updated_at=datetime('now') WHERE id=?").run(name, JSON.stringify(r.settings), id);
        db.prepare("DELETE FROM section_blocks WHERE section_id=?").run(id);
      } else {
        id = Number(db.prepare("INSERT INTO sections(site_id,type_key,name,settings) VALUES(?,?,?,?)").run(siteId, typeKey, name, JSON.stringify(r.settings)).lastInsertRowid);
      }
      const ins = db.prepare("INSERT INTO section_blocks(section_id,type,settings,position) VALUES(?,?,?,?)");
      r.blocks.forEach((b, i) => ins.run(id, b.type, JSON.stringify(b.settings), i));
      db.exec("COMMIT");
    } catch (e) { db.exec("ROLLBACK"); throw e; }
    return { status: 200, data: load(id) };
  }

  return async function handle(method, path, body, auth) {
    const write = method !== "GET";
    if (write && TOKEN && auth !== `Bearer ${TOKEN}`) return { status: 401, data: { error: "unauthorized" } };
    let m;
    if (path === "/api/section-types" && method === "GET")
      return { status: 200, data: q("SELECT * FROM section_types ORDER BY name").map((t) => ({ ...t, schema: J(t.schema) })) };
    if (path === "/api/sites" && method === "GET") return { status: 200, data: q("SELECT * FROM sites ORDER BY id") };
    if (path === "/api/sites" && method === "POST") {
      if (!body?.name) return { status: 422, data: { errors: ["name required"] } };
      const r = db.prepare("INSERT INTO sites(name,shop) VALUES(?,?)").run(body.name, body.shop || null);
      return { status: 201, data: one("SELECT * FROM sites WHERE id=?", Number(r.lastInsertRowid)) };
    }
    if (path === "/api/sections" && method === "GET")
      return { status: 200, data: q("SELECT id,site_id,type_key,name,updated_at FROM sections ORDER BY id DESC") };
    if (path === "/api/sections" && method === "POST") {
      if (!body?.site_id || !body?.type_key || !body?.name) return { status: 422, data: { errors: ["site_id, type_key, name required"] } };
      if (!one("SELECT 1 FROM sites WHERE id=?", body.site_id)) return { status: 422, data: { errors: ["unknown site"] } };
      const r = save(null, body.site_id, body.type_key, body.name, body);
      return r.status === 200 ? { status: 201, data: r.data } : r;
    }
    if ((m = path.match(/^\/api\/sections\/(\d+)$/))) {
      const id = Number(m[1]), cur = load(id);
      if (!cur) return { status: 404, data: { error: "not found" } };
      if (method === "GET") return { status: 200, data: cur };
      if (method === "PUT") return save(id, cur.site_id, cur.type_key, body?.name || cur.name, body || {});
      if (method === "DELETE") { db.prepare("DELETE FROM sections WHERE id=?").run(id); return { status: 204, data: null }; }
    }
    if ((m = path.match(/^\/api\/sections\/(\d+)\/export$/)) && method === "GET") {
      const cur = load(Number(m[1]));
      if (!cur) return { status: 404, data: { error: "not found" } };
      return { status: 200, data: toShopify(cur.type_key, cur.settings, cur.blocks) };
    }
    return { status: 404, data: { error: "not found" } };
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const db = openDb(); seed(db);
  const handle = makeApp(db);
  createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    if (req.method === "GET" && url.pathname === "/") { res.writeHead(200, { "Content-Type": "text/html" }); return res.end(page); }
    let raw = ""; for await (const c of req) raw += c;
    let body = null;
    try { body = raw ? JSON.parse(raw) : null; } catch { res.writeHead(400); return res.end('{"error":"bad json"}'); }
    try {
      const r = await handle(req.method, url.pathname, body, req.headers.authorization);
      res.writeHead(r.status, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
      res.end(r.data === null ? "" : JSON.stringify(r.data));
    } catch (e) { res.writeHead(500); res.end(JSON.stringify({ error: String(e.message) })); }
  }).listen(process.env.PORT || 4000, () => console.log("swatch-cms on :" + (process.env.PORT || 4000)));
}
