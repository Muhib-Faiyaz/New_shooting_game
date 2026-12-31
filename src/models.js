import { actorShadow } from './lighting'
import { geometry } from './mesh'
import dial from './optic.json'
// Local coordinates in metres. The view model points down -Z, like the camera.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const pi = Math.PI,
  black = 0x272825,
  carbon = 0x43423d,
  metal = 0x555961,
  edge = 0x858783,
  leather = 0x44392f,
  trim = 0x8e704c
const vec = (...a) => new T.Vector3(...a)
function node(parent, x = 0, y = 0, z = 0) {
  const group = new T.Group()
  parent?.add(group)
  group.position.set(x, y, z)
  return group
}
// Bake attachments per joint. Keep the normal and surface tint of each vertex.
function section(parent, material, hi = false) {
  const objects = []
  function add(geometry, color, x, y, z) {
    const a = new T.Object3D()
    a.position.set(x, y, z)
    objects.push({ a, geometry, color })
    return a
  }
  function box(c, x, y, z, w, h, d, r = 0) {
    return add(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), c, x, y, z)
  }
  function oval(c, x, y, z, w, h, d) {
    return add(new T.SphereGeometry(0.5, hi ? 16 : 9, hi ? 10 : 6).scale(w, h, d), c, x, y, z)
  }
  function pipe(c, a, b, r, end = r, n = hi ? 16 : 8) {
    const start = vec(...a),
      stop = vec(...b),
      axis = stop.clone().sub(start)
    let m = add(
      new T.CylinderGeometry(end, r, axis.length(), n),
      c,
      ...start.lerp(stop, 0.5).toArray(),
    )
    m.quaternion.setFromUnitVectors(vec(0, 1, 0), axis.normalize())
    return m
  }
  // Elliptical cross sections for tapered clothing, creases, head and hands.
  function form(c, rows, N = hi ? 18 : 12) {
    const pos = [],
      uv = [],
      index = []
    rows.forEach(([y, rx, rz, x = 0, z = 0, fold = 0], j) => {
      for (let i = 0; i <= N; i++) {
        const t = (2 * pi * i) / N,
          rr = 1 + fold * Math.cos(t * 5 + j)
        pos.push(x + rx * Math.sin(t) * rr, y, z + rz * Math.cos(t) * rr)
        uv.push(i / N, j / (rows.length - 1))
        const n = j * (N + 1) + i
        if (j && i) index.push(n - N - 2, n - N - 1, n, n - N - 2, n, n - 1)
      }
    })
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(index)
    geo.computeVertexNormals()
    return add(geo, c, 0, 0, 0)
  }
  function seal() {
    const geos = objects.map(({ a, geometry, color }) => {
      a.updateMatrix()
      let geo = geometry.index ? geometry.toNonIndexed() : geometry
      geo.applyMatrix4(a.matrix)
      const n = geo.attributes.position.count,
        colors = new Float32Array(n * 3)
      let base = new T.Color(color)
      for (let i = 0; i < n; i++) {
        const shade = hi ? 1 : 0.91 + 0.09 * Math.sin(geo.attributes.position.getY(i) * 42)
        colors.set([base.r * shade, base.g * shade, base.b * shade], i * 3)
      }
      geo.setAttribute('color', new T.BufferAttribute(colors, 3))
      return geo
    })
    let m = new T.Mesh(mergeGeometries(geos), material)
    m.receiveShadow = !hi
    parent.add(m)
    return m
  }
  return { oval, box, pipe, add, form, seal }
}
function finish(map, hi) {
  let mat = hi
    ? new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.56, metalness: 0.24 })
    : new T.MeshLambertMaterial({ vertexColors: true })
  // The metal photograph supplies fine wear and textile mottling over the base colours.
  mat.map = map
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
 vec3 grain=texture2D(map, vMapUv).rgb;
 diffuseColor.rgb*= clamp(.58+grain*3.8,vec3(.57),vec3(1.65));
 `,
    )
    // Fabric and skin pick up diffuse sky at grazing angles. Work in
    // linear light before fog/ACES so team colours stay visible in shade.
    if (!hi)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
       float edge = 1.0 - saturate(dot(normal,normalize(vViewPosition)));
       reflectedLight.indirectDiffuse *= 1.42 + .65 * edge * edge;
       reflectedLight.indirectDiffuse += vec3(.014,.018,.022)*edge*edge;
      `,
      )
  }
  return mat
}
export function human(scene, p, grain) {
  const mat = finish(grain, false),
    g = node(scene),
    body = node(g, 0, 0.94),
    rig = section(body, mat)
  const { pipe, oval, box, form } = rig
  const female = p.char === 1,
    old = p.char === 3
  const skin = [0x945837, 0xad6b47, 0x9d5d3a, 0x986043, 0x814128][p.char],
    hair = old ? 0xbfb9ab : 0x201b19
  const shirt = p.us ? [0x275452, 0xc19244, 0x40566a, 0xb1a893, 0x66604c][p.char] : 0x683432
  const badge = p.us ? 0x1eaaa4 : 0xd33429,
    scarf = p.us ? 0x973937 : 0x792623,
    vest = p.us ? 0x373c36 : 0x473e34,
    pants = p.us ? 0x3d4647 : 0x464135
  form(shirt, [
    [-0.12, 0.12, 0.105],
    [0.03, 0.169, 0.135],
    [0.14, 0.156, 0.114, 0, 0, 0.1],
    [0.34, 0.207, 0.129, 0, -0.034],
    [0.46, 0.22, 0.111, 0, -0.055],
    [0.51, 0.091, 0.09, 0, -0.06],
    [0.52, 0.03, 0.032, 0, -0.06],
  ])
  form(vest, [
    [0.079, 0.156, 0.128],
    [0.105, 0.182, 0.142],
    [0.216, 0.176, 0.154, 0, -0.01],
    [0.35, 0.203, 0.156, 0, -0.03],
    [0.416, 0.195, 0.135, 0, -0.05],
    [0.473, 0.141, 0.101, 0, -0.05],
  ])
  form(black, [
    [-0.012, 0.175, 0.132],
    [0.042, 0.18, 0.134],
  ])
  box(carbon, 0, 0.013, -0.131, 0.082, 0.054, 0.016)
  // Webbing, radio and packs
  box(black, 0, 0.262, 0.116, 0.292, 0.343, 0.115, 0.03)
  box(vest, 0, 0.226, 0.171, 0.258, 0.196, 0.067, 0.024)
  for (let i = 0; i < 4; i++) box(0x57564b, 0, 0.156 + i * 0.045, 0.203, 0.235, 0.019, 0.013)
  for (let j = -1; j <= 1; j++) {
    box(black, j * 0.09, 0.201, -0.159, 0.085, 0.167, 0.075)
    box(vest, j * 0.09, 0.226, -0.199, 0.076, 0.077, 0.013)
    box(carbon, j * 0.09, 0.203, -0.207, 0.052, 0.015, 0.006)
  }
  for (const s of [-1, 1]) {
    box(0x494a40, 0.117 * s, 0.341, 0.043, 0.042, 0.274, 0.217).rotation.x = -0.12
    box(black, s * 0.179, 0.012, 0, 0.059, 0.124, 0.126)
  }
  box(badge, 0, 0.359, 0.179, 0.189, 0.035, 0.007)
  box(badge, 0, 0.362, -0.183, 0.181, 0.036, 0.012)
  box(black, 0.116, 0.418, 0.1, 0.053, 0.138, 0.076)
  pipe(black, [0.116, 0.44, 0.11], [0.139, 0.592, 0.108], 0.006)
  pipe(skin, [0, 0.43, -0.059], [0, 0.61, -0.088], 0.071)
  if (!old) {
    for (let i = 0; i < 3; i++)
      oval(
        i === 1 ? 0x712d21 : scarf,
        0,
        0.494 + i * 0.018,
        -0.064,
        0.305 - i * 0.026,
        0.083,
        0.27 - i * 0.02,
      ).rotation.z = i * 0.1 - 0.08
    pipe(scarf, [-0.099, 0.51, 0.02], [-0.068, 0.293, 0.192], 0.039, 0.027)
  }
  form(skin, [
    [0.535, 0.019, 0.017, 0, -0.151],
    [0.548, 0.057, 0.059, 0, -0.138],
    [0.59, 0.08, 0.099, 0, -0.109],
    [0.66, 0.093, 0.106, 0, -0.105],
    [0.74, 0.092, 0.103, 0, -0.101],
    [0.788, 0.063, 0.067, 0, -0.088],
    [0.81, 0, 0, 0, -0.077],
  ])
  oval(hair, 0, 0.744, -0.081, 0.212, 0.165, 0.236)
  oval(hair, 0, 0.687, -0.021, 0.185, 0.156, 0.108)
  oval(skin, 0, 0.642, -0.21, 0.036, 0.058, 0.031)
  if (!female) {
    oval(hair, 0, 0.568, -0.167, 0.143, old ? 0.156 : 0.085, 0.098)
    oval(hair, 0, 0.61, -0.203, 0.091, 0.02, 0.025)
  }
  if (female) {
    oval(hair, 0, 0.722, 0.025, 0.126, 0.128, 0.139)
    pipe(hair, [0, 0.74, 0.057], [0.025, 0.469, 0.137], 0.052, 0.022)
  }
  if (old)
    form(0xd4cfc0, [
      [0.733, 0.106, 0.122, 0, -0.091],
      [0.789, 0.103, 0.114, 0, -0.092],
      [0.821, 0.028, 0.026, 0, -0.092],
      [0.823, 0, 0, 0, -0.09],
    ])
  else if (p.char === 4) {
    oval(scarf, 0, 0.78, -0.09, 0.222, 0.139, 0.267)
    oval(scarf, 0, 0.75, 0.049, 0.191, 0.017, 0.189)
  } else if (!female)
    form(p.char === 0 ? scarf : hair, [
      [0.709, 0.104, 0.124, 0, -0.096],
      [0.744, 0.105, 0.125, 0, -0.095],
    ])
  for (const s of [-1, 1]) {
    oval(skin, 0.093 * s, 0.65, -0.09, 0.023, 0.069, 0.041)
    oval(black, 0.041 * s, 0.674, -0.201, 0.044, 0.009, 0.012)
    oval(hair, 0.041 * s, 0.691, -0.2, 0.062, 0.012, 0.015).rotation.z = s * 0.15
    if (p.char === 2) oval(0x283032, 0.045 * s, 0.668, -0.209, 0.088, 0.048, 0.035)
    const sh = [s * 0.21, 0.395, -0.05],
      el = [s * (s < 0 ? 0.235 : 0.31), s < 0 ? 0.169 : 0.194, s < 0 ? -0.27 : -0.142],
      wrist = s < 0 ? [0.021, 0.36, -0.503] : [0.111, 0.33, -0.301]
    oval(shirt, ...sh, 0.175, 0.18, 0.179)
    const mid = vec(...sh)
      .lerp(vec(...el), 0.55)
      .toArray()
    pipe(shirt, sh, el, 0.087, 0.066)
    pipe(
      badge,
      mid,
      vec(...mid)
        .lerp(vec(...el), 0.39)
        .toArray(),
      0.083,
      0.079,
    )
    oval(shirt, ...el, 0.135, 0.137, 0.135)
    pipe(skin, el, wrist, 0.065, 0.044)
    oval(black, ...wrist, 0.117, 0.113, 0.152)
  }
  box(black, 0.101, 0.425, -0.395, 0.067, 0.095, 0.55)
  box(carbon, 0.101, 0.445, -0.583, 0.077, 0.086, 0.236)
  box(black, 0.101, 0.352, -0.419, 0.056, 0.158, 0.084).rotation.x = 0.19
  pipe(black, [0.101, 0.449, -0.65], [0.101, 0.449, -0.86], 0.017)
  pipe(carbon, [0.101, 0.51, -0.344], [0.101, 0.51, -0.464], 0.031)
  rig.seal()
  body.scale.x = female ? 0.89 : 1
  const legs = [-1, 1].map((s) => {
    const hip = node(g, s * 0.099, 0.931, 0),
      knee = node(hip, 0, -0.426, 0)
    let thigh = section(hip, mat),
      shin = section(knee, mat)
    thigh.form(pants, [
      [-0.469, 0.052, 0.058, 0, -0.024],
      [-0.403, 0.081, 0.084, 0, -0.021, 0.055],
      [-0.354, 0.073, 0.078, 0, -0.012, 0.093],
      [-0.274, 0.091, 0.1],
      [-0.111, 0.111, 0.123, 0, 0.003, 0.055],
      [-0.036, 0.102, 0.132],
      [0.062, 0.084, 0.111],
      [0.093, 0, 0],
    ])
    thigh.box(pants, s * 0.086, -0.247, 0, 0.055, 0.163, 0.143)
    thigh.box(vest, s * 0.107, -0.197, 0, 0.037, 0.046, 0.155)
    thigh.seal()
    shin.form(pants, [
      [-0.39, 0.059, 0.067],
      [-0.3, 0.078, 0.081, 0, 0, 0.07],
      [-0.24, 0.066, 0.071],
      [-0.156, 0.082, 0.09, 0, 0.014, 0.06],
      [-0.107, 0.087, 0.087, 0, 0, 0.1],
      [-0.057, 0.073, 0.083, 0, -0.009],
      [0.01, 0.08, 0.089, 0, -0.013],
      [0.038, 0.067, 0.073],
    ])
    shin.oval(black, 0, -0.025, -0.079, 0.119, 0.151, 0.065)
    shin.pipe(leather, [0, -0.453, 0], [0, -0.305, 0], 0.069, 0.073)
    shin.oval(leather, 0, -0.435, -0.051, 0.148, 0.113, 0.302)
    shin.oval(black, 0, -0.48, -0.056, 0.159, 0.049, 0.318)
    shin.seal()
    return { hip, knee, s }
  })
  const shadow = actorShadow()
  scene.add(shadow)
  let cycle = p.id,
    blend = 0,
    angle = p.yaw
  function animate(t, dt, view) {
    g.visible = p !== view && p.fall < 3
    shadow.visible = g.visible
    if (!g.visible) return
    const fall = Math.min(1, p.fall * 2.3)
    blend = T.MathUtils.damp(blend, p.walk * (1 - fall), 14, dt)
    cycle += dt * 10.3 * blend
    const shift = Math.sin(cycle)
    angle += Math.atan2(Math.sin(p.yaw - angle), Math.cos(p.yaw - angle)) * Math.min(1, 12 * dt)
    g.rotation.order = 'YXZ'
    g.rotation.y = -angle
    g.rotation.x = -fall * 1.51
    g.position.set(
      p.x,
      p.y - (p.duck || 0) * 0.64 + fall * 0.18 - 0.044 * blend * Math.abs(shift),
      p.z,
    )
    shadow.position.set(p.x, p.y + 0.018, p.z)
    body.rotation.x = -0.072 + p.pitch * 0.42 - blend * 0.1 + Math.sin(t * 2 + p.id) * 0.01
    body.rotation.y = 0.09 + shift * blend * 0.087
    for (const { hip, knee, s } of legs) {
      const step = shift * s,
        flex = Math.max(0, -s * Math.cos(cycle))
      hip.rotation.z = s * 0.099
      hip.rotation.x = 0.14 + s * 0.094 + blend * (0.46 * step + 0.37 * flex)
      knee.rotation.x = -0.22 - blend * (0.11 + flex * 0.75)
    }
  }
  return { g, shadow, animate }
}

export function viewmodel(index, grain) {
  const gun = node(),
    mat = finish(grain, true),
    rig = section(gun, mat, true)
  const { pipe, box, oval, add } = rig
  const long = index === 1 || index === 2,
    shot = index === 2,
    melee = index > 2
  let mag = node(gun),
    slide = node(gun),
    slideRig = section(slide, mat, true)
  const arm = (p, q, s) => {
    const u = vec(...p),
      v = vec(...q)
    const at = (t) => u.clone().lerp(v, t).toArray()
    pipe(0x304342, p, at(0.69), 0.094, 0.059)
    for (let i = 0; i < 6; i++)
      pipe(
        i % 2 ? 0x435450 : 0x364742,
        at(0.39 + i * 0.052),
        at(0.455 + i * 0.052),
        0.071 - i * 0.001,
        0.064 - i * 0.001,
      )
    pipe(leather, at(0.69), at(0.98), 0.052, 0.041)
    pipe(black, at(0.72), at(0.85), 0.055, 0.054)
    pipe(carbon, at(0.79), at(0.82), 0.056, 0.055)
    oval(leather, ...q, 0.093, 0.115, 0.151)
    oval(black, ...at(0.95), 0.104, 0.097, 0.115)
    for (let j = 0; j < 4; j++) {
      const x = q[0] - s * (0.024 - j * 0.002),
        y = q[1] + 0.03 - j * 0.019,
        z = q[2] - 0.042
      const a = [x, y, z],
        b = [x - s * 0.021, y - 0.008, z - 0.016]
      pipe(carbon, a, b, 0.014, 0.012)
      oval(black, ...b, 0.027, 0.028, 0.028)
      pipe(leather, b, [x - s * 0.039, y - 0.008, z - 0.01], 0.012, 0.009)
    }
    oval(carbon, q[0] - s * 0.012, q[1] + 0.04, q[2] + 0.012, 0.044, 0.041, 0.089).rotation.x =
      -0.38
  }
  arm([0.158, -0.264, 0.287], [0.029, -0.09, -0.024], 1)
  if (!melee) {
    const len = long ? 0.356 : 0.243
    box(black, 0, -0.086, -0.016, 0.054, 0.174, 0.081, 0.009).rotation.x = -0.26
    box(black, 0, -0.018, -len * 0.5, 0.074, 0.054, len, 0.008)
    for (let k = 0; k < 8; k++)
      box(carbon, 0, -0.06 - k * 0.012, -0.012 + k * 0.003, 0.059, 0.006, 0.081, 0.002)
    box(carbon, 0, -0.068, -0.092, 0.023, 0.009, 0.09)
    box(black, 0, -0.047, -0.126, 0.024, 0.056, 0.012)
    if (!long) {
      arm([-0.284, -0.298, 0.176], [-0.026, -0.092, -0.068], -1)
      slideRig.box(metal, 0, 0.027, -0.124, 0.064, 0.054, 0.252, 0.008)
      slideRig.box(carbon, 0, 0.032, 0.003, 0.053, 0.042, 0.012, 0.003)
      slideRig.box(black, 0, 0.031, 0.01, 0.035, 0.029, 0.004, 0.002)
      slideRig.pipe(black, [0, 0.028, -0.231], [0, 0.028, -0.26], 0.019)
      for (let s of [-1, 1]) {
        for (let i = 0; i < 8; i++)
          slideRig.box(
            black,
            0.032 * s,
            0.029,
            -0.014 - 0.007 * i,
            0.002,
            0.039,
            0.003,
          ).rotation.x = -0.2
        slideRig.box(black, s * 0.018, 0.058, -0.018, 0.016, 0.018, 0.023, 0.003)
        slideRig.oval(0xffe789, s * 0.018, 0.063, -0.006, 0.006, 0.006, 0.002)
      }
      slideRig.box(black, 0, 0.06, -0.224, 0.007, 0.016, 0.013)
      slideRig.oval(0xffb14c, 0, 0.064, -0.217, 0.005, 0.006, 0.002)
      slideRig.seal()
    } else {
      arm([-0.382, -0.287, 0.033], [-0.041, -0.033, -0.474], -1)
      // Receiver, stock, rail, fasteners, folding sights.
      box(0x47494c, 0, 0.024, -0.172, 0.081, 0.085, 0.365, 0.012)
      for (let i = 0; i < 3; i++) {
        box(0x8a7c64, -0.0411, 0.051, -0.182 - i * 0.004, 0.002, 0.006, 0.002)
      }
      for (let i = 0; i < 7; i++)
        box(0x252627, -0.039, 0.038, -0.265 - i * 0.01, 0.007, 0.023, 0.006, 0.002)
      for (let i = 0; !shot && i < 9; i++) {
        const z = -0.458 - i * 0.011
        pipe(
          i % 3 === 0 ? 0x79684e : 0x937c5c,
          [0, 0.016, z],
          [0, 0.016, z - 0.013],
          0.057,
          0.056,
          12,
        )
      }

      box(carbon, 0, 0.015, 0.065, 0.078, 0.074, 0.14, 0.009)
      pipe(black, [0, 0.012, 0.101], [0, 0.012, 0.299], 0.039)
      box(black, 0, 0.023, 0.184, 0.084, 0.065, 0.183, 0.017)
      box(carbon, 0, 0.067, -0.257, 0.047, 0.009, 0.528)
      for (let i = 0; i < 43; i++)
        box(i % 3 === 0 ? 0x585956 : metal, 0, 0.076, -0.0125 * i, 0.061, 0.012, 0.007)
      for (const s of [-1, 1]) {
        box(black, 0.041 * s, 0.027, -0.192, 0.006, 0.035, 0.196, 0.002)
        box(edge, 0.043 * s, 0.031, -0.158, 0.005, 0.005, 0.123)
        box(carbon, 0.044 * s, 0.011, -0.266, 0.009, 0.021, 0.101, 0.003)
        for (let k = 0; k < 6; k++) {
          const z = -0.025 - 0.055 * k
          pipe(black, [0.04 * s, -0.003, z], [0.046 * s, -0.003, z], 0.006)
          pipe(edge, [0.046 * s, -0.003, z], [0.047 * s, -0.003, z], 0.003, 0.003, 6)
        }
        box(black, 0.04 * s, 0.05, -0.029, 0.038, 0.022, 0.045, 0.004)
      }
      pipe(black, [0, 0.024, -0.34], [0, 0.024, -0.804], shot ? 0.025 : 0.017)
      pipe(carbon, [0, 0.024, -0.781], [0, 0.024, -0.872], 0.026)
      for (let j = 0; j < 4; j++)
        pipe(black, [0, 0.024, -0.793 - j * 0.014], [0, 0.024, -0.799 - j * 0.014], 0.027)
      pipe(shot ? leather : metal, [0, 0.013, -0.347], [0, 0.013, -0.648], 0.054, 0.046, 12)
      for (let i = 0; i < 14; i++) {
        const z = -0.36 - i * 0.019
        if (shot)
          pipe(
            0x674c35,
            [0, 0.013, z],
            [0, 0.013, z - 0.01],
            0.055 - i * 0.0006,
            0.055 - i * 0.0006,
          )
        else
          for (let side of [-1, 1])
            box(black, side * (0.048 - i * 0.0005), 0.026, z, 0.011, 0.013, 0.013, 0.002)
      }
      pipe(black, [0, 0.024, -0.624], [0, 0.024, -0.697], 0.041)
      box(carbon, 0, 0.073, -0.655, 0.031, 0.06, 0.039, 0.006)
      for (let s of [-1, 1]) box(black, s * 0.014, 0.101, -0.656, 0.005, 0.036, 0.023)
      box(metal, 0, 0.101, -0.656, 0.005, 0.034, 0.006)
      if (!shot) {
        const clip = section(mag, mat, true)
        clip.box(0x373b3d, 0, -0.119, -0.217, 0.063, 0.2, 0.105, 0.006).rotation.x = 0.129
        for (let k = 0; k < 4; k++)
          clip.box(black, 0, -0.129, -0.177 - 0.022 * k, 0.065, 0.141, 0.009, 0.002).rotation.x =
            0.129
        clip.box(black, 0, -0.212, -0.234, 0.069, 0.022, 0.111, 0.004)
        clip.seal()
      } else pipe(black, [0, -0.02, -0.64], [0, -0.02, -0.79], 0.021)
      if (shot) {
        for (let s of [-1, 1]) box(black, 0.014 * s, 0.094, -0.112, 0.014, 0.03, 0.019, 0.004)
        for (let i = 0; i < 5; i++)
          pipe(
            i === 0 ? 0xbf9d55 : 0x79382b,
            [-0.045, 0.038, -0.078 - i * 0.029],
            [-0.079, 0.038, -0.078 - i * 0.029],
            0.012,
          )
        box(0xe28a3a, 0, 0.115, -0.665, 0.006, 0.005, 0.01)
      } else {
        box(carbon, 0, 0.09, -0.139, 0.083, 0.026, 0.132, 0.006)
        for (let s of [-1, 1]) {
          box(black, 0.04 * s, 0.11, -0.144, 0.02, 0.06, 0.08, 0.006)
          pipe(metal, [0.04 * s, 0.12, -0.147], [0.061 * s, 0.12, -0.147], 0.019)
          pipe(black, [0.061 * s, 0.12, -0.147], [0.063 * s, 0.12, -0.147], 0.011, 0.011, 8)
        }
        for (const [z, r, c] of [
          [-0.099, 0.051, black],
          [-0.109, 0.05, metal],
          [-0.126, 0.05, carbon],
          [-0.165, 0.051, black],
          [-0.181, 0.05, metal],
        ]) {
          add(new T.TorusGeometry(r, 0.006, 7, 40), c, 0, 0.147, z)
        }
        add(
          new T.CylinderGeometry(0.051, 0.051, 0.083, 40, 1, true).rotateX(pi / 2),
          black,
          0,
          0.147,
          -0.14,
        )
        for (const [color, coords] of Object.entries(dial))
          add(geometry(coords), parseInt(color, 16), 0, 0, -0.14)
        const lens = new T.Mesh(
          new T.CircleGeometry(0.046, 36),
          new T.MeshBasicMaterial({
            color: 0x5da7b8,
            opacity: 0.15,
            transparent: true,
            depthWrite: false,
          }),
        )
        lens.position.set(0, 0.147, -0.108)
        gun.add(lens)
      }
    }
  } else {
    pipe(leather, [0, -0.21, -0.02], [0, 0.12, -0.02], 0.024, 0.023)
    for (let i = 0; i < 18; i++)
      pipe(carbon, [0, -0.194 + i * 0.016, -0.02], [0, -0.187 + i * 0.016, -0.02], 0.025)
    if (index === 3) {
      box(0xb38658, 0, 0.369, -0.023, 0.103, 0.562, 0.052, 0.017)
      box(0x7e3726, 0, 0.258, 0.005, 0.09, 0.129, 0.002)
    } else {
      const blade = new T.Shape()
      blade.moveTo(-0.025, 0.1)
      blade.lineTo(-0.087, 0.588)
      blade.lineTo(0.069, 0.64)
      blade.quadraticCurveTo(0.025, 0.39, 0.023, 0.1)
      blade.closePath()
      add(
        new T.ExtrudeGeometry(blade, {
          depth: 0.008,
          bevelThickness: 0.003,
          bevelSize: 0.003,
          bevelSegments: 1,
        }),
        edge,
        0,
        0,
        -0.026,
      )
    }
  }
  rig.seal()
  const flame = node(gun, 0, 0.024, long ? -0.88 : -0.27)
  for (let i = 0; i < 7; i++) {
    const flare = new T.Mesh(
      new T.ConeGeometry(0.032, 0.14 + Math.random() * 0.12, 6),
      new T.MeshBasicMaterial({
        color: i % 2 ? 0xffb52b : 0xfff1be,
        transparent: true,
        opacity: 0.72,
        blending: T.AdditiveBlending,
      }),
    )
    flare.rotation.x = -pi / 2 + 0.5 * Math.cos(i)
    flare.rotation.z = 0.44 * Math.sin(i)
    flame.add(flare)
  }
  const glow = new T.PointLight(0xff9c49, 0, 1.05)
  glow.position.set(-0.12, 0.19, -0.56)
  gun.add(glow)
  let motion = 0,
    run = 0
  function pose(g, dt, aspect) {
    const t = g.age,
      kick = g.kick,
      a = g.ads,
      phase = 1 - g.reload / g.reloadDuration,
      reload = Math.sin(pi * phase) ** 2
    run = T.MathUtils.damp(run, g.running ? 1 : 0, 12, dt)
    motion = T.MathUtils.damp(motion, g.me.walk, 10, dt)
    const idle = (1 - a) * (Math.sin(t * 2) * 0.0022 + motion * 0.007 * Math.sin(g.stride))
    const low = long ? 0.21 : 0.174,
      aim = shot ? 0.116 : long ? 0.147 : 0.069
    const grip = long ? 0.23 : 0.42
    gun.position.set(
      (1 - a) * (Math.min(1, aspect) * 0.178 + motion * Math.sin(g.stride * 0.5) * 0.012) + g.swayX,
      -low + (low - aim) * a + idle - reload * 0.1 - run * 0.046 + kick * 0.009 + g.swayY,
      -grip + a * (long ? 0.091 : 0.045) + kick * 0.03 - reload * 0.122,
    )
    gun.rotation.set(
      (1 - a) * (melee ? -0.29 : 0.075) + kick * (melee ? -1.32 : 0.122) + reload * 0.42,
      (1 - a) * (long ? 0.166 : 0.204) + reload * 0.14 + (melee ? kick * 0.74 : 0),
      reload * 0.89 +
        (melee ? -0.15 : 0) +
        run * 0.48 -
        0.028 * motion * Math.sin(g.stride * 0.5) * (1 - a),
    )
    mag.position.y = -0.32 * Math.sin(pi * phase) ** 6
    slide.position.z = 0.034 * kick
    flame.visible = !melee && kick > 0.78
    flame.rotation.z = t * 75
    glow.intensity = flame.visible ? 0.86 : 0
  }
  return { gun, pose }
}
