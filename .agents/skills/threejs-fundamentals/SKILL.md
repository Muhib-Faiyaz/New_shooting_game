---
name: threejs-fundamentals
description: Use when you work on the scene, camera, renderer, transforms or resource lifetime in Chadabaj Strike with Three.js r176 and WebGL 2.
---

# Three.js Fundamentals

Use the existing graphics() renderer and the single frame loop in src/game.js. Resize both perspective cameras with the canvas. Clear the frame, draw the world, clear depth and draw the hands only for a living local player. Reuse shared geometry and dispose unique materials and textures on map changes. Check switching maps and spectating. The setup sample below illustrates renderer settings only. Keep the project pixel budget and leave stencil off unless an effect needs it.

The following sections are adapted from CloudAI-X for r176. See [source and license](../../NOTICE.md). Examples use the THREE namespace. This project imports it as T.

## WebGLRenderer

```javascript
// Apply settings to the existing WebGLRenderer during initialization.
const renderer = r;

// Keep the quality and width caps in resize().
renderer.toneMapping = THREE.ACESFilmicToneMapping; // or AgXToneMapping, NeutralToneMapping; NoToneMapping is the default
renderer.toneMappingExposure = 1.02;
// renderer.outputColorSpace is SRGBColorSpace by default; leave it alone

renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap; // the default, already soft; VSMShadowMap and BasicShadowMap are the alternatives

renderer.shadowMap.autoUpdate = false;
// Set needsUpdate when rebuilding static casters in make().
```
