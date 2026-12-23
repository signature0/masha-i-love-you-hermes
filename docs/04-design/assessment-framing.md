# Assessment Framing — why Padezh is a quiz engine, not a drill

> Stage: 04-design · Added 2026-12-23 (steal-list item #11, final)
> Source: competitor research [Lingual Lift Blocks, academic framing] + our own STEAL-2/3/4/9/10 builds.

## The principle
Lingual Lift Blocks frames its quiz loop academically: it **"aims at your weakest
items"** — and cites the pedagogy behind why *assessment-driven variety* beats
*repetition drills*. The learner doesn't get more reps; the game gets better
at choosing which verb appears next.

That is the same idea as LinguoTower's "Word Queue & Fairness" (#4 on our steal
list) and our own spaced-repetition work (#2), but worth stating once, in the
design doc, as **justification** rather than a feature: every learning system in
Padezh exists so the *game's targeting*, not the player's repetition count,
drives progress.

## How each implemented system carries the framing
| System | Commit | What it targets | Framing role |
|---|---|---|---|
| Spaced repetition (srGap, weightedVerb) | `7a6e6c2` | Verbs with the biggest lifetime/session wrong-gap re-enter the spawn pool | The assessment core — weakest items get more reps automatically |
| Near-miss wrong answers (NEAR_MISS table) | `d6c9703` | Wrong landings redrawn as *typical* learner errors (-ла vs -ло) | Mistakes are diagnosed, not just recorded — the engine knows *what kind* wrong you are |
| Lane fairness popover (srGap > 0 tag) | `f55d075` | "возвращается" tag explains a weighted return | Transparency — the player sees the assessment working |
| Personal history (padezh.log.v1) | `5f4ec7b` | Per-verb timeline, streaks, accuracy badge | The player's own record — evidence of which items are weak |
| Difficulty transparency (#diff-panel) | `d7851a4` | Live speed / near-miss % / pile ceiling from the engine | The *game* exposes its own difficulty numbers — no hidden knobs |

## Design consequences (frozen)
1. **No restated difficulty text.** Every difficulty or fairness number shown in
   the UI is read from the engine values the rules use (`speedForMode`,
   `modeCfg`, `state.level`). If the engine changes, the display follows.
2. **Two stores, one purpose each.** The memory map (`padezh.sr.v1`) is the
   engine's weighting input; the answer log (`padezh.log.v1`) is the UI's
   timeline source. Neither feeds the other.
3. **Mistakes are curriculum, not punishment.** Near-miss redraw, the TO REVIEW
   game-over screen, and the "возвращается" tag all treat a wrong answer as
   *targeting information*. Freeze protects the number, never the shame.
4. **Levels extend the framing.** A future level's verb set + morph families are
   chosen the same way: frequency-weighted targets (`TARGET_WEIGHT_DEFAULT`),
   with the same srGap weighting applying across the new set.

## What we deliberately did NOT steal
- Grades/scores framing (Lingual Lift's academic quiz scoring) — our feedback
  stays qualitative (✓/✗, near-miss explanation, timeline) per the gamify rule:
  no loot boxes, no leaderboards, no FOMO.
- Drill-mode repetition counts — variety + targeting is the whole bet.

## Status
Written into the design doc; no code change. Justification text for gates 7/8
review material and for future level design docs.
