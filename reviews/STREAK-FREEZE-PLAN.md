# Streak-Freeze Plan for Padezh

Adapted from `droxey/skills/gamification` (evidence-based) +
`mulosbron/gamification-skills` (game-engineering-agent guardrails).

## Current state (padezh engine)

- Streak = consecutive correct answers in a row; a wrong answer resets to 0.
- `STREAK_ROW_CLEAR = 5` → every 5th streak clears the bottom mistake row + `ROW_CLEAR_BONUS = 3`.
- No daily streak, no sessions, no persistence beyond `tallest stack` (HUD).

## What the evidence says

1. **Streaks are loss-aversion drives** — powerful, black-hat: *accent, not engine*
   (droxey mechanics.md). Forgiveness mechanisms INCREASE retention by lowering
   anxiety (Duolingo freeze: ~21% churn cut for at-risk users).
2. **Freeze/repair always** — a bare streak with no forgiveness produces streak-cliff
   abandonment (one break → total quit). Padezh's streak currently has no forgiveness:
   one wrong ending nukes a 7-streak.
3. **Don't reward the already-interested** (overjustification) — informational
   feedback is safe: streak display, milestone bursts = fine. Big point payouts on
   every correct answer = risky. Padezh's ROW_CLEAR_BONUS is fine because it's
   *unexpected-ish relief*, not a payment.
4. **Relative/self-referential competition** — "you vs your last best", not globals.
   Padezh already does this right: tallest stack is personal-best. Keep it that way.
5. **Post-reward reset dip** — chain the next goal immediately after a streak burst
   (the row clear already does this: new mistakes can form right after).

## Proposed changes (small, engine-level, ordered)

### A. Streak freeze (the headline)
- First wrong answer per streak does NOT reset the streak; it spends one freeze
  charge (start with 1 per session). The mistake still costs you: block still lands,
  lane still grows. Only the streak number survives.
- Second wrong answer (after freeze spent) resets the streak.
- Freeze recharges at each streak milestone (every 5).
- UI: small ❄ pill next to СЕРИЯ, dims when spent. On spend: brief "❄ заморожено"
  flash on the HUD + the ✗ haptic stays.
- Why: converts the harshest punishment into a graded one — exactly the Duolingo
  retention pattern, and it fits the Russian-learning frame ("ошибка не обнуляет,
  а замораживает").

### B. Self-referential best-streak stat
- Persist `bestStreak` (localStorage, same key style as tallest stack), show in HUD
  next to самая высокая. "You vs last week" energy without leaderboards.

### C. Milestone burst (already on backlog)
- At 5/10/15...: canvas particle pop on the streak HUD tile + haptic double-tick.
- Informational feedback = overjustification-safe.

## Explicitly NOT doing (ethics gate)

- No daily streak / FOMO reminders (Padezh is a session game, not a habit loop app).
- No global leaderboard.
- No variable rewards / loot boxes.
- No points-per-answer economy — streak stays the only currency.

## Effort

A: ~40 lines game.js + engine state field + CSS pill; tests updated.
B: ~15 lines + localStorage.
C: ~30 lines draw-loop.
All three fit one commit round: "MISHIMA-GAMIFY-1".