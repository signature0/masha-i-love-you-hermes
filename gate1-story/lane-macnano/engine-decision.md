# Engine Decision — ADR-Style Record

**Status:** Gate 1 proposal; no implementation or build work is authorized here.  
**Verdict:** **EXTEND — keep PadezhEngine as the pure simulation core; do not replace it.**

## Context

The existing system already provides a pure `PadezhEngine` state layer with a fixed 1/60 timestep, chill and purist modes, a morphology layer, per-verb spaced repetition, and a named event queue. The Canvas 2D renderer and DOM lanes consume engine state. Level 1 has a registry and data file, and the headless engine suite currently passes 31/31 tests.

The story game needs more than a new level: it needs chapters, scene transitions, conditional dialogue, persistent progress, and a way to connect those systems without putting DOM concerns into the simulation.

## Decision

Retain the existing engine and renderer boundary. Add a separate story layer that reads engine state and sends player intents back to it. Keep the current level registry and data-driven approach, extending it with story metadata rather than creating a parallel game.

The following additions are required:

1. **Story engine and scene manager:** A pure, deterministic chapter/state machine with scene IDs, story flags, transitions, pause/resume behavior, and explicit success/failure branches. It must not depend on the DOM.
2. **Dialogue system:** Data-driven dialogue beats with speaker IDs, conditions, optional hints, and success/failure variants. The dialogue renderer uses DOM text; every Russian string carries a review status until native-speaker approval.
3. **Save system:** Versioned localStorage persistence for story flags, chapter progress, spaced repetition, mode, and settings. Include defaults and migration handling for older saves. No account or backend is required.
4. **Scene layer:** A scene registry and lifecycle that routes input, coordinates Canvas and DOM adapters, and handles transitions cleanly. The engine remains the source of gameplay state.
5. **Data/schema extensions:** Chapter and level metadata, approved-content references, and review-status flags, while preserving the existing Level 1 data and behavior.
6. **Validation and accessibility support:** Retain the existing engine tests and add story, dialogue, save-migration, and scene smoke tests. The scene layer must support 390px mobile layout, keyboard input, visible focus, and reduced motion.

## Alternatives Considered

- **Keep unchanged:** Rejected because the current engine has no story, dialogue, save, or scene management.
- **Replace:** A possible replacement stack would be Phaser + TypeScript + XState. The migration cost is high because morphology, spaced repetition, the event queue, renderer adapters, level data, and the verified test suite would all need to be ported or recreated. No replacement has demonstrated a benefit that justifies that cost for this gate.

## Consequences

Extending preserves verified gameplay behavior and limits migration risk. The cost is discipline: story state must remain separate from gameplay state, save formats must be versioned, and new content must continue to use approved language data. Replacing the engine later remains possible, but it is not necessary to deliver the story game.

## Gate 1 Acceptance

No code or build is produced in this gate. Implementation approval should require the existing engine tests to remain green, new story/save tests to be added, all Russian content to remain flagged **NEEDS HUMAN REVIEW**, and no regression to mobile, keyboard, offline-first, or player-facing naming constraints.
