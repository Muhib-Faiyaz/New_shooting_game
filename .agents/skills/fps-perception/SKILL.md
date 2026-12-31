---
name: fps-perception
description: "Use for Chadabaj Strike when changing bot sight, last-known positions, radar disclosure, gas occlusion or audible alerts."
---

# Perception

## Activation

Use when changing bot sight, last-known positions, radar disclosure, gas occlusion or audible alerts. Start with `src/sim.js` visible/obscured/bot, `src/levels.js` blocked, `src/hud.js` radar and `tests.js` crouch fixture.

## Implementation principles

- Separate current visibility, remembered evidence and HUD disclosure. Store copied coordinates with a simulation-time expiry for memory.
- Use the standing or crouching eye heights of both parties and the segment crossing a gas zone. Recheck visibility before an attack even between think intervals.
- Trace scan, action and shot alerts independently. A clue may guide investigation without supplying a direct firing solution.

## Technical constraints

Ordinary target selection currently searches within 26 units. Last sight lasts 2.6 seconds. Tear gas uses kind 6. `g.scan` is a character effect. Keep these concepts separate from renderer frustum tests.

## Anti-patterns

Avoid using a live target reference as hidden position memory, treating radar pips as visibility, or claiming a vision cone already exists.

## Tests

Run `npm test` and `npm run build` from the repository root. For changes affecting simulation, networking or duels, run `npm run test:online` after building. Use browser playtests and capture screenshots for visual changes.

- Place the observer at x = -2, z = 7.7 on map 0 with a target at x = -2, z = 4. Verify crouching hides the line and standing restores it.
- Put gas between two visible actors and then beyond the target. Move a hidden actor after acquisition. Advance beyond memory expiry with other alerts disabled.

## Acceptance criteria

- Cover and intersecting gas prevent direct visual targeting. Gas beyond the segment does not.
- Memory stays at the observed location and ceases to direct pursuit after expiry. The scan ability retains its intended radar behavior.
