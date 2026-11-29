# UIUX-002 — UI/UX round 2 (behavior-preserving; keep ALL game logic, data, scoring)

Round 1 shipped and passed QA. This is a refinement pass. Do NOT touch: rotation order, ENDINGS_KEYS comparison, game-over threshold, spaced repetition, speed curve, data JSON, tools/. All Cyrillic stays real HTML text.

## 1. ONE-SCREEN MOBILE (390x844)
At 390x844 the board, word cards, and control buttons must ALL be visible with NO page scrolling. Use `height: 100dvh` on the app frame with a flexible board height (board flexes to fill remaining space). Remove the duplicate stats box on mobile — the header HUD already shows score/level/streak. Compact the header (smaller banner/subtitle/stats row). Cheat sheet collapsed by default. Vertical order: header → board → feedback bar → cards → controls, all in one screen.

## 2. LANES = CARDS (exact alignment)
The number of board columns must EQUAL the number of word cards (3 on mobile, 5 on desktop), and each card must sit exactly under its column — same grid template for board columns and card row. Add a QA assertion in your reply: at both 390px and 1280px, `boardColumns === cardCount` and every card's horizontal center is within ±4px of its column center (report the measured numbers).

## 3. NO DUPLICATE WORDS
The same verb must never appear on two cards at the same time. When a lane clears, pick a verb not currently shown on any other lane.

## 4. HINTS
Remove the always-visible legend strip (`он -л · она -ла ...` bar). The ending cheat sheet shows ONLY while beginner mode is ON, and auto-collapses after the first answered round (player can re-open it via its toggle).

## 5. BOARD GRID
Remove the unequal horizontal lines (the row grid currently draws unevenly). If rows are drawn at all, they must match the 9-row pile limit measured from the bottom (ROWS-TOP_ROWS), evenly spaced. Vertical lane dividers stay.

## 6. ONE BAR
Exactly one bar directly under the board: the feedback bar with the explanation text (e.g. `она → feminine → -ла`), placed directly above the cards. No other bars between board and cards.

## 7. LABELS + toggle naming
While beginner mode is ON, every Russian UI label gets a small English gloss beneath it (СЧЁТ/score, СЕРИЯ/streak, СТОПКА/pile, СЛЕДУЮЩЕЕ ОКОНЧАНИЕ/next ending, УРОВЕНЬ 1/level 1). Rename the beginner toggle clearly: `Hints: ON` / `Hints: OFF` (aria-pressed must match).

## 8. DESKTOP side panels (≥900px)
Remove the duplicate stats from the left panel (header already shows them). Left panel: NEXT BLOCK shown as an actual block graphic (red square with the ending, like the falling block). Optional extra if cheap: a "Review" list of words the player answered wrong (word + correct form), fed by the existing mistakes tracking. Right panel: cheat sheet — fix its text wrapping so `он -л / она -ла / оно -ло / они -ли` wraps cleanly per pair instead of mid-word.

## 9. Stray red triangle
Remove the stray red triangle artifact near the bottom of the left panel (decorative pseudo-element or banner overflow).

## 10. Lowercase cards
Pronouns and stems on the word cards render lowercase (`она`, `дума-___`), not uppercase — override any inherited text-transform for card content.

## Verify before replying
- `python3 tools/validate.py` green.
- Browser or DOM-level self-check of items 2, 1, 3 (report numbers).
Reply format: file-by-file one-line summaries + validator output + your QA numbers. Do not paste whole files.
