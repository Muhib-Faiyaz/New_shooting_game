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

// Project each triangle on its dominant plane after scaling to metres. Use
// one plane for all three corners, including bevels with smooth normals.
export function metricUV(geo, width, height = width) {
  const { position: p, uv } = geo.attributes
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3()
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i)
    b.fromBufferAttribute(p, i + 1).sub(a)
    c.fromBufferAttribute(p, i + 2).sub(a)
    b.cross(c)
    const x = Math.abs(b.x),
      y = Math.abs(b.y),
      z = Math.abs(b.z)
    const side = x > y && x > z,
      top = y >= x && y > z
    for (let j = i; j < i + 3; j++) {
      uv.setXY(j, (side ? p.getZ(j) : p.getX(j)) / width, (top ? -p.getZ(j) : p.getY(j)) / height)
    }
  }
}
