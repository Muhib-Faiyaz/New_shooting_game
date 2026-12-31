import { streets } from './streets'
import { lighting } from './lighting'
import { geometry, metricUV } from './mesh'
import { surfaces, materialLibrary, dirt } from './materials'
import caseParts from './case.json'
import { human, viewmodel } from './models'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { sites, blocked } from './levels'
const dark = 0x272826,
  steel = 0x555450,
  glass = 0x254454,
  cream = 0xbba788,
  gold = 0xffbd15,
  red = 0xa4271a,
  green = 0x176248,
  teal = 0x00bda9,
  skin = 0xb06940
const awnings = [red, green, 0x287dbf, 0xe69315, 0xcd3a47, 0x059489]
const pi = Math.PI
function group(parent, x = 0, y = 0, z = 0) {
  let g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
const unit = new T.BoxGeometry(),
  drum = new T.CylinderGeometry(0.5, 0.5, 1, 12),
  ball = new T.IcosahedronGeometry(0.54, 1)
// Construction meshes only carry a tag until the static batches are sealed.
const marker = new T.MeshBasicMaterial()
function part(parent, color, x, y, z, w, h, d, geo = unit, surface = 'props') {
  if ([x, y, z, w, h, d].some((a) => !isFinite(a)))
    throw Error('Bad dimensions ' + [x, y, z, w, h, d])
  const obj = new T.Mesh(geo, marker)
  obj.userData = { color, surface }
  obj.position.set(x, y, z)
  obj.scale.set(w, h, d)
  parent.add(obj)
  return obj
}
function batch(obj, library) {
  obj.updateWorldMatrix(true, true)
  const inv = obj.matrixWorld.clone().invert(),
    groups = new Map(),
    skip = []
  obj.traverse((m) => {
    if (m.material !== marker) return
    const { color, surface } = m.userData
    const spec = surfaces[surface],
      mat = library.get(surface)
    const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld))
    const { position, normal, uv } = geo.attributes,
      n = position.count
    const tint = new T.Color(color)
    const rgb = new Float32Array(n * 3),
      response = spec?.batch ? new Float32Array(n * 2) : null
    const variation =
      spec?.tile !== undefined
        ? 0.88 + 0.19 * dirt(position.getX(0) * 13, position.getZ(0) * 17)
        : 1
    for (let i = 0; i < n; i++) {
      const y = position.getY(i)
      const soil = spec && surface !== 'water' ? Math.max(0, 1 - y / 1.5) : 0
      // Scuffs follow the bevels on curved bodywork. Lower panels collect road dirt.
      const bevel =
        1 - Math.max(Math.abs(normal.getX(i)), Math.abs(normal.getY(i)), Math.abs(normal.getZ(i)))
      const wear = surface === 'paint' ? bevel * 0.31 : 0
      const sky = surface === 'glass' ? 0.46 + uv.getY(i) * 1.12 : 1
      const shade = variation * (1 - soil * 0.26) * sky
      rgb[3 * i] = tint.r * shade + wear
      rgb[3 * i + 1] = tint.g * shade + wear * 0.91
      rgb[3 * i + 2] = tint.b * shade + wear * 0.76
      if (response) {
        response[i * 2] = Math.min(1, spec.rough + soil * 0.16)
        response[i * 2 + 1] = spec.metal
      }
    }
    if (spec?.span) metricUV(geo, ...spec.span)
    if (surface === 'corrugated' || surface === 'wood') {
      const phase = dirt(m.position.x * 7 + position.getX(0) * 11, position.getZ(0) * 8)
      for (let i = 0; i < n; i++) uv.setXY(i, uv.getX(i) + phase, uv.getY(i) + phase * 0.53)
    }
    geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
    if (response) geo.setAttribute('response', new T.BufferAttribute(response, 2))
    if (!groups.has(mat)) groups.set(mat, [])
    groups.get(mat).push(geo)
    skip.push(m)
  })
  for (const m of skip) m.removeFromParent()
  for (const [mat, parts] of groups) {
    const mesh = new T.Mesh(mergeGeometries(parts), mat)
    mesh.castShadow = mat.userData.surface !== 'water'
    mesh.receiveShadow = true
    obj.add(mesh)
  }
}
function texture(w, h, draw) {
  let c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'))
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
function sign(parent, x, y, z, w, h, str, color, ink = '#fff1bd') {
  const map = texture(512, 128, (c) => {
    c.fillStyle = color
    c.fillRect(0, 0, 512, 128)
    c.strokeStyle = ink
    c.lineWidth = 4
    c.strokeRect(6, 6, 500, 116)
    c.fillStyle = ink
    c.textAlign = 'center'
    c.font = '700 74px Barlow,Bangla'
    c.fillText(str, 256, 90, 456)
  })
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }))
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
// Decode once. Inset each UV tile to keep neighbouring materials out of mip edges.
const atlasImages = [SHOP_ATLAS, SURFACE_ATLAS].map((url) => {
  let im = new Image()
  im.src = url
  return im
})
const fronts = ['plaster', 'mint', 'brick', 'blue']
function face(g, index, x, y, z, w, h, bottom = 0, top = 1) {
  const geo = new T.PlaneGeometry(w, h),
    uv = geo.attributes.uv
  for (let i = 0; i < 4; i++) uv.setY(i, bottom + (top - bottom) * uv.getY(i))
  part(g, 0xffffff, x, y, z, 1, 1, 1, geo, fronts[index])
}
function stone(g, x, y, z, w, h, d, surface = 'concrete') {
  return part(g, 0xffffff, x, y, z, w, h, d, unit, surface)
}
function shop(root, o, id, art) {
  const { x, z, w, d, h } = o,
    g = group(root, x, 0, z)
  const shade = [0x7e5840, 0x415858, 0x873b26, 0x75614a, 0x465968]
  const floors = h > 11 ? 4 : h > 9 ? 3 : h > 5 ? 2 : 1
  const storey = h / floors
  stone(g, 0, h / 2, 0, w - 0.05, h, d - 0.05)
  stone(g, 0, h + 0.05, 0, w + 0.24, 0.135, d + 0.24)
  if (h > 5) {
    const pivot = group(g, (id % 2 ? 0.14 : -0.14) * w, h, 0.23 * d)
    part(pivot, 0x343433, 0, 0.9, 0, 1.62, 1.8, 1.62, drum)
    for (let k = 0; k < 6; k++)
      part(pivot, 0x292926, 0, 0.14 + k * 0.323, 0, 1.69, 0.06, 1.69, drum)
    part(pivot, 0x272828, 0, 1.85, 0, 0.79, 0.15, 0.79, drum)
    if (id % 3) {
      part(g, dark, -1, h + 1.5, 0, 0.034, 3, 0.034)
      part(g, dark, -1, h + 2.74, 0, 1.8, 0.03, 0.034)
      for (let k = 0; k < 5; k++) part(g, dark, -1.74 + k * 0.31, h + 2.74, 0, 0.024, 0.024, 0.82)
    }
  }
  for (let j = 0; j < 4; j++) {
    if ((Math.abs(x) > 23 && j !== (x > 0 ? 3 : 1)) || (Math.abs(z) > 23 && j !== (z > 0 ? 2 : 0)))
      continue
    const f = group(g)
    f.rotation.y = (j * pi) / 2
    const width = j % 2 ? d : w,
      b = (j % 2 ? w : d) / 2,
      n = (id * 7 + j + (x > 0 ? 1 : 0)) % 4
    face(f, n, 0, storey * 0.5, b + 0.01, width, storey, 0, 0.499)
    if ((id + j) % 4 === 1 && width >= 6) {
      // Recessed service entrance inside the shutter, below the Bangla sign.
      const dx = width * 0.24
      part(f, dark, dx, 1.04, b + 0.033, 1.19, 2.08, 0.045)
      stone(f, dx, 1.03, b + 0.065, 1.06, 1.91, 0.036, 'wood')
      for (const y of [0.32, 1.73])
        part(f, steel, dx, y, b + 0.09, 0.98, 0.06, 0.016, unit, 'steel')
      part(f, 0xb6a080, dx - 0.36, 1.02, b + 0.115, 0.045, 0.21, 0.052, unit, 'steel')
    }
    for (let k = 1; k < floors; k++) {
      face(f, (n + k - 1) % 4, 0, storey * (k + 0.5), b + 0.01, width, storey, 0.5, 0.999)
      const y = storey * k,
        balcony = (id + k + j) % 3 === 1
      stone(f, 0, y, b + 0.06, width + 0.075, 0.105, balcony ? 1.35 : 0.32)
      if (balcony) {
        for (let i = 0; i < 2; i++)
          part(f, 0x36352d, 0, y + 0.4 + i * 0.47, b + 0.7, width, 0.038, 0.048)
        for (let i = 0; i < width * 3; i++)
          part(f, dark, i * 0.333 - width / 2, y + 0.44, b + 0.7, 0.024, 0.87, 0.032)
      }
    }
    if ((j + id) % 3 !== 0) {
      const canopy = part(
        f,
        shade[(id + j) % 5],
        0,
        Math.max(2.4, 0.642 * storey),
        b + 0.62,
        width * 0.91,
        0.055,
        1.31,
      )
      canopy.rotation.x = 0.215
      part(
        f,
        shade[(id + j) % 5],
        0,
        Math.max(2.4, 0.642 * storey) - 0.215,
        b + 1.23,
        width * 0.91,
        0.163,
        0.042,
      )
      for (let l of [-1, 1])
        part(
          f,
          dark,
          l * width * 0.429,
          Math.max(2.4, 0.642 * storey) - 0.06,
          b + 0.64,
          0.037,
          0.054,
          1.3,
        ).rotation.x = 0.215
    }
    part(f, 0x696058, -width * 0.47, h / 2, b + 0.082, 0.099, h, 0.099, drum)
    for (let k = 0; k < 3; k++)
      part(f, steel, -width * 0.47, k * 1.15 + 0.48, b + 0.082, 0.127, 0.061, 0.127, drum)
    stone(f, 0, 0.057, b + 0.063, width, 0.114, 0.42)
    art.front(f, o, id, j, width, b, storey, floors)
  }
}
function car(g, type, w, d, h, id) {
  const bus = type === 'bus',
    van = type === 'van',
    rick = type === 'rickshaw',
    paint = bus ? (id % 3 ? 0xa98033 : green) : 0x476573
  const wheel = bus ? 0.53 : 0.33
  if (rick || type === 'cng') {
    const cycle = rick,
      body = cycle ? 0x7d3126 : 0x266347
    const shell = (c, x, y, z, w, h, d, r, surface = 'paint') =>
      part(g, c, x, y, z, 1, 1, 1, new RoundedBoxGeometry(w, h, d, 1, r), surface)
    for (let s of [-1, 1, 0]) {
      const x = s * w * 0.416,
        z = s ? -d * 0.273 : d * 0.36
      const radius = cycle ? 0.393 : 0.34
      part(
        g,
        0x232120,
        x,
        radius,
        z,
        1,
        1,
        1,
        new T.TorusGeometry(radius - 0.049, cycle ? 0.038 : 0.079, 6, 20),
        'rubber',
      ).rotation.y = pi / 2
      part(g, 0x817866, x, radius, z, 0.47, cycle ? 0.071 : 0.168, 0.47, drum).rotation.z = pi / 2
      for (let l = 0; l < 8; l++)
        part(g, steel, x, radius, z, 0.024, radius * 1.75, 0.024).rotation.x = (pi * l) / 8
    }
    shell(body, 0, 0.607, -0.042, w * 0.923, 0.453, d * 0.697, 0.16)
    shell(0x282d2b, 0, 1.28, -0.442, w * 0.967, 1.37, d * 0.66, 0.26)
    shell(cycle ? 0xae7034 : 0x0b5943, 0, 1.04, -0.489, w * 0.982, 0.815, d * 0.683, 0.13)
    shell(cycle ? 0x793332 : 0x2c302d, 0, 1.87, -0.36, w, 0.45, d * 0.72, 0.21)
    shell(body, 0, 0.848, 0.94, w * 0.699, 0.821, 0.515, 0.192)
    shell(0x243537, 0, 1.45, 0.835, w * 0.694, 0.71, 0.097, 0.04, 'glass').rotation.x = -0.19
    shell(dark, 0, 1.89, 0.69, w * 0.759, 0.159, 0.334, 0.071)
    for (let s of [-1, 1]) {
      part(g, steel, s * w * 0.341, 1.447, 0.861, 0.056, 0.845, 0.05, drum).rotation.x = -0.19
      part(g, 0xd4c698, s * w * 0.193, 0.91, 1.198, 0.27, 0.07, 0.27, drum).rotation.x = pi / 2
      shell(0x282624, s * w * 0.19, 0.885, 1.175, 0.31, 0.329, 0.118, 0.048)
      shell(0x932222, s * w * 0.381, 0.881, -1.585, 0.155, 0.255, 0.074, 0.035)
      shell(dark, s * w * 0.373, 1.525, 0.897, 0.121, 0.182, 0.067, 0.033)
      part(g, 0x918b77, s * w * 0.419, 0.571, -0.814, 0.414, 0.127, 0.921)
    }
    shell(0x181819, 0, 0.572, 1.18, w * 0.65, 0.15, 0.124, 0.045)
    for (let i = 0; i < 5; i++) part(g, dark, 0, 0.78 + i * 0.045, 1.199, 0.35, 0.019, 0.035)
    part(g, cream, 0, 1.64, -1.54, 0.761, 0.216, 0.042)
    part(g, 0xb69349, 0, 1.233, -1.596, 1.81, 0.058, 0.046)
    return
  }
  for (let k of [-1, 1])
    for (let l of [-1, 1]) {
      const x = k * w * 0.46,
        z = l * d * 0.32
      part(g, dark, x, wheel, z, wheel * 2, 0.26, wheel * 2, drum, 'rubber').rotation.z = pi / 2
      part(
        g,
        0x888783,
        x + k * 0.14,
        wheel,
        z,
        wheel * 1.14,
        0.04,
        wheel * 1.14,
        drum,
        'steel',
      ).rotation.z = pi / 2
      // Recessed rim and raised steel hub share the vehicle material batch.
      for (const [tint, diameter, offset] of [
        [0x37393d, 0.87, 0.165],
        [0x90918e, 0.46, 0.183],
      ])
        part(
          g,
          tint,
          x + k * offset,
          wheel,
          z,
          wheel * diameter,
          0.022,
          wheel * diameter,
          drum,
          'steel',
        ).rotation.z = pi / 2
    }
  part(g, paint, 0, h * 0.36, 0, 1, 1, 1, new RoundedBoxGeometry(w, h * 0.37, d, 1, 0.116), 'paint')
  part(g, gold, 0, h * 0.47, 0, w + 0.05, 0.11, d + 0.07)
  part(g, glass, 0, h * 0.74, -d * 0.04, w * 0.96, h * 0.43, d * 0.91, unit, 'glass')
  part(g, van ? 0xf1dbad : dark, 0, h * 0.96, -d * 0.04, w, 0.19, d * 0.94)
  for (let j = 0; j <= Math.floor(d); j++)
    part(
      g,
      paint,
      0,
      h * 0.73,
      d * 0.91 * (j / Math.floor(d) - 0.54),
      w * 0.98,
      h * 0.42,
      0.09,
      unit,
      'paint',
    )
  for (let k of [-1, 1]) {
    part(g, cream, k * w * 0.34, h * 0.33, d * 0.509, w * 0.19, 0.19, 0.11)
    part(g, red, k * w * 0.34, h * 0.33, -d * 0.509, w * 0.15, 0.18, 0.09)
  }
  part(g, dark, 0, h * 0.25, d * 0.51, w * 0.38, 0.19, 0.08)
  part(g, cream, 0, h * 0.58, 0, w * 0.99, 0.09, d * 0.94)
  if (bus) {
    for (let side of [-1, 1])
      for (let k = -3; k <= 3; k++) {
        const logo = group(g, side * (w * 0.5 + 0.045), 1.39, k * 1.23)
        logo.rotation.y = pi / 2
        part(logo, k % 2 ? green : red, 0, 0, 0, 0.42, 0.42, 0.035).rotation.z = pi / 4
        part(logo, cream, 0, 0, 0, 0.22, 0.22, 0.044).rotation.z = pi / 4
      }
    part(g, red, 0, 1.08, 0, w + 0.04, 0.17, d + 0.06)
  }
}
function link(g, a, b, c, r) {
  let v = b.clone().sub(a),
    m = a.clone().lerp(b, 0.5)
  let p = part(g, c, m.x, m.y, m.z, r, v.length(), r)
  p.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize())
}
function street(scene, obs, id, library) {
  let root = group(scene)
  const art = streets(root, id, { part, group, link, drum, ball })
  const road = ['dust', 'asphalt', 'wood'][id]
  if (id === 2) {
    part(root, 0x185c62, 0, -0.47, 0, 46, 0.2, 6.2, unit, 'water')
    for (const x of [-14, 0, 14]) {
      for (let k = -9; k <= 9; k++)
        part(
          root,
          k % 2 ? 0xffe8d1 : 0xfff8f2,
          x,
          -0.04,
          k * 0.355,
          x === 0 ? 12 : 18,
          0.11,
          0.342,
          unit,
          'wood',
        )
      for (let side of [-1, 1]) {
        part(root, 0x6e442f, x + side * (x === 0 ? 5.9 : 8.9), 0.035, 0, 0.18, 0.15, 6.85)
      }
    }
    for (let j = 0; j < 60; j++)
      part(
        root,
        0x92e5d9,
        Math.random() * 46 - 23,
        -0.35,
        Math.random() * 6 - 3,
        Math.random() * 1.5,
        0.01,
        0.08,
      )
  }
  const floor = new T.Mesh(
    new T.PlaneGeometry(46.4, id === 2 ? 20.2 : 46.4, 68, 68),
    library.get(road),
  )
  const pts = floor.geometry.attributes.position
  const shades = new Float32Array(pts.count * 3)
  for (let i = 0; i < pts.count; i++) {
    const x = pts.getX(i),
      z = -pts.getY(i) + (id === 2 ? 13.1 : 0)
    let shade = 1
    for (const o of obs) {
      const dist = Math.hypot(
        Math.max(0, Math.abs(x - o.x) - o.w * 0.5),
        Math.max(0, Math.abs(z - o.z) - o.d * 0.5),
      )
      shade = Math.min(
        shade,
        1 - 0.55 * Math.exp(-dist * 3) - 0.23 * Math.exp(-dist / Math.min(2.4, o.h * 0.62)),
      )
    }
    const patch = dirt(x * 3, z * 3)
    const [u, v] = surfaces[road].span
    const offset = id === 2 ? 0 : 0.24 * (patch - 0.5)
    floor.geometry.attributes.uv.setXY(i, x / u + offset, -z / v + offset)
    shade *= 0.66 + patch * 0.64
    if (id === 1) {
      const tracks = Math.abs(((Math.abs(x) + 1) % 4) - 2)
      shade *= 1 - 0.24 * Math.exp(-tracks * tracks * 5)
    }
    if (id === 2) shade *= 1.22
    shades.set([shade * (1 + 0.1 * patch), shade, shade * (0.98 - 0.16 * patch)], i * 3)
  }
  floor.geometry.setAttribute('color', new T.BufferAttribute(shades, 3))
  floor.rotation.x = -pi / 2
  floor.receiveShadow = true
  scene.add(floor)
  if (id === 2) {
    // Shallow wet silt along the outside edge of the landing.
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        const silt = new T.PlaneGeometry(1.75, 19.8, 3, 36).rotateX(-pi / 2)
        const p = silt.attributes.position
        for (let i = 0; i < p.count; i++) {
          const k = dirt(p.getZ(i) * 5, side * end * 13)
          p.setY(i, 0.012 + 0.02 * k)
          p.setX(i, p.getX(i) * (1.06 - k * 0.58))
        }
        silt.computeVertexNormals()
        part(root, 0xffffff, side * 22.5, 0, end * 13.2, 1, 1, 1, silt, 'mud')
      }
    }
    floor.position.z = 13.1
    let other = floor.clone()
    other.position.z = -13.1
    other.rotateZ(pi)
    scene.add(other)
  }
  obs.forEach((o, i) => {
    const { x, z, h, w, d, type } = o,
      g = group(root, x, 0, z)
    if (type === 'shop') shop(root, o, i, art)
    else if (type === 'wall' || type === 'dock') {
      if (type === 'dock') {
        // Keep the same solid 1.1 m outer edge. The steps behind it are off-map.
        const edge = -Math.sign(x) * (w * 0.5 - 0.19)
        stone(g, edge, h / 2, 0, 0.38, h, d, 'wood')
        stone(g, edge, h, 0, 0.42, 0.075, d)
      } else {
        if (id !== 0 || w <= 2) {
          stone(g, 0, h / 2, 0, w, h, d)
          stone(g, 0, h, 0, w + 0.05, 0.075, d + 0.04)
        }
        art.barrier(g, o)
      }
    } else if (type === 'sacks') {
      art.sacks(g, o)
    } else if (type === 'crate') {
      for (const [color, coords] of Object.entries(caseParts)) {
        const geo = geometry(coords)
        part(g, parseInt(color, 16), 0, 0, 0, w, h, d, geo)
      }
    } else if (type === 'cargo') {
      art.cargo(g, o, i)
      stone(g, 0, h / 2, 0, w, h, d, 'corrugated')
      for (let k of [-1, 1]) {
        for (let j of [-1, 1]) {
          part(
            g,
            0xa19f95,
            k * (w / 2 - 0.06),
            h / 2,
            j * (d / 2 - 0.06),
            0.161,
            h,
            0.161,
            unit,
            'steel',
          )
        }
        part(g, 0x898984, 0, h / 2 + k * (h / 2 - 0.14), 0, w + 0.05, 0.16, d + 0.06, unit, 'steel')
      }
      for (let j = 0; j < 15; j++)
        part(g, 0x534c43, 0, h / 2, ((j - 7) * d) / 15, w + 0.05, h * 0.95, 0.06, unit, 'steel')
    } else {
      if (x < 0) g.rotation.y = pi
      car(g, type, w, d, h, i)
      art.vehicle(g, o, i)
    }
  })
  for (let s of sites) {
    const ring = new T.Mesh(
      new T.RingGeometry(2.72, 2.95, 64),
      new T.MeshBasicMaterial({ color: gold, side: T.DoubleSide }),
    )
    ring.rotation.x = -pi / 2
    ring.position.set(s.x, 0.025, s.z)
    scene.add(ring)
    const letter = sign(root, s.x, 0.03, 0, 2.7, 1.6, s.label, '#b65120')
    letter.rotation.x = -pi / 2
  }
  for (let side of [-1, 1]) {
    if (id !== 2)
      for (let j = -2; j <= 2; j++) {
        const z = j * 8,
          g = group(root, side * 23.02, 0, z)
        if (j % 2 === 0) art.servicePole(g)
        part(g, 0x52565b, 0, 3.6, 0, 0.19, 7.2, 0.19)
        part(g, dark, 0, 6.85, 0, 0.2, 0.15, 1.8)
      }
    if (id === 2) {
      art.bank(side)
      part(root, 0x285755, side * 50, -0.38, 0, 54, 0.15, 108, unit, 'water')
      const ship = group(root, side * 47, 0, -side * 13)
      art.ferry(ship, side)
      part(ship, green, 0, 0.6, 0, 6, 1.9, 23)
      for (let j = 0; j < 3; j++) {
        part(ship, cream, 0, j * 2 + 1.8, 0, 6, 0.44, 22)
        part(ship, glass, 0, j * 2 + 2.75, 0, 5, 1.55, 21, unit, 'glass')
        for (let k = -10; k <= 10; k += 2) part(ship, cream, 0, j * 2 + 2.75, k, 5.8, 1.6, 0.14)
      }
      part(ship, red, 0, 8, 0, 6, 0.22, 22)
    }
  }
  for (let j = 0; j < (id === 2 ? 0 : 2); j++)
    for (let n = 0; n < 3; n++) {
      const point = (k) =>
        new T.Vector3(
          k * 1.1 - 22,
          7.6 + n * 0.255 - (1.8 + n * 0.51) * Math.sin((k * pi) / 40),
          j * 8 + n * 0.24 + k * 0.17 - 3.5,
        )
      for (let k = 0; k < 40; k++) {
        const a = point(k)
        link(root, a, point(k + 1), dark, 0.055)
        if (n === 0 && k % 2 === 1 && id !== 2 && j === 0) {
          const geo = new T.ConeGeometry(0.27, 0.5, 3)
          const p = part(
            root,
            [red, gold, green, teal, cream][k % 5],
            a.x,
            a.y - 0.22,
            a.z,
            1,
            1,
            0.11,
            geo,
          )
          p.rotation.z = pi + 0.17
        }
      }
    }
  if (id !== 2)
    for (let k of [-1, 1]) {
      let flag = group(root, k * 5, 0, k * 2.8),
        y = id === 0 ? 9 : 6
      part(flag, dark, 0, y - 1, 0, 0.07, 5, 0.07)
      const flagGeo = new T.PlaneGeometry(2.85, 1.63, 24, 10)
      const pos = flagGeo.attributes.position
      for (let j = 0; j < pos.count; j++) {
        const x = pos.getX(j) + 1.425
        pos.setZ(j, 0.12 * x * Math.sin(x * 3.5 + pos.getY(j) * 0.6))
        pos.setY(j, pos.getY(j) - x * 0.14 + 0.13 * Math.sin(x * 3))
      }
      flagGeo.computeVertexNormals()
      const fabric = texture(320, 182, (c) => {
        c.fillStyle = '#01533e'
        c.fillRect(0, 0, 320, 182)
        c.fillStyle = '#ca2f2e'
        c.beginPath()
        c.arc(144, 91, 58, 0, 2 * pi)
        c.fill()
      })
      const banner = new T.Mesh(
        flagGeo,
        new T.MeshLambertMaterial({ map: fabric, side: T.DoubleSide }),
      )
      banner.position.set(1.43, y + 0.39, 0)
      flag.add(banner)
      if (id === 1) {
        const palm = group(root, 20 * k, 0, -10 * k)
        part(palm, 0x815f44, 0, 4.4, 0, 0.57, 9, 0.52, drum)
        for (let n = 0; n < 10; n++) {
          const frond = group(palm, 0, 8.8, 0)
          frond.rotation.y = (n * pi) / 5
          part(frond, n % 2 ? 0x549545 : 0x28784a, 1.7, 0, 0, 4.6, 0.33, 1.12, ball).rotation.z =
            n % 2 ? 0.32 : -0.25
        }
      }
      if (id === 1)
        for (let j = -6; j < 7; j++) part(root, cream, k * 14, 0.015, j * 3, 0.14, 0.02, 1.35)
    }
  // Small details read at walking height and share the static geometry batch.
  for (let i = 0; i < 280; i++) {
    const x = Math.sin(i * 431.09) * 22.9,
      z = Math.cos(i * 58.41) * 22.9
    const size = 0.032 + (i % 10) * 0.011
    part(
      root,
      [0x938772, 0x665741, 0xb6a993, 0x383531][i % 4],
      x,
      0.014,
      z,
      size,
      0.008,
      size * 0.55,
    ).rotation.y = i * 31
  }
  const update = art.finish()
  batch(root, library)
  return update
}
function dispose(scene) {
  scene?.traverse((m) => {
    if (m.isMesh || m.isSprite) {
      if (m.isInstancedMesh) m.dispose()
      if (!m.isSprite) m.geometry.dispose()
      if (!m.material.userData.surface) {
        m.material.map?.dispose()
        m.material.dispose()
      }
    }
    if (m.shadow) m.shadow.dispose()
  })
}
export function graphics(canvas, cfg) {
  const r = new T.WebGLRenderer({ canvas, antialias: cfg.quality !== 0, alpha: false })
  PROFILE: cfg.probe?.attach(r)
  r.shadowMap.enabled = true
  r.shadowMap.type = T.PCFShadowMap
  r.toneMapping = T.ACESFilmicToneMapping
  r.outputColorSpace = T.SRGBColorSpace
  r.shadowMap.autoUpdate = false
  r.autoClear = false
  let scene,
    library,
    updateStreet,
    lights,
    overlay,
    bag,
    models = [],
    fx = [],
    weapon
  let scale = 1,
    slow = 0
  const cam = new T.PerspectiveCamera(72, 1, 0.04, 120),
    hand = new T.PerspectiveCamera(64, 1, 0.015, 4)
  function resize() {
    if (library && library.quality !== cfg.quality) {
      const old = library
      library = materialLibrary(atlasImages, cfg.quality, r.capabilities.getMaxAnisotropy())
      for (const root of [scene, overlay])
        root?.traverse((m) => {
          const key = m.material?.userData.surface
          if (key) m.material = library.get(key)
        })
      old.dispose()
    }
    PROFILE: if (library) cfg.probe?.surfaceMaps(library.textures)
    const w = innerWidth,
      h = innerHeight
    r.setPixelRatio(
      Math.min(
        devicePixelRatio,
        [0.72, 1, 1.65][cfg.quality] * (cfg.quality === 1 ? scale : 1),
        1700 / w,
      ),
    )
    r.setSize(w, h, false)
    cam.aspect = hand.aspect = w / h
    cam.updateProjectionMatrix()
    hand.updateProjectionMatrix()
  }
  function make(obs) {
    scene?.background.dispose()
    dispose(scene)
    library?.dispose()
    scene = new T.Scene()
    library = materialLibrary(atlasImages, cfg.quality, r.capabilities.getMaxAnisotropy())
    lights = lighting(r, scene, obs, cfg.map)
    lights.quality(cfg.lighting ?? 2)
    updateStreet = street(scene, obs, cfg.map, library)
    models = []
    fx = []
    bag = group(scene)
    part(bag, 0x978154, 0, 0.238, 0, 1, 1, 1, new RoundedBoxGeometry(0.81, 0.474, 0.55, 1, 0.104))
    for (let k of [-1, 1])
      part(
        bag,
        dark,
        k * 0.231,
        0.234,
        0,
        1,
        1,
        1,
        new RoundedBoxGeometry(0.065, 0.508, 0.566, 1, 0.034),
      )
    part(bag, gold, 0, 0.263, 0, 0.191, 0.165, 0.56)
    part(bag, dark, 0, 0.519, 0, 1, 1, 1, new T.TorusGeometry(0.134, 0.02, 6, 16))
    batch(bag, library)
    bag.traverse((m) => (m.castShadow = false))
  }
  function load(players, idx) {
    for (const m of models) {
      scene.remove(m.g, m.shadow)
      dispose(m.g)
      dispose(m.shadow)
    }
    models = players.map((p) => human(scene, p, library.get('fabric')))
    models.forEach(({ g }) => g.traverse((m) => (m.castShadow = false)))
    dispose(overlay)
    overlay = new T.Scene()
    lights.equip(overlay)
    weapon = viewmodel(idx, library.get('gunmetal'))
    overlay.add(weapon.gun)
    fx.forEach((g) => {
      scene.remove(g)
      dispose(g)
    })
    fx = []
    resize()
  }
  function draw(g, eye, zoom, dt) {
    if (
      cfg.quality === 1 &&
      (slow = dt > 0.042 ? slow + 1 : Math.max(0, slow - 1)) >= 25 &&
      scale > 0.8
    ) {
      scale = 0.8
      resize()
    }
    lights.quality(cfg.lighting ?? 2)
    const time = g.age
    library.update(time)
    cam.rotation.order = 'YXZ'
    cam.rotation.y = -eye.yaw
    cam.rotation.x = eye.pitch + (eye === g.me ? g.recoil : 0)
    cam.position.set(
      eye.x,
      eye.y +
        1.58 -
        (eye === g.me ? g.crouch * 0.64 : 0) +
        Math.sin(g.stride) * eye.walk * 0.019 * (1 - g.ads),
      eye.z,
    )
    cam.fov = cfg.fov + (43 - cfg.fov) * g.ads
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    updateStreet(cam, cfg.quality)
    models.forEach((m, i) => {
      const p = g.players[i]
      const dx = p.x - eye.x,
        dz = p.z - eye.z
      const far = Math.hypot(dx, dz) > 6
      if (far && blocked(g.obs, eye, p, -0.4, Math.max(p.y, eye.y) + 1.92)) {
        m.g.visible = m.shadow.visible = false
      } else {
        m.animate(time, dt, eye)
        if (m.shadow.visible) lights.contact(m.shadow, p, dt)
      }
    })
    bag.visible = !g.duel && !g.bag.owner
    bag.position.set(g.bag.x, 0.04, g.bag.z)
    for (let i = 0; i < g.zones.length; i++) {
      const z = g.zones[i]
      let f = fx[i]
      if (!f || f.kind !== z.kind) {
        if (f) {
          scene.remove(f)
          dispose(f)
        }
        f = fx[i] = group(scene)
        f.kind = z.kind
        const fire = z.kind === 5
        const plume = texture(144, 144, (c) => {
          let grad = c.createRadialGradient(72, 78, 0, 72, 72, 71)
          grad.addColorStop(0, fire ? '#fffabd' : '#e1ded6')
          grad.addColorStop(0.25, fire ? '#ff9a25bf' : '#cfcbc1ef')
          grad.addColorStop(0.54, fire ? '#f0380c72' : '#beb9b2c3')
          grad.addColorStop(1, fire ? '#9f250000' : '#aea8a000')
          c.fillStyle = grad
          c.fillRect(0, 0, 144, 144)
        })
        for (let j = 0; j < 18; j++) {
          const m = new T.Sprite(
            new T.SpriteMaterial({
              map: plume,
              depthWrite: false,
              blending: fire ? T.AdditiveBlending : T.NormalBlending,
              opacity: fire ? 0.84 : 0.93,
            }),
          )
          m.position.set(
            Math.sin(j * 2.4) * Math.sqrt(j) * 0.54,
            0,
            Math.cos(j * 2.4) * Math.sqrt(j) * 0.54,
          )
          f.add(m)
        }
      }
      f.position.set(z.x, 0, z.z)
      f.visible = true
      f.children.forEach((m, j) => {
        const fire = z.kind === 5
        const h = fire
          ? 1.3 + 0.62 * Math.sin(j * 2 + time * 10)
          : 4.6 + 0.71 * Math.cos(time + j * 7)
        m.scale.set(fire ? 1.18 : 4.2, h, 1)
        m.position.y = fire ? h * 0.28 : 1.43 + 0.51 * Math.sin(time + j * 0.71)
        m.material.rotation = 0.24 * Math.cos(j + time * 4)
      })
    }
    for (let i = g.zones.length; i < fx.length; i++) fx[i].visible = false
    r.clear()
    r.render(scene, cam)
    if (eye !== g.me || !eye.hp) return
    lights.weapon(overlay, cam, dt)
    weapon.pose(g, dt, cam.aspect)
    r.clearDepth()
    r.render(overlay, hand)
  }
  const v = new T.Vector3()
  function project(p, y) {
    v.set(p.x, y, p.z)
    v.project(cam)
    if (v.z > 1 || v.z < 0) return null
    return [((v.x + 1) * innerWidth) / 2, ((1 - v.y) * innerHeight) / 2]
  }
  return {
    resize,
    make,
    load,
    draw,
    project,
    ready: Promise.all([
      ...atlasImages.map((i) => i.decode()),
      document.fonts.load('700 76px Bangla', 'ঢাকা চট্টগ্রাম'),
    ]),
  }
}
