# Gate 1 — Risks · Mishima Lane

> Top risks and mitigations, ordered by blast radius. Each risk: what breaks,
> why it matters, the mitigation, and where it is caught (gate/QA). The
> assessment-framing law governs several of these — mistakes are curriculum,
> and so are design mistakes.

---

## R1 — Russian content drift (the product's real content)

**Risk:** story text invents forms or mis-attributes. The verb data is gated
(validator + spot-check + sign-off), but *dialogue* is new content: the
father's grammar aphorisms, Masha's tips, the «Береги честь смолоду» quote and
its edition, vy/tu choices, Masha's self-flagged slip in the letter. A native
speaker catching «заноесём» or a wrong stress in a father line is the difference
between a story game and a story game that embarrasses itself.
**Mitigation:** the dialogue spot-check list (dialogue-outline §8) — every line
numbered by scene.beat, verbatim, vy/tu marked; the quote flagged with its
edition; the rule that **no verb form is ever invented in dialogue** (every
on-screen form exists in a verified level JSON); the father's aphorisms marked
as framing, not grammar authority; Masha's slip reviewed *as a slip* (if the
reviewer prefers the correct form, the slip moves).
**Caught:** native-speaker review before Gate 2 ships the vertical slice;
`review_status` discipline carried from the data layer.

## R2 — Story-layer bloat / `game.js` pressure

**Risk:** the story logic leaks into `game.js` (the 1105-LOC browser layer)
because it is where the events are consumed; the seam rots; the 2500-LOC
spaghetti option-1 outcome happens by accretion.
**Mitigation:** ADR-001 §2.2/§6 — `story.js` mounts *around* the core, reads
`getState()`, owns the overlay DOM, subscribes via `onEvent` (not the drained
queue); `game.js` gets mount hooks only (~30–60 LOC); the restart re-subscribe
wrinkle owned by the story layer. LOC budget stated in the ADR; a story-runner
headless test proves the seam works without the renderer.
**Caught:** code review at Gate 2 + the story tests.

## R3 — Tone collision: gamification vs protocol severity

**Risk:** the engine ships streaks, freeze pills, particle bursts, "СЕРИЯ"
chips — playful chrome. The father's fiction is a test-stand manual. If both
live at full volume, the story undercuts the machine or the machine undercuts
the story.
**Mitigation:** diegetic reskin, not removal — the HUD becomes the terminal's
chrome (freeze pill → «поправка» stamp chip; review screen → журнал
отклонений; verdict stamps close protocols); **no new score UI in story mode**;
the father's voice is the only "scoring" voice; the board stays severe
(art-direction rule 5). The gamification stays *under* the fiction, exactly as
the assessment-framing doc intends.
**Caught:** art-direction QA + the Gate 2 vertical-slice playtest.

## R4 — Masha as reward meter (the objectification trap)

**Risk:** the seed says "Masha gives tips" — one bad implementation and she is
a hints panel with a face, or worse, an affection meter the player grinds. The
master assignment names this explicitly ("not a reward meter").
**Mitigation:** the six-point boundary contract (proposal §3.3, characters
§2.5): unlocks nothing; tips always available (cap is pacing, not progression);
permitted not earned (the father allows her beside the player); her own scenes;
she glosses, not translates; she is allowed to err. QA check: **no screen where
Masha's portrait gates content**; the freeze is a practical mercy, never a
prize.
**Caught:** design QA + the boundary-contract checklist at Gate 2.

## R5 — Dialogue fatigue (VN walls of text)

**Risk:** a story game that stops the puzzle every two minutes is a chore. The
father is verbose by register; Masha is warm by register; together they can
drown the board.
**Mitigation:** hard budgets — ≤4 lines pre-round, ≤6 post-round, ≤10 per
protocol boundary; one father line per event, Masha ≤1 per 3 events; skippable
from beat one; everything archived in the journal (read later, not now); the
tests are the reward, the dialogue is the seasoning.
**Caught:** playtest pacing pass (Gate 2 vertical slice).

## R6 — 390px one screen vs the dialogue overlay

**Risk:** the verified one-screen rule (board + cards + controls, no scroll)
breaks the moment a dialogue box, portrait, and name plate appear — especially
on 390×844 with the board paused behind.
**Mitigation:** dialogue is an **overlay over the paused board** (existing
pause infra + `#intro`/`#pause-overlay` patterns), never a page navigation;
portrait slot collapses to a chip on mobile; the board shrinks to a strip or
holds paused beneath; UIUX-002's one-screen QA assertion extends to the
dialogue state.
**Caught:** Playwright scene walk at 390×844 (ADR-001 §5.3).

## R7 — Audio/voice cost and licensing

**Risk:** direction B imports 6–8 music loops (+licensing); Piper TTS on
dialogue risks robotic father-voice; the asset-requirements licensing law
(CC0/OFL + license text beside file) gets forgotten.
**Mitigation:** synth-first (the existing `tone()` bus — zero files) with
music as the only file line; TTS on **key lines only** (verdicts, letters),
flagged machine-vs-human; no runtime font/CDN downloads; `assets/LICENSES.md`
discipline.
**Caught:** asset audit at Gate 2 + the licensing-law check.

## R8 — Save corruption / schema drift

**Risk:** `padezh.story.v1` grows fields across protocols; a corrupt or
half-written save (private mode, quota, version bump) bricks the story hub —
the PI-FIX-2 lesson (corrupt SR counts → NaN weights) replayed on the story
layer.
**Mitigation:** versioned schema + shape validation on load (the `srLoad()`
pattern); migration path on version bump; separate key namespace from
`padezh.sr.v1` (two stores, one purpose each); corrupt save degrades to
"new game + journal empty," never a crash.
**Caught:** story-test save round-trip + corrupt-schema rejection (ADR-001
§5.2).

## R9 — Art cost overrun

**Risk:** expression sheets (B: 36–48 drawings) and painted backgrounds (10 ×
5–8 h) blow the budget; AI-assist art arrives with render-side provenance or
slop faces; the father drifts toward mascot.
**Mitigation:** the hybrid recommendation (A spine, B grammar) caps hours at
~90–140; bust-portraits-only for v1 (no full-body sprites); background count
capped at 10 with tint variants instead of new paintings; style bible +
expression turnarounds before production; **no render-side names in any
player-facing material** (the PO firewall); license text beside every file.
**Caught:** art-direction cost table (this lane) + the Gate 2 asset audit.

## R10 — Cyrillic baked into images

**Risk:** a painted background or sprite sheet carries legible Cyrillic
(signs, spines, posters) — violating the DOM-text law, breaking accessibility,
text scaling, and the offline font story.
**Mitigation:** art-direction rule 1 — backgrounds are text-free (color bands,
shapes, silhouettes); art QC assert: every background text-free, every glyph
DOM; canvas block text is fine (real text, not baked art).
**Caught:** art QC pass + the DOM-text assert.

## R11 — Gate 1 → Gate 2 scope creep

**Risk:** the story game is "story engine + dialogue + save + scenes + art +
4 protocols + letters + journal + endings" — everything at once; the vertical
slice never lands.
**Mitigation:** the staged plan — **Gate 2 = Prologue + Act I + Protocol №1**
(Level 1 data, shipped engine as-is); Protocol №2 reuses data (parameters
only); №3–№4 are designed here, built later (new JSONs + validator + sign-off);
the story engine is specced so a protocol is data, not code.
**Caught:** the gate plan itself (proposal §1.6).

## R12 — Offline / file:// regression

**Risk:** story data, scenes, and the journal add fetches; file:// boot (the
`PADEZH_FALLBACK` embed pattern) breaks; the TTS server's host-follow logic
misbehaves on mobile.
**Mitigation:** scene data follows the embedded-fallback pattern; TTS already
follows `location.hostname:8128` (verified in `tts.js`); offline check in the
verification plan (ADR-001 §5.5).
**Caught:** file:// boot test at Gate 2.

## R13 — The vy/tu meter nobody notices

**Risk:** the approval meter is diegetic and hidden (no HUD bar) — players
miss the «испытуемый → Мазен → ты» ladder entirely, and the emotional payoff
lands as noise.
**Mitigation:** the journal's address-form record surfaces it as a re-read
artifact; the tu switch is staged to be *felt* (Masha notices first, on screen);
the crack beat («Отклонение. Занесём отдельно.») is the audible midpoint; the
epilogue's «Машенька» is the audible end.
**Caught:** playtest debrief — "did you notice the address change?" is a
Gate 2 review question.

## R14 — Lane convergence (meta)

**Risk:** three lanes write six documents each; names, act structures, and
verdicts diverge; the orchestrator's merge becomes arbitration instead of
selection.
**Mitigation:** every Mishima verdict is a one-liner (proposal §1–6) so lanes
are diffable; names/ages/props are declared *once* as lane proposals
(characters.md §6) with the merge caveat stated; the ADR prices options so a
different lane's engine verdict can be compared on cost, not vibes.
**Caught:** the orchestrator merge (not this lane's problem to solve — only to
make solvable).

---

## Summary table

| ID | Risk | Severity | Mitigation home |
|----|------|----------|-----------------|
| R1 | Russian content drift | high (product) | dialogue spot-check list; no invented forms |
| R2 | Story-layer bloat | high | ADR-001 mount-outside rule; LOC budget |
| R3 | Tone collision | medium | diegetic reskin; board stays severe |
| R4 | Masha as reward meter | high (named in brief) | boundary contract; QA checklist |
| R5 | Dialogue fatigue | medium | line budgets; skippable; journal archive |
| R6 | 390px one screen | medium | overlay-over-paused-board; QA assert |
| R7 | Audio cost/licensing | medium | synth-first; key-line TTS; LICENSES.md |
| R8 | Save corruption | medium | versioned + shape-validated schema |
| R9 | Art cost overrun | high | hybrid spine; caps; style bible |
| R10 | Cyrillic in images | medium | text-free backgrounds; DOM-text assert |
| R11 | Scope creep | high | staged gate plan; vertical slice first |
| R12 | Offline regression | low-med | embedded-fallback pattern; boot test |
| R13 | Hidden meter unnoticed | low-med | journal record; staged payoff |
| R14 | Lane convergence | low (meta) | one-line verdicts; declared proposals |