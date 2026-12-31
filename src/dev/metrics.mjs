// Mulberry32. Each simulation owns its stream, including seed zero.
export function seeded(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const mean = (xs) => (xs.length ? xs.reduce((sum, x) => sum + x, 0) / xs.length : null)

export function stats(rows) {
  const ms = rows.map((r) => r.frameMs).sort((a, b) => a - b)
  const n = ms.length
  if (!n) return null
  const gpu = rows.map((r) => r.gpuMs).filter(Number.isFinite)
  const result = {
    frames: n,
    elapsedMs: mean(ms) * n,
    fps: 1000 / mean(ms),
    low1: 1000 / mean(ms.slice(-Math.ceil(n * 0.01))),
    medianMs: ms[Math.ceil(n * 0.5) - 1],
    p95Ms: ms[Math.ceil(n * 0.95) - 1],
    gpuMs: mean(gpu),
    gpuSamples: gpu.length,
  }
  for (const k of [
    'simulationMs',
    'aiMs',
    'submissionMs',
    'calls',
    'triangles',
    'paths',
    'npcs',
    'restartMs',
  ]) {
    result[k] = mean(rows.map((r) => r[k]).filter(Number.isFinite))
  }
  return result
}

export class GpuTimer {
  constructor(gl) {
    this.gl = gl
    this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2')
    this.queue = []
  }
  poll(discard = false) {
    const { gl, ext, queue } = this
    if (!ext) return
    const invalid = discard || gl.isContextLost() || gl.getParameter(ext.GPU_DISJOINT_EXT)
    while (queue.length) {
      const { query, row } = queue[0]
      if (!invalid && !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) break
      if (!invalid) row.gpuMs = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6
      gl.deleteQuery(query)
      queue.shift()
    }
  }
  start() {
    if (!this.ext || this.queue.length >= 8 || this.gl.isContextLost()) return
    this.active = this.gl.createQuery()
    if (this.active) this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, this.active)
  }
  finish(row) {
    if (!this.active) return
    this.gl.endQuery(this.ext.TIME_ELAPSED_EXT)
    this.queue.push({ query: this.active, row })
    this.active = null
  }
}

// Surface library textures are RGBA8. Include all mip levels, counting
// aliases such as ORM once. This excludes driver padding and framebuffers.
export function surfaceBytes(textures) {
  let total = 0
  for (const texture of new Set(textures)) {
    let { width, height } = texture.image
    for (;;) {
      total += 4 * width * height
      if (!texture.generateMipmaps || (width === 1 && height === 1)) break
      width = Math.max(1, width >> 1)
      height = Math.max(1, height >> 1)
    }
  }
  return total
}
