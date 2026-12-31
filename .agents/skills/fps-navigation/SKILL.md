---
name: fps-navigation
description: "Use for Chadabaj Strike when changing map obstacles, path costs, waypoint selection, route caching or stuck recovery."
---

# Navigation

## Activation

Use when changing map obstacles, path costs, waypoint selection, route caching or stuck recovery. Start with `src/levels.js` layout/inside/blocked/navigation, `src/sim.js` move and bot, and `src/render.js` street.

## Implementation principles

- Start with the map obstacle records. Distinguish height-sensitive sight checks from clearance checks for movement.
- Follow the direct segment shortcut, corner candidates and precomputed all-pairs costs. Check both the first segment and the final approach. Measure graph setup separately from queries.
- Use a bounded progress window and replan on obstruction. Validate a candidate recovery point with collision before steering to it.

## Technical constraints

Current navigation offsets corners by 0.55, filters nodes with 0.43 margin and uses 0.36 segment clearance. The player movement margin is 0.345. Only offline matches need the graph. The existing fallback may return the goal even when no route was found.

## Anti-patterns

Avoid rebuilding all-pairs costs per actor, inferring paths from render meshes, treating blocked fallback goals as successful paths or reusing a graph across different layouts.

## Tests

Run `npm test` and `npm run build` from the repository root. For changes affecting simulation, networking or duels, run `npm run test:online` after building. Use browser playtests and capture screenshots for visual changes.

- Run routes from every spawn toward A and B on all three maps. Advance with collision enabled and record arrival, elapsed time and blocked steps.
- Check direct, blocked, corner-grazing, unreachable and coincident endpoints. Exercise recovery when a bag lands by a crate.

## Acceptance criteria

- Reachable cases enter the valid interaction radius with finite positions and no solid intersections. Unreachable cases terminate or replan within a declared test limit.
- No path graph is built by the duel server. Report graph size and query cost if the routing algorithm changes.
