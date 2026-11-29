# SPEC-001 — Падеж (Padezh) Level 1: Past Tense by Gender and Number

Builder: OpenCode on kenpachi, provider `kstrata`, model `qwen3.8-flash-next-iq2_xs`.
Single-page HTML/CSS/JS game, NO frameworks, runs offline from file:// or any static server.
Build ONLY Level 1 now; structure code so more levels are pure data additions.

## Product summary
Tetris-style falling-block game that teaches Russian past-tense endings:
-л (he), -ла (she), -ло (it), -ли (they/we/you pl).

## DATA LAYER — build this FIRST, keep separate from game code
File: `data/level1-past-tense.json`
- ~30 common REGULAR Russian verbs. Each entry:
  { "infinitive": "читать", "past_stem": "чита", "forms": {"m":"читал","f":"читала","n":"читало","pl":"читали"}, "meaning_en": "to read", "tag": "regular" }
- Take real forms from a verified source (Wiktionary / OpenRussian). If you cannot verify online, write the list carefully by hand, set top-level key "review_status": "NEEDS HUMAN REVIEW", and say so in your final report.
- Schema must be reusable for future levels (present tense, cases) — keep level metadata ("level_id", "ending_set", "explanations") inside the same file shape.
- Include per-entry or per-level short mistake-explanations, e.g. { "f": "она → feminine → -ла" }.

File: `tools/validate.py` (validator)
- Rejects any entry whose forms do not match past_stem + ending exactly (-л/-ла/-ло/-ли), missing "regular" tag, or duplicate stems.
- Prints one line per rejected entry and exits non-zero on any rejection.
- Run it before the build; include its output in your report.

File: `data/spot-check-list.txt`
- Plain list: infinitive — m/f/n/pl forms — meaning. One verb per line, for a Russian speaker to eyeball.

## GAMEPLAY (Level 1)
- Several verb stems sit in lanes at the bottom of the screen, each labeled e.g. "чита- + she (past)". Use 4–6 lanes; choose which verbs appear dynamically from the data file.
- A block carrying an ending falls from the top.
- Left/Right arrows move the block between lanes. Up arrow or tap ROTATES the block cycling its ending through -л → -ла → -ло → -ли → -л. Down drops faster.
- Correct ending on correct stem: full word forms (e.g. читала), short success animation, block clears, score +1.
- Wrong ending: block stays and piles up in that lane. Game over when any pile reaches the top.
- Speed rises slowly with score (cap at a playable max).
- Spaced repetition: track per-verb mistake count; weight verbs toward those missed more when choosing upcoming stems/lanes.
- After a mistake, show the entry's explanation text briefly ("она → feminine → -ла").

## CONTROLS
Keyboard: ArrowLeft/ArrowRight move, ArrowUp/tap rotate, ArrowDown soft drop. Touch: tap to rotate, swipe left/right to move — or on-screen buttons; must be playable on a phone viewport (390px wide). Use pointer events + touchstart fallback.

## VISUAL STYLE — Soviet constructivist poster
- Palette: red #C1121F-ish, black, cream/off-white; strong diagonals; bold geometric blocks; heavy uppercase display type for headings (use system fonts, no webfont downloads).
- All Russian/Cyrillic text is REAL HTML text (DOM), never baked into images. No external assets whatsoever in this version.

## FILES
index.html, css/style.css, js/data-loader.js (fetches/validates data; works offline — also embed a fallback copy or load via <script> tag so file:// works), js/game.js, js/levels.js (level registry: array of level descriptors, Level 1 only now). Keep game logic independent of level data shape.

## README.md
How to run (python3 -m http.server or open index.html), how to add a new level (add JSON file + registry entry), where the validator lives.

## TEST PASS (do these and report results honestly)
1. Correct placement clears block and forms the full word visibly.
2. Wrong placement piles up; pile reaching top triggers game over screen with restart.
3. Rotation cycles all four endings in order.
4. Speed increases with score (verify programmatically or by observation).
5. Mobile: emulate 390x844 viewport, rotate/move/drop via touch events works.
6. Validator rejects a deliberately broken entry (add one temporarily, run, remove).

## NON-GOALS
No other levels, no music, no accounts, no backend, no build step, no npm dependencies. Keep it small and finished.
