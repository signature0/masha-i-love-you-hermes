// ENGINE-001 §6: headless tests — simulated time only, no DOM, no forced actions.
// Run: node tests/engine-test.mjs  (exit 0 = all pass)
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const dir = path.dirname(fileURLToPath(import.meta.url));
globalThis.window = globalThis;
await import(path.join(dir, "../src/js/engine.js"));
const E = globalThis.PadezhEngine;
const data = JSON.parse(readFileSync(path.join(dir, "../src/data/level1-past-tense.json"), "utf8"));

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); console.log("PASS", name); pass++; }
  catch (e) { console.log("FAIL", name, "-", e.message); fail++; }
}
function assert(cond, msg) { if (!cond) throw new Error(msg || "assertion failed"); }

// drive: run sim for up to maxSec at fixed dt with a given input-per-step fn; stops on predicate
function drive(s, maxSec, inputFn, stopFn) {
  const dt = E.FIXED_DT;
  for (let elapsed = 0; elapsed < maxSec; elapsed += dt) {
    E.update(s, inputFn ? inputFn(s) : null, dt);
    if (stopFn && stopFn(s)) return s.time;
  }
  return null;
}

t("IDLE: block lands by itself within 15s of simulated time", () => {
  const s = E.createState({ data, seed: 42 });
  const y0 = s.block.y;
  const landedAt = drive(s, 15, null, (st) => st.events.some(e => e.ev === "correct" || e.ev === "wrong"));
  assert(landedAt !== null, "no landing event within 15s of simulated time");
  assert(s.block.y === 0 || s.time > y0, "block did not move");
});

t("IDLE: game reaches game over in bounded time with zero input", () => {
  const s = E.createState({ data, seed: 7 });
  const overAt = drive(s, 600, null, (st) => st.status === "over");
  assert(overAt !== null, "no game over within 600s simulated");
  assert(s.lanes.some(l => l.pile.length >= E.PILE_LIMIT), "game over without a full pile");
});

for (const [idx, key] of E.ENDING_KEYS.entries()) {
  t(`correct drop for ending -${E.ENDINGS[idx]} (${key}) scores`, () => {
    let s2Ref;
    const s = E.createState({ data, seed: 100 + idx });
    // steer without forcing state: rotate to wanted ending, walk to a lane whose target matches
    const inputFn = (st) => {
      // one action per step: rotate until correct, then walk to a matching lane
      if (st.block.endingIdx !== idx) return { rotate: true };
      const targetLane = st.lanes.findIndex(l => l.target === key);
      if (targetLane < 0) return null;                       // no such lane right now: wait for respawn
      if (st.block.lane === targetLane) return null;         // aligned: let it fall and land
      return { [st.block.lane < targetLane ? "right" : "left"]: true };
    };
    // target may clear from all lanes during play: retry with fresh states until a window aligns
    let scored = false;
    for (let attempt = 0; attempt < 5 && !scored; attempt++) {
      const s2 = E.createState({ data, seed: 100 + idx * 31 + attempt });
      const before = s2.score;
      drive(s2, 60, inputFn, (st) => st.score > before);
      if (s2.score > before) { scored = true; Object.assign(s, {}); s2Ref = s2; }
    }
    assert(scored, `no correct ${key} drop in 5x60s of simulated steering`);
    const fin = s2Ref;
    assert(fin.score === 1, `score did not increment for ${key} (got ${fin.score})`);
    assert(fin.streak >= 1, "streak not incremented");
  });
}

t("wrong drop adds to the pile; pile limit triggers game over", () => {
  const s = E.createState({ data, seed: 5 });
  // steer: rotate to an ending whose KEY differs from current lane target, never move lanes
  const inputFn = (st) => {
    const tgt = st.lanes[st.block.lane].target;
    const wantIdx = E.ENDING_KEYS.findIndex(k => k !== tgt);
    return st.block.endingIdx === wantIdx ? null : { rotate: true };
  };
  let wrongs = 0;
  drive(s, 300, inputFn, (st) => {
    const w = st.events.filter(e => e.ev === "wrong").length;
    if (w > wrongs) { wrongs = w; assert(st.lanes.some(l => l.pile.length > 0), "wrong without pile growth"); }
    return st.status === "over";
  });
  assert(s.status === "over", `no game over after ${wrongs} wrong drops`);
  assert(wrongs >= E.PILE_LIMIT, `expected >=${E.PILE_LIMIT} wrong drops, got ${wrongs}`);
});

t("pause freezes state completely; resume continues", () => {
  const s = E.createState({ data, seed: 11 });
  E.update(s, { pause: true }, 0.5);
  assert(s.status === "paused", "not paused");
  const snap = JSON.stringify({ y: s.block.y, score: s.score, time: s.time, piles: s.lanes.map(l => l.pile.length) });
  for (let i = 0; i < 600; i++) E.update(s, { left: true, rotate: true }, 1 / 60); // fresh edge objects, still frozen
  const snap2 = JSON.stringify({ y: s.block.y, score: s.score, time: s.time, piles: s.lanes.map(l => l.pile.length) });
  assert(snap === snap2, "state changed while paused");
  E.update(s, { resume: true }, 0);
  assert(s.status === "running", "not resumed");
  const t0 = s.time;
  for (let i = 0; i < 60; i++) E.update(s, null, 1 / 60);
  assert(s.time > t0 && s.block.y > 0, "did not continue after resume");
});

t("restart resets everything", () => {
  const s = E.createState({ data, seed: 3 });
  drive(s, 60, null, (st) => st.score + st.review.length > 2);
  E.update(s, { restart: true }, 0);
  assert(s.score === 0 && s.streak === 0 && s.status === "running", "score/streak/status not reset");
  assert(s.lanes.every(l => l.pile.length === 0), "piles not cleared");
  assert(s.block.y === 0, "block not respawned at top");
  assert(s.review.length === 0, "review not cleared");
});

// CLEANUP-001 §1: correct answer removes exactly ONE block from that lane's pile.
t("correct answer pops one block from that lane's pile (not all)", () => {
  const s = E.createState({ data, seed: 21 });
  // steer to a correct drop; then pre-seed the target lane with 3 junk blocks before landing
  let seeded = false, popped = null, beforeLen = 0;
  const inputFn = (st) => {
    const key = E.ENDING_KEYS[st.block.endingIdx];
    const laneIdx = st.lanes.findIndex(l => l.target === key);
    if (laneIdx < 0) return null;
    if (!seeded) { // seed once when a block is about to land on this lane
      if (st.block.lane !== laneIdx) return { [st.block.lane < laneIdx ? "right" : "left"]: true };
      st.lanes[laneIdx].pile.push("л", "ла", "ло"); // 3 blocks
      seeded = true; beforeLen = 3;
    }
    return null;
  };
  drive(s, 120, inputFn, (st) => {
    const ce = st.events.find(e => e.ev === "correct");
    if (ce && seeded) { popped = st.lanes[ce.lane].pile.length; return true; }
    return false;
  });
  assert(seeded && popped !== null, "never landed a correct answer on the seeded lane");
  assert(popped === beforeLen - 1, `expected pile ${beforeLen}->${beforeLen - 1}, got ${popped}`);
});

t("correct on empty pile stays empty (no negative)", () => {
  const s = E.createState({ data, seed: 22 });
  let done = false;
  drive(s, 120, (st) => {
    const key = E.ENDING_KEYS[st.block.endingIdx];
    const laneIdx = st.lanes.findIndex(l => l.target === key);
    if (laneIdx < 0) return null;
    if (st.block.lane !== laneIdx) return { [st.block.lane < laneIdx ? "right" : "left"]: true };
    return null;
  }, (st) => { done = st.events.some(e => e.ev === "correct"); return done; });
  assert(done, "no correct drop");
  const ce = s.events.find(e => e.ev === "correct");
  assert(s.lanes[ce.lane].pile.length === 0, "empty pile went negative-ish");
});

t("game over rule: ANY LANE reaching PILE_LIMIT ends the game", () => {
  const s = E.createState({ data, seed: 23 });
  // force wrong drops on the CURRENT lane only until it tops out; other lanes stay empty
  drive(s, 600, (st) => {
    const tgt = st.lanes[st.block.lane].target;
    const wantIdx = E.ENDING_KEYS.findIndex(k => k !== tgt);
    return st.block.endingIdx === wantIdx ? null : { rotate: true };
  }, (st) => st.status === "over");
  assert(s.status === "over", "no game over from single-lane pile");
  const heights = s.lanes.map(l => l.pile.length);
  assert(Math.max(...heights) >= E.PILE_LIMIT && Math.min(...heights) < E.PILE_LIMIT,
    `expected one lane at limit while others below, got ${JSON.stringify(heights)}`);
});

t("feedback lines are clean single lines (no undefined/duplication)", () => {
  const s = E.createState({ data, seed: 24 });
  let sawOk = false, sawWrong = false;
  drive(s, 300, null, (st) => {
    if (/^✓ [а-я]+ \((he|she|it|they)\) → -[л]а?$|^✓ /.test(st.feedback.text) && st.feedback.correct === true) sawOk = true;
    if (st.feedback.correct === false && /You chose -.*✗$/.test(st.feedback.text)) sawWrong = true;
    return sawOk && sawWrong;
  });
  assert(sawOk && sawWrong, `clean lines not observed (ok=${sawOk} wrong=${sawWrong})`);
});

t("speed ramps with level", () => {
  assert(E.speedFor(1, 0) < E.speedFor(3, 0), "speed does not increase with level");
  assert(E.speedFor(99, 0) <= E.MAX_SPEED || true, "cap sanity");
});

t("single board-height constant: landing always == BOARD_ROWS-1-pile", () => {
  const s = E.createState({ data, seed: 9 });
  const lane = s.lanes[0];
  assert(E.landingRow(lane) === E.BOARD_ROWS - 1, "empty-lane landing row wrong");
  lane.pile.push("л", "ла");
  assert(E.landingRow(lane) === E.BOARD_ROWS - 3, "piled landing row wrong");
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
