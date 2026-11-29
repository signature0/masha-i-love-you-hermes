# Game Concepts — Russian Language Teaching (expansion pipeline for Падеж)

Decided by PO 2026-11-29: Падеж (past-tense Tetris) is game #1. This file is the
approved concept backlog; each row reuses the same data-layer + validator pattern
(data/levelN-*.json + tools/validate.py) and the constructivist visual identity.

## Tier 1 — same engine, new data (cheap wins, Level N of Падеж)
| # | Concept | Teaches | Why it works as a game |
|---|---------|---------|------------------------|
| 1 | **Настоящее (Present)** | present tense conjugation -ю/-ешь/-ет… | Same falling-block mechanic; rotate to pick the personal ending. |
| 2 | **Падежи (Cases)** | 6 cases, question words (кого? чему?…) | Block carries a case-question, lanes carry nouns+prepositions; rotate through case endings. Name-dropper for our title. |
| 3 | **Вид (Aspect pair)** | imperfective vs perfective pairs | Two-column falling: choose which aspect the sentence demands (result vs process). |
| 4 | **Ударение (Stress)** | mobile stress in past tense (чита́ла vs пила) | Falling block carries stress mark; place on correct syllable. Audio feedback shines here. |

## Tier 2 — new mechanics, same identity
| # | Concept | Mechanic | Teaches |
|---|---------|----------|---------|
| 5 | **Маршрутка (Route)** | endless side-scroller bus route; each stop = a dialogue micro-task (buy ticket, ask direction) | phrases + numerals + prepositions of motion |
| 6 | **Семечки (Pairs)** | memory/matching card flip | vocabulary pairs RU↔EN, aspect pairs, gender nouns |
| 7 | **Коммуналка (Apartments)** | tower-builder: each floor = a dialogue scene you unlock by completing it | A1–A2 situational dialogues, housing/phone calls |
| 8 | **Метро (Metro)** | word-chain (цепочка слов): last letter starts the next word; stations on real Moscow metro map | vocabulary recall + spelling under time pressure |

## Tier 3 — later / bigger bets
- **Диктант (Dictation)**: audio-in, type-out; Shami-friendly hints. Needs TTS/STT assets.
- **Плакат (Poster)**: assemble constructivist posters from word tiles → spatial prepositions + adjective agreement. Great shareable screenshots = organic marketing.
- **Переписка (Pen-pal)**: async chat-with-bot story mode; B1–B2 free writing with grammar-aware correction (needs an LLM backend — our own).

## Shared assets plan (Studio OS documents these)
- Data schema v1: one JSON per level, keys: level_id, ending_set|task_set, items[], explanations{}, review_status. Validator shared across levels.
- Visual: constructivist palette tokens (red/black/cream, diagonals); Cyrillic always real DOM text.
- Audio (later): short success/error stingers + word pronunciation recordings (human or TTS, flagged).
- All Russian content sourced from verified references (OpenRussian/Wiktionary) with NEEDS HUMAN REVIEW gate until a native speaker signs off in decisions/ledger.md.

## Recommendation for next build after Level 1 ships & is verified
Tier-1 #2 **Cases** — it reuses 90% of the engine, teaches the highest-demand topic (the game is literally named after it), and gives us the marketing line "the Tetris that teaches Russian cases".
