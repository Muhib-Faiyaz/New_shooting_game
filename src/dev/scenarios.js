import { simulation } from '../sim'
import { graphics } from '../render'
import { display } from '../hud'
import { maps } from '../data'
import { seeded, stats } from './metrics.mjs'

const next = () => new Promise((resolve) => requestAnimationFrame(resolve))
function arrange(g, name) {
  if (name === 'crowd' || name === 'combat') {
    // Open apron south of the central crates on the bazaar map.
    g.players.slice(1).forEach((p, i) => {
      p.x = ((i % 5) - 2) * 1.45
      p.z = i < 5 ? 14 : 17
      p.yaw = Math.PI
      if (name === 'crowd') p.think = 0
    })
    if (name === 'combat') {
      Object.assign(g.players[5], { x: 0, z: 16 })
      g.keys.fire = 1
    }
  }
  if (name === 'effects')
    g.zones = Array.from({ length: 10 }, (_, i) => ({
      kind: i % 2 ? 5 : 6,
      x: ((i % 5) - 2) * 1.8,
      z: i < 5 ? 14 : 17,
      left: 60,
    }))
  if (name === 'spectator') g.me.hp = 0
}

export async function benchmark(
  probe,
  { seed = 42, quality = 0, frames = 120, warmup = 15, runs = 3 } = {},
) {
  if (
    ![0, 1, 2].includes(quality) ||
    ![frames, runs, warmup].every((v) => Number.isInteger(v) && v > 0) ||
    !Number.isInteger(seed)
  )
    throw Error('Invalid benchmark settings')
  const cfg = { char: 0, level: 1, map: 0, quality, fov: 67, probe }
  const world = document.querySelector('#world')
  const hud = display(document.querySelector('#hud'), cfg)
  document.querySelector('#home').hidden = true
  document.querySelector('#pause').hidden = true
  const gfx = graphics(world, cfg)
  await gfx.ready
  hud.resize()
  const gl = probe.r.getContext(),
    debug = gl.getExtension('WEBGL_debug_renderer_info')
  const report = {
    seed,
    quality,
    frames,
    warmup,
    runs,
    browser: navigator.userAgent,
    viewport: [innerWidth, innerHeight],
    dpr: devicePixelRatio,
    antialias: gl.getContextAttributes().antialias,
    gpu: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    gpuTimer: !!gl.getExtension('EXT_disjoint_timer_query_webgl2'),
    deviceMemoryGiB: navigator.deviceMemory ?? null,
    logicalProcessors: navigator.hardwareConcurrency,
    results: [],
  }
  const cases = [
    ...maps.map((_, i) => ['normal', i]),
    ...['crowd', 'effects', 'combat', 'spectator', 'restarts'].map((n) => [n, 0]),
  ]
  probe.enabled = true
  for (let trial = 1; trial <= runs; trial++)
    for (const [name, map] of cases) {
      cfg.map = map
      const sim = simulation({ cfg, sound() {}, speak() {}, random: seeded(seed) })
      const g = sim.state
      const start = performance.now()
      sim.start()
      gfx.make(g.obs)
      function deploy() {
        sim.prepare()
        sim.deploy()
        arrange(g, name)
        gfx.load(g.players, g.gun)
      }
      deploy()
      const setupMs = performance.now() - start
      probe.reset()
      for (let i = -warmup; i <= frames; i++) {
        await next()
        if (document.hidden) throw Error('Keep benchmark in the foreground')
        probe.begin()
        if (i === frames) break
        if (name === 'restarts' && i >= 0 && i % Math.max(1, Math.floor(frames / 3)) === 0) {
          const t = performance.now()
          deploy()
          probe.row.restartMs = performance.now() - t
          probe.start = performance.now()
        }
        if (name === 'combat' || name === 'crowd') {
          // Hold the tableau for long captures without ending the round.
          for (const p of g.players) p.hp = 100
          if (name === 'crowd') for (const p of g.players.slice(1)) p.act = 1
        }
        if (name === 'normal') g.keys.KeyW = i < 60 ? 1 : 0
        const steps = g.fast ? 6 : 2
        for (let j = 0; j < steps; j++) sim.step(1 / 120)
        if (g.result) throw Error('Round ended during capture. Reduce frames or warmup.')
        const eye = g.me.hp ? g.me : g.players.find((p) => p.us && p.hp)
        if (!eye) throw Error('No spectator target')
        probe.submit()
        gfx.draw(g, eye, false, 1 / 60)
        probe.end(g)
        hud.draw(g, eye, gfx, sim)
      }
      for (let i = 0; i < 8 && probe.timer.queue.length; i++) {
        await next()
        probe.timer.poll()
      }
      const samples = probe.rows.slice(warmup)
      if (samples.length !== frames) throw Error('Incomplete frame capture')
      report.results.push({
        trial,
        name,
        map: maps[map],
        setupMs,
        summary: stats(samples),
        samples,
      })
      console.log('Benchmark', trial, name, map)
    }
  probe.reset()
  return report
}
