import './tools/map-test.js'
import './tools/material-test.cjs'
import './tools/lighting-test.js'
import assert from 'node:assert/strict'
import { simulation } from './src/sim.js'
import { sites, inside } from './src/levels.js'
for (let map = 0; map < 3; map++) {
  const cfg = { map, char: 0, level: 1 },
    s = simulation({ cfg, speak() {}, sound() {} }),
    g = s.state
  function solo(round) {
    s.start()
    g.round = round
    s.prepare()
    s.deploy()
    assert.equal(g.players.length, 10)
    assert(g.players.every((p) => p.hp === 100 && !g.obs.some((o) => inside(p, o, 0.345))))
    for (const p of g.players.slice(1)) p.hp = 0
  }
  function advance(n) {
    for (let j = 0; j < Math.round(n * 100); j++) s.step(0.01)
  }
  solo(7)
  assert(g.attack)
  Object.assign(g.me, sites[map % 2])
  g.keys.KeyE = 1
  advance(4.95)
  assert(!g.bag.full)
  g.keys.KeyE = 0
  advance(0.1)
  assert.equal(g.me.act, 0)
  g.keys.KeyE = 1
  advance(5.02)
  assert(g.bag.full)
  assert(Math.abs(g.clock - 35) < 0.04)
  advance(34.9)
  assert(!g.result)
  advance(0.11)
  assert(g.result.us)
  solo(6)
  assert(!g.attack)
  Object.assign(g.me, sites[0])
  g.bag = { ...sites[0], owner: null, full: true }
  g.keys.KeyE = 1
  advance(5.95)
  assert(!g.result)
  advance(0.07)
  assert(g.result.us)
  assert.equal(g.returns, 1)
  solo(1)
  s.step(0.02)
  assert.equal(g.result.reason, 'Gang stopped')
  s.start()
  s.buy(1)
  s.buy(5)
  assert(!s.can(6))
  s.buy(6)
  assert.equal(s.cost(), 1900)
  s.deploy()
  s.action('KeyQ')
  assert.equal(g.sprint, 4)
  assert.equal(g.cool, 30)
  s.action('KeyG')
  assert.equal(g.zones[0].left, 5)
  assert.equal(g.money, 100)
  s.start()
  while (g.us < 7 && g.them < 7) {
    s.prepare()
    s.deploy()
    if (g.attack) {
      g.me.hp = 0
      g.bag.owner = null
    }
    for (let t = 0; t < 126 * 30 && !g.result; t++) s.step(1 / 30)
    assert(g.result)
    assert.equal(g.round, g.us + g.them)
    assert(g.players.every((p) => Number.isFinite(p.x + p.z + p.hp)))
    g.round++
  }
  assert(g.round <= 14)
  console.log('PASS map', map, 'match', g.us, g.them)
}

// Compare full-auto cadence at different display rates with a large test magazine.
import { gear } from './src/data.js'
const range = () => {
  const sim = simulation({ cfg: { char: 0, map: 0, level: 1 }, sound() {}, speak() {} })
  sim.start()
  sim.deploy()
  const g = sim.state
  g.players.splice(1)
  g.bag.full = true
  g.bag.owner = null
  g.bag.x = 14
  g.bag.z = 0
  g.keys.fire = 1
  g.ammo = 500
  return { sim, g }
}
for (let fps of [30, 60, 144]) {
  const { sim, g } = range()
  for (let i = 0; i < fps * 10; i++) {
    let t = 1 / fps
    while (t > 1e-9) {
      const step = Math.min(1 / 90, t)
      sim.step(step)
      t -= step
    }
  }
  console.log('10 s rifle test', fps, 'FPS', 500 - g.ammo, 'shots')
  assert(Math.abs(500 - g.ammo - 10 / gear[1][4]) < 1)
}
{
  const { sim, g } = range()
  g.me.z = 2.75
  sim.step(0.01)
  assert(Math.abs(g.impacts[0].z - 1.75) < 0.055)
}
{
  const { sim, g } = range()
  g.me.z = 4
  g.me.x = 14
  const target = { ...g.me, us: false, attack: true, id: 5, z: -1 }
  g.players.push(target)
  sim.step(0.01)
  assert.equal(target.hp, 49)
}
{
  const { sim, g } = range()
  g.me.x = -2
  g.me.z = 7.7
  g.keys.fire = 0
  g.keys.KeyC = 1
  for (let i = 0; i < 45; i++) sim.step(0.01)
  assert(g.crouch > 0.95)
  const target = { x: -2, y: 0, z: 4 }
  assert(!sim.visible(g.me, target))
  g.keys.KeyC = 0
  for (let i = 0; i < 45; i++) sim.step(0.01)
  assert(sim.visible(g.me, target))
}
for (const [name, , , power, period] of gear.slice(0, 5)) {
  const hits = Math.ceil(100 / power)
  console.log(name, hits, 'hits at close range', Math.round((hits - 1) * period * 1000), 'ms')
}
import { zoomScale } from './src/sim'
const ratio = Math.tan((43 * Math.PI) / 360) / Math.tan((67 * Math.PI) / 360)
assert.equal(zoomScale(67, 0), 1)
assert(Math.abs(zoomScale(67, 1) - ratio) < 1e-7)
console.log('Zoom sensitivity ratio', ratio)
{
  const { sim, g } = range()
  g.keys = { KeyW: 1, ShiftLeft: 1 }
  for (let i = 0; i < 20; i++) sim.step(0.01)
  assert(g.running)
  g.keys = { fire: 1 }
  sim.step(0.01)
  assert.equal(g.ammo, 500)
  for (let i = 0; i < 80; i++) sim.step(0.01)
  assert(g.spray > 3)
  g.keys = {}
  for (let i = 0; i < 80; i++) sim.step(0.01)
  assert.equal(g.spray, 0)
  console.log('PASS sprint recovery and burst reset')
}
{
  const s = simulation({ cfg: { map: 0, char: 0, level: 1 }, sound() {}, speak() {} })
  s.start()
  s.deploy()
  const [a, b] = s.state.players.slice(1, 3)
  Object.assign(a, { x: 0, z: 19 })
  Object.assign(b, { x: 0, z: 19 })
  for (let n = 0; n < 40; n++) s.step(0.01)
  assert(Math.hypot(a.x - b.x, a.z - b.z) > 1)
  console.log('PASS teammate separation')
}
