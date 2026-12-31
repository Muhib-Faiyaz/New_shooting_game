# Changelog

## Unreleased

### Street and river scenery

- Added Bangla storefronts, stalls, timber carts and overhead cables to Old Dhaka Bazar. Bus Stand gained route boards, ticket windows, waiting shelters and marked crossings. River Ghat gained moored boats, fishing nets, a stepped bank, cargo and layered ripples.
- Kept the same collision boxes, spawns, objective rules and network simulation. The renderer combines panels into one atlas draw and culls small instanced details by distance and camera view.
- Added automatic spawn, navigation and objective checks plus an [offline playtest and matched benchmark](benchmarks/environment/README.md).

### Environment materials

- Added a shared surface library, selective physically based shading and scale-aware UVs for buildings, roads, vehicles, clothing, guns and the river. Preserved the local storefronts, team colours and simulation.
- Embedded procedural masks in the offline build. Graphics quality controls texture size and which matte surfaces use normal and roughness maps.
- Added an F8 surface memory estimate, mip and normal tests, live graphics switching checks and [matched screenshots and timing results](benchmarks/materials/README.md).

### Daylight and shadows

- Added distinct map skies, directional sunlight, local environment reflections, ground bounce and distance haze. A saved Lighting selector controls four shadow resolutions independently of Graphics.
- Kept static PCF caching, excluded the mobile bag, corrected opposite-bank shading and added soft character contacts, directional silhouettes and camera-relative weapon light.
- Added offline browser checks, lighting tests and [matched screenshots and measurements](benchmarks/lighting/README.md).

### Development profiler

- Added the separate F8 profile build, seeded simulation fixtures and eight browser workloads with JSON and Markdown export.
- Captured [three cloud runs per workload](benchmarks/baseline.md) with Chromium 156 and SwiftShader. The Performance preset at 480 × 270 CSS pixels rendered at 345 × 194. Normal play ranged from 8.71 to 9.94 FPS across maps. Effects averaged 5.40 FPS. Restart p95 was 360.30 ms.
- These measurements fall below both 30 and 60 FPS on this software renderer. Physical GPU and low-end device testing remain outstanding. No graphics tuning or gameplay rule changes were made.

### Developer preparation

- Added 20 contributor rules in [AGENTS.md](AGENTS.md), a module and timing overview with a staged [development roadmap](DEVELOPMENT_ROADMAP.md), and [asset credits](ASSET_ATTRIBUTION.md).
- Added ten project FPS skills, ten WebGL 2 adaptations of CloudAI-X skills and three OpenAI Game Studio skills. See [source revisions, adaptations and license notices](.agents/NOTICE.md).
- Left all runtime files, assets, dependencies, build logic and tests unchanged.

### Baseline at 3eaf113

Linux, Node 24.22.3, npm 11.19.1 and Three.js 0.176.0.

| Check | Observed result |
| --- | --- |
| npm test | Passed on maps 0, 1 and 2. Rifle fixture produced 82 shots in 10 simulated seconds at each of 30, 60 and 144 FPS. Sprint recovery and teammate separation passed. |
| npm run build | Passed. Both outputs matched their pre-task SHA-256 digests. HTML was 5,687,330 bytes and the Node simulation was 23,887 bytes. |
| npm run test:online | Passed local WebSocket join, capacity, reconnect, cover, movement, damage, scoring and respawn. |
| Offline browser smoke | Chromium 156.0.8078.79 with software WebGL at 800 × 450. The built HTML was loaded into offline pages. Menu, deployment and pause worked with desktop and emulated touch. Seven touch buttons appeared. No HTTP(S) requests or page/console errors were observed. Screenshots were inspected. |

Direct file URL navigation was blocked by browser administrator policy. The offline test used Playwright set_content with the built HTML. It did not verify file-origin behavior. This baseline does not measure physical-device performance, live internet latency or balance.
