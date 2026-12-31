---
name: fps-decision-ai
description: "Use for Chadabaj Strike when editing individual bot target selection, investigation, burst timing, difficulty or objective priorities."
---

# Decision AI

## Activation

Use when editing individual bot target selection, investigation, burst timing, difficulty or objective priorities. Start with `src/sim.js` bot, hurt, step and finish, the difficulty selector in `src/main.js` and the full matches in `tests.js`.

## Implementation principles

- Separate periodic choices from per-step yaw, movement and interaction. Record destination, reason and expiry in a temporary trace when diagnosing oscillation.
- Preserve a reaction delay on target switches and bounded angular motion in combat. Re-evaluate target health and visibility before resolving each burst.
- Exercise carrier, guard, dropped-bag and post-collection decisions independently. Preserve objective progress when action remains valid.

## Technical constraints

Think intervals are currently 0.18 to 0.33 seconds. Bots use a probability-based hit model and three-shot bursts. The player uses clipped rays. Difficulty changes must remain local to bot matches. Duels skip bot updates.

## Anti-patterns

Avoid resetting the reaction timer every frame, choosing a new random action on every draw, firing while interacting, or adding external inference.

## Tests

Run `npm test` and `npm run build` from the repository root. For changes affecting simulation, networking or duels, run `npm run test:online` after building. Use browser playtests and capture screenshots for visual changes.

- Use a controlled random sequence in an isolated fixture. Switch targets, kill the active target, break visibility mid-burst and re-enter view.
- Run complete rounds on every map at each difficulty. Log stuck actions, timeouts, target switches and wins separately.

## Acceptance criteria

- No shot occurs during the initial reaction window or an active collection. Dead targets are discarded and occluded targets cannot take a new direct bot hit.
- Each scenario reaches a valid round result with finite state. Report sample size and observed spread before drawing balance conclusions.
