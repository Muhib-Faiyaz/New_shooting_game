# Surface materials comparison

High graphics increases shading cost on every map. The new renderer shares vehicle finishes within one batch and preserves weapon joint batches. It adds two visible draw calls on Old Dhaka Bazar and Bus Stand and three on River Ghat. Use Performance or Balanced to limit surface texture storage. This test does not establish hardware frame rates.

## Fixed camera

Each 960 × 540 image uses High graphics, High lighting, a 67° vertical field of view, a rifle, an ally and a rival. The camera looks along −Z from (0, 1.58, 21). The HUD is hidden. The newly captured originals were byte-identical to the previous lighting comparison’s final images, which are linked below.

| Map | Original | New surfaces |
| --- | --- | --- |
| Old Dhaka Bazar | [Before](../lighting/0-after.png) | [After](0-after.png) |
| Bus Stand | [Before](../lighting/1-after.png) | [After](1-after.png) |
| River Ghat | [Before](../lighting/2-after.png) | [After](2-after.png) |

## Frame measurements

The frame column shows the median of three trial medians with the range in parentheses. Each trial has four warmup frames and ten sampled frames. The trial p95 is the slowest of those ten frames. Other columns give the median of the three trial summaries. Draws include world and weapon submissions. Texture counts include other rendered resources outside the surface library.

| Map | Version | Frame ms (range) | p95 ms | GPU query ms | Draws | Textures | Triangles |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Old Dhaka Bazar | Original | 339.8 (327.8–341.0) | 571.7 | 360.9 | 47 | 15 | 113400 |
| Old Dhaka Bazar | Updated | 499.2 (466.6–530.4) | 636.0 | 505.9 | 49 | 31 | 115128 |
| Bus Stand | Original | 294.8 (285.0–363.7) | 447.2 | 297.8 | 58 | 26 | 110210 |
| Bus Stand | Updated | 434.2 (426.2–453.4) | 605.2 | 441.8 | 60 | 42 | 113234 |
| River Ghat | Original | 327.1 (318.3–341.5) | 416.1 | 329.9 | 48 | 14 | 105170 |
| River Ghat | Updated | 558.5 (531.0–594.9) | 1125.5 | 582.0 | 51 | 33 | 106334 |

## Estimated surface texture memory

| Graphics | Base / detail px | Bazar | Bus Stand | River Ghat |
| --- | --- | ---: | ---: | ---: |
| original | 624 / — | 13.86 MiB | 13.86 MiB | 15.84 MiB |
| Performance | 256 / 128 | 2.75 MiB | 2.75 MiB | 3.33 MiB |
| Balanced | 448 / 224 | 9.95 MiB | 9.95 MiB | 11.74 MiB |
| High | 624 / 312 | 23.27 MiB | 23.27 MiB | 26.73 MiB |

These are RGBA8 storage estimates. Each unique texture contributes four bytes per pixel across the full mip chain, halving each dimension with integer rounding down to 1 × 1. Packed ambient occlusion, roughness and metalness share one allocation. The first two maps use eight base maps and 1, 7 or 15 detail maps depending on the preset. River Ghat adds one base and three detail maps. The original used seven or eight full-size tiles, including the weapon grain. The F8 profiler reports the current library estimate and its High readings matched these calculations for all trials. These figures exclude decals, flags, the sky and reflection targets, shadow buffers, geometry, browser heap and driver overhead. Total GPU memory was unavailable.

## Reproduction

The Linux cloud container used Chromium 156.0.8078.79, ANGLE Vulkan SwiftShader, a Xeon Platinum 8573C with a four-core quota and 32 GiB memory limit. The timings used a 480 × 270 drawing buffer, 1× pixel ratio, antialiasing enabled, High graphics and High lighting on both versions. Software GPU timer queries measure work in SwiftShader. The fixture advances animation by 1/60 s per draw and excludes simulation updates, scene construction and HUD. It uses simulation seed 42 and scenery seed 19. Loading and shader compilation are outside the timed sample. Physical GPUs and mobile hardware remain unmeasured.

The original build came from `ef82fa3`. Save its profile HTML before switching to the newer source. Install the [browser tooling](../README.md), then use the current runner for both captures. [Raw results](runs.json) include all 18 trial summaries and the memory estimates.

```sh
npm run build:profile
python3 tools/light-qa.py scratch/material-before --graphics 2 --html /path/to/original-profile.html
python3 tools/light-qa.py scratch/material-final --graphics 2
npm run build
python3 tools/light-smoke.py
```
