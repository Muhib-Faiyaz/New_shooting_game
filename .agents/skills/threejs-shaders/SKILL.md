---
name: threejs-shaders
description: Use when you write GLSL, update uniforms or diagnose a WebGL shader error in Chadabaj Strike with Three.js r176 and WebGL 2.
---

# Three.js Shaders

Use WebGLRenderer and GLSL compatible with the installed Three.js. Compare against built-in materials before adding shader code. Keep hot uniforms stable across frames. Test shader compilation on first draw and map reload with the browser console visible. Check world and weapon exposure independently.

The following sections are adapted from CloudAI-X for r176. See [source and license](../../NOTICE.md). Examples use the THREE namespace. This project imports it as T.

## Uniforms

Update a uniform by assigning `.value` from the frame loop (`material.uniforms.time.value = 2.0;`); vectors and colors mutate in place (`material.uniforms.color.value.set(0xff0000);`). Never name a uniform `position`, `normal`, `uv`, `modelViewMatrix` or `cameraPosition` — three.js already declares those in the vertex shader, and the redeclaration is a compile error.

## Output Color and Tone Mapping

`THREE.Color` converts hex input from sRGB to the linear working color space, so a color uniform holds linear values. A ShaderMaterial writes its output as-is: tone mapping and the output color space conversion happen only if the fragment shader ends with the two includes:

```glsl
gl_FragColor = vec4(color, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
```

`tonemapping_fragment` applies `renderer.toneMapping` (a no-op with `NoToneMapping`); `colorspace_fragment` encodes to `renderer.outputColorSpace` (`SRGBColorSpace` by default). Without them, mid-tone colors render darker than the same hex on a built-in material. Both chunks write `gl_FragColor`, so they require `glslVersion` unset. An 8-bit RGBA texture with `texture.colorSpace = THREE.SRGBColorSpace` decodes to linear on sampling, so sampled colors combine correctly with the includes in place.

## Debugging

```javascript
// While renderer.debug.checkShaderErrors is true (the default), a failed program logs each failing shader's errors
// with the numbered source lines around the first one. A handler replaces that report and runs only on a compile or link failure:
renderer.debug.onShaderError = (gl, program, vertexShader, fragmentShader) => {
  console.error(gl.getProgramInfoLog(program));
  for (const shader of [vertexShader, fragmentShader]) {
    const log = gl.getShaderInfoLog(shader);
    if (log) console.error(log, gl.getShaderSource(shader)); // the fully assembled shader
  }
};
```
