# ПАДЕЖ (Padezh) — Level 1: Past Tense by Gender and Number

Tetris-style game teaching Russian past-tense endings: **-л** (он), **-ла** (она), **-ло** (оно), **-ли** (они/мы/вы).

## Run

- Simplest: open `index.html` in a browser (works from `file://` — an embedded data fallback is included for browsers that block local fetch).
- Or serve statically: `python3 -m http.server` then visit `http://localhost:8000`.

Controls: ArrowLeft/Right move, ArrowUp or tap rotates the ending (-л → -ла → -ло → -ли), ArrowDown soft drop. On phones: tap to rotate, swipe left/right to move, or use on-screen buttons. Playable at 390px viewport.

Each lane shows a target ending label (`stem- · он/она/оно/они`); a dropped ending is correct only if it matches the lane's target. Game over triggers when a wrong block would stack above the danger line (pile height ≥ ROWS − TOP_ROWS).

## Add a new level (pure data addition)

1. Create `data/levelN-<name>.json` with the same shape as Level 1 (`level_id`, `title`, `ending_set`, `explanations`, `verbs`).
2. Validate it: `python3 tools/validate.py data/levelN-<name>.json`.
3. Add a descriptor to the registry in `js/levels.js` (array of level objects pointing at the JSON file).

Game logic (`js/game.js`) is independent of level data shape; the validator (`tools/validate.py`) checks schema, regular tags, duplicate stems, and that each form equals `past_stem + ending`.

## Data status

`data/level1-past-tense.json` contains 30 regular verbs built by hand (online sources were not reliably verifiable at build time). Top-level key `"review_status": "NEEDS HUMAN REVIEW"` — spot-check list for a Russian speaker: `data/spot-check-list.txt`. Reflexive verbs were excluded because they do not fit the strict stem+ending rule.

## Non-goals

No frameworks, no build step, no npm dependencies, no external assets, no music/accounts/backend. Level 1 only.
