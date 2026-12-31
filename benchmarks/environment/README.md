# Street and river scenery

## Screenshot guide

Both versions use a 960 × 540 viewport, High graphics, High lighting, 67° vertical FOV and the same rifle, ally and opponent. The camera looks down −Z from (0, 1.58, 21). The original images are the final captures from [16b70dc](https://github.com/Muhib-Faiyaz/New_shooting_game/commit/16b70dc28d60e483f7402fa4cfa1e2dc8b29bdf4). The detail views use separate camera positions. Gameplay images show normal offline matches with the HUD, so actor placement and timing can vary.

| Map | Before | After | Close-up | Live 5v5 |
| --- | --- | --- | --- | --- |
| Old Dhaka Bazar | [Original](../materials/0-after.png) | [Updated](0-after.png) | [Fruit stand](detail-0.png) | [Desktop](play-0.png) · [Emulated touch](touch.png) |
| Bus Stand | [Original](../materials/1-after.png) | [Updated](1-after.png) | [Route board](detail-1.png) | [Desktop](play-1.png) |
| River Ghat | [Original](../materials/2-after.png) | [Updated](2-after.png) | [Moorings](detail-2.png) | [Desktop](play-2.png) |

## Fixed-camera rendering cost

The Bengali panels share one texture and one draw per scene. Combining the old individual bus signs and ticket boards brought Bus Stand from 60 to 51 draws. Old Dhaka Bazar added three draws and River Ghat added four. Submitted triangles rose most at River Ghat. The fixed scene includes the riverbank and boat geometry in static batches, even when the camera faces down the dock.

Headless Chromium 156.0.8078.79 ran on Linux with an Intel Xeon Platinum 8573C, a four-CPU quota and a 32 GiB memory limit. WebGL 2 used ANGLE and Vulkan SwiftShader. Timing used Performance graphics, High lighting, a 640 × 360 CSS viewport, 0.72 pixel ratio and a 460 × 259 drawing buffer. These are software renderer results. None meets a 33.3 ms frame budget here. Physical GPU and mobile performance remain unverified.

The harness loads each map three times per version. The original sequence cycled through all three maps. After correcting the bus windshield and route board, I repeated Bus Stand alone on both versions. The table uses that matched rerun. The JSON also preserves the earlier Bus Stand trials. It discards four warmup frames and samples ten animation-frame intervals per trial. Each row gives the median of the three trial summaries, with the range of trial medians in parentheses. Each trial’s p95 is its slowest frame. Draws and triangles cover the world and weapon passes. The camera stays fixed with simulation seed 42 and visual seed 19. The harness advances visual time only and excludes HUD, simulation stepping and map startup. [Raw trials and settings](runs.json) include timer queries from SwiftShader.

| Map | Build | Frame ms (range) | p95 ms | Draws | Triangles | Textures | Geometries |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Old Dhaka Bazar | Before | 163.4 (159.6–181.3) | 340.5 | 49 | 115,128 | 17 | 59 |
| Old Dhaka Bazar | After | 165.5 (159.4–172.6) | 229.1 | 52 | 139,818 | 18 | 62 |
| Bus Stand | Before | 158.3 (154.5–164.8) | 233.9 | 60 | 113,234 | 28 | 70 |
| Bus Stand | After | 180.9 (180.2–208.2) | 238.8 | 51 | 128,662 | 18 | 61 |
| River Ghat | Before | 240.2 (236.3–242.0) | 320.3 | 51 | 106,334 | 19 | 60 |
| River Ghat | After | 227.6 (219.4–234.6) | 320.6 | 55 | 175,250 | 20 | 64 |

Old Dhaka Bazar’s trial range overlaps its baseline. Bus Stand took 22.6 ms longer per frame in the isolated rerun despite fewer draw calls. The earlier three-map run measured 163.0 ms before and 145.9 ms after on Bus Stand, before fixing the board. River Ghat measured lower in the fixed view despite submitting more triangles. These short, variable software trials cannot establish a durable speedup or isolate the cost of an individual change.

## Additional artwork memory

The panel atlas uses one sRGB canvas texture per loaded map. Estimates sum four bytes per texel for each mip level down to 1 × 1. These are gross sizes. They exclude driver padding, CPU copies, old sign textures removed at Bus Stand and other scene resources. The profiler’s `mapBytes` field measures the separate surface library. Texture counts above include the panel atlas.

| Map | Atlas size | Estimated texture MiB |
| --- | ---: | ---: |
| Old Dhaka Bazar | 2048 × 768 | 8.00 |
| Bus Stand | 2048 × 1024 | 10.67 |
| River Ghat | 2048 × 640 | 6.67 |

## Gameplay and reproduction

The Node suite checked both side assignments, player clearance and separation, bot routes from every spawn to both sites and the bag, four site approaches and connectivity of 6,706, 6,776 and 6,584 open half-metre grid samples. Collision data in `src/levels.js` is unchanged. This sampled check complements visual inspection of props and cover.

The production test loads the self-contained HTML in offline Chromium at 800 × 450. It selects each map, deploys in 5v5, holds movement and fire, captures the HUD and exercises pause and resume. It repeats deployment with emulated touch on Old Dhaka Bazar and taps fire. The test checks the Bengali font, WebGL errors, script and console errors and unexpected HTTP requests. The detail pass uses the separate profile build. These are short smoke tests. They do not measure a full match or every possible sightline.

Use Node dependencies from `npm ci`, Python Playwright and a system Chromium executable. Run the same timing command on the baseline revision in a separate checkout to reproduce the originals. For the separate Bus Stand rerun, use the current timing script with `--map 1 --html /path/to/baseline/profile/index.html` to load the older profile. Use an idle machine for each timing pass.

```sh
npm test
npm run build
npm run test:online
npm run build:profile
npm run test:profile
python tools/light-qa.py scratch/env-final
python tools/light-qa.py scratch/env-bus --map 1
python tools/environment-smoke.py --out scratch/street-final
```
