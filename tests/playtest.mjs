// Real playthrough: the bot reads lane targets + block ending from engine state
// and answers CORRECTLY (rotate to match), sometimes deliberately wrong.
import { chromium } from "/home/mazen/node_modules/playwright/index.mjs";
const browser = await chromium.launch({ executablePath: process.env.PW_EXE });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", e => errors.push(String(e.message)));
await page.goto("http://127.0.0.1:8127/src/index.html?nc=" + Date.now());
await page.waitForTimeout(600);

// helper injected: what does the bot need?
const plan = await page.evaluate(() => {
  const s = window.PadezhGame._state();
  return {
    endings: window.PadezhEngine.ENDINGS,
    keys: window.PadezhEngine.ENDING_KEYS,
    lanes: s.lanes.map(l => ({ verb: l.verb.infinitive, target: l.target })),
    block: { lane: s.block.lane, endingIdx: s.block.endingIdx },
    laneCount: s.lanes.length
  };
});
console.log("START", JSON.stringify(plan));

// Bot loop: for each drop, pick a lane whose target matches current block ending
// (move via engine input), else rotate. Use keyboard for realism.
async function botTurn(wantCorrect) {
  const info = await page.evaluate(() => {
    const s = window.PadezhGame._state();
    return {
      status: s.status, lane: s.block.lane, idx: s.block.endingIdx,
      targets: s.lanes.map(l => l.target),
      learning: window.PadezhEngine.learning(s),
      lanes: s.lanes.length
    };
  });
  if (info.status !== "running") return info.status;
  // find a lane with matching target (or any if wantCorrect false -> pick wrong lane)
  const END_KEY_ORDER = ["m", "f", "n", "pl"]; // index-aligned with ENDINGS
  const curKey = END_KEY_ORDER[info.idx];
  let lane = -1;
  if (wantCorrect) lane = info.targets.indexOf(curKey);
  if (lane < 0) {
    // no matching lane: rotate until one exists or wrap
    for (let r = 0; r < 4; r++) {
      await page.keyboard.press("ArrowUp");
      await page.waitForTimeout(60);
      const n = await page.evaluate(() => window.PadezhGame._state().block.endingIdx);
      const nk = END_KEY_ORDER[n];
      lane = info.targets.indexOf(nk);
      if (lane >= 0) break;
    }
  }
  if (lane < 0) {
    // no lane matches the current ending: pick any lane, then rotate the ending
    // to something that does NOT match it (guaranteed wrong answer)
    lane = 0;
    const cur = await page.evaluate(() => window.PadezhGame._state().block.lane);
    let g2 = 0;
    while (cur !== lane && g2++ < 8) {
      const c = await page.evaluate(() => window.PadezhGame._state().block.lane);
      if (c === lane) break;
      await page.keyboard.press(c < lane ? "ArrowRight" : "ArrowLeft");
      await page.waitForTimeout(60);
    }
    const wrongKey = info.targets[lane] === "m" ? "f" : "m";
    const wrongIdx = END_KEY_ORDER.indexOf(wrongKey);
    const curIdx = await page.evaluate(() => window.PadezhGame._state().block.endingIdx);
    for (let r = 0; r < 4; r++) {
      const ci = await page.evaluate(() => window.PadezhGame._state().block.endingIdx);
      if (ci === wrongIdx) break;
      await page.keyboard.press("ArrowUp");
      await page.waitForTimeout(60);
    }
  }
  // move to lane
  let guard = 0;
  while (info.lane !== lane && guard++ < 8) {
    const cur = await page.evaluate(() => window.PadezhGame._state().block.lane);
    if (cur === lane) break;
    await page.keyboard.press(cur < lane ? "ArrowRight" : "ArrowLeft");
    await page.waitForTimeout(60);
  }
  // soft drop to land fast
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(30);
    const landed = await page.evaluate(() => window.PadezhGame._state().block.y <= 0.01);
    if (landed) break;
  }
  await page.waitForTimeout(350);
  return "ok";
}

// Phase 1: 10 correct answers (test streak bonus at 5)
let log = [];
for (let i = 0; i < 10; i++) {
  const r = await botTurn(true);
  const st = await page.evaluate(() => {
    const s = window.PadezhGame._state();
    return { score: s.score, streak: s.streak, clears: s.clears, level: s.level, piles: s.lanes.map(l => l.pile.length) };
  });
  log.push(`drop${i + 1}: ${r} -> score=${st.score} streak=${st.streak} lvl=${st.level} piles=[${st.piles}]`);
  if (r !== "ok") break;
}
console.log(log.join("\n"));

// Phase 2: deliberate wrong answers until game over (check mistake blocks + review + gameover)
let wrongCount = 0;
for (let i = 0; i < 40; i++) {
  const r = await botTurn(false);
  const st = await page.evaluate(() => {
    const s = window.PadezhGame._state();
    return { status: s.status, score: s.score, review: s.review.length,
      piles: s.lanes.map(l => l.pile.length),
      fb: s.feedback.text, goHidden: document.getElementById("gameover").hidden };
  });
  wrongCount++;
  console.log(`wrong${wrongCount}: status=${st.status} piles=[${st.piles}] review=${st.review} fb="${st.fb.slice(0, 50)}" go=${st.goHidden ? "hidden" : "SHOWN"}`);
  if (st.status === "over") {
    await page.screenshot({ path: "tests/play-gameover.png" });
    break;
  }
}
console.log("JS errors:", errors.length ? errors : "none");
await browser.close();
