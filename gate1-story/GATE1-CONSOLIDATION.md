# GATE 1 — CONSOLIDATION: Падеж story game

Status: proposals complete, awaiting PO Gate 1 approval. No code written.
Date: 2026-12-29. Issue: RESEARCH-001.

## Lanes (all MODEL-CHECK verified live before dispatch)
| Lane | Runner | Model / endpoint | Output |
|---|---|---|---|
| Hermes | this session | muse-glimmer-1.5-30b-qengine, qengine pop:8080 | lane-hermes/ — 6 files, 10.6 KB |
| Mishima | hermes -m qwen4-uncensored --provider basalt | qwen4-uncensored @ 127.0.0.1:18090 (kenpachi) | lane-mishima/ — 6 files, 83.4 KB, sentinel MISHIMA_GATE1_DONE |
| Mac Nano (substitute) | pi on pop, provider macnano | nano-oq4e @ 192.168.1.223:8083 (oMLX) | lane-macnano/ — 6 files, 20.3 KB, sentinel MACNANO_GATE1_DONE |
| Yukio | pi @ 192.168.77.10:8082 | nemochonk-ultra | STOPPED by PO — two Pi starts, no files written (tool calls as text) |

## Consensus (3/3 lanes agree)
- **Story:** three acts — Dubai condition (past tense) → rising standard
  (present, then cases) → proposal in Russian. Stakes are the father's
  permission; Masha's affection is constant from scene one. No fail state
  for love; failure only delays the father.
- **Father:** examiner, not villain. Tests honestly (no traps), verdicts in
  short lines, praise is silence. Arc: gatekeeper → observer → teacher.
- **Masha:** teaches by choice, tips after mistakes, stops translating after
  Act I. Never a reward meter.
- **Art:** pixel art first (locked constructivist palette), chibi Japanese
  as a switchable skin reusing layout/engine. Cyrillic always real text.
- **Engine: KEEP PadezhEngine, extend around it.** Add `story.js`,
  `dialogue.js`, `save.js`, scene data; engine.js untouched; game.js gets
  only mount hooks (~30–60 LOC). Mishima names the seam: subscribe via
  `PadezhEngine.onEvent` (not the drained event queue), re-subscribe after
  restart. Estimated ~900–1300 LOC + scene writing. Phaser/Kaplay/Godot/
  Unity all rejected on cost vs benefit.
- **Expansion:** Cases first (90% engine reuse), then Маршрутка, Семечки,
  Ударение, Переписка, Плакат.

## Divergences (PO decides)
1. **Act count / structure:** Hermes: 3 acts, chapter = level registry entry.
   Mishima: protocol-based journal with endings (priato/eshio/clean) and an
   address-form ladder (вы/ты). Mac Nano: chapter/state machine, flags,
   success/failure branches. *Recommendation: Mishima's protocol/journal
   structure on Hermes' 3-act spine.*
2. **Art primacy:** Hermes/Mac Nano: pixel primary, chibi as skin. Mishima:
   deeper art spec, both directions specced to production level. *Recommendation:
   adopt Mishima's art spec, pixel-first ship order.*
3. **Scope of Gate 2 build:** Mishima prices 2–3 weeks solo; Hermes assumes
   chapter-by-chapter. *Recommendation: first build wave = prologue + Act I
   only, with story layer, before Act II content.*

## Gate 1 decisions needed from PO
1. Approve story spine (3 acts, father's permission as stakes)?
2. Approve pixel-first, chibi-as-skin?
3. Approve keep-and-extend engine decision (ADR from Mishima lane)?
4. Approve first build wave limited to prologue + Act I?

## Evidence
- `common/master-assignment.md`, `common/verified-infrastructure.md`
- `lane-hermes/`, `lane-mishima/`, `lane-macnano/` (6 files each, verified on disk)
- Sentinels: MISHIMA_GATE1_DONE, MACNANO_GATE1_DONE (both EXIT=0)
- Board: RESEARCH-001
