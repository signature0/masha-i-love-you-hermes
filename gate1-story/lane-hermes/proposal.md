# Hermes Lane — Gate 1 Proposal: Падеж, the story game

## 1. STORY — VERDICT: three acts, one test per act, no fail state for love.
- **Act I — The Condition (Dubai).** Mazen and Masha, already a couple. At a
  family dinner her father states the condition plainly: prove you speak Russian,
  then the proposal. The player learns past-tense endings (-л/-ла/-ло/-ли) as
  the father's first examination. Passing = the father stops treating you as a
  tourist. Failing = more rounds, never rejection of Masha.
- **Act II — The Standard (Dubai → video calls → St. Petersburg trip).** Present
  tense, then cases. The father tests in public: markets, family, documents.
  Masha's family softens around the player — not by cheating, by watching him
  actually learn. The father's bar rises because his pride is engaged.
- **Act III — The Proposal (his own words).** Final exam: a full conversation
  he must conduct in Russian, live, with the father present. The game ends when
  the player proposes *in Russian* and the father answers. One true ending;
  style of ending (how well he did) varies with performance, never a bad ending.
- **Stakes:** the father's respect, family standing — never Masha's affection.
  **Replay:** seeded verb sets, father's test permutations, "strictness" mode.
- **Engine hook:** story chapters = level registry entries; father's tests =
  existing engine states; chapter unlock = gate on score/history, not on time.

## 2. FATHER DIALOGUE — VERDICT: examiner, not villain; cold → grudging → proud.
- Personality: retired engineer of language; believes respect is earned in
  public, in the language. Speaks correctly, rarely jokes — when he does, it
  lands. Tests escalate in grammar, never in trickery (no traps, no gotchas —
  that would break trust in the teaching).
- Mechanics: the father appears on the side as examiner panel; each round he
  sets the task ("Past tense. No hints" / later: "Cases, with prepositions").
  Between rounds: 2–4 lines of verdict, then silence or one useful correction.
  His dialogue difficulty and hint budget ARE the difficulty system.
- Failure: he notes it, raises the stakes of the *next* round, never mocks.
  A missed ending gets a one-line explanation from Masha (see §3).
- Arc: Act I gatekeeper → Act II reluctant observer → Act III the man who
  taught him the last rule himself. His final line approves the marriage
  *because the player earned it*, which is why the ending feels earned.

## 3. MASHA — VERDICT: teacher by choice, never a reward.
- She explains, encourages, and refuses to translate for him once Act II starts
  ("Ask him yourself — I'll be right here"). Her tips appear as side notes
  after mistakes: the entry's explanation text, plus one human line.
- Emotional beats: Act I — she believes in him before the father does.
  Act II — she protects his dignity in front of family without doing the work.
  Act III — she is the audience, not the examiner; the proposal is for her.
- Boundary: affection is constant from scene one. Progress never unlocks her;
  it unlocks the father's permission. This keeps the romance honest and the
  game fair.

## 4. ART — VERDICT: pixel art primary; chibi Japanese as a switchable skin.
Full spec in art-direction.md. Pixel: Dubai skyline / St. Petersburg squares as
tileable scenes, constructivist red/black/cream retained, character sprites
16–24px. Chibi Japanese: bigger heads, soft cel shading, same palette and
layout — a skin swap, not a second game. One layout, two render sets.

## 5. ENGINE — VERDICT: keep PadezhEngine, extend it. No replacement.
See engine-decision.md. Needs: story/chapter state machine, dialogue script
format, father/Masha presence panel, save slots. All additive; engine core
untouched, existing 31 tests keep passing.

## 6. EXPANSION IDEAS (ranked)
1. **Падежи (Cases)** — Tier 1, 90% engine reuse; the father's Act II test.
2. **Маршрутка** — side-scroller bus, dialogue micro-tasks at stops.
3. **Семечки** — matching game for vocabulary between chapters (breather).
4. **Stress (Ударение)** — mobile-stress placement; audio feedback shines.
5. **Переписка** — async story chat with LLM correction (needs backend; later).
6. **Плакат** — assemble posters from word tiles; shareable screenshots.
