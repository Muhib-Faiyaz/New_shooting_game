---
name: fps-regression-testing
description: "Use for Chadabaj Strike when verifying a fix, preparing a release, checking standalone packaging or validating browser and online behavior."
---

# Regression Testing

## Activation

Use when verifying a fix, preparing a release, checking standalone packaging or validating browser and online behavior. Start with `tests.js`, `tools/duel-test.cjs`, `build.cjs`, `server.cjs`, `src/duel.js` and `src/game.js`.

## Implementation principles

- Identify the smallest observable failure. Add a failing fixture first for code fixes, then verify the same assertion after the change. Keep randomized match scores separate from invariant assertions.
- Build before invoking the duel test because the server imports dist/sim.cjs. Restart any server used for manual checks after rebuilding.
- Record the tested revision, platform, command exits, observed behavior and omitted coverage. Keep screenshots and traces outside tracked source unless requested.

## Technical constraints

Use Node with the lockfile and existing esbuild commands. Only the offline distribution must run from file URLs. Test online behavior over HTTP or HTTPS with two distinct sessions. Keep session tokens and credentials out of logs.

## Anti-patterns

Avoid accepting a listening socket as gameplay proof, running a stale server bundle, weakening assertions, or calling an emulated viewport a physical mobile device.

## Tests

Run `npm test` and `npm run build` from the repository root. For changes affecting simulation, networking or duels, run `npm run test:online` after building. Use browser playtests and capture screenshots for visual changes.

- For a release run all three commands above. Check all map lines, cadence output, sprint recovery, separation and the duel completion message.
- Open dist/index.html offline. Start a round, move, fire, reload, pause and return to the menu. Test landscape touch and desktop. Check console errors and requests.
- Join a six-character room in two browser sessions. Attempt a third join, then test a brief disconnect, score and respawn. Verify leaving returns to offline play. Use game-playtest for screenshots.

## Acceptance criteria

- Each required command exits zero and the expected checks actually execute. The standalone file needs no remote assets. Both sessions agree on score and reconnect state.
- Report failures with exact reproduction steps. List skipped or blocked checks and keep them out of the pass count.
