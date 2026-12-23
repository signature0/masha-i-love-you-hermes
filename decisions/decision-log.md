# Decision Log — Padezh Level 1

> Chronological index. ADRs (`decisions/ADR-xxx.md`) hold the detail.
> Template: /AI/agents/workspaces/studio-os/templates/docs/adr-template.md

| Date | Decision | Where | Owner | Status |
|---|---|---|---|---|
| 2026-11-29 | Data-first build: levels are pure JSON additions; validator gates the data | src/SPEC-001.md | Pi | Accepted |
| 2026-11-29 | Hand-written verbs flagged NEEDS HUMAN REVIEW, then verified vs ru.wiktionary.org (120/120 forms) | qa/evidence/QA-REPORT-001.md App. A | Hermes | Accepted |
| 2026-11-30 | Pure engine module (no DOM) + state-only renderer + headless test suite | ENGINE-001 (65d82cf) | Pi | Accepted |
| 2026-11-30 | Mistake blocks store wrong+correct; learn pause on sim-time clock; review weighting 2-corrects-to-clear | RULES-001 (604702d) | Pi | Accepted |
| 2026-12-23 | Desktop one-screen: #frame 100dvh grid, stage flex-fills, UIUX-002 max-height calc reset (was pinning 480px @ 900vh) | MISHIMA-FIX (this commit) | Mishima | Accepted |
| 2026-12-23 | review_status flag flipped to VERIFIED-AGAINST-RU-WIKTIONARY-2026-11-29 in both JSON + embedded copies | MISHIMA-FIX (this commit) | Mishima | Accepted |
