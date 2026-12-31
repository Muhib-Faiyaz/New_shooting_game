---
name: fps-weapon-feel
description: "Use for Chadabaj Strike when changing shot timing, recoil, aim sensitivity, spread, reload or first-person weapon feedback."
---

# Weapon Feel

## Activation

Use when changing shot timing, recoil, aim sensitivity, spread, reload or first-person weapon feedback. Start with `src/data.js` gear tuples, `src/sim.js` shoot/reload/zoomScale, `src/game.js` look, `src/models.js` pose, `src/render.js` draw and `src/hud.js`.

## Implementation principles

- Trace one tap from keys.tap through p.wait, g.ammo and the clipped shot ray to kick, audio and hit marker. Keep damage and ammunition in the simulation.
- Align eye height and pitch with the world camera. Apply recoil once to aim. Drive hand motion separately from kick and reload progress.
- Keep the rifle cadence remainder when a shot crosses a step boundary. Compare stationary first shots against moving fire and recovered bursts.

## Technical constraints

Intervals and reload times are seconds. Gear slot 4 is delay, 5 is capacity and 6 is reload time. Melee uses infinite ammunition. Preserve the server rifle rules in `server.cjs` and touch targeting margins.

## Anti-patterns

Avoid screen-space hit tests, damage tied to muzzle flashes, frame counters for cooldowns and double application of ADS sensitivity.

## Tests

Run `npm test` and `npm run build` from the repository root. For changes affecting simulation, networking or duels, run `npm run test:online` after building. Use browser playtests and capture screenshots for visual changes.

- Use the large-magazine fixture in `tests.js` at 30, 60 and 144 simulated FPS. Repeat with a normal magazine, an interrupted sprint and an empty trigger.
- Fire at a target behind cover, crouch at the edge, then fire at a clear target. Check sight alignment in hip and ADS views in both modes.

## Acceptance criteria

- The current ten-second rifle fixture produces 82 shots at each rate. A fire attempt immediately after sprint consumes no round.
- Shots stop at nearer cover, reload refills only on completion and a released burst recovers its spread. Document any explicitly requested tuning delta.
