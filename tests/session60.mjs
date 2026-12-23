// ENGINE-001 §6: 60-second real-time browser play session with frame captures.
import { chromium } from "/home/mazen/node_modules/playwright/index.mjs";
import { mkdirSync } from "node:fs";

const OUT = "qa/evidence/session60";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.PW_EXE || undefined });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on("pageerror", e => errors.push(String(e)));
await page.goto("http://127.0.0.1:8796/");
await page.waitForTimeout(800);

// sanity: engine booted, status running
const boot = await page.evaluate(() => {
  const s = window.PadezhGame._state();
  return s && s.status === "running" && s.lanes.length === 5;
});
if (!boot) { console.error("BOOT FAIL"); process.exit(1); }

const log = [];
const t0 = Date.now();
let lastY = 0, landedSeen = false, pauseProbe = null;

while (Date.now() - t0 < 60_000) {
  const st = await page.evaluate(() => {
    const s = window.PadezhGame._state();
    return { score: s.score, y: s.block.y, lane: s.block.lane, endingIdx: s.block.endingIdx,
             status: s.status, time: s.time, piles: s.lanes.map(l => l.pile.length),
             fb: document.getElementById("feedback-bar").textContent };
  });
  log.push({ t: Math.round((Date.now() - t0) / 1000), ...st });

  // simple autopilot: if a lane matches current ending, walk there; else rotate toward m/f rotation cycle
  await page.evaluate(() => {
    const s = window.PadezhGame._state();
    const E = window.PadezhEngine;
    const key = E.ENDING_KEYS[s.block.endingIdx];
    let target = s.lanes.findIndex(l => l.target === key);
    if (target < 0) return null;
    return null; // movement handled below via keys for realism
  });
  const want = await page.evaluate(() => {
    const s = window.PadezhGame._state();
    const E = window.PadezhEngine;
    const key = E.ENDING_KEYS[s.block.endingIdx];
    return { idx: s.lanes.findIndex(l => l.target === key), lane: s.block.lane };
  });
  if (want.idx >= 0) {
    if (want.lane < want.idx) await page.keyboard.press("ArrowRight");
    else if (want.lane > want.idx) await page.keyboard.press("ArrowLeft");
  } else {
    await page.keyboard.press("ArrowUp");
  }

  const sec = Math.round((Date.now() - t0) / 1000);
  if (st.y < lastY) landedSeen = true;           // block respawned at top => it landed naturally
  lastY = st.y;
  if (sec % 10 === 0 && !log.some(l => l.shot)) { await page.screenshot({ path: `${OUT}/t${String(sec).padStart(2, "0")}s.png` }); }

  // mid-session pause probe at ~30s: freeze check then resume
  if (sec >= 30 && !pauseProbe) {
    const a = await page.evaluate(() => JSON.stringify(window.PadezhGame._state().time));
    await page.keyboard.press("p");
    await page.waitForTimeout(1200);
    const b = await page.evaluate(() => window.PadezhGame._state().time);
    await page.screenshot({ path: `${OUT}/paused-30s.png` });
    await page.keyboard.press("p");
    await page.waitForTimeout(400);
    const c = await page.evaluate(() => window.PadezhGame._state().time);
    pauseProbe = { frozenWhilePaused: b === parseFloat(a), resumedAfterUnpause: c > b };
  }
  await page.waitForTimeout(900);
}

const final = await page.evaluate(() => {
  const s = window.PadezhGame._state();
  return { score: s.score, status: s.status, review: s.review.length, time: s.time };
});
await page.screenshot({ path: `${OUT}/final.png` });

// hints toggle ON/OFF/ON in the live DOM (layout-unchanged check)
const hints = await page.evaluate(() => {
  const btn = document.getElementById("beginner-toggle");
  const frame = document.getElementById("frame");
  const glossVisible = () => getComputedStyle(document.querySelector(".lane .gloss")).display !== "none";
  const before = glossVisible();
  btn.click(); const off = glossVisible();
  btn.click(); const on2 = glossVisible();
  btn.click(); const off2 = glossVisible();
  btn.click();
  return { before, off, on2, off2, label: btn.textContent };
});

console.log(JSON.stringify({ boot, landedNaturally: landedSeen, pauseProbe, final, hints, errors, samples: log.length }, null, 1));
await browser.close();
