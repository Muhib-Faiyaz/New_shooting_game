# Profiling Chadabaj Strike

Run `npm ci` once with Node 22+ and then `npm run start:profile`. Open the local game at the server port (8080 by default), deploy, and press **F8**. Press again to hide and stop recording. The panel ignores pointer input. Pause, resume or start a round to clear the rolling window. The profile build also works standalone for 5v5 in `scratch/profile/index.html`. Never deploy that file as the public build.

For seeded offline simulation use `?seed=42` on the profile page and reload between trials. Use a nonnegative 32-bit integer, including zero. The stream is local to one simulation. The same seed requires the same steps and inputs for a replay. Live input timing, procedural scenery details, audio and GPU scheduling can still vary. The switch cannot seed multiplayer or affect the server.

## Capture a report

Only the browser automation requires Python 3 and Playwright. In a development virtual environment install with `python3 -m pip install playwright` and `python3 -m playwright install chromium`. Alternatively supply an installed Chromium executable using `--chromium`. No browser package is shipped to players.

```sh
npm run benchmark -- --seed 42 --quality 0 --width 960 --height 540 --warmup 15 --frames 120 --runs 3 --out scratch/benchmark
```

The runner loads the profile HTML into an offline browser page. It produces `scratch/benchmark.json` with per-frame data and trial summaries and `scratch/benchmark.md` with pooled statistics. Change the output stem to keep multiple reports. Regenerate Markdown with `python3 tools/report.py scratch/benchmark.json`. Quality 0 is Performance, 1 Balanced and 2 High. Balanced can lower resolution during a run. Use a fixed quality for comparisons. Use `--headed` on a physical test machine, keep the tab visible and check the actual renderer string. A headless run may select software rendering.

From the profile home screen, the browser console also accepts `await window.strikeBenchmark({seed:42, quality:0, frames:120, runs:3, warmup:15})`. Use a fresh page for each call. It owns the canvases until reload. The automated runner handles file output and avoids manual input.

## Workloads

Every trial cycles through the same eight workloads. Each starts with a new simulation and RNG stream, map setup and initial deployment. The renderer is reused. All cases use character 0, the rifle, medium bots and 67° vertical FOV. Sessions are silent. The benchmark uses two 1/120 s simulation substeps per displayed frame, six in fast-forward. This holds simulation work constant as display speed varies. Live play instead uses elapsed time with capped substeps. Keep captures within a round. A premature round end or hidden document aborts the run.

| Scenario | Script |
| --- | --- |
| normal × 3 | Regular 5v5 on Old Dhaka Bazar, Bus Stand and River Ghat. Walk forward from warm-up through the first 60 measured frames, then idle. |
| crowd | Arrange nine actors in two rows in front of the bazaar spawn. Briefly gate action each frame and replenish health to keep the group present. |
| effects | Ten simultaneous alternating fire and tear gas zones in front of the player, using the existing sprite effects. |
| combat | Move both teams into the near field, place a rival five units ahead, hold fire and restore health at frame boundaries. |
| spectator | Start with the player down. Follow a surviving ally, including accelerated simulation and no hand pass. |
| restarts | Repeatedly run prepare, deploy and model load starting at measured frame zero and every max(1, floor(frames / 3)) frames thereafter. Setup work is timed separately. |

These are rendering and CPU workloads, not balance simulations. Pooled comparisons use identical counts of fixed simulation steps. The wall time varies. Do not extrapolate a short opening to a whole match.

## Reading the data

- The overlay refreshes at most five times per second and retains up to 240 completed intervals. Current FPS uses the last interval. Average FPS is 1000 divided by mean frame ms. Low 1% is 1000 divided by the mean of the slowest ceil(N / 100) intervals. Below 100 frames it uses a single worst interval. The graph clips at 66.7 ms. The report retains uncapped intervals.
- Use the 16.67 ms line for the 60 FPS target and 33.33 ms for the 30 FPS fallback. Inspect p95, tail FPS and budget compliance alongside means. Match browser, device, thermal state, viewport, actual drawing buffer, DPR, antialiasing and quality before comparing builds. Allow for run variance.
- CPU times are elapsed performance.now spans on the browser thread. Simulation includes local update work and nested AI decisions, movement and routing. Submission spans graphics.draw including JS, driver waits and rendering both passes. HUD cost is outside submission but contributes to frame intervals. Times can round to zero. Online simulation and AI run elsewhere or are absent, so the panel shows n/a for these CPU spans in duels.
- GPU ms uses asynchronous EXT_disjoint_timer_query_webgl2 elapsed queries around the WebGL submission only. Pending, unsupported, disjoint and missing samples are excluded, never replaced by CPU estimates. The queue is bounded to eight. Each result attaches to the originating frame. GPU and CPU costs can overlap.
- Three.js renderer.info counters accumulate world and hand submissions, including any shadow refresh. Textures and geometries count uploaded objects, not VRAM bytes. Resolution is the actual drawing buffer. The ratio is the renderer pixel ratio. JS heap used, allocated and limit bytes come from the optional, approximate Chromium performance.memory API. deviceMemoryGiB is a rounded browser hint. Missing data stays null.
- NPCs are living non-player actors, including allies outside the camera. Routes count calls to the navigation function, including direct paths, per displayed frame. Setup includes simulation initialization, map construction and model loading. Deferred GPU upload can still occur during warm-up.

## Cloud reference

Reproduce the included [baseline](baseline.md) on equivalent hardware with the command below. Use a different output stem when comparing releases.

```sh
npm run benchmark -- --chromium /usr/bin/chromium --software --frames 35 --warmup 5 --width 480 --height 270 --runs 3 --quality 0 --seed 42 --out scratch/reference
```

For verification build both variants, run `npm run test:profile` and run `python3 tools/overlay-test.py --chromium /usr/bin/chromium`. The latter writes before and after PNGs under scratch. The tests also require the regular simulation, production build and duel checks listed in AGENTS.md.

### Material memory

The F8 line `Surface maps` and profile field `mapBytes` estimate GPU texture storage for the current surface library. The calculation sums RGBA8 levels down to 1 × 1 and counts shared references once. It excludes the sky, shadow buffers, decals, HUD, geometry, driver overhead and CPU image storage. See the [material comparison](materials/README.md) for details.
