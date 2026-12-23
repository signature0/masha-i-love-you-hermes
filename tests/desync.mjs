// Hypothesis: syncLaneCards() rebuilds a card when verb|target changes, but the
// player reads the OLD card while the block aims at the NEW target -> correct drops feel wrong.
import { chromium } from "/home/mazen/node_modules/playwright/index.mjs";
const browser = await chromium.launch({ executablePath: process.env.PW_EXE });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto("http://127.0.0.1:8127/src/index.html?nc=" + Date.now());
await page.waitForTimeout(600);

// Instrument: log every answerCorrect/answerWrong + lane card content at lock time
const res = await page.evaluate(async () => {
  const E = window.PadezhEngine;
  const s = window.PadezhGame._state();
  const log = [];
  const cardText = (i) => {
    const el = document.querySelectorAll("#lanes .lane")[i];
    return el ? el.textContent.replace(/\s+/g, " ").trim() : "?";
  };
  E.onEvent(s, (e) => {
    if (e.ev === "answerCorrect" || e.ev === "answerWrong") {
      log.push({ ev: e.ev, lane: e.lane, verb: e.verb, cardAtLock: cardText(e.lane),
                 engineTarget: s.lanes[e.lane].target, engineVerb: s.lanes[e.lane].verb.infinitive });
    }
  });
  // drive 40 updates: each turn, read engine target, aim block at a matching lane, soft-drop
  const KEY = { m: 0, f: 1, n: 2, pl: 3 };
  for (let turn = 0; turn < 25; turn++) {
    // wait for learn pause to end
    let guard = 0;
    while (E.learning(s) && guard++ < 400) E.update(s, null, 1 / 60);
    if (s.status !== "running") break;
    const wantKey = E.ENDING_KEYS[s.block.endingIdx];
    // rotate to a key that HAS a matching lane
    let target = -1;
    for (let r = 0; r < 4; r++) {
      const k = E.ENDING_KEYS[s.block.endingIdx];
      target = s.lanes.findIndex(l => l.target === k);
      if (target >= 0) break;
      E.update(s, { rotate: true }, 0);
    }
    if (target < 0) { E.update(s, { softDrop: true }, 1 / 60); continue; }
    // move to target lane
    let g2 = 0;
    while (s.block.lane !== target && g2++ < 6) {
      E.update(s, { [s.block.lane < target ? "right" : "left"]: true }, 0);
    }
    // drop: run updates until block locks (y back to 0 = new block spawned)
    const startIdx = s.block.endingIdx;
    let g3 = 0;
    while (g3++ < 2000) {
      E.update(s, { softDrop: true }, 1 / 60);
      if (s.block.endingIdx !== startIdx || s.block.y === 0) break; // locked & respawned
      if (s.status !== "running") break;
    }
    // let events settle
    E.update(s, null, 1 / 60);
  }
  return { log, score: s.score, clears: s.clears };
});
console.log(JSON.stringify(res, null, 1));
await browser.close();
