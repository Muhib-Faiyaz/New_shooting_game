// Keep local aim responsive. Only the server can change health, ammo or position.
export function connect(room, map, handlers) {
  let ws,
    token,
    retries = 0,
    closed = false,
    timer
  function dial() {
    ws = new WebSocket(
      (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/duel',
    )
    ws.onopen = () => ws.send(JSON.stringify({ room, map, token }))
    ws.onmessage = async (e) => {
      const m = JSON.parse(e.data)
      if (m.token) {
        token = m.token
        const socket = ws
        try {
          await handlers.setup(m.map)
        } catch {
          handlers.end('WebGL unavailable')
          return
        }
        if (socket.readyState === 1) socket.send('{"ready":true}')
      }
      if (m.waiting) handlers.status('Opponent disconnected • holding slot for 12s')
      if (m.frame) {
        retries = 0
        handlers.frame(m.frame)
      }
    }
    ws.onclose = (e) => {
      if (closed) return
      if (e.code === 1000 || e.code === 1008 || retries >= 4) {
        handlers.end(e.reason || 'Server unavailable')
        return
      }
      handlers.status('Reconnecting…')
      timer = setTimeout(dial, 500 * 2 ** retries++)
    }
  }
  dial()
  return {
    send(input) {
      if (ws.readyState !== 1 || ws.bufferedAmount > 4096) return false
      ws.send(JSON.stringify(input))
      return true
    },
    close() {
      closed = true
      clearTimeout(timer)
      ws.close()
    },
  }
}
