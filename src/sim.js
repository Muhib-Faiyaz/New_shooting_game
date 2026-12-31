import { dist, layout, sites, blocked, inside, navigation } from './levels'
import { gear } from './data'
const { sin, cos, atan2, max, min } = Math
const dir = (a, b) => atan2(b.x - a.x, a.z - b.z)
const clamp = (a, l, h) => max(l, min(h, a))
const wrap = (a) => atan2(sin(a), cos(a))
const names = ['Babu', 'Nila', 'Rafi', 'Chacha', 'Roni', 'Shuvo', 'Maya', 'Ashik', 'Dada', 'Joy']
export function zoomScale(fov, blend) {
  const rad = Math.PI / 360
  return Math.tan((fov + (43 - fov) * blend) * rad) / Math.tan(fov * rad)
}
export function simulation({ cfg, sound, speak, random = Math.random, playClip = () => false }) {
  const g = { keys: {} }
  let obs, route
  const selected = (i) => (i < 5 ? g.gun === i : g.items[i])
  const cost = () => gear[g.gun][1] + (g.items[5] ? 300 : 0) + (g.items[6] ? 200 : 0)
  const can = (i) => selected(i) || cost() + gear[i][1] - (i < 5 ? gear[g.gun][1] : 0) <= g.money
  function buy(i) {
    if (can(i)) {
      if (i < 5) g.gun = i
      else g.items[i] = !g.items[i]
    }
  }
  function prepare() {
    Object.assign(g, {
      fast: false,
      keys: {},
      duel: false,
      spray: 0,
      recovery: 0,
      readyIn: 0,
      crouch: 0,
      impacts: [],
      running: false,
      ads: 0,
      aim: false,
      recoil: 0,
      swayX: 0,
      swayY: 0,
      stride: 0,
      vx: 0,
      vz: 0,
      prompt: '',
      attack: g.round > 6,
      gun: g.round === 1 ? 1 : 0,
      items: { 5: false, 6: false },
      result: null,
      players: [],
      zones: [],
      feed: [],
      reload: 0,
      reloadDuration: 1,
      kick: 0,
      hit: 0,
      damage: 0,
      age: 0,
      clock: 90,
      scan: 0,
      sprint: 0,
      cool: 0,
      notice: '',
      until: 0,
      trace: [],
      step: 0,
      bonus: 0,
    })
  }
  function start() {
    Object.assign(g, { round: 1, us: 0, them: 0, money: 2000, kills: 0, returns: 0 })
    g.obs = obs = layout(cfg.map)
    route = cfg.duel ? null : navigation(obs)
    prepare()
  }
  function notice(msg, d = 2) {
    g.notice = msg
    g.until = g.age + d
  }
  function deploy() {
    g.money -= cost()
    g.ammo = gear[g.gun][5]
    g.reloadDuration = gear[g.gun][6] || 1
    for (let i = 0; i < 10; i++) {
      const us = i < 5,
        attack = us === g.attack,
        k = i % 5,
        char = us ? (cfg.char + k) % 5 : k
      g.players.push({
        id: i,
        us,
        attack,
        char,
        hp: 100,
        x: [0, -3, 3, -11, 11][k],
        z: (attack ? -1 : 1) * (k === 0 ? 21 : k < 3 ? 17 : 19),
        y: 0,
        yaw: attack ? Math.PI : 0,
        pitch: 0,
        walk: 0,
        fall: 0,
        wait: 0,
        think: 0,
        act: 0,
        name: i ? names[char + (us ? 0 : 5)] : 'You',
        alert: 0,
        side: k % 2 ? 0 : 1,
      })
    }
    g.me = g.players[0]
    g.goal = sites[random() > 0.5 ? 1 : 0]
    g.bag = { owner: g.attack ? g.me : g.players[5], full: false, x: 0, z: -21 }
    speak(g.attack ? 1 : 0)
    notice(g.attack ? 'Carry the bag to A or B' : 'Defend sites A and B', 3)
  }
  function finish(us, reason) {
    if (g.result) return
    us ? g.us++ : g.them++
    let pay = (us ? 1450 : 1000) + g.bonus
    g.money += pay
    g.result = { us, reason, pay, delay: 3.35 }
    sound(us ? 810 : 170, 0.5, 0.09)
  }
  function move(p, dx, dz) {
    let ox = p.x,
      oz = p.z
    const canClimb = (o) =>
      p === g.me && p.char === 4 && ['wall', 'van', 'crate', 'sacks'].includes(o.type) && o.h <= 2.1
    for (let axis of ['x', 'z']) {
      const old = p[axis]
      p[axis] = clamp(old + (axis === 'x' ? dx : dz), -22.6, 22.6)
      if (obs.some((o) => inside(p, o, 0.345) && !canClimb(o))) p[axis] = old
    }
    p.y = 0
    if (p.char === 4 && p === g.me)
      for (const o of obs) if (canClimb(o) && inside(p, o, 0.345)) p.y = max(p.y, o.h)
    p.walk = dist(p, { x: ox, z: oz }) > 0.0001 ? 1 : 0
  }
  const obscured = (a, b) =>
    g.zones.some((z) => {
      if (z.kind !== 6) return false
      const t = clamp(
        ((z.x - a.x) * (b.x - a.x) + (z.z - a.z) * (b.z - a.z)) / (dist(a, b) ** 2 || 1),
        0,
        1,
      )
      return Math.hypot(z.x - a.x - (b.x - a.x) * t, z.z - a.z - (b.z - a.z) * t) < 3.1
    })
  function visible(a, b) {
    return (
      !blocked(
        obs,
        a,
        b,
        0,
        1.46 +
          min(
            (a.y || 0) - (a === g.me ? g.crouch : a.duck || 0) * 0.64,
            (b.y || 0) - (b === g.me ? g.crouch : b.duck || 0) * 0.64,
          ),
      ) && !obscured(a, b)
    )
  }
  function hurt(p, amount, from) {
    if (!p.hp || g.result) return
    p.hp = max(0, p.hp - amount)
    if (p === g.me) {
      g.damage = 0.5
      g.from = dir(p, from)
      sound(95, 0.13, 0.13)
    }
    if (from === g.me && p !== g.me) {
      g.hit = 0.2
      g.down = !p.hp
      sound(p.hp ? 855 : 1220, 0.1)
    }
    if (!p.hp) {
      if (p === g.bag.owner) {
        let x = p.x,
          z = p.z
        for (let o of obs)
          if (inside({ x, z }, o, 0.36)) {
            const options = [
              { x: o.l - 0.55, z },
              { x: o.r + 0.55, z },
              { x, z: o.t - 0.55 },
              { x, z: o.b + 0.55 },
            ]
            const drop = options
              .filter((a) => !obs.some((o) => inside(a, o, 0.36)))
              .sort((a, b) => dist(p, a) - dist(p, b))[0]
            if (drop) {
              x = drop.x
              z = drop.z
            }
          }
        Object.assign(g.bag, { owner: null, x, z })
        notice('Bag dropped')
      }
      if (from === g.me && p !== g.me && p.us !== from.us) {
        g.kills++
        g.bonus += 150
        notice(p.name + ' down  +৳150', 1.45)
      }
      g.feed.unshift({ us: from.us, text: from.name + '   ›   ' + p.name, until: g.age + 3.4 })
      if (p === g.me) notice('You fell • Spectating', 2.2)
    }
  }
  function reload() {
    if (g.reload || g.ammo === gear[g.gun][5]) return
    g.reload = g.reloadDuration
    if (!playClip(3, 0.84, 0, 1.42 / g.reloadDuration)) sound(300, 0.2, 0.06, true)
  }
  function shoot(p) {
    let [, , , dmg, delay, , , range] = gear[g.gun]
    if (g.reload || p.wait > 0 || p.act || g.readyIn > 0) return
    if (!g.ammo) {
      reload()
      return
    }
    g.ammo--
    p.wait = Math.max(-0.02, p.wait) + delay
    const speed = min(1, Math.hypot(g.vx, g.vz) / 4.42)
    const cone =
      g.gun > 2
        ? 0
        : (speed * 0.029 + g.spray * 0.0008) * (1 - 0.65 * g.crouch) * (1 - 0.52 * g.ads)
    const yaw =
      p.yaw + (random() - 0.5) * cone + (g.gun === 1 ? sin(g.spray * 0.83) * g.spray * 0.0012 : 0)
    const aim = p.pitch + g.recoil + (random() - 0.5) * cone
    if (g.gun < 3) {
      g.spray = min(10, g.spray + 1)
      g.recovery = 0.19
      p.alert = g.age + 0.75
    }
    if (g.gun < 3) g.recoil += [0.025, 0.014, 0.052][g.gun] * (1 - 0.4 * g.ads)
    g.kick = 1
    if (g.gun > 2 || !playClip(g.gun)) {
      sound(110, 0.16, g.gun > 2 ? 0.04 : 0.17)
      sound(0, g.gun === 2 ? 0.47 : 0.2, g.gun > 2 ? 0.035 : 0.24, true)
    }
    let hit = null,
      near = range,
      high = false
    const melee = g.gun > 2
    let slope = Math.tan(aim)
    const dx = sin(yaw) || 1e-9,
      dz = -cos(yaw) || 1e-9,
      origin = 1.58 + p.y - g.crouch * 0.64 + Math.sin(g.stride) * p.walk * 0.019 * (1 - g.ads)
    // Clip the crosshair ray to actual vertical cover, including the ground.
    if (slope < 0) near = min(near, -origin / slope)
    for (const o of obs) {
      const l = (o.l - p.x) / dx,
        r = (o.r - p.x) / dx,
        t = (o.t - p.z) / dz,
        b = (o.b - p.z) / dz
      let entry = max(0, min(l, r), min(t, b)),
        exit = min(near, max(l, r), max(t, b))
      if (entry <= exit && min(origin + slope * entry, origin + slope * exit) < o.h)
        near = max(entry, slope < 0 ? (o.h - origin) / slope : entry)
    }
    for (const e of g.players) {
      if (e.us || !e.hp) continue
      const d = (e.x - p.x) * dx + (e.z - p.z) * dz
      if (d < 0 || d > near) continue
      const h = origin - e.y + (e.duck || 0) * 0.64 + slope * d
      const margin = melee
        ? 0.7
        : g.gun === 2
          ? 0.22 + 0.062 * d
          : g.touch
            ? 0.088 + d * 0.017
            : 0.05 + d * 0.002
      const radius = (h > 1.5 ? 0.133 : 0.25) + margin
      if (Math.abs((e.x - p.x) * dz - (e.z - p.z) * dx) < radius && h > 0 && h < 1.82) {
        hit = e
        near = d
        high = h > 1.51
      }
    }
    if (hit) {
      let power = g.gun === 2 ? max(19, 132 - near * 8) : dmg
      if (!melee && g.gun !== 2) {
        power *= high ? 1.6 : 1
        const drop = g.gun === 0 ? 12 : 24
        power *= clamp(1 - max(0, near - drop) * 0.012, 0.65, 1)
      }
      hurt(hit, Math.round(power), p)
    } else if (!melee && near < range) {
      g.impacts.push({
        x: p.x + dx * (near - 0.044),
        z: p.z + dz * (near - 0.044),
        y: origin + slope * (near - 0.044),
        until: g.age + 0.25,
      })
    }
  }
  function action(code) {
    let p = g.me
    if (!p?.hp || g.result) return
    if (code === 'KeyR') reload()
    if (code === 'KeyQ') {
      if (g.cool > 0) {
        notice(g.cool > 90 ? 'Skill already used' : 'Skill recharging', 1)
        return
      }
      if (!p.char) {
        g.sprint = 4
        g.cool = 30
        notice('Fast sprint')
      }
      if (p.char === 1) {
        g.scan = 8
        g.cool = 999
        notice('Phone scan • Check radar')
      }
      if (p.char === 3) {
        for (let ally of g.players)
          if (ally.us && ally.hp && dist(p, ally) < 10) ally.hp = min(100, ally.hp + 25)
        g.cool = 999
        notice('Healing whistle • +25 HP')
        sound(1600, 0.55, 0.08)
      }
      if ([2, 4].includes(p.char)) notice('Passive skill • Always active')
      else sound(720, 0.16)
    }
    if (['KeyG', 'KeyT'].includes(code)) {
      const kind = code === 'KeyG' ? 5 : 6
      if (!g.items[kind]) {
        notice(gear[kind][0] + ' unavailable', 1)
        return
      }
      let point = { x: p.x, z: p.z }
      for (let i = 0.25; i <= (p.char === 2 ? 18 : 12); i += 0.25) {
        let target = { x: p.x + sin(p.yaw) * i, z: p.z - cos(p.yaw) * i }
        if (obs.some((o) => inside(target, o, 0.2))) break
        point = target
      }
      g.items[kind] = false
      g.zones.push({ ...point, kind, left: kind === 5 ? 5 : 8 })
      sound(0, 0.52, 0.18, true)
      notice(gear[kind][0] + ' deployed', 1)
    }
  }
  function bot(p, dt) {
    const b = g.bag,
      k = p.id % 5,
      carry = b.owner === p
    p.think -= dt
    if (p.think <= 0) {
      p.think = 0.18 + random() * 0.15
      let target = null,
        closest = 26
      for (const e of g.players)
        if (e.hp && p.us !== e.us && dist(p, e) < closest && visible(p, e)) {
          target = e
          closest = dist(p, e)
        }
      if (target) p.lastSeen = { x: target.x, z: target.z, until: g.age + 2.6 }
      if (target !== p.target) p.wait = max(p.wait, 0.45 + random() * 0.5)
      p.target = target
      let site = sites[p.side],
        dest
      if (b.full) {
        dest = p.attack ? { x: b.x + (k % 2 ? 3 : -3), z: b.z - 2 - (k % 3) } : b
      } else if (p.attack) {
        if (!b.owner || carry) dest = carry ? g.goal : b
        else if (b.owner === g.me) dest = dist(b.owner, site) < 10 ? b.owner : site
        else
          dest =
            k === 4
              ? sites[1 - sites.indexOf(g.goal)]
              : { x: g.goal.x + (k % 2 ? 1 : -1) * 2, z: g.goal.z + (k % 3) * 1.35 }
      } else {
        const alert = g.players.find(
          (v) =>
            v.us !== p.us &&
            v.hp &&
            (v.act > 0 || (v === b.owner && v.alert > g.age && dist(v, site) > 12)),
        )
        if (alert) dest = alert
        else if (g.age > 16)
          dest =
            g.players
              .filter((v) => v.hp && v.attack && (v.alert > g.age || visible(p, v)))
              .sort((a, b) => dist(a, p) - dist(b, p))[0] || site
        else dest = { x: site.x + (k > 2 ? 2 : -2), z: 1.65 + (k % 3) * 1.65 }
      }
      // Only one bot commits to a loose bag. Others screen separate approaches.
      if ((!b.owner && !b.full && p.attack) || (b.full && !p.attack)) {
        const first = g.players
          .filter((v) => v.us === p.us && v.hp && v !== g.me)
          .sort((a, c) => dist(a, b) - dist(c, b))[0]
        if (first !== p) {
          const angle = k * 1.257
          const post = { x: b.x + cos(angle) * 4, z: b.z + sin(angle) * 4 }
          if (
            Math.max(Math.abs(post.x), Math.abs(post.z)) < 22 &&
            !obs.some((o) => inside(post, o, 0.4))
          )
            dest = post
        }
      } else if (!carry && !target && p.lastSeen?.until > g.age) dest = p.lastSeen
      p.destination = dest
      PROFILE: cfg.probe?.path()
      p.next = route(p, dest)
    }
    const target = p.target?.hp && visible(p, p.target) ? p.target : null
    const objective = carry || (!b.owner && !b.full && p.attack) || (!p.attack && b.full)
    const dest = p.destination,
      way = p.next
    if (target) {
      const turn = wrap(dir(p, target) - p.yaw)
      p.yaw += clamp(turn, -dt * 6, dt * 6)
      p.pitch = atan2(target.y - p.y - 0.32, dist(p, target))
      if (p.wait <= 0 && !p.act && Math.abs(turn) < 0.13) {
        p.burst = ((p.burst || 0) + 1) % 3
        p.wait = p.burst ? 0.155 : 0.84 + random() * 0.24
        let accuracy =
          (p.us ? 0.4 : [0.22, 0.38, 0.55][cfg.level]) *
          clamp(1.38 - dist(p, target) / 30, 0.42, 1.16)
        const landed = random() < accuracy
        if (landed) hurt(target, p.us ? 17 : cfg.level === 2 ? 20 : 16, p)
        p.alert = g.age + 1
        const listener = g.me.hp ? g.me : g.players.find((pp) => pp.us && pp.hp) || g.me
        const radius = dist(p, listener)
        if (radius < 32) {
          const gain = (visible(p, listener) ? 0.59 : 0.27) / (1 + radius * 0.15)
          if (!playClip(k % 2, gain, sin(dir(listener, p) - listener.yaw), 0.88))
            sound(0, 0.18, 0.13 * gain, true)
        }
        g.trace.push({
          a: { x: p.x, z: p.z },
          b: { x: target.x + (landed ? 0 : random() * 1.6 - 0.8), z: target.z },
          time: 0.085,
        })
      }
    } else {
      p.pitch = 0
      p.yaw = dist(p, dest) > 0.65 ? dir(p, way) : p.attack ? Math.PI : 0
    }
    p.walk = 0
    if (
      dist(p, dest) > (objective ? 0.68 : 1.1) &&
      !p.act &&
      (!target || objective || dist(target, p) > 14)
    ) {
      let a = dir(p, way),
        speed = dt * (carry ? 3.4 : 3.08)
      move(p, sin(a) * speed, -cos(a) * speed)
    } else if (target && !objective && !p.act) {
      const t = sin(g.age * 2 + p.id) * dt * 1.7
      move(p, cos(p.yaw) * t, sin(p.yaw) * t)
    }
    if (!p.act && !carry) {
      for (const ally of g.players) {
        if (ally === p || !ally.hp || ally.us !== p.us) continue
        const d = dist(p, ally)
        if (d >= 2.3) continue
        const a = d < 0.001 ? p.id * 2.4 : dir(ally, p)
        const push = dt * (2.3 - d) * 2.4
        move(p, sin(a) * push, -cos(a) * push)
      }
    }
  }
  function step(dt) {
    if (g.result) return
    g.age += dt
    g.readyIn = max(0, g.readyIn - dt)
    if ((g.recovery -= dt) <= 0) g.spray = max(0, g.spray - dt * 25)
    g.ads += ((g.aim ? 1 : 0) - g.ads) * (1 - Math.exp(-dt * 19))
    g.recoil *= Math.exp(-dt * 7)
    g.swayX *= Math.exp(-dt * 12)
    g.swayY *= Math.exp(-dt * 12)
    g.clock -= dt
    if (g.clock <= 10 && g.clock + dt > 10) speak(6)
    for (const k of ['damage', 'hit', 'sprint', 'scan', 'cool']) g[k] = max(0, g[k] - dt)
    g.kick = max(0, g.kick - dt * (g.gun > 2 ? 3 : 7))
    g.trace = g.trace.filter((l) => (l.time -= dt) > 0)
    g.feed = g.feed.filter((f) => f.until > g.age).slice(0, 4)
    const me = g.me,
      b = g.bag,
      key = g.keys
    g.crouch += ((key.KeyC ? 1 : 0) - g.crouch) * (1 - Math.exp(-dt * 17))
    g.impacts = g.impacts.filter((a) => a.until > g.age)
    if (g.reload > 0 && (g.reload = max(0, g.reload - dt)) === 0) {
      g.ammo = gear[g.gun][5]
      sound(480)
    }
    g.zones = g.zones.filter((z) => (z.left -= dt) > 0)
    for (let p of g.players) {
      if (g.duel && p !== me) continue
      if (!p.hp) {
        p.fall += dt
        continue
      }
      p.wait = p === me && (key.fire || key.Space) ? max(-dt, p.wait - dt) : max(0, p.wait - dt)
      for (let z of g.zones) if (z.kind === 5 && !p.us && dist(p, z) < 2.8) hurt(p, dt * 49, me)
      if (!p.hp) continue
      if (p !== me) {
        PROFILE: cfg.probe?.beginAI()
        bot(p, dt)
        PROFILE: cfg.probe?.endAI()
      } else {
        p.yaw += ((key.ArrowRight || 0) - (key.ArrowLeft || 0)) * dt * 1.86
        p.pitch = clamp(p.pitch + ((key.ArrowUp || 0) - (key.ArrowDown || 0)) * dt, -1.25, 1.25)
        const dx = (key.KeyD || 0) - (key.KeyA || 0) + (key.x || 0),
          dz = (key.KeyW || 0) - (key.KeyS || 0) - (key.z || 0)
        g.running = !!(
          (key.ShiftLeft || key.ShiftRight) &&
          dz > 0 &&
          !key.fire &&
          !key.Space &&
          !g.aim &&
          !key.KeyC &&
          !g.reload
        )
        if (g.running) g.readyIn = 0.18
        const v =
          ((g.sprint > 0 ? 8.3 : g.running ? 6.2 : 4.42) *
            (1 - 0.48 * g.ads) *
            (1 - 0.55 * g.crouch)) /
          max(1, Math.hypot(dx, dz))
        const alpha = 1 - Math.exp(-dt * (dx || dz ? 16 : 24))
        g.vx += ((cos(p.yaw) * dx + sin(p.yaw) * dz) * v - g.vx) * alpha
        g.vz += ((sin(p.yaw) * dx - cos(p.yaw) * dz) * v - g.vz) * alpha
        g.stride += dt * Math.hypot(g.vx, g.vz) * 3.2
        move(p, g.vx * dt, g.vz * dt)
        if (p.walk && (g.step -= dt) <= 0) {
          g.step = g.sprint || g.running ? 0.22 : g.crouch > 0.5 ? 0.47 : 0.34
          sound(0, 0.105, 0.033, true)
        }
        if (key.fire || key.Space || key.tap) {
          shoot(p)
          key.tap = 0
        }
      }
      if (g.duel) continue
      if (!b.full && !b.owner && p.attack && dist(p, b) < 1.65) {
        b.owner = p
        notice(p === me ? 'Bag picked up' : 'Bag recovered')
      }
      if (p === b.owner) {
        b.x = p.x
        b.z = p.z
      }
      const collecting = !b.full && p === b.owner && sites.find((s) => dist(s, p) < 3)
      const returning = b.full && !p.attack && dist(p, b) < 2.6
      const allow = collecting || returning
      if (p === me) g.prompt = allow ? (returning ? 'Return money' : 'Collect chada') : ''
      if (allow && (p !== me || key.KeyE)) {
        p.act += dt
        if (collecting && p.act === dt && !g.attack)
          notice('Gang collecting at ' + collecting.label + '!', 3)
        if (collecting && p.act >= 5) {
          Object.assign(b, { full: true, owner: null, x: p.x, z: p.z, site: collecting.label })
          g.clock = 35
          p.act = 0
          g.prompt = ''
          notice('Chada collected • Site ' + b.site, 3)
          speak(g.attack ? 2 : 3)
        } else if (returning && p.act >= 6) {
          if (p === me) {
            g.returns++
            g.bonus += 500
          }
          speak(7)
          finish(!g.attack, 'Money returned')
          return
        }
      } else p.act = 0
    }
    if (g.duel) return
    const attackers = g.players.some((p) => p.hp && p.attack),
      guards = g.players.some((p) => p.hp && !p.attack)
    if (!b.full && (!attackers || g.clock <= 0))
      finish(!g.attack, attackers ? 'Time expired' : 'Gang stopped')
    else if (b.full && g.clock <= 0) finish(g.attack, 'CNG escaped with the bag')
    g.fast = !me.hp || (!guards && b.full)
  }
  return {
    state: g,
    start,
    prepare,
    deploy,
    step,
    buy,
    selected,
    cost,
    can,
    action,
    visible,
    obscured,
  }
}
