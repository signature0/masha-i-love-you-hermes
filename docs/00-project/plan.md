# Project Plan — Падеж (Padezh)

> Owner: orchestrator · Status: active · Updated: 2026-11-29

## Pipeline depth decisions
Compressed pipeline per hard rule 8 — PO delivered a complete frozen brief on
2026-11-29 (mechanic, data rules, visual style, non-goals). Discovery ceremony
skipped with reason recorded below.

| Stage | Depth | Notes |
|---|---|---|
| Discovery | SKIPPED | PO brief is the discovery doc; no business questions open. |
| Business Analysis | SKIPPED | Offline single-user toy; no market interview needed for v1. |
| Technical Analysis | MINI | SPEC-001 fixes architecture: vanilla HTML/CSS/JS, data-driven levels, validator-before-build. |
| Brand | COMPRESSED | Constructivist identity fixed by PO (red/black/cream, diagonals); tokens in docs/04-design/asset-requirements.md. |
| UX/UI | MINI | Spec-level (lanes, rotation cycle, mistake explanations); mobile 390px requirement in spec. |
| Implementation | FULL | Builder: **OpenCode 1.19.6 on kenpachi, provider kstrata, model qwen3.8-flash-next-iq2_xs** (Strata engine 0.1.70). Lane: kenpachi:~/projects/padezh, log build1.log. Board TECH-001. |
| QA | FULL | Orchestrator-run on pop: validator, headless-Chromium console/DOM asserts, touch emulation, correct/wrong/game-over flows → qa/evidence/. |
| Design Critique | MINI | After QA green; PO taste check = Gate 7. |
| Sales/Growth | SKIPPED v1 | Concept backlog in docs/01-business/game-concepts.md covers the line's growth bets. |

## Builder dispatch log
- 2026-11-29 build1 dispatched: `opencode run -m kstrata/qwen3.8-flash-next-iq2_xs` on kenpachi (explicit -m; stream lines to be checked post-run per skill rule).

## Known risks
- IQ2_XS cold prefill of the harness system prompt ~6 min first touch, warm after — lane may run long; monitor build1.log, resumes are cheap.
- Verb-form correctness: model memory ≠ authority. Validator catches pattern breaks only; `data/spot-check-list.txt` is the human gate (NEEDS HUMAN REVIEW flag mandated).

## Milestones
- M1: Level 1 playable + validator green + test pass → PO demo (screenshots + localhost link).
- M2: native-speaker sign-off on verb data → review_status flipped to verified.
- M3: Level 2 (Cases) spec drafted from concepts doc, pending PO go.
