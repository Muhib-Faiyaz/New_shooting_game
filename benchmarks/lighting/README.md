# Chadabaj Strike lighting comparison

High added 32–35% to median frame intervals on this software renderer. Draw calls held steady across all three maps. High added two tracked textures and ten geometries per map. Resource counts remained stable across three visits per map. The browser reported roughly 6.4 MB more used JavaScript heap on High. These coarse, rounded heap readings include unrelated allocations and garbage collection. No VRAM measurements were available.

## Matched images

All six images use the same rifle, characters, camera at (0, 1.58, 21) facing −Z, 67° vertical field of view, 960 × 540 viewport, High graphics and 1× pixel ratio. The HUD is hidden. A nearby ally and enemy make team readability easier to compare. The original and High each use 2048 × 2048 PCF shadows.

| Map | Original | High lighting |
| --- | --- | --- |
| Old Dhaka Bazar | [Before](0-before.png) | [After](0-after.png) |
| Bus Stand | [Before](1-before.png) | [After](1-after.png) |
| River Ghat | [Before](2-before.png) | [After](2-after.png) |

## Rendering cost

The table gives the median of three trial summaries for each map and setting. Each trial draws four warmup frames and ten measured frames with the same view, stepping animation at 1/60 s. With ten frames the trial p95 is the slowest interval. The fixture excludes simulation updates, HUD, scene construction and first-time shader compilation. Results reflect rendering a fixed view, not a full match. GPU queries time SwiftShader work through the WebGL disjoint timer extension. They do not measure a physical GPU.

| Map | Lighting | Frame ms | p95 ms | GPU query ms | Calls | Triangles | Textures | Geometries | JS heap MB |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Old Dhaka Bazar | Original | 111.0 | 215.7 | 117.9 | 47 | 113470 | 13 | 47 | 50.4 |
| Old Dhaka Bazar | High | 147.0 | 192.0 | 141.8 | 47 | 113400 | 15 | 57 | 56.8 |
| Old Dhaka Bazar | Low | 137.3 | 203.2 | 140.5 | 47 | 113400 | 14 | 47 | 56.8 |
| Bus Stand | Original | 98.6 | 140.6 | 95.3 | 58 | 110280 | 24 | 58 | 50.4 |
| Bus Stand | High | 130.8 | 168.7 | 129.5 | 58 | 110210 | 26 | 68 | 56.8 |
| Bus Stand | Low | 98.7 | 149.5 | 103.9 | 58 | 110210 | 25 | 58 | 56.8 |
| River Ghat | Original | 105.3 | 211.8 | 103.5 | 48 | 105240 | 12 | 47 | 50.4 |
| River Ghat | High | 142.0 | 179.0 | 144.8 | 48 | 105170 | 14 | 57 | 56.8 |
| River Ghat | Low | 110.0 | 207.9 | 120.5 | 48 | 105170 | 13 | 47 | 56.8 |

## Environment and reproduction

- Linux container with Intel Xeon Platinum 8573C, four CPU cores of quota and 32 GiB RAM limit. Chromium 156.0.8078.79 ran headless via ANGLE Vulkan SwiftShader in offline mode.
- Timing used Performance graphics, a 640 × 360 viewport, 0.72 pixel ratio, 460 × 259 drawing buffer and no antialiasing. Screenshots used higher settings for inspection. Each version ran separately with no simultaneous build. The original was saved with the same development fixture before lighting changes. [Per-trial JSON](runs.json) contains all three timing sets.
- These short tests do not establish 30 or 60 FPS on physical devices. Recheck real desktop and mobile GPUs, especially before using Ultra. The character projections are soft approximations on flat ground. Thin scenery outside obstacle bounds can cast a different shadow on the ground than on a gun.
- Install the browser tooling described in [the profiling guide](../README.md). From the repository root, run the commands below. To compare future builds, save the prior profile HTML and pass its path with `--html`. Use `--timing-only` to skip screenshots. The fixture seeds the simulation with 42 and visual construction with 19, leaving production randomness alone.

```sh
npm run build:profile
python3 tools/light-qa.py scratch/daylight-high --level 2
python3 tools/light-qa.py scratch/daylight-low --level 0 --timing-only
npm run build
python3 tools/light-smoke.py
```

The production smoke test deploys offline HTML in Chromium via Playwright page content, checks for external requests and WebGL errors, pauses and switches presets. Desktop exercised High → Low → Medium → Ultra → High. Emulated touch exercised High → Low. Physical devices and browser-specific file URL policies remain unverified.
