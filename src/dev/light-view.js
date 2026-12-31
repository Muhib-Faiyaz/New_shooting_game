import { graphics } from '../render'
import { simulation } from '../sim'
import { seeded, stats } from './metrics.mjs'

// Fresh page per capture set. Do not run alongside a live match.
export async function lightView(probe, quality, lighting) {
  const cfg = { quality, lighting, probe, level: 1, char: 0, map: 0, fov: 67 }
  document.querySelector('#home').hidden = true
  document.querySelector('#pause').hidden = true
  const gfx = graphics(document.querySelector('#world'), cfg)
  await gfx.ready
  probe.enabled = true
  return async (map, frames, pose) => {
    cfg.map = map
    const sim = simulation({ cfg, random: seeded(42), sound() {}, speak() {} })
    sim.start()
    sim.deploy()
    const g = sim.state
    Object.assign(g.players[1], { x: -2, z: 15, yaw: 0 })
    Object.assign(g.players[5], { x: 1.2, z: 13.8, yaw: Math.PI })
    if (pose) {
      const [x, z, yaw, pitch] = pose
      Object.assign(g.me, { x, z, yaw, pitch })
    }
    const previous = Math.random
    try {
      Math.random = seeded(19)
      gfx.make(g.obs)
      gfx.load(g.players, 1)
    } finally {
      Math.random = previous
    }
    probe.reset()
    const next = () => new Promise((resolve) => requestAnimationFrame(resolve))
    for (let i = -4; i <= frames; i++) {
      await next()
      probe.begin()
      if (i === frames) break
      g.age = (i + 4) / 60
      probe.submit()
      gfx.draw(g, g.me, false, 1 / 60)
      probe.end(g)
    }
    const rows = probe.rows.slice(4)
    return {
      map,
      ...stats(rows),
      ...Object.fromEntries(
        ['width', 'height', 'ratio', 'textures', 'geometries', 'heap', 'mapBytes'].map((k) => [
          k,
          rows.at(-1)[k],
        ]),
      ),
    }
  }
}
