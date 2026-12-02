// Validates and fills setting values using the metadata (field definitions).
const SKIP = new Set(["header", "paragraph"]);

export function applyFields(fields, input = {}) {
  const out = {}, errors = [];
  for (const f of fields) {
    if (SKIP.has(f.type)) continue;
    let v = input[f.id];
    if (v === undefined || v === null || v === "") v = f.default ?? (f.type === "checkbox" ? false : "");
    switch (f.type) {
      case "range":
        v = Number(v);
        if (!Number.isFinite(v) || v < f.min || v > f.max) errors.push(`${f.id}: must be ${f.min}-${f.max}`);
        break;
      case "checkbox": v = v === true || v === "true" || v === 1; break;
      case "select":
        if (!f.options.some((o) => o.value === v)) errors.push(`${f.id}: must be one of ${f.options.map((o) => o.value).join(", ")}`);
        break;
      case "color":
        if (v && !/^#[0-9a-fA-F]{6}$/.test(v)) errors.push(`${f.id}: must be a #rrggbb colour`);
        break;
      default: v = String(v);
    }
    out[f.id] = v;
  }
  return { values: out, errors };
}

export function applySection(schema, body) {
  const { values: settings, errors } = applyFields(schema.settings || [], body.settings);
  const blocks = [];
  const defs = new Map((schema.blocks || []).map((b) => [b.type, b]));
  const list = body.blocks || [];
  if (schema.max_blocks && list.length > schema.max_blocks) errors.push(`blocks: at most ${schema.max_blocks}`);
  list.forEach((b, i) => {
    const def = defs.get(b.type);
    if (!def) return errors.push(`blocks[${i}]: unknown type ${b.type}`);
    const r = applyFields(def.settings, b.settings);
    r.errors.forEach((e) => errors.push(`blocks[${i}].${e}`));
    blocks.push({ type: b.type, settings: r.values });
  });
  return { settings, blocks, errors };
}

// Shape Shopify's theme JSON expects for a section inside templates/*.json
export function toShopify(typeKey, settings, blocks) {
  const out = { type: typeKey, settings, blocks: {}, block_order: [] };
  blocks.forEach((b, i) => {
    const id = `block_${i + 1}`;
    out.blocks[id] = { type: b.type, settings: b.settings };
    out.block_order.push(id);
  });
  return out;
}
