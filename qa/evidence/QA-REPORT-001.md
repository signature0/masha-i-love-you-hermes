# QA Report — Падеж Level 1

Builder: OpenCode 1.19.6 on kenpachi, provider kstrata, model qwen3.8-flash-next-iq2_xs (Strata engine 0.1.70).
Verifier: Hermes orchestrator, headless Chromium (Playwright), pop-os, http://127.0.0.1:8796/

## PASS (independently verified)
| Test | Evidence |
|---|---|
| Validator green | `python3 tools/validate.py` → "30 entries checked, 0 rejected", exit 0 (run on pop copy) |
| Data layer separate + schema reusable | data/level1-past-tense.json: level_id, ending_set, explanations, review_status="NEEDS HUMAN REVIEW", verbs[] with infinitive/past_stem/forms{m,f,n,pl}/meaning_en/tag |
| Spot-check list exists | data/spot-check-list.txt (30 lines) |
| Page loads, zero JS errors | qa-harness.py T0 + response-404 watcher: clean (favicon 404 only, ignored) |
| Rotation cycles -л→-ла→-ло→-ли→-л | T2 via real ArrowUp keys: [0,1,2,3,0] |
| Correct placement clears + score++ | T5: score 0→1 with success explanation "учил ✓ — он → masculine → -л" |
| Wrong placement piles up | watcher log: pile grew 1→18 on lane 2 with wrong endings; lane clears after a correct answer (by design) |
| Speed rises with score | code: speed()=min(6, 1.6+0.15*score); observed drop cadence rising |
| Mobile 390px | T4: no horizontal overflow, 5 touch buttons, pointer events + touchstart fallback |
| Constructivist look, real DOM Cyrillic | vision QA on qa/evidence/desktop.png: red/black/cream, diagonal banner, ПАДЕЖ title, lane stems, СЧЁТ tag — all HTML text |

## FAIL / BUGS (must fix before "done")
1. **BUG-001 game over unreachable.** lockBlock() checks `block.row <= TOP_ROWS` but a block only locks at row>=ROWS(12) — condition can never fire. Piles grow past the screen top forever (observed pile height 21 > ROWS 12, gameOver stayed false; overlay never shown). Fix: on wrong lock, if pile height in that lane >= ROWS-TOP_ROWS (or new block spawn row already occupied), call endGame().
2. **BUG-002 lane labels missing the gender cue.** Spec requires lanes labeled e.g. "чита- + she (past)"; buildLanes() renders only `stem- · infinitive`, so the player cannot know which ending is correct — the core teaching loop is broken in play terms (correctness is decided by forms match, but the user has no target). Fix: lane descriptor must carry a target gender/number per round and render it.
3. **MINOR lane-label truncation** at 1280px (vision QA: "РЕША- · РЕШ…" clipped). CSS ellipsis or shorter label.

## Notes
- Builder honestly reported review_status NEEDS HUMAN REVIEW (no reliable internet on kenpachi; verbs hand-written, reflexives excluded — correct call re validator pattern).
- T5 note: with BUG-002 present, "correct" is structurally stem+ending==forms[key]; spaced-repetition weighting code exists and mistakes map updates on wrong locks.

## Verdict
NOT DONE — 2 functional bugs (BUG-001, BUG-002) block delivery; dispatch fix round to the same builder.

## Appendix A — Data verification (added after PO question)
Builder ran offline on kenpachi; data was hand-written and flagged NEEDS HUMAN REVIEW per spec.
Studio OS then verified online from pop: all 30 lemma pages + all 120 past-form pages fetched from ru.wiktionary.org API. Every form page is a {{Форма-гл}} entry of its lemma (e.g. работала -> Форма-гл|работать|пр|ж|ед). 0 data errors found. review_status updated to VERIFIED-AGAINST-RU-WIKTIONARY-2026-11-29. Human spot-check list remains for final native-speaker gate.
