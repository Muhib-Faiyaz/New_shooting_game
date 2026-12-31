---
name: threejs-lighting
description: Use when you adjust scene lights, shadows or lighting cost in Chadabaj Strike with Three.js r176 and WebGL 2.
---

# Three.js Lighting

Inspect make() and load() in src/render.js separately. World lighting combines a hemisphere fill and a directional sun. The hands have independent lights. For a moved shadow frustum, update the shadow camera projection and request a shadow refresh. Compare contact shadows on crates with light and dark team silhouettes on each map. Preserve the static shadow strategy and measure any added passes.

The following sections are adapted from CloudAI-X for r176. See [source and license](../../NOTICE.md). Examples use the THREE namespace. This project imports it as T.

## DirectionalLight

When you move `light.target`, also add it to the scene, or it stays at the origin.

## Static directional shadows

- Static scenes: render a light's shadow on demand with `light.shadow.autoUpdate = false; light.shadow.needsUpdate = true;` and set `light.shadow.needsUpdate = true` again after something moves (both renderers; WebGLRenderer also has the global `renderer.shadowMap.autoUpdate`).
