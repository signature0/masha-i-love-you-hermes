// BASIC core tests — DOM-free. Run: node tests/basic-test.mjs
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const dir = path.dirname(fileURLToPath(import.meta.url));
globalThis.window = globalThis;
await import(path.join(dir, "../src/js/basic.js"));
const C = globalThis.BasicCore;
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); console.log("PASS", name); pass++; } catch (e) { console.log("FAIL", name, "-", e.message); fail++; } }
function assert(c, m) { if (!c) throw new Error(m || "assert failed"); }

t("stars: 0 mistakes=3, 1=2, >=2=1", () => {
  assert(C.starsFor(0, 6) === 3); assert(C.starsFor(1, 6) === 2); assert(C.starsFor(2, 6) === 1); assert(C.starsFor(0, 0) === 0);
});
t("save round-trip + corrupt fallback", () => {
  const mem = {}; const store = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
  const s = C.freshSave(); C.record(s, "b01", 0, 12, 12);
  assert(C.saveSave(store, s) && C.loadSave(store).stars.b01 === 3);
  assert(C.loadSave({ getItem: () => '{"version":9}', setItem: () => {} }).version === 1);
});
t("all 4 data files validate, B01 has 12 letters, B02 range 1000", () => {
  for (const id of ["b01", "b02", "b03", "b04"]) {
    const d = JSON.parse(readFileSync(path.join(dir, "../src/data/basic-" + id + ".json"), "utf8"));
    assert(C.validateData(d), id);
  }
  const b01 = JSON.parse(readFileSync(path.join(dir, "../src/data/basic-b01.json"), "utf8"));
  assert(b01.items.length === 12);
  const b02 = JSON.parse(readFileSync(path.join(dir, "../src/data/basic-b02.json"), "utf8"));
  assert(b02.range[1] === 1000);
});
console.log(`basic-test: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
