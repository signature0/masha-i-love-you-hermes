// Story layer tests — DOM-free core only. Run: node tests/story-test.mjs
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const dir = path.dirname(fileURLToPath(import.meta.url));
globalThis.window = globalThis;
await import(path.join(dir, "../src/js/story.js"));
const C = globalThis.PadezhStoryCore;

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); console.log("PASS", name); pass++; }
  catch (e) { console.log("FAIL", name, "-", e.message); fail++; }
}
function assert(c, m) { if (!c) throw new Error(m || "assert failed"); }

const data = JSON.parse(readFileSync(path.join(dir, "../src/scenes/story-act1.json"), "utf8"));

t("act1 scenes validate (4 scenes, ru+en on every beat)", () => {
  assert(C.validateScenes(data) === true);
  assert(data.scenes.length === 4, "expected 4 scenes");
  assert(data.review_status === "NEEDS HUMAN REVIEW");
});
t("story covers meeting -> return -> proposal -> challenge in order", () => {
  const ids = data.scenes.map(s => s.id);
  assert(ids.join(",") === "meeting-dubai,return-russia,proposal,challenge-starts", ids.join(","));
});
t("difficulty map: easy/medium/hard -> chill/purist/hard", () => {
  assert(C.difficultyFor("easy").mode === "chill");
  assert(C.difficultyFor("medium").mode === "purist");
  assert(C.difficultyFor("hard").mode === "hard");
  assert(C.difficultyFor("hard").hints === false);
  assert(C.difficultyFor("easy").hints === true);
});
t("save round-trip via injected store", () => {
  const mem = {};
  const store = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
  const s = C.freshSave(); s.seen_prologue = true; s.difficulty = "hard";
  assert(C.saveSave(store, s) === true);
  const back = C.loadSave(store);
  assert(back.seen_prologue === true && back.difficulty === "hard", JSON.stringify(back));
});
t("corrupt save falls back to fresh", () => {
  const store = { getItem: () => '{"version":99}', setItem: () => {} };
  assert(C.loadSave(store).version === 1);
});

console.log(`story-test: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
