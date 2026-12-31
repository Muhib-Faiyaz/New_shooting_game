const assert = require('node:assert/strict')
const T = require('three')
const { metricUV } = require('../src/mesh.js')
const { surfaceBytes } = require('../src/dev/metrics.mjs')
const bake = require('./surface-detail.cjs')
globalThis.SURFACE_DETAIL = bake()
const { tiers, dirt, detailPixels, surfaces } = require('../src/materials.js')
delete globalThis.SURFACE_DETAIL

assert.equal(dirt(-7, 42), dirt(121, 170))
assert.equal(Buffer.from(bake(), 'base64').length, 128 * 128 * 3)
assert.deepEqual(
  tiers.map((t) => t.base),
  [256, 448, 624],
)
const fake = { image: { width: 5, height: 5 }, generateMipmaps: true }
assert.equal(surfaceBytes([fake, fake]), 4 * (25 + 4 + 1))
assert(surfaces.rubber.rough > surfaces.paint.rough)
assert(surfaces.polymer.metal < surfaces.gunmetal.metal)
for (const axis of ['x', 'y', 'z']) {
  const geo = new T.PlaneGeometry(4, 2).toNonIndexed()
  if (axis === 'x') geo.rotateY(Math.PI / 2)
  if (axis === 'y') geo.rotateX(Math.PI / 2)
  metricUV(geo, 2, 1)
  const { uv } = geo.attributes
  for (const a of [0, 1]) {
    const v = Array.from({ length: uv.count }, (_, i) => uv.getComponent(i, a))
    assert.equal(Math.max(...v) - Math.min(...v), 2)
  }
}
const base = new Uint8Array(128 * 128 * 4).fill(128)
base.set([160, 70, 40, 255])
const { normals, orm } = detailPixels('corrugated', 128, base)
assert(orm[2] < orm[6]) // Rust attenuates the metallic response.
assert(orm[1] > orm[5])
for (let i = 0; i < normals.length; i += 4) {
  const len = Math.hypot(normals[i] - 128, normals[i + 1] - 128, normals[i + 2] - 128)
  assert(Math.abs(len - 127.5) < 2)
  assert(normals[i + 2] > 128)
}
assert.deepEqual(detailPixels('water', 128, null), detailPixels('water', 128, null))
console.log('PASS packed surface data, normal lengths, metric UVs and mip accounting')
