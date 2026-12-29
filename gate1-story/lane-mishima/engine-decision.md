# ADR-001 — Engine Stack Decision · Mishima Lane

> **Title:** Keep PadezhEngine, extend a story layer around it
> **Status:** Proposed — Gate 1 (docs only; no code written in this gate)
> **Deciders:** PO (Mazen) via orchestrator merge · **Author:** Mishima lane
> **Date:** 2026-12-29

---

## 1. Context

The audit (verified-infrastructure.md + this lane's read of `src/`):

- **`src/js/engine.js` (~535 LOC):** `window.PadezhEngine` — pure state, **no
  DOM**. Fixed timestep `FIXED_DT = 1/60`, deterministic seeded RNG
  (`makeRng`, seed stored on state), modes chill/purist (speed ×0.8 / ×1.0,
  near-miss ×0.5 / ×1.0, pile 8 / 6), rule-based morphology layer (level-JSON
  `morph` block with hardcoded fallback), spaced repetition (`srGap`,
  `weightedVerb`, 2-corrects-to-clear, lifetime memory map), near-miss error
  model (`NEAR_MISS` table — feminine-as-default is the #1 error), freeze
  charge (1/session, recharges at milestones), streak-row-clear (every 5),
  learn-pause with input buffering, **named event queue with synchronous
  subscribers** (`emit(s, ev, payload)` → `s.events` + `onEvent` subs).
- **`src/js/game.js` (~1105 LOC):** Canvas 2D renderer + DOM lanes; reads engine
  state only; Web Audio synth SFX (`tone()` bus, zero files); Piper TTS with
  SpeechSynthesis fallback (server follows `location.hostname:8128`, WAV cache
  in localStorage ≤12 MB); localStorage keys `padezh.sr.v1` / `.mode.v1` /
  `.hints.v1` / `.sound.v1` / `.voice.v1` / `.seen.v1` / `.votd.v1`;
  sessionStorage session snapshot (the ГЛАГОЛЫ detour); `PadezhGame.getState()`
  (PI-FIX-9) — a read-only state handle for probes/tests.
- **Data layer:** `levels.js` registry (`PADEZH_LEVELS[]` with
  `level_id`/`data_file`/`label`), `data-loader.js` (fetch → validate → boot,
  `PADEZH_FALLBACK` for file://, refuses to boot on bad data), Level 1 JSON
  (30 regular verbs, morph block, `review_status` wiktionary-flag).
- **Tests/QA:** `tests/engine-test.mjs` — 31/31 headless, simulated time, no
  DOM; Playwright harness (`tests/*.mjs`, devDependency); `tools/validate.py`;
  `qa/evidence/` session captures.
- **Verified constraints:** 390×844 one-screen mobile, keyboard, offline
  file:// boot, no frameworks, no accounts/backend.

**What the story game needs that does not exist:** a scene/graph runner
(VN dialogue interleaved with protocol rounds), a dialogue renderer, a story
save (progress, endings, letters, address-form record), scene data, and a
protocol-select hub. **Nothing else** — the puzzle core, the SR, the events,
the TTS, the renderer, the mobile layout, the offline boot are all already
verified.

---

## 2. Decision

**KEEP the engine. EXTEND around it.** The story layer mounts *around* the
existing core as four new systems; `engine.js` is untouched; `game.js` gets
mount hooks only. The seam is the engine's existing **named-event bus**: the
father's dialogue is keyed to gameplay events through `PadezhEngine.onEvent`
(subscribers), not through the drained queue (see §6).

### 2.1 What gets added (named, per the contract)

| System | File | Job | Est. LOC |
|---|---|---|---|
| **Story engine** | `js/story.js` | data-driven scene runner: scene graph (beats, speaker, portrait, background, sfx, branch conditions), interstitials between protocol rounds, event-keyed dialogue (father's log lines, Masha's reactions), verdict branches (pass/interrupt), endings resolution, journal state | ~350–450 |
| **Dialogue system** | `js/dialogue.js` | DOM overlay: name plate, text box, gloss line, portrait slot, typewriter (reduced-motion aware), advance on click/key, history log, skip | ~180–250 |
| **Save system** | `js/save.js` | versioned, shape-validated localStorage schema `padezh.story.v1` (separate from `padezh.sr.v1`): act/protocol progress, protocols done, endings seen, letters collected, address-form record (вы/ты ladder), tips-used flag; migration path on version bump | ~120–160 |
| **Scenes** | `scenes/*.js` (or JSON) | the scene data: prologue, Act I condition + tutorial, protocol rounds' event-line tables, verdicts, letters, epilogue. **The writing is the bulk, not the code.** | data |

Plus four small companions:

- **Protocol select** — reuse the `levels.js` registry as the journal's dossier
  tabs (no new registry concept).
- **Journal page** — reuses the hist/votd DOM patterns; shows protocol progress,
  the deviation log (the game-over review reskinned), and the address-form
  record.
- **Letters gallery** — reuses the votd card pattern; collectible notes.
- **Music bus** — optional; synth-first (existing `tone()`), files only CC0/OFL
  with license text beside the file.

### 2.2 What changes in existing files

| File | Change | Size |
|---|---|---|
| `engine.js` | **zero** (core events already cover the mechanic; at most 1–2 new emits — `protocolComplete` / `protocolInterrupted` — which the story layer can infer from `gameOver`/`levelUp`/clears instead) | 0–10 LOC |
| `game.js` | mount hooks: story boot wraps `PadezhGame.start`; pause-during-dialogue via existing pause infra; one notify hook on `restart` (§6); `getState()` already exists for probes | ~30–60 LOC |
| `index.html` | dialogue overlay markup + journal/gallery sections (the existing `#intro` / `#pause-overlay` / drawer patterns are the templates) | markup |
| `style.css` | story styles (dialogue box, journal, stamps) | CSS |
| `levels.js` | unchanged shape; entries gain story metadata (protocol number, act) as data | data |
| tests | new headless story-runner tests (same simulated-time pattern as engine-test) + Playwright scene walk | new |

### 2.3 Save schema sketch (proposal, not code)

```
padezh.story.v1 = {
  version: 1,
  act: 1,
  protocol: 1,                 // current protocol №
  done: [1],                   // protocols closed
  endings: [],                 // "priato" | "eshio" | "clean"
  letters: [],                 // collected note ids
  address: "ispymuemy",        // ladder: ispymuemy | mazen | ty
  tipsUsed: 3,                 // per-protocol tip counter (clean-ending check)
  flags: { ... }               // scene flags (the crack seen, the letter read…)
}
```

Shape-validated on load exactly like `srLoad()` (PI-FIX-2's lesson: corrupt
counts produced NaN weights — the same defense applies here). Separate key
namespace from `padezh.sr.v1`; SR memory stays the engine's, story progress
stays the story's (two stores, one purpose each — the assessment-framing law).

---

## 3. Options considered

### Option 1 — Bolt the story into `game.js` (no new files)

Fastest start; rejected. `game.js` is already 1105 LOC; scene logic + dialogue
+ save entangled with the renderer and event consumption pushes it past 2500
LOC with the event-bus seam wasted (story code would read the drained queue
inside `consumeEvents` — the worst coupling point in the codebase). The no-new-
files temptation is exactly what the contract's "name exactly what must be
added" is there to prevent.

### Option 2 — Replace with Phaser 3 / Kaplay / Pixi (web game frameworks)

Scene/tween/input systems arrive for free; rejected. The renderer already does
blocks, ghost preview, squash, particles, DPR-fit — none of the story layer
needs physics, sprite batching, or a tween engine (portraits are CSS
transitions; the board is canvas). Cost: renderer rewrite + test rewrite
(31 engine behaviors re-proven against a new host), the Playwright harness
re-pointed, TTS/SR/localStorage wiring re-done, ~2–3 weeks + regression risk on
a verified base — for zero mechanical gain.

### Option 3 — Replace with Godot 4 (the "real" engine answer)

Scene system, UI editor, tweens, animation tree; rejected on the constraints:

- **Offline file://** — Godot 4 web export needs an HTTP server (file:// export
  is broken); the "open index.html" workflow and the `PADEZH_FALLBACK` embed
  pattern die.
- **The 31 headless tests** — engine behavior re-proven in GDScript; the
  simulated-time harness is rewritten, not ported.
- **TTS bridge** — Piper-over-HTTP survives (fetch works), but SpeechSynthesis
  fallback and the localStorage WAV cache need JS bridging; the voice toggle
  plumbing is rebuilt.
- **Mobile 390px** — the verified one-screen DOM layout is re-authored in
  Godot UI; the `.gloss` bilingual pattern, drawers, and focus management are
  all re-done.
- **Export size** — web export tens of MB vs the current ~1 MB + fonts.
- **Migration cost:** 3–5 weeks + full regression on a QA-verified base, for a
  scene system the story layer implements in ~350 LOC of plain data walking.

### Option 4 — Replace with Unity (named for completeness)

Overkill at this scale (single-page, no accounts, no backend); same rewrite
costs as Option 3 plus a runtime the size problem; no constraint motivates it.
Rejected.

**Winner: Option 5 — keep + extend** (§2). The engine's pure-state design *is*
the story game's best asset: deterministic, headless-testable, and already
speaking through an event bus. The story layer consumes that bus; it never
reaches into the renderer.

---

## 4. Consequences

**Positive**

- The 31/31 engine tests stay green untouched; new test surface is the story
  runner (headless, same simulated-time pattern).
- The father's dialogue mechanic is *free* — every beat he speaks is an emitted
  event that already exists (`answerCorrect`, `answerWrong`, `mistakeCleared`,
  `rowCleared`, `streakFrozen`, `levelUp`, `gameOver`, `restart`).
- Offline file:// boot, 390px layout, TTS, SR persistence all preserved as-is.
- Adding a protocol later = a level JSON + scene data + a registry entry. Data,
  not code.
- The save schema is namespaced and versioned from day one (no retrofit).

**Negative / costs**

- ~900–1300 LOC of story layer + scene data (the writing dominates); ~2–3
  weeks solo.
- One real seam to manage: the event-queue drain vs subscriber split (§6).
- `game.js` stays 1105 LOC + hooks — the mount-hook discipline must hold
  (story.js never touches canvas internals; it reads `getState()` and owns the
  overlay DOM).
- New failure surface: story save corruption (mitigated by shape validation +
  version migration, §2.3).

---

## 5. Verification plan (Gate 2, when built)

1. `node tests/engine-test.mjs` — 31/31 unchanged (the engine was not touched).
2. New `tests/story-test.mjs` — headless scene runner: beat advance, branch
   conditions, event-keyed lines fire on the right events, verdict branches,
   save round-trip + corrupt-schema rejection.
3. Playwright scene walk — prologue → tutorial → protocol → verdict → journal,
   at 390×844 and 1280×800; dialogue overlay never scrolls the page; pause
   during dialogue resumes correctly.
4. `python3 src/tools/validate.py` on every level JSON (unchanged gate).
5. Offline check — file:// boot with story data embedded-fallback (the
   `PADEZH_FALLBACK` pattern extended to scene data).

---

## 6. The seam — event bus vs drained queue (the one technical risk)

`game.js` drains the queue every frame: `consumeEvents()` does
`var evs = state.events; state.events = [];`. A story layer that reads
`state.events` would race the drain. **The story layer subscribes via
`PadezhEngine.onEvent(s, fn)`** — subscribers are pushed synchronously by
`emit()`, independent of the queue. Two known wrinkles:

1. **`restart` wipes subscribers.** `restartInto()` builds a fresh state
   (`_subs: []`), copies all keys onto the same object, then emits `restart` —
   into the now-empty subscriber list (the queue still carries it, and
   `game.js` drains it). Fix: in story mode the story layer owns the restart
   path (it already wraps the pause/restart UI) and **re-subscribes after
   restart**; alternatively one line in `consumeEvents` notifies the story hook.
   Lane preference: story-layer re-subscribe (zero game.js coupling); the
   one-line hook is the fallback if the UI ownership gets messy.
2. **`rotate` fires on every rotation** — the story layer simply ignores it
   (filter in the subscriber, not in the engine).

Also noted: `PadezhGame.getState()` (PI-FIX-9) already exposes the state for
the story layer's reads (clears, pile, mode) without new engine surface;
`laneCount` (5 desktop / 3 mobile, `matchMedia` in `start()`) is untouched —
the story layer does not care how many lanes the protocol runs.

---

## 7. Lane fingerprint (note for the merge)

The codebase already carries this lane's marks — `MISHIMA-STEAL-1..10`,
`MISHIMA-GAMIFY-1`, `MISHIMA-APPLE`, `MISHIMA-DESIGN`, `MISHIMA-FIX-2/3`,
`MISHIMA-MORPH-1`, `MISHIMA-PLAYTEST-FIX` are all in `engine.js`/`game.js`.
The story layer is the next chapter of the same fingerprint: the event bus the
MISHIMA-* work built is exactly the bus the father's dialogue rides. (Recorded
here so the orchestrator's merge does not read the tags as noise.)

---

## 8. Verdict

**KEEP + EXTEND.** Story engine (`story.js`), dialogue system (`dialogue.js`),
save system (`save.js`), scenes (`scenes/`) — four new systems around a
verified core; `engine.js` untouched; `game.js` gets ~30–60 LOC of mount hooks;
the named-event bus (`onEvent`) is the seam; ~900–1300 LOC + scene data;
31/31 tests stay green; offline file:// and 390px preserved. Replacement
options priced honestly (Phaser/Kaplay ~2–3 weeks, Godot 3–5 weeks + file://
loss, Unity overkill) — all rejected because the story layer needs none of
what they sell.