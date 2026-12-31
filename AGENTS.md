# Chadabaj Strike contributor instructions

Apply these rules throughout the repository. Start with `git status --short`, then read [the architecture and roadmap](DEVELOPMENT_ROADMAP.md) and the relevant source and tests. The roadmap describes possible future work. Implement only the requested scope.

## Project rules

1. Keep the Bangladeshi setting, Bangla text and audio, local signage, team identity and taka currency recognizable.
2. Preserve Old Dhaka Bazar, Bus Stand and River Ghat, all five character abilities, the round shop and rewards, A/B bag and CNG rules, controls and both modes. Check [README.md](README.md) and `src/data.js` for the current contracts.
3. Preserve standalone offline play. A copied `dist/index.html` must boot and play 5v5 from a file URL with no server, CDN or remote assets.
4. Keep WebGL 2 and the installed Three.js r176 API compatible. Check version-specific examples locally. Retain the world, first-person overlay and Canvas HUD separation.
5. Keep online duels interoperable. Check both sides of the `/duel` protocol, server ownership of results, input filtering, room capacity and reconnect behavior.
6. Preserve keyboard, mouse, pointer-lock fallback, landscape touch and UI focus transitions. Check lost capture and leaving a match.
7. Prefer the existing JS modules, esbuild, Node and ws. Avoid unnecessary packages, stack migrations and rewrites.
8. Keep `src/sim.js`, `src/levels.js` and `src/data.js` independent of DOM, Three.js, audio devices and wall-clock frame callbacks. Supply effects via injected callbacks. Keep simulation runnable in Node.
9. Use original, appropriately licensed or user-provided assets only. Update [ASSET_ATTRIBUTION.md](ASSET_ATTRIBUTION.md) for every added or changed asset. Preserve required license text in distributions.
10. Never replace a working asset with a placeholder. Keep working embedded assets available if an optional pipeline is unavailable.
11. After each implementation run `npm test` and `npm run build` in this directory. Use `npm ci` for a clean install when dependencies are missing. Edit source, never generated output.
12. After the build run `npm run test:online` for networking, shared simulation or online gameplay changes. The server reads generated files on startup. Restart it before manual retests.
13. For visual changes playtest in a browser and inspect before/after screenshots of the affected states on desktop and touch layouts. Check console errors, HUD clarity and interaction, including offline boot.
14. Report actual measurements, failures and unverified outcomes separately. Give reproduction steps and environment details. Fix regressions in scope and rerun affected checks.
15. Claim performance gains only with comparable before/after measurements. Simulation cadence is independent of browser rendering speed.
16. Introduce no paid APIs, external AI inference or mandatory Internet connection. Keep the existing optional voice tool outside normal builds and tests. Keep credentials out of source, logs and client bundles.
17. Maintain [CHANGELOG.md](CHANGELOG.md) and the architecture in [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md) as behavior, ownership and constraints evolve.
18. Complete requested features with implementation and validation. A plan alone is insufficient. If blocked, finish independent parts and identify the specific remaining prerequisite.
19. Keep changes focused and independently reversible. Separate unrelated cleanup, dependency updates and generated artifacts.
20. Preserve unrelated user changes, including untracked files. Review the final diff and status. Never reset the checkout or discard work to make a test pass.

## Delivery from this cloud environment

For this repository, the user wants completed work pushed to GitHub by default. Unless the user asks otherwise, run the relevant checks, commit only the requested changes and push to `origin/main` with `git push origin HEAD:main`. Verify the remote commit and include its link in the final response. Preserve unrelated changes and never force-push. If the push is blocked, report the blocker and the local commit.

## Local skill selection

Read the matching `.agents/skills/<name>/SKILL.md` before working in that area. Combine relevant skills for changes crossing boundaries. Follow the project rules above when an upstream example assumes a different stack.

| Work | Skills |
| --- | --- |
| Controls, aim and feedback | fps-movement, fps-weapon-feel |
| Sight, hearing cues and bot choices | fps-perception, fps-decision-ai |
| Team spacing, objectives and routing | fps-squad-ai, fps-navigation |
| Web Audio and balance | fps-spatial-audio, fps-game-balance |
| Benchmarks and release checks | fps-performance, fps-regression-testing, game-playtest |
| Browser architecture and HUD | web-game-foundations, game-ui-frontend |
| Scene, batching and rigs | threejs-fundamentals, threejs-geometry, threejs-animation |
| Surface assets and lighting | threejs-loaders, threejs-textures, threejs-materials, threejs-lighting |
| GPU work | threejs-shaders, threejs-postprocessing, threejs-performance |

See [.agents/NOTICE.md](.agents/NOTICE.md) for upstream revisions, adaptation scope and licenses. Review changed instructions, referenced scripts and version assumptions before any skill update.
