# UIUX-001 — UI/UX round for Padezh Level 1 (behavior-preserving)

FIX-001/FIX-002 are verified and DONE. This is a UI/UX pass ONLY: keep ALL existing behavior (rotation order, correct/wrong comparison via ENDINGS_KEYS, game-over at pile >= ROWS-TOP_ROWS, spaced repetition weighting, speed curve, data layer, validator). Do NOT edit data JSON or tools/. All Cyrillic stays real HTML text. If layout changes require touching js/game.js, change rendering/DOM only — never the game rules.

## 1. WORD CARDS (one per lane, anchored at the bottom of its lane)
Card content top→bottom:
- Russian pronoun LARGE (он / она / оно / они), with its English gloss small beneath (he / she / it / they)
- Stem with blank: e.g. `дума-___`
- English translation of the verb, small (e.g. "to think") — read from the data JSON's meaning/translation field if present; if a verb has no English field in the data, show only what exists (do NOT edit the data file)

Beginner mode: a toggle in the header/HUD, default ON for Level 1, shows/hides ALL English gloss text (pronoun glosses + verb translations). Cards must NEVER truncate text — use wrapping and sizing, not ellipsis, for card content.

## 2. LANES
- Draw visible vertical lanes (gutters/borders so lanes are unmistakable).
- Mobile: show 3 lanes at a time; desktop: 4–5 lanes. When a word clears, its lane gets replaced by a new verb card immediately.
- The falling block must VISIBLY move between lanes when the player presses left/right (animate or reposition cleanly; no teleport-flicker).

## 3. FALLING BLOCK
- Show the ending WITH its dash and larger than before: e.g. `-ла`
- Show four dots (•) indicating current rotation position among -л/-ла/-ло/-ли.

## 4. HEADER
- Banner must NOT overlap the subtitle; nothing clipped at any width.
- Subtitle text exactly: `Прошедшее время`
- Move the endings list out of the header into a LEGEND element (compact, e.g. `он -л · она -ла · оно -ло · они -ли`).
- Raise body/label text contrast to WCAG AA (≥4.5:1 normal text, ≥3:1 large).

## 5. FEEDBACK BAR
Dedicated feedback bar element that shows the explanation after EVERY answer (correct and wrong), e.g. `она → feminine → -ла`, visible ~2 seconds then clears. Keep existing correct-answer word display if compatible.

## 6. HUD additions
- Level indicator (Level 1 / Уровень 1)
- Streak counter (consecutive correct answers; resets on wrong)
- Pile-height meter (per-lane mini bars or one max-pile gauge, 0..9)
- Next-block preview (shows the upcoming ending)

## 7. DESKTOP side panels at ≥900px (stack into normal flow below 900px)
- Left/right panel A: score, level, streak, next block preview.
- Panel B: cheat-sheet card `он -л / она -ла / оно -ло / они -ли`, collapsible via a toggle button.

## 8. FEEDBACK effects
- Short sounds via WebAudio (no asset files): correct = pleasant blip, wrong = low buzz, game over = descending tone. MUTED by default with a sound toggle in the header/HUD.
- Correct: brief flash on the lane; wrong: short shake animation on the lane/block. Respect `prefers-reduced-motion`.

## 9. Constraints
- No frameworks, no external assets, offline single-app (same as before).
- Keep touch controls working at 390px.
- Run `python3 tools/validate.py` — must stay green.

## Reply format
List every file changed with a one-line summary each, plus validator output. Do not paste whole files.
