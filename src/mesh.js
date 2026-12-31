import * as T from 'three'
// Blender exports grouped triangles in Three.js coordinates. Project grain
// along the dominant face normal before combining with the game's batches.
export function geometry(coords) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  geo.computeVertexNormals()
  const normals = geo.attributes.normal,
    uv = []
  for (let i = 0; i < normals.count; i++) {
    const x = Math.abs(normals.getX(i)),
      y = Math.abs(normals.getY(i)),
      z = Math.abs(normals.getZ(i))
    uv.push(
      coords[i * 3 + (x > y && x > z ? 2 : 0)] * 6,
      coords[i * 3 + (y > x && y > z ? 2 : 1)] * 6,
    )
  }
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  return geo
}
