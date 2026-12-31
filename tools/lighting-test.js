import assert from 'node:assert/strict'
import * as T from 'three'
import { actorShadow, climates, lighting, shadowSettings, sunlight } from '../src/lighting'

const wall = [{ l: 1, r: 2, t: -1, b: 1, h: 2 }]
const ray = new T.Vector3(1, 1, 0).normalize()
assert.equal(sunlight(wall, ray, 0, 0, 0), 0)
assert.equal(sunlight(wall, ray, 0, 1, 0), 0.5)
assert.equal(sunlight(wall, ray, 0, 1.5, 0), 1)
assert.equal(sunlight(wall, ray, 0, 0, 2), 1)
assert.equal(sunlight(wall, ray, 3, 0, 0), 1)
assert.equal(shadowSettings(3, 2048, 1).size, 2048)
assert.equal(climates.length, 3)
for (const index of climates.keys()) {
  const scene = new T.Scene(),
    overlay = new T.Scene()
  const renderer = {
    extensions: { has: () => index !== 1 },
    capabilities: { maxTextureSize: 4096 },
    shadowMap: {},
  }
  const rig = lighting(renderer, scene, [], index)
  rig.quality(2)
  const sun = scene.children.find((m) => m.castShadow)
  assert.equal(scene.background.type, index === 1 ? T.UnsignedByteType : T.HalfFloatType)
  assert.equal(scene.environment, index === 1 ? null : scene.background)
  assert(sun.position.y > 0)
  const cam = new T.PerspectiveCamera()
  cam.rotation.set(0.5, 1, 0, 'YXZ')
  cam.updateMatrixWorld()
  rig.equip(overlay)
  rig.weapon(overlay, cam, 1 / 60)
  assert.equal(overlay.environment, scene.environment)
  const key = overlay.children.find((m) => m.isDirectionalLight)
  assert(
    key.position
      .clone()
      .transformDirection(cam.matrixWorld)
      .distanceTo(sun.position.clone().normalize()) < 1e-6,
  )
  const decal = actorShadow()
  const player = { x: 0, y: 0, z: 0, fall: 0 }
  for (const level of [0, 1, 2, 3, 0]) {
    rig.quality(level)
    rig.weapon(overlay, cam, 1 / 60)
    assert.equal(overlay.environment, scene.environment)
    assert.equal(!!scene.environment, index !== 1 && level > 0)
    assert(renderer.shadowMap.needsUpdate)
    assert.equal(sun.shadow.mapSize.x, 512 << level)
    assert(sun.shadow.bias < 0 && sun.shadow.normalBias > 0)
    renderer.shadowMap.needsUpdate = false
    rig.contact(decal, player, 1)
    assert(Math.abs(decal.material.uniforms.direct.value - (level === 0 ? 0 : 1)) < 0.001)
    const reach = decal.material.uniforms.reach.value
    rig.contact(decal, { ...player, duck: 1 }, 1)
    assert(decal.material.uniforms.reach.value < reach)
    rig.quality(level)
    assert(!renderer.shadowMap.needsUpdate)
  }
}
console.log('PASS daylight occlusion, shadow cache, presets, HDR fallback and weapon orientation')
