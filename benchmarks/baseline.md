# Chadabaj Strike performance baseline

Chromium 156.0.8078.79 • Linux-6.18.64-x86_64-with-glibc2.41 • headless True

CPU INTEL(R) XEON(R) PLATINUM 8573C • 5 browser threads reported • Linux cpu.max 400000 100000 • memory.max 34359738368 bytes

Renderer ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver) • WebGL 2 • timer extension True

Viewport 480 × 270 CSS px • DPR 1 • Performance • antialias False • vertical FOV 67°

Seed 42 • 3 runs per case • 5 warm-up frames and 35 measured frames per run. Audio disabled.

## Frame delivery

Intervals are measured between browser callbacks. FPS is frames divided by elapsed time. Low 1% uses the reciprocal of the mean of the slowest 1% of intervals, rounded up. Short samples make this a tail indicator. Timings are in ms.

| Map / case | Frames | Seconds | Buffer px @ ratio | FPS | Run FPS range | Low 1% | Median | p95 | ≤16.67 ms | ≤33.33 ms |
|---|---:|---:|---|---:|---|---:|---:|---:|---:|---:|
| Old Dhaka Bazar / normal | 105 | 12.05 | 345×194 @ 0.72 | 8.71 | 8.03–9.34 | 3.20 | 103.80 | 182.90 | 1.0% | 1.0% |
| Bus Stand / normal | 105 | 10.56 | 345×194 @ 0.72 | 9.94 | 9.46–10.31 | 4.46 | 98.00 | 162.70 | 0.0% | 2.9% |
| River Ghat / normal | 105 | 11.01 | 345×194 @ 0.72 | 9.54 | 9.27–9.92 | 3.62 | 98.80 | 173.00 | 1.9% | 2.9% |
| Old Dhaka Bazar / crowd | 105 | 13.16 | 345×194 @ 0.72 | 7.98 | 7.34–8.4 | 2.88 | 119.20 | 176.60 | 0.0% | 1.9% |
| Old Dhaka Bazar / effects | 105 | 19.44 | 345×194 @ 0.72 | 5.40 | 4.98–5.67 | 3.18 | 176.80 | 247.10 | 0.0% | 0.0% |
| Old Dhaka Bazar / combat | 105 | 13.15 | 345×194 @ 0.72 | 7.99 | 7.72–8.57 | 3.86 | 120.80 | 208.30 | 1.9% | 3.8% |
| Old Dhaka Bazar / spectator | 105 | 9.36 | 345×194 @ 0.72 | 11.22 | 10.96–11.68 | 5.45 | 86.40 | 132.50 | 0.0% | 1.0% |
| Old Dhaka Bazar / restarts | 105 | 14.61 | 345×194 @ 0.72 | 7.18 | 6.36–7.81 | 2.28 | 104.60 | 360.30 | 9.5% | 12.4% |

## Mean costs in ms

AI is included in simulation. CPU submission includes renderer traversal and possible driver waits. GPU values are completed non-disjoint WebGL timer queries. On SwiftShader they measure software rendering, not a physical GPU. Setup and restart measure CPU construction separately. Restart frames include reload work in elapsed time.

| Map / case | Simulation | AI | CPU submission | GPU | GPU samples | Per restart | Setup |
|---|---:|---:|---:|---:|---:|---:|---:|
| Old Dhaka Bazar / normal | 0.66 | 0.51 | 1.81 | 77.71 | 105 | n/a | 513.40 |
| Bus Stand / normal | 0.32 | 0.24 | 2.74 | 67.78 | 105 | n/a | 258.13 |
| River Ghat / normal | 0.39 | 0.27 | 1.69 | 70.76 | 105 | n/a | 221.80 |
| Old Dhaka Bazar / crowd | 0.62 | 0.45 | 1.80 | 91.31 | 105 | n/a | 233.80 |
| Old Dhaka Bazar / effects | 0.48 | 0.29 | 4.60 | 147.62 | 105 | n/a | 287.17 |
| Old Dhaka Bazar / combat | 0.64 | 0.48 | 2.99 | 92.17 | 105 | n/a | 322.73 |
| Old Dhaka Bazar / spectator | 1.38 | 1.15 | 1.40 | 58.07 | 105 | n/a | 298.10 |
| Old Dhaka Bazar / restarts | 0.71 | 0.62 | 22.22 | 103.66 | 105 | 170.64 | 267.17 |

## Work and resources

Calls and triangles include both passes. NPC and path counts are per-frame means. Texture and geometry columns are ranges of uploaded objects. Browser heap readings are approximate.

| Map / case | Calls | Triangles | NPC | Routes | Textures | Geometries | JS used MiB |
|---|---:|---:|---:|---:|---:|---:|---:|
| Old Dhaka Bazar / normal | 41.00 | 109016.00 | 9.00 | 0.54 | 13 | 41–42 | 51 |
| Bus Stand / normal | 51.97 | 105812.57 | 9.00 | 0.54 | 24 | 52–53 | 51 |
| River Ghat / normal | 39.09 | 98662.46 | 9.00 | 0.54 | 12 | 41–42 | 51 |
| Old Dhaka Bazar / crowd | 71.00 | 131090.00 | 9.00 | 0.54 | 13 | 71–72 | 51 |
| Old Dhaka Bazar / effects | 218.94 | 109371.89 | 9.00 | 0.54 | 23 | 42 | 51 |
| Old Dhaka Bazar / combat | 73.00 | 131114.00 | 9.00 | 0.57 | 13 | 79 | 51 |
| Old Dhaka Bazar / spectator | 24.26 | 79465.37 | 9.00 | 1.86 | 12–13 | 25–33 | 51 |
| Old Dhaka Bazar / restarts | 41.00 | 109016.00 | 9.00 | 1.03 | 13 | 42 | 51 |

Compare like hardware, viewport, effective buffer and settings. Software WebGL results cannot establish performance on physical GPUs. CPU spans can round to zero at browser clock precision.

[Raw samples](baseline.json)
