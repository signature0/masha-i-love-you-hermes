# Verified infrastructure (read-only audit, 2026-12-29 — facts only)

## Engine that exists today
- `src/js/engine.js` (~535 lines): `window.PadezhEngine`, pure state, NO DOM.
  FIXED_DT 1/60. Modes: chill / purist. Morphology layer resolves endings from
  stem-vowel families; Level 1 hardcodes the а-family fallback. Spaced repetition:
  per-verb memory, 2 corrects to clear a mistake. Named event queue.
- `src/js/game.js` (~1105 lines): Canvas 2D renderer + DOM lanes; reads engine
  state only. Web Audio SFX, Piper TTS voice toggle, localStorage SR/mode.
- `src/js/levels.js`: registry, Level 1 only. Data: `src/data/level1-past-tense.json`.
- Tests: `tests/engine-test.mjs` (headless, simulated time, no DOM) 31/31.
- Existing concepts backlog: `docs/01-business/game-concepts.md` (Tier 1 same-engine
  levels: Present, Cases, Aspect, Stress; Tier 2: Маршрутка, Семечки, Коммуналка,
  Метро; Tier 3: Диктант, Плакат, Переписка).

## Lane identities (probed live 2026-12-29, MODEL-CHECK OK)
- Hermes (orchestrator lane): current session, qengine pop:8080. Writes lane-hermes/.
- Mishima lane: `hermes -m qwen4-uncensored --provider basalt` (base_url
  127.0.0.1:18090/v1 → kenpachi tunnel, model loaded, 524288 ctx). Writes lane-mishima/.
- Yukio lane: STOPPED by PO 2026-12-29 after two failed Pi starts (model
  emitted tool calls as text, no files written). Replaced by Mac Nano lane.
- Mac Nano lane (substitute, PO-authorized): `pi` on pop (this host),
  provider macnano, model `nano-oq4e` @ 192.168.1.223:8083/v1 (oMLX,
  NemoChonk Nano 95B oQ4e, healthy at probe). Writes lane-macnano/ locally.
  MODEL-CHECK OK probed 2026-12-29.

## Lab constraints (facts)
- yukio: 2x Quadro RTX 5000, Strata resident, GPU 0 ~96% at probe — do not
  evict; Pi work is CPU-side docs only. Kenpachi RTX 4090 busy with renders.
- pop: console/ops box — no heavy CPU work; Gate 1 is docs only.
- Project lives at /AI/agents/workspaces/_active/padezh-russian-tetris/;
  yukio lane works on a copy under ~/gate1-padezh-copy/ and returns its files.
