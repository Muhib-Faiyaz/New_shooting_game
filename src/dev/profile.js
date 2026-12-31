import { lightView } from './light-view'
import { seeded, stats, GpuTimer, surfaceBytes } from './metrics.mjs'
import { benchmark } from './scenarios'

const now = () => performance.now()
const fmt = (v) => (Number.isFinite(v) ? v.toFixed(2) : 'n/a')
function heap() {
  const m = performance.memory
  return m ? { used: m.usedJSHeapSize, total: m.totalJSHeapSize, limit: m.jsHeapSizeLimit } : null
}
function overlay() {
  const panel = document.createElement('aside')
  panel.id = 'strike-profiler'
  panel.style.cssText =
    'position:fixed;right:8px;top:48px;z-index:9999;background:#03161ef0;color:#c8fff3;border-top:2px solid #52eac1;padding:10px;pointer-events:none;font:12px/1.4 monospace;white-space:pre'
  const chart = document.createElement('canvas')
  chart.width = 240
  chart.height = 48
  const label = document.createElement('div')
  panel.append(label, chart)
  document.body.append(panel)
  const c = chart.getContext('2d')
  return {
    panel,
    paint(rows, gpu) {
      const r = rows.at(-1),
        s = stats(rows)
      const mem = r.heap
      label.textContent = [
        'STRIKE   /   FRAME STATS        F8',
        'FPS ' + fmt(1000 / r.frameMs) + '   AVG ' + fmt(s.fps),
        '1% LOW ' + fmt(s.low1) + '   N ' + rows.length,
        'CPU SIM ' + fmt(s.simulationMs) + '   AI ' + fmt(s.aiMs) + ' ms',
        'CPU SUBMIT ' + fmt(s.submissionMs) + ' ms',
        'GPU (GL timer) ' +
          (!gpu ? 'unsupported' : s.gpuSamples ? fmt(s.gpuMs) + ' ms' : 'pending'),
        r.calls + ' calls    ' + r.triangles + ' triangles',
        r.textures + ' textures   ' + r.geometries + ' geometries',
        'Surface maps ~' + fmt(r.mapBytes / 1048576) + ' MiB',
        r.npcs + ' NPCs   ' + r.paths + ' routes/frame',
        'JS HEAP ~used/total/limit MiB',
        mem
          ? Object.values(mem)
              .map((n) => Math.round(n / 1048576))
              .join(' / ')
          : 'unavailable',
        r.width + ' × ' + r.height + '   ratio ' + fmt(r.ratio),
        'FRAME ms   16.7 / 33.3 guides',
      ].join('\n')
      c.clearRect(0, 0, 240, 48)
      rows.forEach(({ frameMs: v }, i) => {
        c.fillStyle = v > 1000 / 30 ? '#ff7259' : v > 1000 / 60 ? '#ffbe53' : '#47eeca'
        c.fillRect(240 - rows.length + i, 48, 1, -Math.min(48, v * 0.72))
      })
      c.fillStyle = '#ffffff77'
      for (const y of [24, 36]) c.fillRect(0, y, 240, 1)
    },
  }
}

export class Probe {
  enabled = false
  rows = []
  surfaceMaps(textures) {
    this.mapBytes = surfaceBytes(textures.values())
  }
  attach(renderer) {
    this.r = renderer
    this.timer = null
  }
  reset() {
    this.timer?.poll(true)
    this.last = null
    this.rows = []
    this.previous = null
    this.refresh = 0
    if (this.ui) this.ui.panel.hidden = true
  }
  path() {
    if (this.enabled) this.row.paths++
  }
  beginAI() {
    if (this.enabled) this.aiStart = now()
  }
  endAI() {
    if (this.enabled) this.row.aiMs += now() - this.aiStart
  }
  begin() {
    if (!this.enabled) return
    const t = now()
    if (this.previous && t > this.last) {
      this.previous.frameMs = t - this.last
      this.rows.push(this.previous)
      if (this.ui && this.rows.length > 240) this.rows.shift()
    }
    this.last = t
    this.timer ??= new GpuTimer(this.r.getContext())
    this.timer.poll()
    this.row = { aiMs: 0, paths: 0, gpuMs: null }
    this.start = now()
  }
  submit() {
    if (!this.enabled) return
    this.row.simulationMs = now() - this.start
    const info = this.r.info
    this.auto = info.autoReset
    info.autoReset = false
    info.reset()
    this.timer.start()
    this.submitted = now()
  }
  end(g) {
    if (!this.enabled) return
    const row = this.row,
      r = this.r,
      info = r.info,
      gl = r.getContext()
    row.submissionMs = now() - this.submitted
    this.timer.finish(row)
    info.autoReset = this.auto
    Object.assign(row, {
      calls: info.render.calls,
      triangles: info.render.triangles,
      textures: info.memory.textures,
      mapBytes: this.mapBytes,
      geometries: info.memory.geometries,
      npcs: g.duel ? 0 : g.players.filter((p) => p !== g.me && p.hp > 0).length,
      width: gl.drawingBufferWidth,
      height: gl.drawingBufferHeight,
      ratio: r.getPixelRatio(),
      heap: heap(),
    })
    if (g.duel) row.simulationMs = row.aiMs = null
    this.previous = row
    if (this.ui && this.rows.length && this.last >= this.refresh) {
      this.ui.panel.hidden = false
      this.ui.paint(this.rows, this.timer.ext)
      this.refresh = this.last + 200
    }
  }
}
export function install(api) {
  const probe = new Probe()
  Object.defineProperty(api.cfg, 'probe', { value: probe })
  const seed = new URLSearchParams(location.search).get('seed')
  if (seed !== null && /^\d+$/.test(seed)) api.random = seeded(Number(seed))
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'F8' || e.repeat) return
    e.preventDefault()
    probe.ui ??= overlay()
    probe.enabled = !probe.enabled
    probe.reset()
  })
  window.lightView = (quality, lighting) => lightView(new Probe(), quality, lighting)
  window.strikeBenchmark = (options) => benchmark(new Probe(), options)
}
