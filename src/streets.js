import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { streetAtlas, shops, lines, routes } from './street-atlas'
const pi = Math.PI,
  iron = 0x383934,
  brass = 0xc89450,
  linen = 0xead6a3,
  teak = 0x794326,
  tar = 0x252722
const dyes = [0xb33431, 0x10786a, 0xdd8d30, 0x345a83, 0x8b3457]
const vec = (...p) => new T.Vector3(...p)

// Small non-shadow-casting details only. Cull by ten-metre cell, then
// compact visible instances into a single draw per primitive. Main silhouettes
// remain in the static world batch at all distances.
function details() {
  const ranges = [10, 16, 22],
    pending = [],
    batches = []
  function add(parent, color, x, y, z, w, h, d, round = false, angle = 0) {
    const item = new T.Object3D()
    item.position.set(x, y, z)
    item.scale.set(w, h, d)
    item.rotation.z = angle
    parent.add(item)
    pending.push({ item, color, round })
  }
  function finish(root) {
    root.updateMatrixWorld(true)
    for (const round of [false, true]) {
      const list = pending.filter((p) => p.round === round)
      if (!list.length) continue
      const mesh = new T.InstancedMesh(
        round ? new T.IcosahedronGeometry(0.53, 0) : new T.BoxGeometry(),
        new T.MeshLambertMaterial(),
        list.length,
      )
      const cells = new Map()
      for (const { item, color } of list) {
        const matrix = item.matrixWorld.clone(),
          pos = new T.Vector3().setFromMatrixPosition(matrix)
        const key = Math.floor(pos.x / 10) + ',' + Math.floor(pos.z / 10)
        if (!cells.has(key)) cells.set(key, { bounds: new T.Box3(), items: [], visible: false })
        const cell = cells.get(key)
        cell.bounds.expandByPoint(pos)
        cell.items.push({ matrix, color: new T.Color(color) })
        item.removeFromParent()
      }
      for (const cell of cells.values()) cell.bounds.expandByScalar(1.8)
      mesh.count = 0
      mesh.frustumCulled = false
      mesh.receiveShadow = true
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      root.add(mesh)
      batches.push({ mesh, cells })
    }
    pending.length = 0
  }
  const frustum = new T.Frustum(),
    vp = new T.Matrix4()
  function update(cam, quality) {
    frustum.setFromProjectionMatrix(
      vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    )
    for (const { mesh, cells } of batches) {
      let changed = false
      for (const cell of cells.values()) {
        const active =
          cell.bounds.distanceToPoint(cam.position) < ranges[quality] &&
          frustum.intersectsBox(cell.bounds)
        if (active !== cell.visible) changed = true
        cell.visible = active
      }
      if (!changed) continue
      let n = 0
      for (const cell of cells.values())
        if (cell.visible)
          for (const { matrix, color } of cell.items) {
            mesh.setMatrixAt(n, matrix)
            mesh.setColorAt(n++, color)
          }
      mesh.count = n
      mesh.visible = n > 0
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }
  return { add, finish, update }
}

export function streets(root, map, { part, group, link, drum, ball }) {
  const atlas = streetAtlas(),
    panel = atlas.panel,
    small = details(),
    detail = small.add
  function rope(g, a, b, sag, colour = iron, r = 0.023, steps = 10) {
    let p = vec(...a)
    for (let i = 1; i <= steps; i++) {
      const t = i / steps,
        q = vec(...a).lerp(vec(...b), t)
      q.y -= 4 * t * (1 - t) * sag
      link(g, p, q, colour, r)
      p = q
    }
  }
  function front(f, o, index, j, width, b, storey, floors) {
    const seed = index * 5 + j * 3 + (o.x > 0 ? 2 : 1)
    const counter = map === 1 && o.h < 5
    const market = map === 0 && (seed % 5 === 0 || (o.x === -10 && o.z === 11 && j === 1))
    const tea =
      !counter && !market && (seed % 6 === 2 || (map === 0 && o.x === 8 && o.z === 11 && j === 3))
    const riverside = [
      ['নোঙর মৎস্যঘর', '#245268'],
      ['পদ্মা জালঘর', '#874031'],
      ['ঢেউ নৌভ্রমণ', '#206354'],
    ]
    const art = counter
      ? ['টিকিট কাউন্টার', '#125557']
      : tea
        ? o.x === 8
          ? shops[1]
          : ['কদমতলা চা ঘর', '#923d29']
        : market
          ? shops[0]
          : map === 2
            ? riverside[seed % 3]
            : shops[2 + (seed % (shops.length - 2))]
    const y = storey * 0.855
    panel(f, art, 0, y, b + 0.051, width * 0.982, storey * 0.286)
    for (const k of [-1, 1])
      part(f, iron, 0, y + k * storey * 0.145, b + 0.054, width, 0.047, 0.095)
    if (market || tea || counter) {
      const w = width * 0.76,
        h = storey * 0.626
      panel(f, counter ? 'tickets' : market ? 'market' : 'tea', 0, h * 0.5 + 0.08, b + 0.133, w, h)
      part(f, teak, 0, 0.1 + h * 0.36, b + 0.16, w, 0.083, 0.216)
      for (const k of [-1, 1])
        part(f, teak, k * w * 0.5, h * 0.5 + 0.08, b + 0.145, 0.106, h, 0.098)
      if (market)
        for (let k = 0; k < 6; k++) {
          const x = w * ((k + 0.5) / 6 - 0.5)
          part(f, brass, x, h * 0.38, b + 0.194, w * 0.155, 0.106, 0.113)
          for (let i = 0; i < 11; i++)
            detail(
              f,
              [0x9eb438, 0xff8b13, 0xd9361b, 0x4c952b, 0xf4c031, 0x538336][k],
              x + w * 0.022 * ((i % 6) - 2.5),
              h * 0.38 + 0.125 + 0.103 * Math.floor(i / 6),
              b + 0.182,
              0.141,
              0.148,
              0.13,
              true,
            )
        }
      if (tea)
        for (let i = 0; i < 8; i++)
          detail(
            f,
            i % 3 ? linen : 0x942c22,
            (i - 3) * 0.18,
            h * 0.36 + 0.22,
            b + 0.198,
            0.095,
            0.15,
            0.09,
          )
    } else {
      // Roller rail, recessed handle and torn playbills, all inside the kerb.
      detail(f, iron, 0, 0.22, b + 0.037, width * 0.71, 0.063, 0.047)
      detail(f, brass, -width * 0.13, 0.34, b + 0.067, 0.21, 0.047, 0.064)
    }
    if (seed % 3 !== 1) panel(f, 'poster', width * 0.442, 1.37, b + 0.084, width * 0.093, 0.64)
    if (floors > 1 && seed % 2 === 0) {
      const sy = storey * 1.44
      part(f, 0xada995, width * 0.296, sy, b + 0.197, 0.89, 0.57, 0.36)
      part(f, 0x42423d, width * 0.31, sy, b + 0.386, 0.453, 0.028, 0.453, drum).rotation.x = pi / 2
      for (let i = -3; i <= 3; i++)
        detail(f, 0x9e9b91, width * 0.31, sy + i * 0.055, b + 0.413, 0.435, 0.015, 0.02)
      for (let k = -3; k <= 3; k++)
        detail(f, tar, k * 0.117, sy, b + 0.077, 0.021, storey * 0.39, 0.033)
      if (seed % 4 === 0) {
        rope(
          f,
          [-width * 0.39, storey * 1.41, b + 0.73],
          [width * 0.38, storey * 1.41, b + 0.73],
          0.17,
          tar,
          0.018,
          6,
        )
        for (let k = -2; k <= 2; k++)
          part(
            f,
            dyes[(k + seed + 2) % 5],
            k * 0.52,
            storey * 1.41 - 0.49 + 0.034 * k * k,
            b + 0.74,
            0.451,
            0.69,
            0.038,
          ).rotation.z = Math.sin(k + seed) * 0.09
      }
    }
    // A shallow, striped cloth valance hangs from the awning, above head height.
    if ((j + index) % 3 !== 0) {
      panel(
        f,
        'cloth' + (seed % 4),
        0,
        Math.max(2.4, storey * 0.642) - 0.216,
        b + 1.258,
        width * 0.912,
        0.184,
      )
    }
  }
  function vehicle(g, o, i) {
    const { w, d, type } = o
    if (type === 'bus') {
      const id = (i + Number(o.x > 0)) % 4
      for (const s of [-1, 1]) {
        const side = group(g, s * w * 0.5, 0, -0.3)
        side.rotation.y = (s * pi) / 2
        panel(side, lines[id], 0, 1.43, 0.082, 3.84, 0.68)
        panel(side, [routes[id], '#efe2bb', '#283337'], 1.36, 2.91, 0.01, 3.08, 0.42)
        for (const y of [1.86, 2.75, 3.29])
          part(side, y === 2.75 ? iron : linen, 0, y, 0, 9.26, 0.04, 0.059)
        part(side, 0x313534, 0, 0.805, 0, 9.65, 0.076, 0.052)
        for (let k = -4; k <= 4; k++) {
          detail(side, iron, k * 1.01, 0.914, 0.041, 0.024, 0.53, 0.017)
          detail(side, linen, k * 1.01 + 0.12, 1.07, 0.052, 0.132, 0.038, 0.029)
        }
        for (let k = 0; k < 4; k++)
          detail(side, tar, -4.38, 0.82 + k * 0.062, 0.038, 0.69, 0.033, 0.031)
        // Luggage rack and rain rails stay within the existing bus silhouette.
        part(side, iron, 0, 3.495, -0.24, 8.48, 0.055, 0.044)
        const end = group(g, 0, 0, s * d * 0.5)
        if (s < 0) end.rotation.y = pi
        part(end, iron, 0, 2.6, -0.061, w * 0.956, 1.48, 0.119)
        for (const k of [-1, 1])
          part(
            end,
            0x254454,
            k * w * 0.222,
            2.39,
            0.004,
            w * 0.432,
            0.81,
            0.017,
            undefined,
            'glass',
          )
        panel(end, [routes[id], '#222929', '#ffd273'], 0, 3.06, 0.021, w * 0.84, 0.48)
        part(end, tar, 0, 0.729, 0.024, w * 0.94, 0.145, 0.106)
        for (const k of [-1, 1]) {
          part(end, 0xe4d195, k * 1.08, 0.979, 0.044, 0.428, 0.139, 0.06)
          part(end, 0xb13222, k * 1.41, 0.979, 0.044, 0.16, 0.165, 0.06)
          part(end, tar, k * 1.64, 2.67, 0.041, 0.147, 0.412, 0.092)
          detail(end, iron, k * 0.61, 2.16, 0.031, 0.946, 0.035, 0.026, false, k * 0.23)
        }
        panel(end, 'grille', 0, 1.13, 0.04, 1.41, 0.47)
        panel(end, ['ঢাকা মেট্রো', '#20634e'], 0, 0.785, 0.083, 0.69, 0.186)
      }
    } else if (type === 'rickshaw' || type === 'cng') {
      panel(
        g,
        [type === 'cng' ? 'নগর সেবা' : 'রঙের মেলা', '#9b291f'],
        0,
        1.26,
        -1.542,
        w * 0.72,
        0.33,
        pi,
      )
      for (let k = -3; k <= 3; k++)
        part(g, k % 2 ? linen : dyes[i % 5], k * 0.236, 1.994, -0.35, 0.207, 0.042, 1.65)
    }
  }
  // Slightly compressed jute parcels with sewn ends, stacked to the actual
  // cover height. The central pile has more rows to avoid metre-tall sacks.
  const parcel = map === 2 ? new RoundedBoxGeometry(1, 1, 1, 1, 0.26) : null
  function sacks(g, { w, h, d }) {
    const layers = Math.round(h / 0.38),
      cols = Math.round(w / 0.87)
    const width = w / cols,
      height = h / layers
    for (let j = 0; j < layers; j++)
      for (let k = 0; k < cols; k++) {
        const y = height * (j + 0.5),
          x = (k - (cols - 1) * 0.5) * width
        const tone = [0x876838, 0xa88554, 0x9d743d, 0x746043][(j + 3 * k) % 4]
        part(g, tone, x, y, 0, width * 1.02, height * 1.03, d, parcel, 'fabric')
        for (const side of [-1, 1]) {
          const end = group(g, x, y, side * d * 0.5)
          if (side < 0) end.rotation.y = pi
          detail(end, 0x58402b, 0, 0, 0.004, width * 0.61, 0.021, 0.019)
          for (const a of [-1, 1])
            detail(
              end,
              (j + k) % 3 === 0 ? 0x77372a : 0x456154,
              a * 0.142 * width,
              0.003,
              0.006,
              0.032,
              height * 0.46,
              0.018,
            )
        }
      }
  }
  function cargo(g, o, i) {
    for (const s of [-1, 1]) {
      const f = group(g, 0, 0, s * o.d * 0.5)
      if (s < 0) f.rotation.y = pi
      for (let k = -1; k <= 1; k++)
        part(f, 0x838177, k * o.w * 0.31, o.h * 0.5, 0.038, 0.054, o.h * 0.88, 0.052)
      panel(
        f,
        [i % 2 ? 'জলতরী নৌসেবা' : 'নদীপথ পণ্যঘর', i % 2 ? '#184e62' : '#884029'],
        0,
        2.29,
        0.071,
        o.w * 0.69,
        0.67,
      )
      panel(f, 'net', -o.w * 0.232, 1.05, 0.074, o.w * 0.34, 1.19)
      for (let k = 0; k < 5; k++)
        detail(
          f,
          k % 2 ? linen : 0xe67227,
          -o.w * 0.38 + k * 0.26,
          1.65,
          0.118,
          0.153,
          0.149,
          0.11,
          true,
        )
      for (let j = 0; j < 3; j++)
        detail(f, brass, o.w * 0.225, 0.93 + j * 0.214, 0.113, 1.06, 0.047, 0.082)
    }
    for (const s of [-1, 1]) {
      const side = group(g, s * o.w * 0.5, 0, 0)
      side.rotation.y = (s * pi) / 2
      panel(
        side,
        i % 2 ? ['মেঘনা ঘাট', '#2a5759'] : ['জলযাত্রা', '#284262'],
        0,
        2.1,
        0.056,
        3.14,
        0.72,
      )
      panel(side, 'poster', 1.31, 1.23, 0.065, 1.23, 0.655)
    }
  }
  function servicePole(g) {
    part(g, 0x6b685f, 0, 5.16, 0, 0.87, 1.28, 0.72, drum)
    for (let k of [-1, 1]) {
      part(g, iron, 0, 5.18 + k * 0.46, 0, 1.01, 0.098, 0.844)
      for (let j = -1; j <= 1; j++)
        part(g, 0x79593a, k * 0.21, 5.96, j * 0.184, 0.085, 0.31, 0.085, drum)
      rope(g, [0, 6.92, k * 0.69], [0, 6.08, k * 0.23], 0.21, tar, 0.042, 4)
    }
  }
  function bazar() {
    // Festoon strings span the existing roof line, clear of player sightlines.
    for (const z of [-14, 14]) {
      rope(root, [-7, 6.31, z], [5.3, 6.71, z], 1.18, tar, 0.025, 18)
      for (let i = 1; i < 19; i++) {
        const t = i / 19
        const m = part(
          root,
          dyes[i % 5],
          -7 + 12.3 * t,
          6.31 + 0.4 * t - 4 * t * (1 - t) * 1.18 - 0.24,
          z,
          0.48,
          0.49,
          0.076,
          new T.ConeGeometry(0.51, 1, 3),
        )
        m.rotation.z = pi + 0.1 * Math.sin(i)
      }
    }
  }
  function roads() {
    for (const side of [-1, 1]) {
      // Flat channel grates, with no change to the movement plane.
      const x = side * (map === 0 ? 4.59 : 15.35)
      for (const z of [-11, 11]) {
        const grate = group(root, x, 0, z)
        for (let i = -2; i <= 2; i++) {
          const strip = group(grate, 0, 0.009, i * 1.62)
          strip.rotation.x = -pi / 2
          strip.rotation.z = pi / 2
          panel(strip, 'grille', 0, 0, 0, 1.61, 0.26)
        }
      }
      if (map === 1) {
        for (let j = -5; j <= 5; j++) {
          part(root, 0xcac2a0, j * 0.87, 0.009, side * 17.64, 0.465, 0.012, 1.64)
          part(root, 0xd1a245, j * 0.86, 0.011, side * 18.92, 0.8, 0.014, 0.11)
        }
        for (let i = 0; i < 6; i++)
          part(root, linen, side * 5.58, 0.009, -15 + i * 6, 0.11, 0.013, 2.73)
      }
    }
  }
  function barrier(g, o) {
    if (map === 1) {
      for (const s of [-1, 1]) {
        const face = group(g, 0, 0, s * (o.d / 2 + 0.01))
        face.rotation.y = s < 0 ? pi : 0
        for (let j = 0; j < 9; j++)
          part(
            face,
            j % 2 ? tar : 0xe3b546,
            ((j - 4) * o.w) / 9,
            o.h * 0.63,
            0,
            o.w / 9,
            0.38,
            0.021,
          )
      }
    } else if (map === 0 && o.w > 2) {
      // A closed timber barrow occupies the full low cover volume.
      part(g, 0x483326, 0, o.h * 0.5, 0, o.w, o.h, o.d, undefined, 'wood')
      for (let k = 0; k < 5; k++) {
        const x = o.w * ((k + 0.5) / 5 - 0.5)
        part(g, 0x855430, x, 1, 0, o.w * 0.19, 0.22, o.d + 0.01)
        for (let j = 0; j < 7; j++)
          detail(
            g,
            k % 2 ? 0x628633 : 0xe59833,
            x + ((j % 4) - 1.5) * 0.187,
            1.057,
            j < 4 ? -0.164 : 0.178,
            0.19,
            0.132,
            0.2,
            true,
          )
      }
      for (const s of [-1, 1]) {
        const f = group(g, 0, 0, s * (o.d * 0.5 + 0.024))
        f.rotation.y = s < 0 ? pi : 0
        part(f, 0x34281e, 0, 0.343, 0, o.w, 0.68, 0.026)
        for (let j = 0; j < 3; j++)
          part(f, j % 2 ? teak : 0x94633e, 0, 0.694 + j * 0.101, 0, o.w, 0.084, 0.06)
        for (let j = -2; j <= 2; j++)
          part(f, brass, j * o.w * 0.195, 0.87, 0.043, 0.054, 0.439, 0.041)
        for (const k of [-1, 1]) {
          const x = k * o.w * 0.29
          part(f, tar, x, 0.36, 0.053, 1, 1, 1, new T.TorusGeometry(0.327, 0.036, 5, 18))
          for (let j = 0; j < 7; j++)
            detail(f, 0x716753, x, 0.36, 0.056, 0.625, 0.017, 0.02, false, (j * pi) / 7)
          part(f, iron, x, 0.36, 0.06, 0.107, 0.093, 0.107, drum).rotation.x = pi / 2
        }
      }
    }
  }
  function palm(g, x, y, z, height) {
    const trunk = group(g, x, y, z)
    trunk.rotation.z = Math.sin(x + z) * 0.095
    part(trunk, 0x786047, 0, height * 0.5, 0, 0.29, height, 0.29, drum)
    for (let i = 0; i < 11; i++) {
      const branch = group(trunk, 0, height, 0)
      branch.rotation.y = i * 2.4
      branch.rotation.z = 0.19 + 0.48 * Math.sin(i * 4.95)
      const col = [0x526622, 0x395927, 0x698333][i % 3]
      part(branch, col, 0.85, 0.18, 0, 2.27, 0.19, 0.66, ball).rotation.z = 0.21
      part(branch, col, 2.27, -0.24, 0, 1.94, 0.156, 0.49, ball).rotation.z = -0.72
    }
  }
  function boat(g, kind) {
    // Sweep timber ribs into a tapered hull with high, pointed ends.
    const hull = new T.BoxGeometry(1, 1, 1, 1, 1, 16)
    const pos = hull.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const z = 2 * pos.getZ(i),
        y = pos.getY(i)
      pos.setXYZ(
        i,
        pos.getX(i) * (1.95 + 0.81 * y) * (1 - 0.96 * z * z),
        y * 0.89 + 0.49 * Math.pow(z, 4),
        z * 4.75,
      )
    }
    hull.computeVertexNormals()
    part(g, 0x543223, 0, 0.035, 0, 1, 1, 1, hull)
    for (let i = -5; i <= 5; i++) {
      const z = i * 0.79
      part(
        g,
        i % 2 ? 0x89573b : 0xa2764b,
        0,
        0.5 + 0.49 * (z / 4.75) ** 4,
        z,
        2.27 * (1 - 0.96 * (z / 4.75) ** 2),
        0.079,
        0.68,
      )
    }
    for (const side of [-1, 1])
      for (let j = -8; j < 8; j++) {
        const pt = (t) => vec(side * 1.16 * (1 - 0.96 * t * t), 0.57 + 0.49 * t ** 4, t * 4.75)
        link(g, pt(j / 8), pt((j + 1) / 8), brass, 0.067)
      }
    // Round split-bamboo shelter with canvas and binding bands.
    for (let i = -2; i <= 2; i++) {
      const roof = new T.CylinderGeometry(1.03, 1.03, 0.53, 12, 1, false, -pi / 2, pi)
      roof.rotateX(-pi / 2)
      part(
        g,
        i === -2 || i === 2 ? teak : kind ? 0xc18a42 : 0x26716a,
        0,
        0.63,
        0.37 + i * 0.536,
        1,
        1,
        1,
        roof,
      )
    }
    part(g, teak, -0.64, 1.99, -1.6, 0.072, 3.02, 0.072, drum)
    part(g, kind ? 0xc82a1d : 0xeabf46, -0.64, 3.27, -1.91, 0.032, 0.35, 0.62)
    for (const s of [-1, 1]) part(g, 0x48412e, s * 0.45, 0.76, -2.36, 0.59, 0.56, 0.59, drum)
    rope(g, [-0.64, 3.36, -1.6], [0, 1, 4.45], 0.37, brass, 0.03)
  }
  function bank(side) {
    // All shore scenery is outside |x| = 23. The parapet facing the
    // playable space keeps the original cover height and inner face.
    const g = group(root)
    if (side < 0) g.rotation.y = pi
    for (let i = 0; i < 7; i++) stoneStep(23.54 + i * 0.36, 1.06 - 0.205 * i)
    function stoneStep(x, y) {
      part(g, 0xb5a48c, x, y - 0.12, 0, 0.38, 0.21, 7.6)
    }
    for (const z of [-16, -6, 10, 19]) {
      const pile = group(g, 23.65, 0, z)
      part(pile, teak, 0, 0.71, 0, 0.29, 2.19, 0.29, drum)
      for (let i = 0; i < 4; i++) part(pile, brass, 0, 1.38 + 0.061 * i, 0, 0.33, 0.046, 0.33, drum)
      if (z !== 19) {
        const b = group(g, z === -6 ? 29 : 26.6, 0, z)
        b.rotation.y = z * 0.009
        boat(b, z !== 10)
        rope(g, [23.65, 1.42, z], [b.position.x, 1, z + 4.56], 0.46, brass, 0.063)
      }
    }
    part(g, 0x897e4a, 64, -0.05, 0, 9, 1, 110)
    for (let i = -11; i <= 11; i++) {
      const h = 4 + Math.sin(i) * 1.54
      part(g, i % 2 ? 0x536733 : 0x395c37, 63, h * 0.43, i * 4.4, 8, h, 7, ball)
      if (i % 3 === 0) palm(g, 60, 0, i * 4.4, h + 2.5)
    }
    for (const z of [-21, 22]) palm(g, 24.34, 0, z, 6.93)
    for (const z of [-8, 6]) {
      const net = group(g, 23.45, 0, z)
      net.rotation.y = -pi / 2
      panel(net, 'net', 0, 1.37, 0.1, 2.03, 0.77)
      for (const k of [-1, 1]) part(net, teak, k, 1.12, 0, 0.067, 2.02, 0.067, drum)
      for (let j = 0; j < 9; j++)
        detail(net, j % 2 ? 0xe27023 : linen, j * 0.242 - 0.968, 1.73, 0.14, 0.12, 0.12, 0.12, true)
    }
  }
  function ferry(g, s) {
    panel(g, ['মেঘলা নদী', '#1b524f'], -s * 3.026, 1.12, 0, 5.3, 0.85, (-s * pi) / 2)
    for (let j = 0; j < 3; j++) {
      part(g, 0x2d4845, -s * 2.99, j * 2 + 2.32, 0, 0.044, 0.064, 21.81)
      for (let i = -8; i <= 8; i += 4)
        part(
          g,
          0xc5401a,
          -s * 3.01,
          j * 2 + 2.26,
          i,
          1,
          1,
          1,
          new T.TorusGeometry(0.243, 0.068, 6, 15),
        ).rotation.y = pi / 2
    }
  }
  function landing() {
    for (const side of [-1, 1]) {
      const g = group(root, -side, 0, side * 10)
      if (side < 0) g.rotation.y = pi
      // Two signposts fixed on the existing roofs, not on the road.
      for (const k of [-1, 1]) {
        part(g, teak, k * 6.92, 4.62, 0, 0.135, 2.89, 0.135, drum)
        part(g, linen, k * 6.92, 5.95, 0, 0.174, 0.125, 0.174, drum)
        part(g, dyes[side + 1], k * 6.92 + 0.465, 5.64, 0, 0.93, 0.464, 0.04)
        rope(g, [k * 6.92, 5.23, 0], [k * 2.45, 4.77, 0], 0.31, brass, 0.042)
        rope(g, [k * 6.92, 5.69, 0], [k * 6.92, 3.18, 2.43], 0.17, brass, 0.032)
      }
      for (const h of [3.78, 4.88]) part(g, 0x4b3526, 0, h, 0, 14.34, 0.115, 0.145)
      for (const k of [-1, 1])
        panel(g, ['মেঘনা নৌঘাট', '#145768'], 0, 4.32, k * 0.06, 5.06, 1.03, k > 0 ? 0 : pi)
    }
    for (const k of [-1, 1]) {
      palm(root, k * 13, 0, -k * 24, 11.2)
      palm(root, k * 7, 0, -k * 23.63, 10.36)
      palm(root, k * 4.5, 0, -k * 23.51, 8.56)
    }
  }
  function background() {
    for (const s of [-1, 1]) {
      for (const axis of [0, 1])
        for (let i = -2; i <= 2; i++) {
          const h = 13 + ((i * i * 7 + 5 * s + 8) % 9)
          const building = axis ? group(root, 36 * s, 0, i * 10) : group(root, i * 10, 0, 34 * s)
          if (axis) building.rotation.y = (-s * pi) / 2
          else if (s > 0) building.rotation.y = pi
          part(
            building,
            [0xb19782, 0xb5b5a4, 0x899995][(i + 3) % 3],
            0,
            h / 2,
            0,
            9.4,
            h,
            6,
            undefined,
            'concrete',
          )
          part(building, 0x75695a, 0, h, 0, 9.72, 0.231, 6.47)
          if (i % 2) part(building, tar, 1.58, h + 0.85, 0, 1.92, 1.7, 1.92, drum)
          for (let j = 9; j < h - 0.94; j += 2.44) {
            part(building, 0x72655a, 0, j - 0.82, 3.04, 9.46, 0.159, 0.32)
            for (let k = -2; k <= 2; k++)
              part(building, 0x333f40, k * 1.7, j, 3.04, 1.1, 1.44, 0.06)
          }
        }
      if (map === 1) {
        // Roadside waiting shelter attached to a boundary shop.
        const stop = group(root, s * 22.92, 0, 10 * s)
        stop.rotation.y = (-s * pi) / 2
        part(stop, 0x18595f, 0, 3.36, 0.92, 6.02, 0.134, 1.96)
        panel(stop, ['যাত্রী ছাউনি', '#18595f'], 0, 3.15, 1.93, 5.75, 0.62)
        for (const k of [-1, 1]) part(stop, iron, k * 2.8, 1.65, 0.045, 0.12, 3.34, 0.11)
        part(stop, 0x945132, 0, 0.51, 0.075, 5.46, 0.112, 0.248)
      }
    }
  }
  function finish() {
    if (map === 2) landing()
    else background()
    if (map === 0) bazar()
    if (map !== 2) roads()
    atlas.finish(root)
    small.finish(root)
    return small.update
  }
  return { front, vehicle, sacks, cargo, servicePole, barrier, bank, ferry, finish }
}
