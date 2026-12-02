import { test } from "node:test";
import assert from "node:assert/strict";
import { openDb } from "./db.js";
import { seed } from "./seed.js";
import { makeApp } from "./server.js";

const setup = () => { const db = openDb(":memory:"); seed(db); return makeApp(db); };

test("create, read, export a colour stage with defaults filled", async () => {
  const h = setup();
  const c = await h("POST", "/api/sections", { site_id: 1, type_key: "sw-colour-stage", name: "Home",
    blocks: [{ type: "product", settings: { product: "jacket", color: "#2f5bea", word: "Cobalt" } }] });
  assert.equal(c.status, 201);
  assert.equal(c.data.settings.add_label, "Add to bag");
  assert.equal(c.data.blocks[0].settings.note, "Recycled down fill");
  const e = await h("GET", `/api/sections/${c.data.id}/export`);
  assert.deepEqual(e.data.block_order, ["block_1"]);
  assert.equal(e.data.type, "sw-colour-stage");
});

test("rejects bad values and too many blocks", async () => {
  const h = setup();
  const bad = await h("POST", "/api/sections", { site_id: 1, type_key: "sw-colour-stage", name: "x", settings: { autoplay: 99, after_add: "nope" } });
  assert.equal(bad.status, 422);
  const many = await h("POST", "/api/sections", { site_id: 1, type_key: "sw-colour-stage", name: "x", blocks: Array(9).fill({ type: "product", settings: {} }) });
  assert.equal(many.status, 422);
});

test("update replaces blocks; delete removes", async () => {
  const h = setup();
  const c = await h("POST", "/api/sections", { site_id: 1, type_key: "sw-colour-stage", name: "A", blocks: [{ type: "product", settings: {} }, { type: "product", settings: {} }] });
  const u = await h("PUT", `/api/sections/${c.data.id}`, { blocks: [{ type: "product", settings: { word: "Plum" } }] });
  assert.equal(u.data.blocks.length, 1);
  assert.equal((await h("DELETE", `/api/sections/${c.data.id}`)).status, 204);
  assert.equal((await h("GET", `/api/sections/${c.data.id}`)).status, 404);
});
