# Engine Decision — Hermes Lane

## Verdict: KEEP PadezhEngine. Extend, do not replace.

## Why keep
- The core already does the hard part: fixed-timestep falling blocks, lane
  physics, spaced repetition, morphology resolution, event queue, 31 headless
  tests with no DOM. A new engine (Phaser, Kaboom, Godot, Unity) buys a
  framework and pays with a rewrite, a build step, and lost tests.
- The story game needs *more state around* the engine, not a different engine:
  chapters, dialogue, presence panels, saves.

## What must be added (additive only)
1. `story.js` — chapter state machine reading a dialogue JSON (scenes, beats,
   unlock conditions). Pure data, validated like verb data.
2. `presence.js` — father/Masha panels: render only, subscribe to engine events.
3. Save: extend existing localStorage pattern (versioned keys) — chapter,
   SR memory, skin, hints budget.
4. Level registry grows: present, cases, stress — data + morph blocks only.

## What NOT to do
- No framework, no build step, no npm runtime deps. No backend, no accounts.
- No engine-core edits without a failing test first.

## Rejected alternatives
- Phaser 3: good, but a full port for a game whose loop is already proven.
- Kaboom.js: pleasant, but another dependency for a 60-line loop.
- Godot: overkill; export pipeline kills the offline file:// story.
