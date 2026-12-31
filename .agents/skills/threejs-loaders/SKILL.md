---
name: threejs-loaders
description: Use when you integrate embedded textures or model loading and handle decode failures in Chadabaj Strike with Three.js r176 and WebGL 2.
---

# Three.js Loaders

Follow build.cjs, graphics().ready in src/render.js and start() in src/game.js. Keep payloads local and await decode before map construction. Preserve the error screen on failure. Prefer existing static JSON imports for the equipment case and optic. Test file URLs with the browser offline.

The following sections are adapted from CloudAI-X for r176. See [source and license](../../NOTICE.md). Examples use the THREE namespace. This project imports it as T.

## LoadingManager

One manager coordinates several loaders and reports combined progress. `loadAsync` still rejects on failure; `manager.onError` fires as well.

## Texture Loading

`TextureLoader.load()` returns the texture immediately and fills it in when the image decodes; assign it right away and the first render picks it up. Adding a map to a material that has already rendered without one needs `material.needsUpdate = true`. `onProgress` is never called for image loading.

Color spaces: LDR color images (albedo, emissive) are `SRGBColorSpace`; scalar maps (normal, bump, roughness, metalness, ao, alpha) keep the default `NoColorSpace`. GLTFLoader sets the correct color spaces for the textures it loads.

## Cloning and Disposal

`Object3D.clone()` on a skinned model shares the skeleton: every copy stays bound to the original's bones, so copies follow the original and ignore their own animation. Use `SkeletonUtils.clone()` for instances.
