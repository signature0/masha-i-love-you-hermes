# Gate 1 — Story Game · Mishima Lane Proposal

> Lane: **Mishima** · Date: 2026-12-29 · Scope: documents only — no code, no build,
> no edits outside `gate1-story/lane-mishima/`.
>
> Sources read: `common/master-assignment.md`, `common/verified-infrastructure.md`,
> plus a repo audit — `src/js/engine.js`, `src/js/game.js`, `src/js/levels.js`,
> `src/js/data-loader.js`, `src/js/tts.js`, `src/js/votd.js`, `src/js/hist.js`,
> `src/index.html`, `src/data/level1-past-tense.json`; `docs/` (SPEC-001, UIUX-001,
> UIUX-002, assessment-framing, asset-requirements, game-concepts, plan, brief);
> `tests/`, `qa/`, `package.json`.

## 0. The pitch in one paragraph

Падеж becomes **the father's acceptance test**. Mazen meets Masha in Dubai over a
water-damaged copy of *Капитанская дочка*; he proposes; her father — a retired
acceptance-test engineer from Moscow — sets one condition: the man who wants his
daughter must be able to **speak Russian**, and the first protocol for that is the
past tense — *the tense of what is done*. The falling-block board is not a metaphor:
it is the father's protocol terminal. Masha sits beside the player and whispers.
The father logs every deviation. Spaced repetition is his retest schedule; the
streak freeze is Masha covering for you; game over is «Протокол прерван» and tea.
The vy/tu register of the father's address is the hidden approval meter. And the
game's own title — Падеж, "cases" — is finally spent on the last protocol.

Working title: **ПАДЕЖ · Протокол** (alternatives: «Испытание», «Приёмка»). The
subtitle «Прошедшее время» stays on the Level 1 protocol page; chapter titles carry
the act names.

---

## 1. STORY

### 1.1 Structure — five movements, four protocols

The story is a **protocol drama**: VN dialogue scenes wrap the existing puzzle core.
Every test is called a *протокол* (protocol), administered on the father's machine,
logged in his journal. Structure:

- **Prologue — «Знакомство» (The Meeting).** Non-playable, ~4 min. Al Quoz
  restoration studio: Mazen brings a water-damaged 1961 edition of *Капитанская
  дочка* bought unread at a Deira bookstall. Masha inspects it, reads the line
  «Береги честь смолоду», and tells him he cannot read his own book. The trade:
  she restores it; he visits; the alphabet lessons begin as gratitude. Three
  montage beats (first pages, first tea on the studio steps, the corniche at
  night). Title card.
- **Act I — «Условие» (The Condition).** The rooftop proposal (Masha answers
  before he finishes: «Я уже согласилась»). Five days later: the father arrives
  from Moscow; dinner in his hotel suite; the condition — *speak Russian, not
  translate* — justified diegetically: **«Прошедшее время — время сделанного»**
  (the past tense is the tense of what is done; a man is measured by his deeds).
  The protocol terminal comes out of the folio. Tutorial = Masha's whispers
  (three capped tip lines). **Protocol №1** — past tense by gender and number,
  Level 1's 30 verbs, the shipped engine as-is.
- **Act II — «Протоколы» (The Protocols).** **Protocol №2** — *повторный
  контроль*: the same Level 1 data under the purist protocol (faster tempo, no
  Masha whispers at first, SR memory makes it feel like a different exam because
  it is — the retest schedule IS the spaced-repetition system). **Protocol №3** —
  *Вид* (aspect: что делал vs что сделал), new level data; the father's factory
  stories live here (acceptance testing is literally about results vs process).
  Interstitials between protocols: the father's cracks, the Moscow flashbacks
  (factory, courtyard, kitchen), Masha's letters begin, the vy/tu register
  micro-shifts.
- **Act III — «Приёмка» (Acceptance).** **Protocol №4** — *Падежи* (cases), new
  level data — **the title drop**: the game named after cases ends on them. The
  verdict. The father's admission: the test never measured grammar; it measured
  whether a man would learn the language of a person he loved. The vy→ты switch —
  silent, mid-sentence, unflagged; Masha notices first. The epilogue: the proposal
  replayed with the father present, and Mazen reads *Капитанская дочка* aloud —
  the whole game was the preparation for that reading.
- **Side-protocols (menu/NG+).** Ударение (stress) and the rest of the backlog
  become selectable protocols in the journal after the main line closes.

### 1.2 Stakes and escalation

Three relationships are the real subject; the grammar is the instrument.

| Thread | Surface stake | Real stake |
|---|---|---|
| Mazen ↔ Masha | the marriage permission | effort as love — showing up for her language |
| Masha ↔ father | "will he be approved" | her childhood's approval; she has been losing her Russian in Dubai |
| father ↔ himself | gatekeeper vs suitor | a man who measures everything meeting what he cannot measure |

Escalation is **difficulty + intimacy**, in lockstep: protocols get harder (tempo,
data, modes) exactly as the father's address warms (испытуемый → Мазен → ты), his
stories get more personal, and Masha's tips get fewer — she steps from coach to
bridge to witness.

### 1.3 Endings — three, no punish

- **A «Приято» (Accepted).** Pass Protocol №4 → the tu switch, the handshake, the
  toast; the proposal scene replays with the father present.
- **B «Ещё» (Not yet).** Fail Protocol №4 → no punishment scene: the father closes
  the folio and hands back a notebook — «Учись. Приходи ещё.» ("Learn. Come
  again.") The retest unlocks from the journal; the SR schedule keeps the weak
  verbs warm, so returning is *easier by design*. A warm soft-fail, not a bad end.
- **C «Без подсказок» (Clean protocol — true ending).** Close all four protocols
  with hints OFF (Masha seated at the far side of the table, not beside the
  player) → the father's private line + Masha's last letter. Unlocks the
  clean-protocol NG+ mode.

### 1.4 What passing unlocks

The epilogue proposal scene (with the father), the journal (protocol log + the
address-form record), Masha's letter gallery, the endings gallery, NG+ protocol
select, and — at line level — every future level JSON becomes a "future protocol"
in the same registry (`levels.js` already exists for exactly this).

### 1.5 Replayability

NG+ (protocols selectable from the journal, purist defaults, shuffled order),
three endings to collect, the letters gallery, the journal's vy/tu record as a
re-read artifact, and verb-of-the-day continuing between sessions (already built).
No accounts, no backend — everything lives in localStorage, consistent with the
existing key scheme.

### 1.6 Gate 1 playable slice

Prologue + Act I + Protocol №1 — i.e., everything up to and including the shipped
Level 1 data. Protocol №2 reuses Level 1 data (parameters only). Protocols №3–№4
are designed here, built later (new level JSONs + validator runs + native-speaker
review). The story engine is specced so that adding a protocol is data, not code.

### 1.7 Russian content policy (carried through every doc)

- Verb forms: level JSONs only — validator + spot-check list + native-speaker
  sign-off; `review_status` stays NEEDS HUMAN REVIEW until signed (the JSON's
  wiktionary cross-check flag is not the sign-off).
- Dialogue lines: the same treatment — a **dialogue spot-check list** (every
  father/Masha line, numbered, with vy/tu marked) delivered to the native speaker;
  the «Береги честь смолоду» quote and its edition flagged separately.
- No invented verb forms as authority anywhere in story text; the father's
  grammar-lessons speak only through lines already verified in data.

**VERDICT (story):** five movements, four protocols, three endings — difficulty
and intimacy escalate together; Gate 1 ships Prologue + Act I + Protocol №1 on
Level 1 data, and every later protocol is a data addition.

---

## 2. FATHER DIALOGUE — how he tests

Full treatment: `characters.md` (Виктор Павлович) + `dialogue-outline.md` (scenes
2–3 with every line). Summary here.

### 2.1 Personality and register

Виктор Павлович Соколов, 63, retired acceptance-test engineer — thirty years
signing off aircraft-engine test stands at a Moscow plant. He is not the shouting
bear; he is worse: **calm**. He never raises his voice; his cruelty is
bureaucratic. He speaks in protocol register — *протокол, отклонение, повторный
контроль, приёмка, темп подачи, накопление* — and his dialogue mechanics map 1:1
onto engine rules:

| Protocol language | Engine reality |
|---|---|
| темп подачи (feed tempo) | `speedForMode` ramp |
| отклонение (deviation) | wrong landing → mistake block |
| накопление (accumulation) | pile height / `modeCfg.pile` ceiling |
| повторный контроль (retest) | srGap weighting — the verb returns |
| непрерывная серия (continuous run) | streak; every 5 = row clear + bonus |
| поправка (amendment) | the freeze charge — Masha covers one deviation |
| журнал (journal) | the answer log / review screen |

### 2.2 The dialogue mechanic — the father is the event-bus audience

The engine already emits a named-event queue with subscribers (`emit` / `onEvent`).
The story layer subscribes to the same queue and renders the father's lines
**keyed to gameplay events** — he is not a cutscene character, he is the audience
of the test:

- `answerCorrect` → «Записано.» (Logged.)
- `answerWrong` → «Отклонение.» (Deviation.)
- `mistakeCleared` → «Коррекция принята.» (Correction accepted.)
- `rowCleared` (streak 5) → «Непрерывно. Принято.» — rare; he almost approves.
- `streakFrozen` → Masha's intervention fires; the father: «Поправка. Занесём.»
- `levelUp` → «Темп: выше.» (Tempo: higher.)
- `gameOver` → «Протокол прерван.» (Protocol interrupted.)
- `restart` → «Начинаем сначала.» (We begin again.)

Scene dialogue wraps the event dialogue: pre-round opening (≤4 lines), post-round
verdict (≤6 lines), and the scripted beats (the near-miss observation, the factory
story, the admission). Total interstitial budget: ≤10 lines per protocol round
boundary, skippable, all archived in the journal.

### 2.3 The vy/tu meter

The father addresses Mazen as **Вы** always. The address ladder is the approval
meter, tracked in the script and surfaced (never as a HUD bar) in the journal's
record: **«испытуемый»** (Act I) → **«Мазен»** (Act II, after the crack) → **ты**
(Act III, the switch — one word, mid-sentence, unflagged; Masha notices first).
No visible meter during play; the journal is the meter.

### 2.4 Failure consequences

A pile-out is «Протокол прерван» — not a death screen: Masha offers tea, the
father does not watch, the test restarts with SR memory intact (his retest
schedule is literally the spaced repetition). The game-over review screen becomes
the **журнал отклонений** (deviation log) in the father's voice. No shame mechanic,
no score penalty — the assessment-framing law holds: mistakes are curriculum.

### 2.5 Arc — five beats

1. **The Condition** (Act I) — gatekeeper; protocol register only.
2. **The first protocol** (Act I) — operator; logs everything.
3. **The crack** (Act II) — the factory story; Masha sees him *log differently*
   («Отклонение. Занесём отдельно.» — a kindness in bureaucracy).
4. **The admission** (Act III) — "the test measured effort, not grammar."
5. **The switch** (Act III) — ты. Gatekeeper → approver.

**VERDICT (father):** protocol register driven by the engine's existing event
queue — he is the event-bus audience; vy→ты is the hidden approval meter surfaced
in the journal; failure is a retest, never shame.

---

## 3. MASHA — how she encourages and helps

Full treatment: `characters.md` (Маша) + `dialogue-outline.md` (her lines in all
three scenes). Summary here.

### 3.1 Four jobs, in order of appearance

1. **Coach** — pre-round whisper tips: three capped lines per protocol (stem rule,
   gender rule, match-the-ending), scripted, event-keyed, never spammy. This is
   the existing hints toggle, diegetically reskinned: hints ON = Masha leans over;
   hints OFF = she sits at the far side (the clean-protocol condition).
2. **Intervenor** — the freeze charge reskinned: once per sitting she covers one
   deviation («Поправка. Занесём.»). The engine's `FREEZE_MAX = 1` already is
   "one intervention per session."
3. **Witness** — event reactions (capped): praise on streaks, comfort on wrong
   answers («Ничего. Я тоже ошибалась.»), a look at her father when he cracks.
   She is the only character who *reacts to the test as a daughter*, not a tester.
4. **Correspondent** — after each protocol she writes Mazen a short note in
   Russian (the letters gallery; the collectible). The notes are also her
   relearning: she flags her own slips («папа сказал бы иначе»).

### 3.2 Emotional beats

She accepted **before** he finished proposing — she was never in doubt about him.
Her doubt is about her father: his approval would be her childhood's approval.
She had written to her father about Mazen months before the meeting (the agency
reveal in Act II: she was already betting on him). Her secret: six years of Dubai
English have been eroding her Russian — she dreams in English now — so the game
is also *her* relearning, and the final scene is her speaking to her father fully
in Russian for the first time in years.

### 3.3 Boundaries — the anti-reward-meter contract

Masha is the **prize of the father's test in the fiction**, but a *reward meter*
in the UI would be a betrayal. The contract (enforced in design, checked in QA):

1. She unlocks **nothing** — no scene, mode, or ending is gated behind her.
2. Her tips are **always available** (not score-gated); the cap is per-round
   pacing, not progression.
3. She is **permitted, not earned** — the father allows her beside the player;
   the player never "wins" her presence.
4. She has her **own scenes** (studio, letters, the final conversation) — she is
   not a hints panel with a face.
5. She **glosses, she does not translate** — the father's protocol stands; she
   bridges, she does not override.
6. She is allowed to **err in Russian** — her slips are tender, not comic.

**VERDICT (Masha):** coach → intervenor → witness → correspondent; permitted not
earned; three-tip cap per protocol; one intervention per sitting; her own letter
arc carries her relearning — she is a character, never a meter.

---

## 4. ART DIRECTION (summary — full spec in `art-direction.md`)

Two directions specced in full:

- **(A) Pixel art** — hi-bit pixel VN: 480×270 painted backgrounds integer-scaled,
  pixel bust portraits with borrowed chibi-grade eyebrow acting, the constructivist
  red kept as the protocol accent, audio staying 100% Web Audio synth (the existing
  `tone()` bus — zero files, offline-clean). ~80–120 artist-hours.
- **(B) Chibi Japanese** — chibi busts with 12–16 expression frames over painted
  backgrounds, rounded diary UI, rubber stamps («ПРИНЯТО» / «ПОВТОР»), real music
  loops. ~160–280 artist-hours, roughly 2× direction A, plus audio licensing.

**Recommendation:** **(A) pixel as the production spine, with (B)'s expression
grammar borrowed** — pixel world + board + synth audio, but bust portraits acting
at chibi expressiveness (eyebrow-driven, 8 frames). The board stays severe and
constructivist in both directions; the characters carry the warmth. Direction B is
the honest alternative if the PO wants character-forward charm and marketing
memes; the decision rule and full cost/risk tables are in `art-direction.md`.

Shared rules in both: Cyrillic is always real DOM text (never baked into
backgrounds — no shop signs, no lettered spines); 390px one-screen survives
(dialogue is an overlay over the paused board); two-world palettes (Dubai warm /
Moscow cool) with the protocol red constant.

**VERDICT (art):** pixel spine + chibi expression acting; constructivist red stays
the protocol accent; dialogue text stays DOM; backgrounds stay text-free.

---

## 5. ENGINE STACK (summary — full ADR in `engine-decision.md`)

**KEEP + EXTEND.** The audit: `PadezhEngine` is 535 LOC of pure state, no DOM,
fixed timestep 1/60, deterministic seeded RNG, named-event queue with subscribers,
spaced repetition, near-miss error model, chill/purist modes, morph layer, 31/31
headless tests, validator, data-driven levels, 390px-verified browser layer,
offline file:// boot. That is exactly the foundation a story game wants:
deterministic, testable, and already speaking through an event bus.

The verdict is **keep the engine, extend around it** — four new systems, engine
untouched:

1. **Story engine** (`story.js`) — data-driven scene runner: scene graph (beats,
   speaker, portrait, background, sfx, branch conditions), interstitials between
   protocol rounds, dialogue keyed to engine events via the existing
   `PadezhEngine.onEvent` (not the drained queue — `game.js` empties `state.events`
   every frame; the seam is the subscriber list).
2. **Dialogue system** (`dialogue.js`) — DOM overlay: name plate, text box, gloss
   line, portrait slot, typewriter with `prefers-reduced-motion` respect, history
   log.
3. **Save system** (`save.js`) — versioned, shape-validated localStorage schema
   (`padezh.story.v1`, separate from `padezh.sr.v1`): act/protocol progress,
   endings seen, letters, address-form record, tips-used flag.
4. **Scenes** (`scenes/`) — the scene data files: the writing is the bulk, not
   the code.

Plus: protocol-select menu (reuses the `levels.js` registry), the journal page
(reuses the hist/votd patterns), letters gallery, endings tracker, optional music
bus. `game.js` gets mount hooks only (~30–60 LOC); `engine.js` gets zero changes
(core events already cover the mechanic; at most 1–2 new events, inferable).

Replacement options were evaluated honestly (Godot 4, Phaser/Kaplay, bolt-into-
game.js) with migration costs in the ADR — all rejected: the story layer mounts
*around* the verified core, and every alternative re-proves 31 engine behaviors,
rewrites the Playwright harness, and fights the offline file:// constraint for
nothing the story layer needs.

**VERDICT (engine):** keep + extend — story engine, dialogue system, save system,
scenes; zero engine changes; the event queue is the seam; ~900–1300 LOC of story
layer plus scene data.

---

## 6. EXPANSION IDEAS — ranked

| # | Idea | Kind | Story tie | Why this rank |
|---|---|---|---|---|
| 1 | **Падежи (Cases)** | main line — Protocol №4 | the title drop; the father's final protocol | highest demand topic; 90% engine reuse; the game is literally named after it; backlog's own recommendation |
| 2 | **Вид (Aspect)** | main line — Protocol №3 | the father's factory stories (result vs process) | aspect is the natural Act II escalation; two-column falling is a small engine delta |
| 3 | **Письма (Letters / Переписка lite)** | story system + mini-game | Masha's notes; later B1–B2 writing to her mother (Нина, in Moscow) | story-native collectible; reuses Piper TTS; the emotional replay layer; needs no new mechanic |
| 4 | **Коммуналка** | spinoff (Tier 2 #7) | tower-builder re-skinned as Masha's childhood flat / the father's Moscow flat | dialogue-per-floor = memory scenes; the richest Tier 2 concept for this story |
| 5 | **Метро** | spinoff (Tier 2 #8) | word-chain on the Moscow metro map — the father's city as memory palace | recall under pressure; strong Moscow-world content |
| 6 | **Маршрутка** | spinoff (Tier 2 #5) | the Dubai/Russia transport bridge; the father's old commute | side-scroller micro-tasks; numerals + motion prepositions |
| 7 | **Ударение (Stress)** | main line — side-protocol | the father closes his eyes and listens | audio shines; cheap data addition; NG+ content |
| 8 | **Диктант** | spinoff (Tier 3) | the father's voice (Piper) reads, you type | the final-exam fantasy; needs STT — the only true new dependency |
| 9 | **Плакат** | spinoff (Tier 3) | poster builder; Mazen the designer's native format | shareable screenshots = organic marketing; constructivist identity is already the brand |
| 10 | **Семечки** | spinoff (Tier 2 #6) | the bench scene — matching pairs between protocols | gentlest concept; a palate-cleanser mini-game, not a headline bet |

**VERDICT (expansion):** Cases is the title-drop final protocol and Вид carries
Act II; the story-native expansions are Letters (collectible) and Коммуналка
(memory tower); full ranked table of ten above.

---

## 7. Hard-constraint compliance checklist

| Constraint | Where honored |
|---|---|
| Russian content from verified patterns; NEEDS HUMAN REVIEW until sign-off | §1.7 policy; dialogue spot-check list; quote flagged; risks R1 |
| Cyrillic real DOM text, never baked into images | §4; art-direction shared rules; risks R10 |
| Playable on mobile 390px + keyboard; offline-first | §5 (overlay over paused board; localStorage saves; file:// boot preserved); risks R6, R12 |
| No accounts, no backend, no paywall in Gate 1 | §1.5 (localStorage only); §5 (save schema local) |
| No render-side names in player-facing material | this doc set; art-direction asset rules; risks R9 |
| English only in all documents | all six files; quoted in-game lines are RU + EN gloss (policy stated in dialogue-outline.md) |
| Output contract — six files, lane directory only | this file + characters.md, dialogue-outline.md, art-direction.md, engine-decision.md, risks.md |