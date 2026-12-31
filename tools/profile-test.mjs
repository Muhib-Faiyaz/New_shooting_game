import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { seeded, stats, GpuTimer } from '../src/dev/metrics.mjs'
import { simulation } from '../dist/sim.cjs'

const frames = Array.from({ length: 100 }, (_, i) => ({
  frameMs: i === 0 ? 50 : 10,
  gpuMs: i === 1 ? 4 : null,
}))
const result = stats(frames)
assert.equal(result.fps, 1000 / 10.4)
assert.equal(result.low1, 20)
assert.equal(result.p95Ms, 10)
assert.equal(result.gpuMs, 4)
assert.equal(result.gpuSamples, 1)
assert.equal(stats([]), null)
assert.equal(stats([{ frameMs: 5, gpuMs: null }]).gpuMs, null)

// Exercise late delivery and invalidation without assuming GPU timer support on CI.
let ready = false,
  disjoint = false,
  deletes = 0
const gl = {
  getExtension: () => ({ TIME_ELAPSED_EXT: 1, GPU_DISJOINT_EXT: 2 }),
  QUERY_RESULT_AVAILABLE: 3,
  QUERY_RESULT: 4,
  getParameter: () => disjoint,
  isContextLost: () => false,
  createQuery: () => ({}),
  beginQuery() {},
  endQuery() {},
  deleteQuery() {
    deletes++
  },
  getQueryParameter: (q, key) => (key === 3 ? ready : 1500000),
}
const timer = new GpuTimer(gl)
const first = { gpuMs: null },
  second = { gpuMs: null }
timer.start()
timer.finish(first)
timer.poll()
assert.equal(first.gpuMs, null)
ready = true
timer.poll()
assert.equal(first.gpuMs, 1.5)
timer.start()
timer.finish(second)
disjoint = true
timer.poll()
assert.equal(second.gpuMs, null)
assert.equal(deletes, 2)

function trace(seed) {
  const random = seeded(seed)
  const sim = simulation({ cfg: { map: 1, char: 0, level: 1 }, sound() {}, speak() {}, random })
  sim.start()
  sim.deploy()
  sim.state.keys.fire = 1
  const out = []
  for (let i = 0; i < 300; i++) {
    sim.step(1 / 120)
    if (i % 20 === 0) out.push(sim.state.players.map((p) => [p.x, p.z, p.hp, p.think, p.wait]))
  }
  return out
}
assert.deepEqual(trace(0), trace(0))
assert.notDeepEqual(trace(0), trace(1))
for (const path of ['dist/index.html', 'dist/sim.cjs']) {
  const contents = readFileSync(path, 'utf8')
  for (const term of [
    'strike-profiler',
    'strikeBenchmark',
    'beginAI',
    'endAI',
    'EXT_disjoint_timer_query_webgl2',
    'PROFILE:',
  ])
    assert(!contents.includes(term), term)
}
assert(readFileSync('scratch/profile/index.html', 'utf8').includes('strike-profiler'))
console.log('PASS frame statistics, GPU queries, deterministic simulation and production isolation')
