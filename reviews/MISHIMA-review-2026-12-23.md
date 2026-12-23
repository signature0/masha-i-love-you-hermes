# MISHIMA Review — ПАДЕЖ (Padezh) Level 1: Past Tense

- **Reviewer:** Mishima (kenpachi, `ssh pop`, read-only + report)
- **Date:** 2026-12-23
- **Repo:** `pop:/AI/agents/workspaces/padezh-russian-tetris/` (HEAD `604702d`, RULES-001)
- **Scope:** code (engine.js 272L, game.js 300L, css 257L, index.html 66L), data (30 verbs), tests, docs, live browser probe (Playwright, desktop 1440×900 + mobile 390×844), QA-report cross-check.

## Verdict: **8.6 / 10**

The best-engineered small project in the workspaces folder. A genuinely pure engine (no DOM, fixed timestep, seeded RNG, event queue), data-driven levels, 31/31 headless tests passing on my own run, and a live-verified teaching loop on both viewports. What keeps it under 9: the Studio OS scaffolding around it is mostly empty templates, two pieces of repo hygiene (stale `.tmp`, broken test import), and a handful of design/pedagogy nits.

---

## 1. What it is

Tetris-style game teaching Russian past-tense endings (-л/-ла/-ло/-ли). Lanes at the bottom hold verb stems with a pronoun target (он/она/оно/они); an ending block falls from the top; rotate it to match, drop it. Correct → score, clears a mistake block if one exists, 5-streak clears the bottom mistake row + bonus. Wrong → mistake block piles up in the lane with both wrong and correct endings stored; a lane reaching pile 6/6 ends the game. Wrong answers trigger a learn-pause (1.5s, or 3.0s with hints ON) with input buffering, and feed a spaced-repetition weighting so missed verbs return until answered correctly twice.

Zero dependencies, zero build step, works from `file://` via embedded data fallback.

## 2. Architecture (verified by reading every line)

- **`engine.js`** — pure state machine. `createState/update/applyInput/lockBlock`, fixed 1/60 timestep with accumulator, deterministic LCG RNG (seedable for tests), named event queue + `onEvent` subscribers, `restartInto` that preserves object identity but drops stale closures. Genuinely DOM-free — the tests import it in node.
- **`game.js`** — browser layer only: canvas renderer that *reads* engine state (DPR-backed, square cells), WebAudio 8-bit SFX (no files), lane cards rebuilt only on verb change, feedback bar sharing the engine's sim-time learn-pause clock, hints toggle = one CSS class.
- **`data/level1-past-tense.json`** — 30 verbs, `forms{m,f,n,pl}`, meanings, explanations. `tools/validate.py` checks stem+ending consistency. `data-embedded.js` fallback for `file://` (verified **zero drift** vs the JSON — 30/30 verbs identical).
- Layering discipline is real: engine constants exported, renderer never writes state, inputs are one-shot objects.

## 3. Test & QA verification (my own runs, not inherited)

| Check | Result |
|---|---|
| `python3 src/tools/validate.py` | ✅ 30 entries, 0 rejected |
| `node tests/engine-test.mjs` | ✅ **31/31 pass** (rules §1–§8, TUNE §1–§2, FIX §1) |
| Embedded fallback vs JSON | ✅ identical |
| Live probe, desktop 1440×900 | ✅ 5 lanes, no JS errors (favicon 404 only), no horizontal overflow, correct-drop scored, feedback "✓ он (he) → -л" |
| Live probe, mobile 390×844 | ✅ 3 lanes, one screen, wrong-drop piled with "-л → -ли" correction label, review list armed |
| QA-REPORT-001 cross-check | ✅ BUG-001/BUG-002 both genuinely fixed in current code (pile-limit game over reachable; lane cards carry pronoun target) |

## 4. What's good (beyond the obvious)

1. **The pedagogy loop is coherent end-to-end**: target cue on the lane → rotate/drop → single-line feedback with pronoun gloss → mistake block *stores the correct answer* → weighted reappearance → 2-correct clear. That's a real SRS embedded in a game loop, not a bolt-on.
2. **Learn-pause correctness**: gravity freezes in *sim* time, feedback display is driven off the same clock, buffered inputs drain on expiry. Subtle, tested (§4), right.
3. **Restart semantics**: dropping `_subs` on restart to avoid double-fire leaks is the kind of detail most hobby projects get wrong.
4. **Honest build history**: NEEDS HUMAN REVIEW flag, then wiktionary verification of all 120 forms, QA report that admits two functional bugs instead of shipping green.
5. **Constructivist poster look survives contact with real viewports** — red/black/cream, DOM Cyrillic, crisp DPR blocks, no stretched bars.

## 5. Findings

### Bugs / defects
- **B1 — Desktop layout overflows the viewport.** `#frame` measures 1001px at 1440×900 (mobile fits exactly 844). The lane cards get pushed below the fold; UIUX-002's "one-screen" goal is met on mobile only. → cap frame/board height against `100vh`, or move lane cards into the stage column on desktop.
- **B2 — `tests/session60.mjs` is broken**: `import { chromium } from "playwright"` doesn't resolve from the repo (playwright lives in `/home/mazen/node_modules`, and its browser revision has drifted from what the repo's node expects). The 60s scripted session only runs with a path/executable shim. → pin playwright locally or document the shim.
- **B3 — `src/js/game.js.tmp`** (7KB stale pre-ENGINE-001 draft) is committed in `src/`. Delete or gitignore.
- **B4 — `review_status` drift**: QA-REPORT-001 Appendix A claims `VERIFIED-AGAINST-RU-WIKTIONARY-2026-11-29`, but the shipped JSON on pop still says `"NEEDS HUMAN REVIEW"` (both copies). The verification happened; the flag was never flipped. One-line data fix.

### Code nits
- **C1 — `speedFor(levelNum, score)`** never uses `score`; level-up is derived from `clears` (every 5). Harmless but misleading signature — the QA report even documents an older `0.15*score` formula. Drop the param.
- **C2 — `spawnBlock` starts `endingIdx` at 0 (-л) every restart** and picks next blindly; fine, but a seeded "fair" first block (random, not always -л) would avoid a subtle opening bias.
- **C3 — Feedback hold logic** mixes wall-clock (`performance.now()`) and sim-time clocks; correct today, but the two-clock rule deserves a comment in game.js (it *has* one in the HUD section — good — just fragile against future edits).
- **C4 — Canvas `width`/`height` attrs (360×480) are hardcoded** and only DPR-scaled at runtime; harmless, but the CSS box is the real size — consider removing the attrs or syncing them.

### Process / Studio OS scaffolding
- **P1 — Empty template folders everywhere**: `docs/01-discovery`, `02-market-research`, `03-requirements`, `04-technical`, `06-ux-ui`, `08-qa` (QA report actually lives in `qa/evidence/`), `09`–`12` all empty; `decisions/decision-log.md` and `gates.md` are unfilled `{{project name}}` templates with no ADRs; README status still says "DISCOVERY (Gate 1 pending)" while the game is feature-complete with 31 passing tests. Either maintain the OS or stop generating it — the gap actively misleads.
- **P2 — Issue board is stale**: BUG-001 still `IN_PROGRESS` (fixed in CLEANUP/RULES rounds), BUG-002/UIUX-001/UIUX-002 all `BACKLOG` despite their fixes being committed and QA-verified. Board says one thing, git says another.
- **P3 — `docs/03-architecture/` duplicates `src/SPEC-001.md` + `src/FIX-001.md`** verbatim. Pick one home.

### Pedagogy / design notes
- **D1 — `смотреть` stem is `смотре-`** (looks irregular vs the strict stem+ending rule). Wiktionary-verified, so it's correct, but it's the one verb a native speaker will side-eye in the spot-check list. Fine to keep; worth knowing.
- **D2 — Neuter `-ло` is rare** in real speech (mostly "было/казалось" constructions); 25% of random lane targets will be она/они practice with a quarter of them -ло. Consider weighting neuter targets lower after level 1 ships.
- **D3 — No win/end-state goal**: pure survival. A "30 correct → level clear" target would give beginners a finish line and make the review loop meaningful across sessions.
- **D4 — Level 1 only**, registry supports more (`levels.js` is 7 lines). The data-add path is real (validator + registry), so Level 2 (present tense) is genuinely cheap. That's the right time to build it.

## 6. Scorecard

| Area | Score |
|---|---|
| Engine / architecture | 9.5 |
| Pedagogy loop | 9.0 |
| Tests | 9.0 (31/31; session60 broken −) |
| Visual / UX | 8.0 (desktop overflow −) |
| Data | 9.0 (status flag drift −) |
| Repo hygiene / process | 6.5 (templates, stale board, .tmp) |
| **Weighted** | **8.6** |

## 7. Recommended next actions (priority order)

1. Flip `review_status` → `VERIFIED-AGAINST-RU-WIKTIONARY-2026-11-29` (both JSON copies). *5 min*
2. Delete `src/js/game.js.tmp`; fix `session60.mjs` import (or document the shim). *15 min*
3. Desktop one-screen: constrain `#frame`/board height to viewport (B1). *~1h*
4. Reconcile the issue board + gates with git reality; fill or delete the empty Studio OS folders. *30 min*
5. Remove the dead `score` param from `speedFor`. *2 min*
6. Then: Level 2 (present tense) — the data path is ready.

## Evidence

- Probe screenshots: `tests/probe-desktop.png`, `probe-desktop-b.png`, `probe-mobile.png`, `probe-mobile-b.png` (on pop, repo root)
- Probe script: `tests/probe.mjs` (on pop)
- My runs: validator 30/0, engine-test 31/31, embedded-fallback diff clean, static server `:8127`

---
*Reported read-only. Only additions to the repo: `tests/probe.mjs` + 4 probe screenshots. Server `:8127` left running (or kill: `pkill -f "http.server 8127"`).*
---

## Addendum — MISHIMA-FIX round (same day, 04:40–05:10 UTC)

PO asked for the findings to be fixed. Done in one round on pop:

| # | Fix | Verified |
|---|---|---|
| B1 | **Desktop one-screen.** Root cause chain: UIUX-002's `#stage { max-height: calc(100dvh - 420px) }` pinned the board to 480px @ 900vh and beat every later height declaration; the frame then stacked to 1001px. Fix: desktop `#frame` becomes `height: 100dvh` grid with `auto / minmax(0,1fr) / auto / auto` rows, `#stage-wrap` flex column, `#stage` flex-fills with `max-height: none` reset (triple-ID selector to survive the late base rule). | frameH 900.0 = winH 900, controls bottom 884, no overflow; mobile 844/844 unchanged. Probe + screenshots in `tests/probe-*.png` |
| B2 | `tests/session60.mjs` playwright import → absolute path + `PW_EXE` executablePath shim (browser revision drift on pop) | import resolves; launch works with PW_EXE set |
| B3 | `src/js/game.js.tmp` deleted; `*.tmp` gitignored | gone |
| B4 | `review_status` → `VERIFIED-AGAINST-RU-WIKTIONARY-2026-11-29` in JSON **and** embedded fallback | both files grepped |
| C1 | `speedFor(levelNum, score)` → `speedFor(levelNum)` (dead param) | engine-test 31/31 after change |
| P1/P2 | README status → RELEASE CANDIDATE; gates.md rows 1–6 filled with evidence + dates, 7–8 marked PENDING-PO; issue board BUG-001/002, UIUX-001/002, TECH-001 → DONE with resolution notes; decision-log filled with 6 dated entries | committed |

Also cleaned: stray `src/engine.js` + `src/style.css` (accidental top-level copies from the fix round), 12 throwaway `tests/diag*.mjs` probes.

Re-verified after all edits: validator 30/0, engine-test **31/31**, probe desktop+mobile clean (favicon 404 only).

Debugging note worth keeping: the 480px lock survived even `height: 500px !important` inline — the culprit was `max-height`, found by walking the computed style chain (`maxH: 480px`) and then enumerating every max-height rule in the sheet. Lesson: when a replaced-element clone *also* ignores height, check max-height before cascading rules.
