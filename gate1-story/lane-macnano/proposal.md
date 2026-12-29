# Gate 1 Story Game Proposal — Mac Nano Lane

Working title: **Padezh: The Father's Test**. This is a design proposal only; Gate 1 contains no code or build work.

## 1. STORY

**Verdict — Section 1:** Extend the existing falling-block learning game into a three-act story about earned trust, with retryable tests and multiple resolutions rather than a love-score reward.

Mazen meets Masha in Dubai. Their attraction is established through conversation, shared curiosity, and small moments of trust. When Mazen proposes, Masha's father makes his condition clear: he will approve the marriage only if Mazen demonstrates that he can speak Russian. The game begins as a series of scenes in which the player learns through play, while Masha encourages him and her father observes the tests.

- **Act I — The Meeting:** Establish Dubai, Mazen's language difficulty, and Masha's willingness to help. A small playable exchange teaches the basic rhythm of the game without making Masha a reward meter.
- **Act II — The Test:** The father sets the condition and runs the tests. Chapters escalate from recognizing endings to producing them under pressure. Chill mode supports learning; purist mode increases precision expectations. Masha offers hints and emotional support, while the father remains a gatekeeper rather than a villain.
- **Act III — The Proposal:** The final test combines previously learned patterns in a scene that matters to the relationship. The player's demonstrated effort, not a hidden romance score, determines which resolution is available.

**Endings and stakes:**
- **Approved:** The father approves after the player completes the final test; Masha still makes her own choice about the future.
- **A Second Chance:** An incomplete final test leads to a reflective scene and a replayable chapter, not a punitive game over.
- **The Choice Belongs to Masha:** A quieter resolution in which the father withholds approval, but Masha and Mazen acknowledge what they have built and choose what comes next.

**What passing unlocks:** New scenes, dialogue branches, chapter replays, purist-mode variants, and future levels in the same world. No account, backend, paywall, or network dependency is required.

**Replayability:** Players can revisit chapters, replay mistakes through spaced repetition, choose chill or purist mode, and encounter alternate dialogue based on saved story flags. The story remains replayable without turning Masha into a collectible.

## 2. FATHER DIALOGUE

**Verdict — Section 2:** The father uses formal, patient dialogue to frame each test, with failure leading to review and retry rather than humiliation.

His tone is courteous, precise, and slightly formal. He is not angry for anger's sake; he is protecting the family's expectations and testing whether Mazen takes the condition seriously. His arc moves from gatekeeper to conditional approver, but approval is never automatic.

Dialogue is tied directly to gameplay: before a round he states the test; during a round Masha may offer a hint; after a round he reacts to the attempt and names the next step. A failed attempt produces a specific, useful consequence—a review prompt, a shorter retry, or a hint—not a lost life or a romantic penalty. His lines should avoid invented Russian authority: any Russian dialogue or exercise string is sourced from approved data and flagged **NEEDS HUMAN REVIEW**.

## 3. MASHA

**Verdict — Section 3:** Masha is an active partner and teacher whose encouragement supports the player without making her a prize or reward meter.

She gives tips that explain the learning pattern, celebrates effort, and occasionally challenges Mazen when he relies too heavily on hints. Her emotional beats include reassurance after a mistake, honest disappointment after a missed opportunity, and a moment in which she states what she wants for herself.

She never exists only to be won. The father's approval and Masha's personal choice are separate outcomes. Her dialogue should preserve her agency, and players should be able to reach different endings without treating her as a score to maximize.

## 4. ART DIRECTION

**Verdict — Section 4:** Use Direction A (pixel art) for the first playable story slice because it fits the existing Canvas 2D pipeline and offline/mobile constraints; retain Direction B (chibi Japanese style) as a higher-budget alternative.

Direction A uses a restrained 16-bit-inspired palette, crisp sprites, expressive character busts, and DOM-based Cyrillic UI. Direction B uses soft, large-headed chibi characters, more detailed backgrounds, and warmer presentation. Both directions are fully specified in `art-direction.md`; neither bakes Cyrillic into generated images.

## 5. ENGINE STACK DECISION

**Verdict — Section 5:** Extend the existing PadezhEngine rather than replace it; add a story/scene layer, data-driven dialogue, versioned local saves, and tests around the verified core.

The engine's pure state, fixed 1/60 timestep, named event queue, morphology layer, and spaced repetition are useful foundations. The renderer can remain a consumer of state. A replacement would add migration risk without solving the story problem. The required additions and ADR reasoning are in `engine-decision.md`.

## 6. EXPANSION IDEAS

**Verdict — Section 6:** Continue with same-engine narrative levels first, then explore the existing alternate-game concepts only after the story slice is stable.

Ranked ideas:
1. **Маршрутка / route game (NEEDS HUMAN REVIEW for the title):** A travel story through a new city, using past-tense prompts to navigate stops and encounters.
2. **Коммуналка / shared-home game (NEEDS HUMAN REVIEW for the title):** A domestic comedy built around cases and everyday conversations.
3. **Метро / metro game (NEEDS HUMAN REVIEW for the title):** A route-planning game that reinforces present-tense patterns and spatial decisions.
4. **Семечки / sunflower-seed game (NEEDS HUMAN REVIEW for the title):** A lightweight memory and rhythm game with a different core loop.
5. **Диктант / dictation game (NEEDS HUMAN REVIEW for the title):** A listening-and-production game for later aspect or dictation content.
6. **Плакат / poster game (NEEDS HUMAN REVIEW for the title):** A visual grammar game for stress and poster-making.
7. **Переписка / correspondence game (NEEDS HUMAN REVIEW for the title):** A messaging story for cases, aspect, and relationship dialogue.

Each expansion must reuse approved language data, retain the **NEEDS HUMAN REVIEW** flag until native-speaker sign-off, and avoid adding a backend or account requirement.
