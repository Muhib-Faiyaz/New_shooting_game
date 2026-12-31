const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const WebSocket = require('ws')
const { setTimeout: sleep } = require('node:timers/promises')
const server = spawn(process.execPath, ['server.cjs'], {
  env: { ...process.env, PORT: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
async function wait(check) {
  for (let i = 0; i < 300; i++) {
    if (check()) return
    await sleep(20)
  }
  throw Error('Expected game state did not arrive')
}
async function test() {
  const port = String((await once(server.stdout, 'data'))[0])
    .trim()
    .split(' ')
    .pop()
  const url = 'ws://127.0.0.1:' + port + '/duel'
  function join(token) {
    const ws = new WebSocket(url)
    ws.on('open', () => ws.send(JSON.stringify({ room: 'DEMO45', token })))
    ws.on('message', (data) => {
      const m = JSON.parse(data)
      if (m.token) {
        ws.token = m.token
        ws.send('{"ready":true}')
      }
      if (m.frame) ws.state = m.frame
      if (m.waiting) ws.waiting = true
    })
    return ws
  }
  const a = join(),
    b = join()
  await wait(() => a.state && b.state)
  assert.equal(a.state.players[0].z, -b.state.players[0].z)
  const [status] = await once(join(), 'close')
  assert.equal(status, 1008)
  b.terminate()
  await wait(() => a.waiting)
  const c = join(b.token)
  await wait(() => c.state)
  assert.equal(c.state.round, 1)
  function input(ws, keys) {
    ws.send(JSON.stringify({ yaw: ws.state.players[0].yaw, pitch: 0, ...keys }))
  }
  input(a, { fire: true, hp: 999, x: 999 })
  await sleep(500)
  assert.equal(c.state.players[0].hp, 100)
  assert.ok(a.state.ammo < 30)
  assert.equal(a.state.players[0].hp, 100)
  for (const ws of [a, c]) {
    while (ws.state.players[0].x < 2.25) {
      input(ws, ws.state.players[0].z > 0 ? { KeyD: true } : { KeyA: true })
      await sleep(35)
    }
    input(ws, {})
  }
  await sleep(450)
  for (let i = 0; i < 6 && !a.state.result; i++) {
    const [self, rival] = a.state.players
    input(a, { tap: true, yaw: Math.atan2(rival.x - self.x, self.z - rival.z), pitch: -0.008 })
    await sleep(380)
  }
  assert.equal(a.state.us, 1)
  assert.equal(c.state.them, 1)
  await wait(() => c.state.round === 2)
  assert.equal(c.state.players[0].hp, 100)
  console.log('PASS duel join, capacity, reconnect, cover, movement, damage, score and respawn')
}
const timeout = setTimeout(() => {
  server.kill()
  process.exit(1)
}, 18000)
test().finally(() => {
  clearTimeout(timeout)
  server.kill()
})
