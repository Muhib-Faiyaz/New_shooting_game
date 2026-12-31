---
name: threejs-textures
description: Use when you change atlas UVs, image color management or texture memory use in Chadabaj Strike with Three.js r176 and WebGL 2.
---

# Three.js Textures

Review tile() and texture() in src/render.js before modifying src/mesh.js. Decode both atlases before sampling and retain the tile inset. Inspect distant storefront seams, Bengali signs and repeated surfaces at grazing angles. Rebuild the standalone file and verify all images decode offline.

The following sections are adapted from CloudAI-X for r176. See [source and license](../../NOTICE.md). Examples use the THREE namespace. This project imports it as T.

## Color Space

Color management is on by default and every texture starts at `NoColorSpace`:

- LDR color images get `SRGBColorSpace`: `map`, `emissiveMap`, `specularMap`, sheen color and specular color maps, LDR matcaps, and canvas or video used as color.
- Scalar data keeps `NoColorSpace`: normal, bump, displacement, roughness, metalness, ambient-occlusion and alpha maps.
- HDR environments are `LinearSRGBColorSpace`; the HDR loaders set that themselves. GLTFLoader sets the color spaces of the textures it loads.

## UV Channels

Every UV-mapped material texture samples the UV attribute chosen by `texture.channel`: `0` reads `uv` (the default), `1` reads `uv1`, `2` reads `uv2`, `3` reads `uv3`. So `aoMap` and `lightMap` work on the default `uv` set; a separately unwrapped set goes in `uv1` with the texture pointed at it (`texture.channel = 1`).

## Disposal and Memory

`texture.dispose()` frees the GPU upload once no other undisposed texture shares it (under WebGLRenderer, clones with the same wrap, filter, format and color-space settings share one); the image object remains. Dispose only textures that no other material still uses.
