# Chadabaj Strike development roadmap

Baseline [3eaf113](https://github.com/Muhib-Faiyaz/New_shooting_game/commit/3eaf11382fc5c1b71d9b164252c1e0a33c61165c) ships a standalone 5v5 game and a private 1v1 WebSocket mode. The architecture below describes existing behavior. The ordered backlog is advisory and makes no changes to the game.

## Current architecture

### Build and startup

```text
src/index.html + style.css + fonts + JPEG + MP3 + license notices
                            |
src/main.js + imports -> build.cjs (esbuild) -> dist/index.html -> browser
src/sim.js  + imports -> build.cjs (esbuild) -> dist/sim.cjs   -> server.cjs
                                                    browser <-> /duel
```

Use a recent Node version (baseline Node 24) and `npm ci`. Run `npm test`, `npm run build`, then `npm run test:online`. Serve a built checkout with `npm start` on PORT or 8080. The server preloads the HTML and gzip variant and imports the simulation once. Restart after rebuilding. Offline distribution needs only the HTML. The optional voice pack is selected during the build. Normal tests and builds require no voice credentials.

### Ownership and data flow

| Area | Current implementation | Contract to preserve |
| --- | --- | --- |
| Shell | `src/index.html`, `src/style.css`, `src/main.js` | Home, shop, ability selection, settings, results and lobby are DOM surfaces. Persist preferences where storage is available. Unlock Web Audio on interaction. |
| Input and frame loop | `src/game.js` | Translate keyboard, pointer and touch into look, held keys and discrete actions. Coordinate pointer lock, pause, spectator view, resize and cleanup. Keep one loop. |
| Rules | `src/sim.js`, `src/data.js` | A simulation instance owns mutable round state. start initializes match and map, prepare resets the round, deploy creates players and charges the purchase, step advances time. Effects are injected callbacks. |
| Maps | `src/levels.js` | Map indices 0, 1 and 2 mean Old Dhaka Bazar, Bus Stand and River Ghat. Rectangular footprints with heights drive collision, cover, routing, radar and scenic placement. Y is height. A and B sit at x = −14 and +14, z = 0. |
| Lighting | `src/lighting.js`, `src/main.js` | Per-map sun, sky, exposure, fog and shared world/weapon lighting. The saved Lighting preset is independent of resolution. |
| Surface library | `src/materials.js`, `tools/surface-detail.cjs` | Build deterministic masks, reuse the two local atlases and own per-map texture and material caches. Keep the profile-only byte estimate out of the public build. |
| Scenery | `src/streets.js`, `src/street-atlas.js` | Dress the existing footprints and map perimeter. Keep street props visual only and build the sign atlas after loading the embedded Bengali font. |
| Visuals | `src/render.js`, `src/models.js`, `src/mesh.js` | Decode two atlases, batch street geometry, build articulated actors and equipment, then render the world and clear depth before the weapon pass. Blender triangle arrays get normals and projected UVs. |
| HUD | `src/hud.js` | Canvas 2D reads the state and camera projection for marker visibility, radar, feedback and prompts. The renderer never decides hits. |
| Audio | `src/main.js`, `src/sim.js`, `src/game.js` | Action clips share a decoded buffer. Bangla speech and market ambience use separate audio elements. Bot sound gain and pan depend on listener position. Duel clients infer shots from ammo transitions. |
| Network | `src/duel.js`, `src/game.js`, `server.cjs` | Socket lifecycle and retry belong to duel.js. game.js retains local aim and smooths positions. The server processes input, simulates play, settles damage and publishes scores. |
| Tools | `tools/case.py`, `tools/voices.mjs` | Optional offline authoring and build-time voice preparation, separate from gameplay. See [asset attribution](ASSET_ATTRIBUTION.md). |

### Two timing models

**Offline.** The browser caps elapsed time at 140 ms and subdivides simulation work into steps of at most 1/90 s. Fast-forward multiplies the interval by three before subdivision. A human and nine bots play to seven wins with the side switch after round six. The 90-second round permits a five-second uninterrupted collection. Collection starts a 35-second getaway timer. Returning the bag takes six seconds. Online-only connection failures must leave this mode usable.

**Duel.** Two clients share a six-character room. The first sets the map. The server advances two simulation instances at 60 Hz and copies the opponent into each perspective. It resolves health after both steps. It sends snapshots every third tick, targeting 20 Hz. The browser attempts sends at least 25 ms apart. Stale movement input clears after 350 ms. The room waits for both ready players, retains a disconnected slot for 12 seconds and expires an unstarted lobby after three minutes. A rifle duel ends at five wins. Timeouts use remaining health, with ties scored as draws.

## Major limitations and risks

- **Reproducibility.** Bot choices and weapon spread consume random values. Match scores from `tests.js` demonstrate completion but cannot establish side balance. The cadence fixture uses a large magazine. It does not measure browser FPS or sustained fire with reloads.
- **Bot knowledge and crowding.** Initial acquisition uses proximity and line of sight, without a facing cone. Decision, movement, perception and squad behavior share bot(). Agents independently select responders. Local separation cannot guarantee a free entrance when several agents choose the same corner.
- **Navigation and cover.** Static corner nodes use all-pairs costs. Building costs scales cubically with node count. Failed searches can return the destination even when blocked. Collision and visibility use simplified shapes, while rendered props have finer detail.
- **Presentation and cost.** The weapon and world use different cameras. Eye height, zoom, recoil and crouch must agree with shot calculations. Multiple render calls complicate statistics. Static shadows, merged geometry and quality-dependent resolution trade detail and culling granularity for cost. No current physical-device performance measurements are recorded here.
- **Packaging and sound.** Embedding all assets avoids runtime requests but concentrates transfer, parsing and decode cost at startup. Buffer offsets depend on the action sheet. Snapshot-based sound cues can miss an intervening shot or reload.
- **Network fairness and recovery.** In-memory rooms are process-local. Restarting loses matches. There is no rewind for latency. Rival state is copied sequentially, so simultaneous-movement fairness needs a mirrored test. Input and snapshot paths need tests under variable delay and abrupt disconnects.
- **Coverage.** The Node suites omit real pointer lock, browser audio mixing, screenshot comparisons, device thermals and production network conditions. A two-socket test does not exercise browser reconnect UI.

## Recommended implementation order

Each row is a separate, reversible unit. Keep current game rules and artwork until an explicit feature request changes them. Use the checks in [AGENTS.md](AGENTS.md) at each step.

| Order | Work and dependencies | Evidence to collect before moving on |
| --- | --- | --- |
| 1 | Add reproducible test fixtures around existing random decisions. Capture desktop and touch reference views and timings before tuning anything. | Repeat the same input trace on every map. Record seed, environment, distribution size and simulation outcomes. |
| 2 | Protect shared movement and shot contracts. Compare camera, crouch and ray origins, diagonals, sprint recovery, reload and touch input at multiple step rates. | Same visible cover and hit outcomes in equivalent fixtures. Confirm server-side rifle cadence and both input paths. |
| 3 | Add a navigation harness for every spawn, both sites and loose bags. Validate fallback behavior before changing routes. | Record blocked segments, time to reach interaction range, graph construction time and unreachable cases. |
| 4 | Isolate perception evidence and expiration, then test individual priorities and reaction timing using step 1 fixtures. | Logs distinguish direct sight, alerts, memory and loss of contact. Check standing, crouching and gas boundaries. |
| 5 | Test coordinated recovery, approach selection and handoff after steps 3–4. Evaluate both sides and human carriers. | Measure overlap duration and responder changes alongside successful objective completions. Avoid solving congestion by disabling interactions. |
| 6 | Exercise duel timing and reconnection under controlled delays. Compare mirrored simultaneous shots and stale inputs before considering protocol changes. | Both clients agree on score, health and respawn. Validate the current protocol and same-tab reconnect window. |
| 7 | Verify sound events and presentation across local, spectator and duel transitions. Profile both draw passes before selecting any visual or asset optimization. | Paired screenshots, sampled audio event counts and matched frame-time distributions. Confirm no increase in retained resources after repeated map changes. |
| 8 | Evaluate balance and packaging with the earlier fixtures. Review asset provenance and distribution notices. | Report trials by side, map and difficulty. Run both test suites, then check a copied offline HTML file and two served browsers on representative devices. |

## Maintenance

Update the ownership table and timing notes as code changes. Record completed work and measured evidence in [CHANGELOG.md](CHANGELOG.md). Keep captures and logs separate from the shipped HTML. Track limitations explicitly when a target device or browser is unavailable.

## Development measurement boundary

The first stage now has a [browser benchmark harness](benchmarks/README.md) and [cloud software-rendering baseline](benchmarks/baseline.md). Physical hardware and longer matches remain open. Use the seeded simulation callback for controlled fixtures. Ordinary matches still use Math.random.

- `build.cjs` drops PROFILE labels in both normal targets. Only the profile browser target in scratch retains the installation call and the probes in game, render and sim. The explicit server --profile flag selects that client while keeping the same authoritative Node bundle.
- `src/dev/profile.js` owns frame timing and F8. `src/dev/metrics.mjs` owns statistics, the seeded stream and asynchronous GPU query lifecycle. The probe reference on cfg is non-enumerable to keep browser preferences serializable.
- `src/dev/scenarios.js` drives the ordinary simulation, renderer and HUD at controlled steps. `tools/benchmark.py` launches an isolated browser. `tools/report.py` summarizes the raw JSON independently.
- Before prioritizing graphics changes, repeat on representative physical GPUs. Compare effects against the same bazaar opening and isolate repeated model creation from steady-state draw submission. Record uncertainty and check identical settings.

## Daylight rendering

The scene uses linear light, ACES and sRGB output. Map creation fixes a 68 m orthographic solar projection at world origin. A map or preset change requests one PCF refresh. The moving bag and characters receive shadows but never enter the cached depth pass. Ground vertices approximate near contact and wider occlusion from tall structures. Each visible character has one procedural ground plane with a diffuse foot contact and, above Low, a tapered silhouette scaled by sun elevation and stance. The body receives the static shadow map directly.

A hemisphere and a weak return light approximate diffuse illumination. On Medium and above, Three.js filters the local half-float sky once for the background, weapon and metal surfaces. Low and devices without a float colour attachment use a smaller byte panorama and skip environment filtering. No global illumination pass runs. The separate first-person camera rotates the lighting and reflection lookup with the world view. Weapon sunlight and projected character shadows estimate cover from obstacle bounds. Thin details such as awnings may disagree with the depth map, and projected silhouettes do not deform over vertical surfaces or match individual limbs. Keep this approximation out of simulation and visibility rules.

See [browser comparisons and methodology](benchmarks/lighting/README.md). Retest on physical GPUs before selecting device-specific presets.

## Surface pipeline

The standalone builder embeds the original two atlases plus periodic dirt, grain and wave masks generated in Node. At scene construction, the library samples inset atlas tiles in sRGB and creates linear tangent normals and packed occlusion, roughness and metallic maps. The detail maps use half the base width and height. Normal and roughness patterns are approximations derived from local image values and procedural fields. They are not scanned physical measurements. The Three.js r176 shader hook reuses the roughness sample for the other packed channels.

Mesh construction tags temporary parts. A single traversal collects them by shared material. For repeatable surfaces, UVs use metres after applying object scale. Storefront art retains hand-placed UVs. Ground vertex colours add contact, mottling and traffic marks. Mixed fittings and weapon joints supply a two-component roughness and metalness attribute, so a joint can show metal and polymer without splitting into more draws. Opaque glass reflects the procedural sky. Water combines two rotated samples of a scrolling normal map using game time. Neither surface incurs a scene capture pass.

Each graphics instance owns a library. It reuses textures and materials across round reloads. Level changes dispose the previous library. Graphics tier changes replace material references on world and hand meshes before releasing the old resources. The profile build estimates mip storage for the library when the renderer resizes. Check [material measurements](benchmarks/materials/README.md) when tuning quality or upgrading shader chunks.

### Street scenery and cover

The renderer passes construction helpers and the existing obstacle records to `streets()`. Shopfronts and vehicle trim use local coordinates. The wooden carts on Old Dhaka Bazar use the wall footprints and low cover height. River steps, boats and distant banks lie beyond the playable edge. The inner face and height of the dock wall stay fixed. Keep substantial objects within a matching obstacle or outside the level. Keep unblocked lanes free of cover silhouettes.

`street-atlas.js` paints only the requested panels into four columns, deduplicates repeated designs and merges the mounted planes in world space. The canvas uses sRGB and mipmaps. Fixed solids join the existing per-material batches. Nearby trim uses at most two instance batches. Ten-metre cells carry padded bounds for frustum and distance tests, with cutoffs of 10, 16 and 22 metres from the bounds on Performance, Balanced and High. Instance data updates when the visible set changes. Trim receives light and shadows but does not enter the static shadow pass. Main silhouettes remain present at every tier. A scene change disposes instance buffers and the panel map.

`tools/map-test.js` runs in the Node suite. It checks spawn positions on both sides, verifies each navigation segment to A, B and the bag, tests four approaches per site and floods half-metre walkable samples independently of the route planner. These tests cover simulation geometry. Check rendered cover and sightlines separately in the [browser workflow](benchmarks/environment/README.md).
