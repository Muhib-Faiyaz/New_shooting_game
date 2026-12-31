const { createServer } = require('node:http')
const { readFileSync } = require('node:fs')
const { gzipSync } = require('node:zlib')
const { randomBytes } = require('node:crypto')
const { WebSocketServer } = require('ws')
const { simulation } = require('./dist/sim.cjs')
const html = readFileSync(
    process.argv.includes('--profile') ? 'scratch/profile/index.html' : 'dist/index.html',
  ),
  compressed = gzipSync(html)
const server = createServer((req, res) => {
  if (req.url !== '/' && req.url !== '/index.html') {
    res.writeHead(404)
    return res.end()
  }
  const zip = /\bgzip\b/.test(req.headers['accept-encoding'] || '')
  if (zip) res.setHeader('Content-Encoding', 'gzip')
  res.setHeader('Vary', 'Accept-Encoding')
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.end(zip ? compressed : html)
})
const rooms = new Map()
const sockets = new WebSocketServer({ server, path: '/duel', maxPayload: 1024 })
function send(ws, obj) {
  if (ws?.readyState === 1 && ws.bufferedAmount < 64000) ws.send(JSON.stringify(obj))
}
function spawn(room) {
  room.round++
  for (const [i, user] of room.users.entries()) {
    const sim = simulation({ cfg: { map: room.map, char: 0, duel: true }, sound() {}, speak() {} })
    sim.start()
    sim.deploy()
    const g = sim.state
    g.duel = true
    g.players = [g.me, g.players[5]]
    g.bag.owner = null
    Object.assign(g.me, { z: i ? -19 : 19, yaw: i ? Math.PI : 0 })
    Object.assign(user, { sim, g, input: {}, last: 0 })
  }
  room.ticks = 0
  room.hold = 0
  room.result = null
}
function tick(room) {
  const a = room.users
  if (!a.every((u) => u.ws && u.ready)) return
  if (!room.round) spawn(room)
  if (room.hold && --room.hold === 0) {
    if (room.result.final) {
      rooms.delete(room.code)
      for (const u of a) u.ws.close(1000, 'Complete')
      return
    }
    spawn(room)
  }
  if (!room.result) {
    for (const [i, u] of a.entries()) {
      const { sim, g, input } = u,
        enemy = a[1 - i].g
      Object.assign(g.players[1], enemy.me, { duck: enemy.crouch, us: false, id: 5, name: 'Rival' })
      if (Date.now() - u.last > 350) u.input = {}
      g.keys = u.input
      g.aim = !!g.keys.zoom && !g.reload
      if (g.keys.KeyR) sim.action('KeyR')
      if (Number.isFinite(input.yaw)) {
        g.me.yaw = input.yaw
        g.me.pitch = input.pitch
      }
      sim.step(1 / 60)
    }
    // Resolve simultaneous shots after both simulations have advanced.
    for (const [i, u] of a.entries()) {
      const g = u.g,
        hp = a[1 - i].g.players[1].hp
      if (hp < g.me.hp) {
        g.damage = 0.45
        g.from = Math.atan2(g.players[1].x - g.me.x, g.me.z - g.players[1].z)
      }
      g.me.hp = hp
    }
    const [x, y] = a.map((u) => u.g.me.hp)
    if (!x || !y || a[0].g.clock <= 0) {
      const winner = x === y ? -1 : x > y ? 0 : 1
      if (winner >= 0) a[winner].score++
      room.result = {
        winner,
        reason: x && y ? 'Time expired' : 'Elimination',
        final: a.some((u) => u.score >= 5),
      }
      room.hold = 150
    }
  }
  if (++room.ticks % 3) return
  for (const [i, u] of a.entries()) {
    const { g } = u,
      other = a[1 - i]
    const { obs, keys, me, bag, goal, ...frame } = g
    send(u.ws, {
      frame: {
        ...frame,
        us: u.score,
        them: other.score,
        round: room.round,
        result: room.result && {
          ...room.result,
          us: room.result.winner === i,
          draw: room.result.winner < 0,
        },
        notice: 'Rifle duel  •  First to 5',
        until: 2,
        room: room.code,
        remoteAmmo: other.g.ammo,
        ping: u.ping || 0,
      },
    })
  }
}
let previous = performance.now(),
  accumulated = 0
setInterval(() => {
  const now = performance.now()
  accumulated += Math.min(100, now - previous)
  previous = now
  const steps = Math.floor((accumulated * 60) / 1000)
  accumulated -= (steps * 1000) / 60
  for (const r of rooms.values()) {
    if (
      r.users.some((u) => !u.ws && Date.now() > u.expiry) ||
      (!r.round && Date.now() > r.deadline)
    ) {
      rooms.delete(r.code)
      for (const u of r.users) u.ws?.close(1000, 'Room expired')
    } else for (let i = 0; i < steps && rooms.has(r.code); i++) tick(r)
  }
}, 1000 / 60)
setInterval(() => {
  for (const ws of sockets.clients) {
    if (ws.awaiting || (!ws.joined && ws.sent)) ws.terminate()
    else {
      ws.awaiting = true
      ws.sent = Date.now()
      ws.ping()
    }
  }
}, 10000)
sockets.on('connection', (ws, req) => {
  try {
    if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)
      return ws.close(1008)
  } catch {
    return ws.close(1008)
  }
  let room,
    user,
    count = 0,
    windowStart = Date.now()
  ws.on('pong', () => {
    ws.awaiting = false
    if (user) user.ping = Date.now() - ws.sent
  })
  ws.on('message', (raw) => {
    if (Date.now() - windowStart >= 1000) {
      windowStart = Date.now()
      count = 0
    }
    if (++count > 100) return ws.close(1008)
    let m
    try {
      m = JSON.parse(raw)
    } catch {
      return ws.close(1008)
    }
    if (!m || typeof m !== 'object') return
    if (!user) {
      if (!/^[A-Z0-9]{6}$/.test(m.room) || typeof m.room !== 'string')
        return ws.close(1008, 'Invalid code')
      room = rooms.get(m.room)
      if (!room) {
        if (rooms.size >= 128 || m.token) return ws.close(1008, 'Room unavailable')
        room = {
          code: m.room,
          map: [0, 1, 2].includes(m.map) ? m.map : 0,
          round: 0,
          deadline: Date.now() + 180000,
          users: [0, 1].map(() => ({ score: 0, expiry: Infinity })),
        }
        rooms.set(m.room, room)
      }
      user = room.users.find((u) => !u.ws && u.token === m.token)
      if (!user) return ws.close(1008, 'Room full')
      user.token ||= randomBytes(16).toString('hex')
      user.ws = ws
      ws.joined = true
      user.ready = false
      user.input = {}
      user.last = 0
      send(ws, { token: user.token, map: room.map })
    } else if (m.ready) user.ready = true
    else if (Number.isFinite(m.yaw) && Number.isFinite(m.pitch)) {
      const input = { yaw: m.yaw % (Math.PI * 2), pitch: Math.max(-1.25, Math.min(1.25, m.pitch)) }
      for (const k of [
        'KeyW',
        'KeyS',
        'KeyA',
        'KeyD',
        'KeyC',
        'KeyR',
        'ShiftLeft',
        'ShiftRight',
        'fire',
        'Space',
        'zoom',
        'tap',
      ])
        input[k] = m[k] ? 1 : 0
      for (const k of ['x', 'z'])
        input[k] = Number.isFinite(m[k]) ? Math.max(-1, Math.min(1, m[k])) : 0
      user.input = input
      user.last = Date.now()
    }
  })
  ws.on('close', () => {
    if (!user) return
    user.ws = null
    user.expiry = Date.now() + 12000
    for (const u of room.users) send(u.ws, { waiting: true })
  })
})
server.listen(process.env.PORT || 8080, () =>
  console.log('Duel server listening', server.address().port),
)
