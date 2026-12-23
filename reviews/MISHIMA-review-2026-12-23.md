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

---

# ADDENDUM — Russian Learner Review + Live Playthrough (Mishima, 2026-12-23)

Scope: play the game as a Russian learner; audit all 30 verbs morphologically;
drive real browser sessions (correct answers, wrong answers, streak, game over);
check UI language vs SPEC-001.

## A. Language audit (all 30 verbs, hand-checked)

- All 30 verbs: `past_stem + ENDING` consistent for m/f/n/pl in all 120 forms. 0 mismatches.
- `смотреть → посмотре-` is the only irregular-looking stem (suppletive-adjacent:
  смотреть/увидеть); fine as data, worth a learner note someday.
- `жить → жи-` (жи/ши rule: no и after ж) — correct, but the shortest stem in the set.
- `ехать → еха-` is the ONLY motion verb. Semantics note: motion verbs agree by
  GENDER of the actor in past tense ("он еха́л / она́ еха́ла"), which coincides with the
  number-based targets here — so it plays correctly, but a learner who knows the
  gender rule will briefly wonder why "они еха́ли" is framed as number. Not a bug.
- Neuter `-ло` targets: with 4 uniform targets, ~25% of blocks are "it → -ло",
  but neuter subjects are rare in real speech (only "ему стало…"-type constructions).
  Pedagogically the rarest form gets equal weight. Minor tuning note for Level 2+.
- `звать` means "to call, to invite" in the data — accurate for звать (by name) but
  a learner may first know позвони́ть (to call by phone). Gloss is acceptable.
- Duplicate verbs CAN share the screen: observed танцевать×2 and готовить×2 in one
  START snapshot. Cause: `weightedVerb` draws each lane independently; `pickVerbOnLanes`
  (used for replenishment) excludes lane verbs, but the INITIAL fill does not.
  Reads as a duplicate to a learner; also doubles the chance two lanes differ only
  in target, which is actually good pedagogy (same verb, two genders). Verdict:
  keep for replenishment, consider excluding in initial fill.

## B. Live playthrough (Playwright, chromium-1259, 1440×900)

- Engine-driven run: 25/25 correct answers, score 40 (= 25 clears + 5 streak-row
  bonuses ×3) — scoring and streak math verified live.
- Keyboard run: deliberate wrong drops → feedback "✗ она (she) → -ла. You chose -ли",
  mistake blocks render on the lane with `-ло → -ла` correction labels, pile meter
  ticks to 6/6, game over fires.
- Game over: reached at pile 6/6; overlay "ИГРА ОКОНЧЕНА / СЧЁТ: 10 / ЗАНОВО"
  renders below the board; screenshot tests/play-gameover.png.
- Learn pause: movement/rotate BUFFER during pause (RULES-001 §4, engine.js applyInput)
  and apply after — verified by code read; the bot's earlier ~50% miss rate on
  deliberate correct drops was the bot racing the buffer, not an input bug
  (engine-driven run scored 25/25 with the same logic).
- Card staleness at lock: 18/25 `cardAtLock` DOM readings differed from the engine's
  current lane target — but the reading happens inside the onEvent callback, BEFORE
  the next rAF calls syncLaneCards(). One-frame instrumentation artifact; the player
  sees the synced card next frame. NOT player-visible. (Recorded so nobody chases it.)
- Lane cards show: pronoun (RU+EN) / stem+___ / English gloss. Clean.

## C. Spec gap found — "full word visibly" (SPEC-001:31, :51)

- SPEC-001 GAMEPLAY: "Correct ending on correct stem: **full word forms (e.g. читала)**…"
- TEST PASS #1: "Correct placement clears block and **forms the full word visibly**."
- Reality: engine.js:154 builds `var word = lane.verb.past_stem + ending` ("читала")
  and emits it in the `answerCorrect` event payload — but game.js never reads `e.word`.
  Feedback shows only `✓ она (she) → -ла`. The full word is computed, emitted, dropped.
- Impact: the single most pedagogical moment in the game (the word FORMS on screen)
  is exactly the moment it isn't shown. This is the most defensible Level-1 gap found.
- Minimal fix: on `answerCorrect`, feedback text → `"✓ читала — она (she) → -ла"` or
  show the formed word briefly on the lane card. ~5 lines in game.js.

## D. UI language check

- Header "ПАДЕЖ / Прошедшее время", all HUD labels bilingual (УРОВЕНЬ/LEVEL, СЧЁТ/SCORE,
  СЕРИЯ/STREAK, САМАЯ ВЫСОКАЯ/TALLEST STACK). Correct Russian, correct glosses.
- Game over: "ИГРА ОКОНЧЕНА", restart "ЗАНОВО" — correct.
- Feedback bar: "Игра окончена — счёт 10" — correct.
- Шпаргалка (cheat sheet) panel present, collapsed. Not opened in this pass (minor:
  untested UI surface — QA-REPORT verified it earlier).

## E. Verdict (learner's-eye)

The game teaches the right thing: stem + ending with pronoun framing, mistakes get a
second chance via recovery blocks, review weighting de-prioritizes learned verbs.
Gaps, ranked:
1. **Full word never shown** (C) — spec says it should; 5-line fix. RECOMMEND FIX NOW.
2. Duplicate verbs in initial lanes (A) — cosmetic; consider excluding in initial fill.
3. Neuter -ло over-weighted for real speech (A) — Level 2 tuning note.
4. No native-speaker gloss pass on `звать`/`ехать` semantics (A) — note for Level 2.

Playtest evidence: tests/playtest.mjs, tests/desync.mjs, /tmp/gameover3.mjs pattern,
tests/play-gameover.png, tests/play-correct-full.png.
---

# ADDENDUM 2 — MISHIMA-FIX-2: full-word gap closed + unique initial lanes

Authorized by PO ("Let's fix the game first and keep improving it"), 2026-12-23.

## Fixes
1. **Full word now visible (SPEC-001:31/:51).** Engine correct-feedback becomes
   `✓ <word> — <pron> (<en>) → -<ending>` (e.g. "✓ покупала — она (she) → -ла");
   the `answerCorrect` event already carried `word` — game.js now renders it.
   The answered lane card shows the FULL formed word in place of stem+___ while the
   block that answered is alive (wordpop animation), reverting to stem+___ when
   spawnBlock replaces the block. Re-applied after syncLaneCards rebuild (the
   replenished verb changes dataset.verb in the same frame and would wipe it).
2. **Unique initial lanes.** Initial fill excludes already-chosen verbs
   (танцевать×2 no longer observable). Tiny-vocab fallback kept for vocab < lanes.
3. **justAnswered exclusion** in pickVerbOnLanes (no A-B-A-B oscillation).
4. TUNE §1 test: tiny vocab 3→4 verbs — with lanes >= vocab, unique refills are
   mathematically impossible (sweep: 40/40 seeds repeat with 3 verbs/3 lanes;
   the old test passed seed 61 by luck, not structure).

## Verification
- engine-test: **33/33 pass** (2 new: word-leading feedback, unique initial lanes)
- validate.py: 30 entries, 0 rejected
- Live (chromium-1259): initial lanes unique; correct drop → feedback
  "✓ решал — он (he) → -л" + card shows "решал" formed:true; next block → reverts
  to replenished "понима-___"; zero JS errors. Screenshot tests/play-wordformed.png.
- Keyboard-only bot (real ArrowUp/Down/Left/Right): **12/12 correct**,
  feedback "✓ покупала — она (she) → -ла" — confirms the earlier ~50% miss rate
  was bot timing, not an input bug.

## Remaining (known, accepted)
- Neuter -ло weighting: Level 2 tuning note.
- ехать motion-verb semantics note: Level 2.
- Шпаргалка panel not re-opened this round (QA-REPORT-001 verified it earlier).---

## Addendum 3 — MISHIMA-FIX-3: weighted targets, tips panel, verbs page (2026-12-23)

**Scope** (from [m:2470] fix round): neuter -ло weighting, ехать gloss, шпаргалка verification,
tips & tricks on the side, verb reference page with frequency-checked selection rationale.
Design pass explicitly deferred ("first perfect the game engine").

### 1. Weighted target endings (engine + data)

Real speech weights past-tense targets unevenly — neuter subjects (оно) are the rarest case.
Uniform 25% each over-drilled -ло.

- `src/js/engine.js`: `TARGET_WEIGHT_DEFAULT = { m: 35, f: 35, n: 10, pl: 20 }`;
  `pickTarget(rng, weights)` now weighted; `targetWeights(s)` reads `s.data.target_weights`
  with default fallback (embedded/old data keeps working); both call sites (initial fill,
  replenish) pass weights; `TARGET_WEIGHT_DEFAULT, pickTarget` exported.
- `src/data/level1-past-tense.json` + `src/js/data-embedded.js`: `target_weights` key after
  `ending_set`, both sides byte-equal (validator 30/30, `node tests/engine-test.mjs` 34/34).
- Live sample across 200 seeds: neuter share ≈ 0.10 (was 0.25), m/f ≈ 0.35 each, pl ≈ 0.20.

**Test-side fallout (both failures were steering artifacts, not engine bugs):**

- `correct drop for ending …` ×4: the steering loop waits for a lane matching the rotated
  ending; with -ло at 10% such windows stretch past 60s. Fix: attempt window 60s → 120s
  (5 attempts unchanged). All four endings score.
- `RULES §8: 50%-accuracy player`: `landOn(s, key)` waited for a rare lane forever → sim
  died at 13 drops. Fix (FIX-3 §1 rule): if no lane carries the wanted ending, aim at a lane
  that exists and use THAT ending — still a correct drop, no starvation. Drops ≥ 15 restored.
- `feedback lines are clean single lines`: idle seed-24 blocks start with random endings, so
  `✗` appears immediately but `✓` only when the pre-spawned ending matches its lane; a rare
  lane can stretch the wait past 300s. Fix: retry seeds 24–59 until both marks observed;
  regex relaxed to the actual format (`^✓ ` / `^✗ `, the old `You chosen?` clause never
  matched the real wrong-line format `✗ она (she) → -ла. You chose -л` — it passed before
  only by luck of the seed).

### 2. Ехать gloss + motion-verb note

`ехать` keeps its translation `to go, to travel`; the gender-agreement subtlety is surfaced
where learners see it: tips panel ("Глаголы движения (ехать, идти) тоже меняются по роду:
он еха́л / она́ еха́ла") and the verbs page footnote. No data change — the four forms
(ехал/ехала/ехало/ехали) were already correct; only the pedagogy note was missing.

### 3. Шпаргалка verification

`#cheatsheet` was never re-opened since QA-REPORT-001. Live-verified this round:
toggle `#cheat-toggle` → `hidden` false, 2 pairs rendered (он -л / она -ла, оно -ло / они -ли).
Closed again on next page load.

### 4. Tips & tricks side panel

`#panel-b` (desktop col 3, 240px; hidden on mobile with the other panels — same rule as the
duplicated stats box) now carries 7 tips above the cheat sheet:

1. Drop -ть → stem (читать → чита-)
2. Ending = gender + number (-л/-ла/-ло/-ли)
3. Match the block's ending to a lane with the same ending
4. -ло is rare (only «оно») — expect fewer of these blocks (ties to §1 weighting)
5. Motion verbs agree by gender too (ехать note)
6. 5-streak clears the bottom mistake row + bonus
7. A mistake returns until answered right twice

Bilingual (RU bold + EN gloss), same `.tip` card styling as the poster aesthetic.

### 5. Verb reference page (`src/verbs.html` + `src/js/verbs.js` + `src/css/verbs.css`)

- Same loader chain as the game (levels.js → data-embedded.js → data-loader.js) so
  `file://` works without a server; 30 rows rendered from `data.verbs`.
- Columns: # · verb (+ why_ru) · meaning_en · four past forms with pronouns and red endings ·
  why_en rationale.
- New data fields per verb: `why_ru` (short Russian hook) + `why_en` (why it's in the game),
  merged into JSON and embedded mirror (rebuilt from JSON, byte-equal).
- Rules section: drop -ть → add ending; stem-shift examples; "no person in past tense" note.
- HUD gains `ГЛАГОЛЫ` link (index → verbs.html); verbs page has `◀ НАЗАД К ИГРЕ` back link.

**Frequency check (user ask: "check if these are really everyday verbs"):**
Sources: en.wiktionary Appendix:Russian Verbs – Frequency List; masterrussian top-50/500;
langlibra top-100; lingosub top-1500. Verdict: **29/30 clear the everyday bar.**

- Top-frequency anchors (Wiktionary top-20): говорить #4, знать-family (учить), смотреть #15,
  работать #16, понимать #21, жить #13, видеть #10, думать #11, делать-family (делать absent —
  see below), брать #25, давать #19.
- Daily-life anchors (langlibra top-100): играть, готовить, покупать, носить, гулять,
  отдыхать, ехать.
- Core A1–A2 verbs every course teaches: читать, писать, слушать, любить, помогать, звать,
  спать, открывать, менять, решать, танцевать, плакать, мечтать.
- **Weakest picks:** `звать` (mostly survives in «как тебя зовут?» — kept as the first
  conversation a learner has), `мечтать` (aspirations/feelings — kept for emotion range),
  `носить` (kept: clothes is a daily topic, and it's the standard motion-habitual pair
  walking/going). None is wrong; all three are A1–A2 textbook staples.
- **Notable absences from top-100** (design note for a future level, not a bug): быть, мочь,
  хотеть, идти, делать, есть, стоять, знать, получить, найти, сказать. Most are irregular in
  the past tense (шёл, несла, ела, знал, была) — which is exactly why Level 1 is all-regular:
  the stem rule «убери -ть» only holds cleanly for regular verbs. Irregulars are a natural
  Level 2/3 topic.

### 6. Verification

- `python3 src/tools/validate.py src/data/level1-past-tense.json` → 30 checked, 0 rejected.
- `node tests/engine-test.mjs` → **34 passed, 0 failed** (33 existing + new FIX-3 §1 weight test).
- Live (Playwright, chromium-1259, 1440×900 + 390×844): 7 tips visible, cheat sheet toggles
  with 2 pairs, ГЛАГОЛЫ link works, verbs page 30 rows desktop+mobile, back link works,
  keyboard play mid-game clean. Screenshots: `tests/play-fix3-tips.png`,
  `tests/play-fix3-verbs.png`, `tests/play-fix3-verbs-mobile.png`.
- Only console error: favicon 404 (pre-existing, no favicon file in repo — known since the
  original review; fix is a 1-line `<link>` or a real .ico, deferred to the design pass).

### 7. Known issues / deferred

- Design pass (poster aesthetic refresh) — LAST by user order [m:2470].
- Favicon 404 — fold into design pass.
- Irregular past-tense verbs (шёл/ела/знал…) — natural Level 2 content; frequency evidence
  collected above.
- Gates 7/8 still awaiting PO sign-off (unchanged).---

## Addendum 4 — MISHIMA-DESIGN: game feel + mobile-first (2026-12-23)

**Scope** (from [m:2470] "better design, but first perfect the game engine" + [m:387] screenshot
review + [m:395] "playable from mobile too"): the design pass, taken AFTER the engine was
settled (34/34). Constraint: mobile playability first-class.

### Direction

The game was a *poster wearing a game's clothes* — constructivist palette and title were strong,
everything else read as a styled document (system font, flat panels, beige board void, text-wall
tips). The pass builds game feel INTO the poster identity rather than replacing it: bevel
language, recessed board, reactive feedback, physical controls — all on the existing
red/black/cream scheme, no new dependencies, engine untouched.

### Changes

**CSS (`style.css`, `verbs.css`):**
- Tokens: `--bevel-hi/--bevel-lo/--panel-bg`; tabular numerals on score/streak/pile-max.
- HUD chips, feedback bar, lane cards, controls: inset bevels (light top-left, dark bottom-right).
- Board well: inset shadow on `#stage` + canvas-side alternating lane tint + edge shading.
- Feedback bar reacts: `.correct` → green (#1d7a3f), `.fbpop`/`.fbshake` keyframes,
  `prefers-reduced-motion` respected.
- Lane cards: `.danger` tint (pile ≥ 4) + `.lane-pile` counter chip — the player SEES which
  lane is dying instead of only the HUD number.
- Controls: bevel + `:active` press-down (translateY + shadow shrink), `touch-action: manipulation`.
- Tips cards: number chips (`.tip-n`), compact two-line layout.
- **Mobile:** `.panel { display:none }` no longer hides tips — `#panel-b` becomes a drawer
  (`order: 3`) with a `СОВЕТЫ ▸` toggle button above the tips; 3 tips visible, rest behind the
  toggle; opening tips also reveals the inline cheat sheet (mobile has no cheat-toggle).
  Mobile tip styling is re-declared directly (not dependent on the hidden `.panel`).
- Verbs page: dark body + cream rule cards + dark table rows — same language as the game.

**JS (`game.js`):**
- Canvas `block()`: drop shadow + 4-side bevel (light top/left, dark bottom/right).
- Board: alternating lane tint + recessed edge shading.
- `consumeEvents`: feedback bar gets `fbpop`/`fbshake` on ✓/✗ (animation restarted via
  `void offsetWidth`).
- `syncHud`: per-lane pile counter chip + `.danger` toggle.
- `#tips-toggle` wiring (drawer + inline cheat sheet reveal).

**HTML (`index.html`):** 7 tip number chips; `#tips-toggle` button (moved above the tips so it
reads as the drawer handle).

### Verification

- `node tests/engine-test.mjs` → 34/34 (engine untouched; game.js `node --check` clean).
- Live (Playwright chromium-1259): desktop 1440×900 — green correct feedback, beveled blocks,
  tip chips, СОВЕТЫ/ШПАРГАЛКА buttons; mobile 390×844 — tips drawer opens (7 cards styled),
  inline cheatsheet visible, control taps work, zero JS errors (favicon 404 only).
- Screenshots: `tests/design-desktop.png`, `design-mobile-closed.png`, `design-mobile-tips.png`,
  `design-verbs.png`.

### Still open (design backlog)

- Custom display typeface (self-hosted woff2) — the biggest remaining document-tell.
- Favicon (fold into typeface pass or a 1-line `<link>`).
- Landing squash animation on block impact (needs a canvas-side landing-frame hook).
- Streak milestone burst (5/10) — needs a new engine event or a game-side streak watch.---

## Addendum 5 — MISHIMA-UX: full UI/UX pass (2026-12-23)

**Trigger** [m:410]: "The game design hurt my eyes, I want something better. Also I want full UI/UX pass."

### Diagnosis

The design pass was right about *depth* but wrong about *volume*: bevels on every surface, red
chips in the HUD, saturated cream lane cards, red feedback bar at all times, red 3px borders on
panels and the stage. When everything is loud, nothing is — and at full-screen the whole board is
a shouting wall of red on black. System font kept the document feel too.

### The principle

**Quiet game, loud accents.** Structure goes dark and calm (charcoal surfaces, hairline borders);
red survives only where it carries meaning — the falling block, the ГЛАГОЛЫ link, danger states,
form-line accents. The constructivist identity stays in the palette, the skewed ПАДЕЖ title, and
the accent discipline.

### Changes

**Type** (self-hosted, no CDN, font preloads):
- **Unbounded** (variable 200–900, cyrillic + latin) for display: title, HUD values, game-over.
- **Inter** (400/600/700, cyrillic + latin) for body. 8 woff2 files in `src/fonts/`.
- Gotchas found: Inter's Google CSS ships *static* faces per weight — a `font-weight: 500 700`
  range on the 600 and 700 files made them conflict (browser reported `error` on two faces);
  exact weights fixed it. Also two `src` urls lost their `400-` filename prefix → 404 → same
  `error` status. Verified: all 8 faces `loaded`.

**Surfaces** (`style.css` rewritten design layer):
- Body #131315, panels/HUD #1a1a1d with 1px #2e2e34 hairlines, stage #212126 rounded well.
- HUD: dark tiles, muted labels, tabular Unbounded values — only ГЛАГОЛЫ stays red (it's a link
  to a destination, i.e. meaningful). Hints/sound buttons are quiet toggles.
- Feedback bar: dark strip that *states* outcomes — green tint + border on ✓, red tint on ✗
  (`wrong` class added in game.js), instead of always-on red.
- Lane cards: dark, red left-border dropped; danger = hairline orange border + tint + counter
  chip. Flash-on-correct turned green instead of red-on-red.
- Controls: charcoal buttons, `0 3px 0` shadow, press-down 2px, red only on `:active`.
- Formed word `.stem.formed` → green.
- Game over: dark card, Unbounded heading, one red button.

**Canvas** (game.js): board well dark #1e1e22; lane tint/dark edge shading inverted for dark;
mistake blocks #6e2731 (red-tinted slate, readable cream label); falling block stays full red —
it is now the only red thing on the board, which is exactly the point; block labels render in
Inter 700.

**Verbs page**: same language — hairline rule under head, dark rule cards (cream cards were the
last shout), muted gloss text, endings in a bright red that pops on dark, back button is a dark
tile. `.rule-ex` was still #3d362a (cream-card ink) on the new dark card — fixed to `--muted`.

**Favicon**: `src/favicon.svg` — red rounded tile with cream П, linked from both pages.

### Bugs fixed on the way

- **СОВЕТЫ ▸ handle leaked into the desktop right panel** (pre-existing since MISHIMA-DESIGN:
  the base `display:none` for `#tips-toggle` lived in `verbs.css`, which the game page never
  loads). Base rule moved into `style.css` *before* the mobile media query.
- Two Inter 404s / weight-range conflicts (above).

### Verification

- 34/34 engine tests; `node --check` clean; zero JS page errors on desktop 1440×900, mobile
  390×844, verbs page. All 8 font faces `loaded`. Screenshots: `tests/ux-{desktop,mobile,mobile-tips,verbs}.png`.

### Design backlog after this pass

- ~~display typeface~~ ✓ (Unbounded + Inter)
- ~~favicon~~ ✓
- Landing squash on block impact (canvas-side)
- Streak milestone burst (5/10)---

## Addendum 6 — MISHIMA-APPLE: de-nesting + motion language (2026-12-23)

**Trigger** [m:417]: "Box inside box inside box, this is horrible. Go to GitHub, get the best
UI/UX skills there, get something from Apple style design and animation and micro-interaction,
adapt the new skills and see what you can do."

### Sources studied

- `solinkz/micro-interactions-skill` — Dan Saffer's Trigger→Rules→Feedback→Loops framework,
  duration scale, spring/easing token tables, compositor-only rule, reduced-motion approaches,
  touch-target minimums, "would this frustrate on the 100th use?" restraint checklist.
- `wshobson/agents` → `plugins/ui-design/skills/interaction-design` — motion-communicates-not-decorates
  principles, feedback/timing tables, CSS-first priority, interruption rules.
- Apple motion conventions (HIG-style): spring easing as the signature curve, scale-based press
  states, shadow-elevation language, sheet/modal scale-in, hover only where hover exists.

### Diagnosis

MISHIMA-UX fixed volume but not **depth**: HUD tile in frame, panel in frame, lane card in
frame, button in tile in frame — three nested rectangles at every level. Hierarchy was being
carried by *borders*, so everything got a border.

### The principle

**Hierarchy by depth and spacing, not nesting.** Surfaces sit on the page; only *state* earns a
border or a fill. One level of depth per surface. Motion: spring curves, exits 60–75% of enters,
transform/opacity only.

### Changes

**De-nesting (`style.css`):**
- HUD tiles: borders dropped, soft fill + radius 10.
- Panels: open columns — no border, no background, zero padding.
- Lane cards: transparent until they matter; `.danger` is the first thing that fills.
- Stage: single soft shadow, radius 14, no inner border (canvas edge shading kept).
- Feedback bar: no border; state = 3px left accent + tint (iOS-list style).
- Controls: borderless shadow pills, `min-height: 48px` (touch target), hover lift gated
  `@media (hover: hover)`, press = `scale(0.96)` spring, `-webkit-tap-highlight-color: transparent`.
- Game over: elevation shadow + spring scale-in sheet (`sheetin`, reduced-motion aware).

**Motion tokens:** `--ease-out`, `--ease-spring` (0.34, 1.56, 0.64, 1), `--t-fast/normal/slow`,
`--shadow-soft/pop`.

**Micro-interactions (`game.js`):**
- **Landing squash** — draw loop watches pile growth per lane; the new top block squashes with a
  damped-spring curve (0.88 → 1.03 → 1 over 260ms). No engine change: pile length IS the signal.
  Reduced-motion aware.
- **HUD value pop** — score/streak/pile change → spring scale pop (class re-triggered via
  `void offsetWidth`).
- **Haptics** — ✓ = 12ms tick, ✗ = [10,40,10] double nub; gated `(pointer: coarse)` +
  `navigator.vibrate` with try/catch.
- **Tips stagger** — mobile drawer tips fade/slide in 30ms apart when opened.
- **Press states** — ГЛАГОЛЫ, panel buttons, restart: scale 0.97 spring; ГЛАГОЛЫ hover lift +1px
  under `hover: hover`.

### Verification

- 34/34 engine tests (engine untouched), `node --check` clean, zero JS page errors desktop +
  mobile, `document.fonts` all loaded. Screenshots: `tests/apple-{desktop,mobile,mobile-tips}.png`.

### Remaining backlog

- Streak milestone burst (5/10) — canvas particles or a HUD flourish.
- Lane-card hover treatment on desktop (only if it survives the "100th use" test).