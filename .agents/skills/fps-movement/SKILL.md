---
name: fps-movement
description: "Use for Chadabaj Strike when editing locomotion, acceleration, collision, climbing, crouch or desktop and touch movement input."
---

# Movement

## Activation

Use when editing locomotion, acceleration, collision, climbing, crouch or desktop and touch movement input. Start with `src/game.js` stickMove and keyboard listeners, `src/sim.js` step/move, `src/levels.js` inside and `server.cjs` input filtering.

## Implementation principles

- Convert digital and analog input to the same local axes. Normalize diagonals without erasing partial stick travel. Rotate by yaw into X/Z.
- Preserve exponential smoothing and axis-separated collision. Apply the existing movement function to separation pushes as well.
- Follow vertical offsets through eye height, visibility and hit tests when crouching or climbing.

## Technical constraints

Y is height and yaw zero faces negative Z. The movement margin is 0.345 and center bounds are ±22.6. Only the local Chhoto Bhai has the allowlisted climb exception. Keep authoritative duel movement on the server.

## Anti-patterns

Avoid raw position writes from network messages, unrestricted stepping over obstacles, faster diagonal movement and persistent input after blur.

## Tests

Run `npm test` and `npm run build` from the repository root. For changes affecting simulation, networking or duels, run `npm run test:online` after building. Use browser playtests and capture screenshots for visual changes.

- In `tests.js`, compare forward and diagonal distances on a clear lane for equal elapsed time at 30, 60 and 144 FPS. Check half-stick travel separately.
- Walk along a wall and into a corner on each map. Test both climb-eligible and ordinary characters. Release the touch stick, lose pointer capture, pause and resume.

## Acceptance criteria

- Full diagonal and axial travel agree within simulation step tolerance. Half-stick is slower. Solid cover remains impassable outside the documented exception.
- Releasing input ends movement after deceleration. Touch controls and keyboard can each start and finish a round.
