import { connect } from './duel'
import { simulation, zoomScale } from './sim'
import { graphics } from './render'
import { display } from './hud'
export function game(api) {
  const { cfg, icon, open } = api
  PROFILE: require('./dev/profile').install(api)
  const sim = simulation(api),
    g = sim.state
  const canvas = document.querySelector('#world'),
    pauseButton = document.querySelector('#pause'),
    pad = document.querySelector('#touch')
  const hud = display(document.querySelector('#hud'), cfg)
  let gfx,
    running = false,
    frame = 0,
    last = 0,
    zoom = false,
    locked = false,
    aim = null
  pauseButton.innerHTML = icon('Pause')
  function stop() {
    PROFILE: cfg.probe.reset()
    running = false
    cancelAnimationFrame(frame)
    g.keys = {}
    zoom = false
    locked = false
    aim = null
    if (document.pointerLockElement === canvas) document.exitPointerLock()
  }
  let connection,
    targets,
    sendAt = 0
  function pause() {
    if (connection) {
      g.keys = {}
      zoom = false
      if (document.pointerLockElement === canvas) document.exitPointerLock()
      return
    }
    if (!running || g.result) return
    stop()
    open('pause')
  }
  pauseButton.onclick = () => (connection ? api.home() : pause())
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  window.addEventListener('blur', pause)
  function look(dx, dy) {
    if (!g.me?.hp || !running) return
    const ratio = zoomScale(cfg.fov, g.ads)
    let speed = cfg.sens * 0.000023 * ratio * (g.touch ? 2.1 : 1)
    g.swayX = Math.max(-0.021, Math.min(0.021, g.swayX - dx * 0.00019 * (1 - g.ads)))
    g.swayY = Math.max(-0.016, Math.min(0.016, g.swayY + dy * 0.00014 * (1 - g.ads)))
    g.me.yaw += dx * speed
    g.me.pitch = Math.max(-1.2, Math.min(1.2, g.me.pitch - dy * speed))
  }
  function capture() {
    if (document.pointerLockElement || g.touch) return
    try {
      canvas.requestPointerLock?.()?.catch(() => {})
    } catch {}
  }
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === canvas) {
      locked = true
      if (!running) document.exitPointerLock()
    } else if (locked) {
      locked = false
      pause()
    }
  })
  addEventListener('keydown', (e) => {
    if (!running || e.repeat) return
    if (e.code === 'KeyP' || e.code === 'Escape') {
      e.preventDefault()
      pause()
      return
    }
    e.preventDefault()
    g.keys[e.code] = 1
    if (!connection) sim.action(e.code)
    else if (e.code === 'KeyR') g.keys.reloadTap = 1
  })
  addEventListener('keyup', (e) => (g.keys[e.code] = 0))
  canvas.oncontextmenu = (e) => e.preventDefault()
  canvas.onpointerdown = (e) => {
    if (!running) return
    if (e.pointerType === 'touch' || g.touch) {
      aim = { id: e.pointerId, x: e.clientX, y: e.clientY }
      canvas.setPointerCapture(e.pointerId)
    }
  }
  // Pointer events only report the first button down and last button up.
  // Mouse events also report the second button when firing through the sight.
  canvas.onmousedown = (e) => {
    if (!running || g.touch) return
    capture()
    if (e.button === 0) g.keys.tap = g.keys.fire = 1
    if (e.button === 2) zoom = true
  }
  addEventListener('mouseup', (e) => {
    if (g.touch) return
    if (e.button === 0) g.keys.fire = 0
    if (e.button === 2) zoom = false
  })
  document.addEventListener('mousemove', (e) => {
    if (running && !g.touch && (locked || e.buttons)) look(e.movementX, e.movementY)
  })
  canvas.onpointermove = (e) => {
    if (aim?.id === e.pointerId) {
      look(e.clientX - aim.x, e.clientY - aim.y)
      aim.x = e.clientX
      aim.y = e.clientY
    }
  }
  function release(e) {
    if (aim?.id === e.pointerId) aim = null
    if (e.pointerType !== 'touch') {
      if (e.button === 0) g.keys.fire = 0
      if (e.button === 2) zoom = false
    }
  }
  addEventListener('pointerup', release)
  addEventListener('pointercancel', release)
  function touchControls() {
    pad.innerHTML = ''
    if (!g.touch) return
    function button(cls, html, right, bottom) {
      let el = document.createElement('button')
      el.className = cls
      el.innerHTML = html
      if (right) el.style.right = right + '%'
      if (bottom) el.style.bottom = bottom + '%'
      pad.append(el)
      return el
    }
    let stick = button('stick', '<i></i>')
    function stickMove(e) {
      const b = stick.getBoundingClientRect(),
        r = b.width / 2,
        dx = e.clientX - b.left - r,
        dy = e.clientY - b.top - r
      const f = Math.max(r * 0.6, Math.hypot(dx, dy))
      g.keys.x = dx / f
      g.keys.z = dy / f
      stick.firstChild.style.transform =
        'translate(' + (dx / f) * r * 0.57 + 'px,' + (dy / f) * r * 0.57 + 'px)'
    }
    stick.onpointerdown = (e) => {
      stick.setPointerCapture(e.pointerId)
      stickMove(e)
    }
    stick.onpointermove = (e) => {
      if (stick.hasPointerCapture(e.pointerId)) stickMove(e)
    }
    stick.onlostpointercapture = () => {
      g.keys.x = g.keys.z = 0
      stick.firstChild.style.transform = ''
    }
    const controls = [
      ['fire', icon('Crosshair'), 5, 23],
      ['KeyE', 'E • Bag', 17, 18],
      ['KeyR', icon('RotateCw'), 3, 45],
      ['KeyQ', 'Q', 13, 46],
      ['scope', icon('Scan'), 4, 63],
      ['KeyC', 'C', 20, 62],
      ['KeyG', icon('Flame'), 22, 35],
      ['KeyT', icon('Cloud'), 23, 52],
    ]
    for (let [key, html, right, bottom] of controls) {
      if (connection && ['KeyE', 'KeyQ'].includes(key)) continue
      if (key === 'scope' && g.gun > 2) continue
      if ((key === 'KeyG' && !g.items[5]) || (key === 'KeyT' && !g.items[6])) continue
      let el = button(key, html, right, bottom)
      el.onpointerdown = (e) => {
        el.setPointerCapture(e.pointerId)
        g.keys[key] = 1
        if (key === 'scope') zoom = !zoom
        if (key === 'fire') g.keys.tap = 1
        if (!connection) sim.action(key)
        else if (key === 'KeyR') g.keys.reloadTap = 1
      }
      el.onlostpointercapture = () => (g.keys[key] = 0)
    }
  }
  async function start() {
    stop()
    if (!gfx) {
      try {
        gfx = graphics(canvas, cfg)
      } catch (e) {
        console.error(e)
        open('error')
        return
      }
    }
    try {
      await gfx.ready
    } catch (e) {
      console.error(e)
      open('error')
      return
    }
    sim.start()
    gfx.make(g.obs)
    open('shop')
  }
  function resize() {
    hud.resize()
    gfx?.resize()
  }
  addEventListener('resize', resize)
  function run(fresh) {
    g.touch =
      matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && innerWidth < 1025)
    running = true
    capture()
    resize()
    if (fresh) {
      sim.deploy()
      gfx.load(g.players, g.gun)
    }
    touchControls()
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }
  function tick(t) {
    if (!running) return
    PROFILE: cfg.probe.begin()
    let dt = Math.min(0.14, (t - last) / 1000)
    last = t
    if (connection) {
      if (t >= sendAt) {
        if (
          connection.send({
            ...g.keys,
            KeyR: g.keys.KeyR || g.keys.reloadTap,
            zoom,
            yaw: g.me.yaw,
            pitch: g.me.pitch,
          })
        ) {
          g.keys.tap = g.keys.reloadTap = 0
        }
        sendAt = t + 25
      }
      for (const [i, p] of g.players.entries()) {
        const alpha = 1 - Math.exp(-dt * (i ? 24 : 45))
        p.x += (targets[i].x - p.x) * alpha
        p.z += (targets[i].z - p.z) * alpha
      }
    } else if (g.result) {
      if ((g.result.delay -= dt) <= 0) {
        stop()
        if (g.us === 7 || g.them === 7) open('end')
        else {
          g.round++
          sim.prepare()
          open('shop')
        }
        return
      }
    } else {
      g.aim = zoom && g.me.hp > 0 && g.gun < 3 && !g.reload
      let step = dt * (g.fast ? 3 : 1)
      while (step > 0) {
        let d = Math.min(step, 1 / 90)
        sim.step(d)
        step -= d
      }
    }
    PROFILE: cfg.probe.submit()
    const eye = g.me.hp ? g.me : g.players.find((p) => p.us && p.hp) || g.me
    gfx.draw(g, eye, zoom, dt)
    PROFILE: cfg.probe.end(g)
    hud.draw(g, eye, gfx, sim)
    frame = requestAnimationFrame(tick)
  }
  function disconnect() {
    connection?.close()
    connection = null
    pauseButton.innerHTML = icon('Pause')
    pauseButton.setAttribute('aria-label', 'Pause')
    document.querySelector('#signal').hidden = true
  }
  function duel(room, status, end) {
    stop()
    let round = 0,
      initialized = false
    const signal = document.querySelector('#signal')
    connection = connect(room, cfg.map, {
      async setup(map) {
        if (initialized) return
        gfx ||= graphics(canvas, cfg)
        await gfx.ready
        if (!connection) return
        const old = cfg.map
        cfg.map = map
        try {
          sim.start()
          gfx.make(g.obs)
        } finally {
          cfg.map = old
        }
        g.bag = { owner: null, full: false, x: 0, z: 0 }
        initialized = true
        status('Waiting for rival  /  ' + room)
      },
      status(msg) {
        if (!round) status(msg)
        else {
          signal.textContent = msg
          signal.hidden = false
        }
      },
      end,
      frame(data) {
        signal.hidden = true
        const { players, ...state } = data
        const fresh = round !== data.round
        if (!fresh) {
          if (data.ammo < g.ammo) api.playClip(1)
          if (data.remoteAmmo < g.remoteAmmo) api.playClip(1, 0.4)
          if (data.reload && !g.reload) api.playClip(3)
          if (data.hit > g.hit) api.sound(855)
        }
        Object.assign(g, state)
        targets = players
        if (fresh) {
          g.players = players.map((p) => ({ ...p }))
          g.me = g.players[0]
          g.keys = {}
          gfx.load(g.players, 1)
          if (!round) {
            document.querySelector('#lobby').close()
            document.querySelector('#home').hidden = true
            pauseButton.textContent = '×'
            pauseButton.setAttribute('aria-label', 'Leave duel')
            run(false)
          }
          round = g.round
        } else {
          for (const [i, p] of g.players.entries()) {
            const { x, z, yaw, pitch } = p
            Object.assign(p, players[i], { x, z }, i ? {} : { yaw, pitch })
          }
        }
      },
    })
  }
  return { ...sim, start, stop, run, duel, disconnect }
}
