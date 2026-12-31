export const sites = [
  { x: -14, z: 0, label: 'A' },
  { x: 14, z: 0, label: 'B' },
]
export const limit = 23
export function layout(id) {
  const obs = []
  const add = (type, x, z, w, d, h) =>
    obs.push({ type, x, z, w, d, h, l: x - w / 2, r: x + w / 2, t: z - d / 2, b: z + d / 2 })
  for (let s of [-1, 1]) {
    for (let j = -2; j <= 2; j++) {
      add(
        id === 2 ? 'dock' : 'shop',
        s * 26.1,
        9.2 * j,
        6.2,
        9.2,
        id === 2 ? 1.1 : 7 + ((j + 5 + s) % 3) * 3,
      )
      add('shop', 9.2 * j, s * 26.1, 9.2, 6.2, 7 + ((j + 4 - s) % 3) * 3)
    }
    for (let k of [-1, 1]) {
      const x = s * k === 1 ? 8 : 10,
        z = 11
      if (id === 0) add('shop', x * s, z * k, 6, 7, 7 + (s * k + 1) * 1.6)
      if (id === 1) add('bus', s * (x + 1), k * z, 3.6, 10, 3.5)
      if (id === 2) add('cargo', s * x, k * z, 5.6, 7.6, 3.2)
      add(id === 2 ? 'sacks' : 'wall', s * 19, k * 7, 4, 1.2, 1.12)
      add(id === 2 ? 'crate' : id === 1 ? 'cng' : 'rickshaw', s * 17, k * 16, 2, 3.2, 2.25)
    }
    add(
      id === 1 ? 'shop' : id === 2 ? 'cargo' : 'shop',
      s * 6,
      0,
      4.2,
      id === 1 ? 6 : 7,
      id === 0 ? 6.6 : 3.3,
    )
    add(id === 2 ? 'crate' : 'van', s * 19, -s * 1.4, 2.5, 4.4, 2.05)
    add('crate', s * 2, s * 12, 2, 2, 1.42)
    add(id === 2 ? 'sacks' : 'wall', s * 2, -s * 6, 3.2, 1, 1.1)
  }
  if (id === 0) add('cng', 0, 0, 2.2, 3.5, 2.1)
  if (id === 1) add('rickshaw', 0, 0, 2, 3, 2.2)
  if (id === 2) add('sacks', 0, 0, 3, 4, 2.4)
  return obs
}
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const inside = (a, o, p = 0) =>
  a.x > o.l - p && a.x < o.r + p && a.z > o.t - p && a.z < o.b + p
export function blocked(obs, a, b, p = 0, minH = 0) {
  const dx = b.x - a.x || 1e-8,
    dz = b.z - a.z || 1e-8
  for (const o of obs) {
    if (o.h < minH) continue
    const l = (o.l - p - a.x) / dx,
      r = (o.r + p - a.x) / dx,
      t = (o.t - p - a.z) / dz,
      u = (o.b + p - a.z) / dz
    if (Math.max(0, Math.min(l, r), Math.min(t, u)) <= Math.min(1, Math.max(l, r), Math.max(t, u)))
      return true
  }
  return false
}
export function navigation(obs) {
  const nodes = []
  for (const o of obs)
    for (const x of [o.l - 0.55, o.r + 0.55])
      for (const z of [o.t - 0.55, o.b + 0.55])
        if (
          Math.max(Math.abs(x), Math.abs(z)) < 22.6 &&
          !obs.some((v) => inside({ x, z }, v, 0.43))
        )
          nodes.push({ x, z })
  const clear = (a, b) => !blocked(obs, a, b, 0.36)
  const costs = nodes.map((a) => nodes.map((b) => (clear(a, b) ? dist(a, b) : Infinity)))
  for (let k = 0; k < nodes.length; k++)
    for (let i = 0; i < nodes.length; i++)
      for (let j = 0; j < nodes.length; j++)
        costs[i][j] = Math.min(costs[i][j], costs[i][k] + costs[k][j])
  return (a, b) => {
    if (clear(a, b)) return b
    const goals = nodes.map((v) => (clear(v, b) ? dist(v, b) : Infinity))
    let best = Infinity,
      res = b
    nodes.forEach((v, i) => {
      let d = dist(a, v)
      if (d < 0.16 || d >= best || !clear(a, v)) return
      for (let j = 0; j < goals.length; j++) {
        const cost = d + costs[i][j] + goals[j]
        if (cost < best) {
          best = cost
          res = v
        }
      }
    })
    return res
  }
}
