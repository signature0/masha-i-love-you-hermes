# GATE 1 — STORY GAME: Master Assignment (verbatim, identical for all 3 lanes)

## What this is
Падеж (Padezh) Level 1 already exists and is QA-verified: a Tetris-style falling-block
game teaching Russian past-tense endings (-л / -ла / -ло / -ли), custom PadezhEngine
(pure state, no DOM, fixed timestep 1/60, Canvas 2D renderer, data-driven levels),
30 regular verbs, validator + spot-check list. Gates 1–6 closed for Level 1.
This Gate 1 decides how it becomes a PROPER STORY GAME. Story, direction, engine
stack, art, characters only. NO CODE, NO BUILD in this gate.

## Story seed (PO, 2026-12-29)
Mazen meets Masha in Dubai. They fall in love. When Mazen tries to propose, her
father tells him the only way he will approve the marriage is if Mazen speaks
Russian. The game starts. The father is on the side, running the tests. Masha
gives tips to encourage the player and help him learn.

## The 3 lanes answer these, independently
1. STORY — how the story goes: acts/chapters, stakes, escalation, ending(s),
   what "passing" unlocks, replayability.
2. FATHER DIALOGUE — how the father tests: tone, personality, arc from gatekeeper
   to (maybe) approver, dialogue mechanics tied to gameplay, failure consequences.
3. MASHA — how she encourages and helps: tips, teaching role, emotional beats,
   boundaries (she is the prize of the father's test, not a reward meter).
4. ART DIRECTION — TWO directions to design in full: (A) pixel art, (B) chibi
   Japanese style. Characters, world (Dubai/Russia), UI treatment, music/SFX
   direction, what each direction costs and what it gains.
5. ENGINE STACK DECISION — build on the existing PadezhEngine, or a better option?
   Evaluate honestly: keep / extend / replace. If replace, name the stack and the
   migration cost. If keep, name exactly what must be added (story engine, dialogue
   system, save system, scenes).
6. EXPANSION IDEAS — other game ideas in this world/line you would add, ranked.

## Hard constraints (do not violate)
- Russian content only from verified patterns; data stays flagged NEEDS HUMAN
  REVIEW until a native speaker signs off. No invented verb forms as authority.
- Cyrillic always real text/DOM, never baked into generated images.
- Must stay playable on mobile (390px) and keyboard. Offline-first preferred.
- No accounts, no backend, no paywall in Gate 1 scope.
- No render-side names (Woodman, c2002, SARSOR) in any player-facing material.
- English only in all documents.

## Output contract (write ONLY in your own lane directory)
- `proposal.md` — sections 1–6 above, with a one-line VERDICT per section.
- `characters.md` — Mazen, Masha, father: appearance, voice, arc, must-never-do list.
- `dialogue-outline.md` — first 3 scenes, beat-by-beat, with father/Masha lines.
- `art-direction.md` — both directions fully specced (palette, type, sprites,
  scenes, UI), with a recommendation and cost/risk per direction.
- `engine-decision.md` — keep/extend/replace verdict + ADR-style reasoning.
- `risks.md` — top risks and mitigations.
No other files. No edits outside your lane directory. No shared notes between lanes.
