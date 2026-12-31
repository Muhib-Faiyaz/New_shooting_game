import assert from 'node:assert/strict'
import { simulation } from '../src/sim'
import { layout, sites, inside, blocked, navigation, dist, limit } from '../src/levels'

assert.equal(limit, 23)
assert.deepEqual(
  sites.map((s) => [s.x, s.z, s.label]),
  [
    [-14, 0, 'A'],
    [14, 0, 'B'],
  ],
)
for (let map = 0; map < 3; map++) {
  const obs = layout(map)
  const clear = (p) =>
    Math.max(Math.abs(p.x), Math.abs(p.z)) <= 22.6 && !obs.some((o) => inside(p, o, 0.36))
  const route = navigation(obs)
  function reachable(from, to) {
    let p = from
    const seen = new Set()
    while (dist(p, to) > 0.001) {
      const next = route(p, to)
      // An unreachable goal can be returned as the fallback. Check actual segments.
      assert(clear(next) && !blocked(obs, p, next, 0.36), 'Blocked route on map ' + map)
      assert(!seen.has(next), 'Route loop on map ' + map)
      seen.add(next)
      p = next
    }
  }
  const match = simulation({ cfg: { map, char: 0, level: 1 }, sound() {}, speak() {} })
  const g = match.state
  for (const round of [1, 7]) {
    match.start()
    g.round = round
    match.prepare()
    match.deploy()
    assert.equal(g.players.length, 10)
    for (const p of g.players) {
      assert(clear(p))
      assert(g.players.every((q) => p === q || dist(p, q) > 0.69))
      const k = p.id % 5
      assert.equal(p.x, [0, -3, 3, -11, 11][k])
      assert.equal(p.z, (p.attack ? -1 : 1) * [21, 17, 17, 19, 19][k])
      for (const goal of [...sites, g.bag]) reachable(p, goal)
    }
  }
  // Independently flood the movement plane at half-metre intervals.
  const open = new Map()
  for (let x = -45; x <= 45; x++)
    for (let z = -45; z <= 45; z++) {
      const p = { x: x / 2, z: z / 2 }
      if (clear(p)) open.set(100 * x + z, p)
    }
  const queue = [-2800],
    count = open.size
  assert(open.has(queue[0]))
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i],
      p = open.get(id)
    if (!p) continue
    open.delete(id)
    for (const step of [-1, 1, -100, 100]) {
      const q = open.get(id + step)
      if (q && !blocked(obs, p, q, 0.345)) queue.push(id + step)
    }
  }
  assert.equal(open.size, 0, 'Isolated walkable samples on map ' + map)
  for (const s of sites) {
    assert(clear(s))
    reachable(s, sites[1 - sites.indexOf(s)])
    for (const [x, z] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const entry = { x: s.x + x * 2.5, z: s.z + z * 2.5 }
      assert(clear(entry) && !blocked(obs, s, entry, 0.36))
    }
  }
  console.log(
    'PASS map',
    map,
    'both spawn sets, bag, A/B approaches and',
    count,
    'connected samples',
  )
}
