---
name: threejs-materials
description: Use when you choose a shading model, troubleshoot surface response or change material flags in Chadabaj Strike with Three.js r176 and WebGL 2.
---

# Three.js Materials

Inspect surfaces() and batch() in src/render.js and finish() in src/models.js. Preserve vertex tint, the shared grain map and the distinction between Lambert world shading and Standard hand shading. Verify that a material change reaches the batched mesh. Test transparent lenses against the sky and walls, with and without aiming. Dispose only owned resources.

The following sections are adapted from CloudAI-X for r176. See [source and license](../../NOTICE.md). Examples use the THREE namespace. This project imports it as T.

## Color Space of Maps

Color data textures (map, emissiveMap, specularMap, sheenColorMap, specularColorMap, LDR matcap, a canvas or video used as color) need `texture.colorSpace = THREE.SRGBColorSpace`, or colors render washed out. Scalar maps (normal, bump, displacement, roughness, metalness, ao, alpha, toon gradientMap) keep the default. HDR loaders set their own color space.

## Runtime Changes, Cloning, Disposal

```javascript
mesh.material.roughness = 0.8;
// material.needsUpdate = true after changing a setting compiled into the shader:
// transparent, side, blending, flatShading, vertexColors, dithering, premultipliedAlpha, alphaHash,
// adding or removing a map slot, or shader source
```
