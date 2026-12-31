---
name: threejs-performance
description: Use when you measure Three.js draw calls, frame cost or pixel load in Chadabaj Strike with Three.js r176 and WebGL 2.
---

# Three.js Performance

Pair with fps-performance. Record resolution, device pixel ratio, quality, scene and capture duration. For the world and weapon passes in src/render.js, temporarily disable renderer.info.autoReset and reset once at the frame boundary. Restore diagnostics after capture. Compare like-for-like frames.

The following sections are adapted from CloudAI-X for r176. See [source and license](../../NOTICE.md). Examples use the THREE namespace. This project imports it as T.

## Measure First

Optimize what the numbers name, not what a hunch suspects. WebGLRenderer's `renderer.info` object is read after `render()`.

Details worth knowing when reading these:

- The counters reset at the start of every `render()` call while `info.autoReset` is true (the default). Reading them before `render()` reports the previous frame, and a frame with several `render()` calls (picking, reflections, post passes) shows only the last one's numbers.
- `info.memory.geometries` and `info.memory.textures` count uploads, not bytes; they drop when the matching `dispose()` runs. Geometries and textures upload once and are shared by every mesh that references them.

## Draw Calls

Each visible mesh queues one draw call, or one per geometry group when the material is an array, and two settings multiply that: a `transparent` material with `side: THREE.DoubleSide` draws each mesh twice, back faces then front faces (`forceSinglePass: true` makes it one), and while any MeshPhysicalMaterial with `transmission` above 0 is in view, every opaque object is drawn a second time into the transmission buffer. Without those two, a thousand single-material meshes is a thousand draw calls; `info.render.calls` is the number to watch. The classic reducers:

**Merge static geometry.** Many meshes that never move and share one material become one mesh and one call.

Merging trades culling granularity for the call count: the merged mesh has a single bounding sphere, so frustum culling is all-or-nothing. Keep world-sized clusters merged per cluster, not one merge for a whole level.

**Instance repeats.** One geometry drawn many times with per-instance transforms stays one call (`threejs-geometry`).

## Fill Rate

Fill rate is fragment work: pixels shaded per frame. The drawing buffer is `width × ratio` by `height × ratio` pixels, so shading cost scales with the pixel ratio squared — a 3× display shades 9× the pixels of 1×. Cap it with `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))`.

**Shadow maps.** Each shadow-casting light renders its casters into a depth texture every frame while shadow updates are on. The defaults are small (512 by 512); raise them knowingly, and freeze them for static scenery with `renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;` (WebGLRenderer), or per light with `sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true;` (both renderers).

Each shadow-casting light adds its own pass, and those draws appear in `info.render.calls`: it re-draws every `castShadow` object inside its shadow camera's frustum, a PointLight once per cube face the object falls in (up to six), and with `VSMShadowMap` the `receiveShadow` objects too, plus two blur draws. Tight shadow camera bounds (`sun.shadow.camera.left`, `right`, `top`, `bottom`, then `sun.shadow.camera.updateProjectionMatrix()`) cut the casters drawn; the map size sets each pass's fill cost.

## CPU Work in the Loop

**Static transforms.** Every `render()` calls `scene.updateMatrixWorld()`, which visits every object and recomposes its local matrix from position, rotation and scale when `matrixAutoUpdate` is true (the default). For scenery that never moves, compose once with `mesh.matrixAutoUpdate = false; mesh.updateMatrix();`.
