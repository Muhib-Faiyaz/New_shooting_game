---
name: fps-squad-ai
description: "Use for Chadabaj Strike when editing teammate spacing, coordinated site coverage, bag recovery, screening or role handoff."
---

# Squad AI

## Activation

Use when editing teammate spacing, coordinated site coverage, bag recovery, screening or role handoff. Start with `src/sim.js` deploy, bot, move and the bag transition loop, `src/levels.js` sites and the final separation test in `tests.js`.

## Implementation principles

- Group living players by team and current attack role. Distinguish the human carrier from AI teammates. Derive a common recovery candidate before choosing support positions.
- Choose reachable, different approaches for support bots. Reassign when the responder dies or loses access. Use a stable tie-break for equal distances.
- Resolve separation through move(). Preserve stationary action progress and avoid pushing the bag carrier.

## Technical constraints

The local team has four AI allies. Opponents have five. Role assignment must follow side swaps after round six. Preserve the 1.65 pickup radius, 3 site radius and 2.6 return radius. Keep squad logic out of duels.

## Anti-patterns

Avoid assigning everyone the same point, teleporting apart, permanently reserving a dead actor’s role or allowing avoidance to cancel an interaction.

## Tests

Run `npm test` and `npm run build` from the repository root. For changes affecting simulation, networking or duels, run `npm run test:online` after building. Use browser playtests and capture screenshots for visual changes.

- Reuse the coincident allies fixture at (0, 19). Measure minimum spacing and duration of overlaps while five actors traverse a narrow approach.
- Drop a bag near a wall, remove the first responder and test handoff. Repeat after collection, including a human returning the bag. Check both sites and both sides.

## Acceptance criteria

- The existing overlap fixture separates allies by more than one unit within 0.4 seconds. No actor is moved into solid cover.
- The next eligible teammate can recover an abandoned bag. Support destinations remain reachable and a valid uninterrupted action can complete.
