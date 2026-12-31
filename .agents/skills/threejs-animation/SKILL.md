---
name: threejs-animation
description: Use when you adjust procedural poses, joint motion or keyframe playback in Chadabaj Strike with Three.js r176 and WebGL 2.
---

# Three.js Animation

Start with human().animate and viewmodel().pose in src/models.js. Preserve the current procedural rigs. Use seconds, damp blends by elapsed time and derive reload from simulation progress. Check idle, strafe, crouch, fire, reload, death and a remote snapshot transition. Use the clip guidance only for assets with keyframes.

The following sections are adapted from CloudAI-X for r176. See [source and license](../../NOTICE.md). Examples use the THREE namespace. This project imports it as T.

## How the System Fits Together

- **AnimationClip**: keyframe data — tracks of times and values, no playback state.
- **AnimationMixer**: plays clips on one root object and all its descendants.
- **AnimationAction**: playback control for one clip on one mixer.

Each frame, `mixer.update(delta)` samples the active clips and writes the values into ordinary object properties. The system runs on the CPU and never touches the renderer, so it drives models the same way under either renderer.

## AnimationClip and Keyframe Tracks

Track names follow `nodeName.objectName[objectIndex].propertyName[propertyIndex]`; all parts except the property are optional. `.position` binds the root's position, `.material.opacity` a material property (visible only with `transparent: true`), `.position[y]` one component, `.morphTargetInfluences[smile]` one morph target, `Hips.position` a named descendant — that is how bones are addressed in a skinned model. Object names may be `material`, `materials`, `bones` or `map`.
