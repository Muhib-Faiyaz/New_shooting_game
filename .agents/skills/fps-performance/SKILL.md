---
name: fps-performance
description: "Use for Chadabaj Strike when profiling simulation cost, GPU time, input latency, memory, draw calls or standalone load time."
---

# Performance

## Activation

Use when profiling simulation cost, GPU time, input latency, memory, draw calls or standalone load time. Start with `src/game.js` tick, `src/sim.js` step, `src/levels.js` navigation, `src/render.js` batch/make/load/draw and `src/models.js` section.

## Implementation principles

- State the suspected bottleneck and choose one metric before editing. Capture a baseline and repeat the same route with one variable changed.
- Use wall-clock timestamps for frame intervals and CPU spans around simulation, scene setup and draw submission. GPU submission time is not GPU execution time.
- Accumulate renderer.info across world and hand passes. Record effective canvas resolution each run. Track textures and geometries over repeated map loads.

## Technical constraints

Quality 1 can scale down to 0.8 after accumulated slow frames. Antialiasing is chosen when creating the context. Offline dt is capped and can be accelerated in spectator mode. The server has a separate 60 Hz tick target. Use raw times for profiling.

## Anti-patterns

Avoid reporting simulated cadence as browser FPS, pooling startup with steady state, comparing different resolutions without disclosure, or extrapolating software WebGL to mobile GPUs.

## Tests

Run `npm test` and `npm run build` from the repository root. For changes affecting simulation, networking or duels, run `npm run test:online` after building. Use browser playtests and capture screenshots for visual changes.

- Use identical hardware, browser, viewport, DPR, quality, map and weapon. Warm up, then collect at least three equal-duration runs. Record sample counts, median and p95 frame intervals and draw calls.
- Cycle through all maps twice, deploy and leave. Look for growing resource counts. For server changes, report room count, tick cost and dropped or delayed frames separately.

## Acceptance criteria

- Before and after measurements include environment, workload and variance. Any gain exceeds the observed run-to-run variation or is reported as inconclusive.
- Check matching screenshots and controls. Explain any resolution or feature tradeoff and remove temporary probes.
