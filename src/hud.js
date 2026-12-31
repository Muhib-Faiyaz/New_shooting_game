import { sites, dist } from './levels'
import { chars, gear } from './data'
const gold = '#ffbf48',
  aqua = '#51ffdf',
  red = '#ff6050',
  white = '#fff8e8',
  bg = 'rgba(10,16,19,.76)'
export function display(canvas, cfg) {
  const c = canvas.getContext('2d')
  let w, h, u
  function resize() {
    w = innerWidth
    h = innerHeight
    u = Math.min(w / 1220, h / 695)
    u = Math.max(0.68, u)
    let dpi = Math.min(devicePixelRatio, 2)
    canvas.width = w * dpi
    canvas.height = h * dpi
    c.setTransform(dpi, 0, 0, dpi, 0, 0)
  }
  function rect(x, y, width, height, color = bg) {
    c.fillStyle = color
    c.fillRect(x, y, width, height)
  }
  function line(x, y, x2, y2, color, width = 2) {
    c.beginPath()
    c.strokeStyle = color
    c.lineWidth = width
    c.moveTo(x, y)
    c.lineTo(x2, y2)
    c.stroke()
  }
  function txt(s, x, y, size = 18, color = white, align = 'center', font = 'Barlow') {
    c.fillStyle = color
    c.font = (font === 'Anton' ? '' : '700 ') + size * u + 'px ' + font + ',Bangla'
    c.textAlign = align
    c.textBaseline = 'middle'
    c.shadowColor = '#020c16'
    c.shadowBlur = 3
    c.fillText(s, x, y)
    c.shadowBlur = 0
  }
  function dot(x, y, r, color) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  function draw(g, eye, gl, sim) {
    const { players, me, bag: b } = g
    let x = w / 2,
      y = h / 2
    c.clearRect(0, 0, w, h)
    const shade = c.createRadialGradient(x, y, h * 0.31, x, y, Math.hypot(x, y))
    shade.addColorStop(0, '#0b101200')
    shade.addColorStop(1, '#060b1180')
    rect(0, 0, w, h, shade)
    if (g.zones.some((z) => z.kind === 6 && dist(eye, z) < 3.1)) rect(0, 0, w, h, '#adb9b7fc')
    if (g.damage > 0 && me.hp) {
      const gradient = c.createRadialGradient(x, y, h * 0.2, x, y, w * 0.55)
      gradient.addColorStop(0, '#ff000000')
      gradient.addColorStop(1, 'rgba(250,37,10,' + g.damage + ')')
      rect(0, 0, w, h, gradient)
      c.save()
      c.translate(x, y)
      c.rotate(g.from - me.yaw)
      rect(-30 * u, -114 * u, 60 * u, 6 * u, red)
      c.restore()
    }
    for (const impact of g.impacts) {
      const point = gl.project(impact, impact.y)
      if (!point) continue
      const age = (impact.until - g.age) * 4
      for (let i = 0; i < 9; i++) {
        const dx = (1 - age) * Math.cos(i * 4.5) * 15,
          dy = (1 - age) * Math.sin(i * 0.9) * 16
        dot(
          point[0] + dx,
          point[1] + dy - 6 * (1 - age),
          u * (1.2 + 2 * (1 - age)),
          'rgba(255,223,173,' + age * 0.61 + ')',
        )
      }
    }
    for (const t of g.trace) {
      let a = gl.project(t.a, 1.31),
        b = gl.project(t.b, 1.19)
      if (a && b) line(...a, ...b, '#ffe684a8', 1.35)
    }
    let pos = g.duel
      ? []
      : b.full || !b.owner
        ? [{ ...b, label: b.full ? 'RETURN' : 'BAG' }]
        : sites
    for (let p of pos) {
      let point = gl.project(p, 2.55)
      const d = dist(eye, p)
      let left = Math.sin(Math.atan2(p.x - eye.x, eye.z - p.z) - eye.yaw) < 0
      let xx = Math.min(
          w - 35 * u,
          Math.max(35 * u, point ? point[0] : left ? 35 * u : w - 35 * u),
        ),
        yy = Math.min(h * 0.65, Math.max(122 * u, point ? point[1] - 20 * u : y))
      if (d < 2.65) continue
      c.save()
      c.translate(xx, yy)
      c.rotate(Math.PI / 4)
      rect(-14 * u, -14 * u, 28 * u, 28 * u, bg)
      c.strokeStyle = gold
      c.lineWidth = 2
      c.strokeRect(-14 * u, -14 * u, 28 * u, 28 * u)
      c.restore()
      txt(p.label.length > 1 ? '৳' : p.label, xx, yy, 21, gold)
      txt(Math.round(d) + ' m', xx, yy + 32 * u, 16)
    }
    for (let p of players) {
      if (!p.hp || eye === p) continue
      let point = gl.project(p, p.y + 2.12)
      if (!point || !sim.visible(eye, p)) continue
      const [px, py] = point
      if (p.us) {
        txt('▼ ' + p.name, px, py, 16, aqua)
        rect(px - 18 * u, py + 10 * u, 36 * u, 3 * u, bg)
        rect(px - 18 * u, py + 10 * u, 0.36 * p.hp * u, 3 * u, aqua)
      } else {
        txt(p === b.owner ? '৳' : '◆', px, py, p === b.owner ? 24 : 16, p === b.owner ? gold : red)
        if (p.hp < 100) {
          rect(px - 18 * u, py + 10 * u, 36 * u, 3 * u, bg)
          rect(px - 18 * u, py + 10 * u, 0.36 * p.hp * u, 3 * u, red)
        }
      }
    }
    const r = (w < 600 ? 57 : 86) * u,
      m = 16 * u + r,
      sc = r / 24
    c.save()
    c.translate(m, m)
    c.beginPath()
    c.arc(0, 0, r, 0, Math.PI * 2)
    c.clip()
    rect(-r, -r, r * 2, r * 2, bg)
    for (let o of g.obs) rect(o.l * sc, o.t * sc, o.w * sc, o.d * sc, '#547181')
    for (let s of sites) {
      dot(s.x * sc, 0, 3 * sc, '#8d671e')
      txt(s.label, s.x * sc, 0, 17, gold)
    }
    for (let p of players) {
      if (!p.hp || p === eye) continue
      if (
        p.us ||
        players.some((ally) => ally.us && ally.hp && dist(p, ally) < 24 && sim.visible(ally, p)) ||
        p.alert > g.age ||
        (g.scan && dist(p, me) < 26)
      )
        dot(p.x * sc, p.z * sc, 4 * u, p.us ? aqua : red)
    }
    if (!g.duel && (b.full || !b.owner || b.owner.us))
      rect(b.x * sc - 4 * u, b.z * sc - 4 * u, 8 * u, 8 * u, gold)
    c.translate(eye.x * sc, eye.z * sc)
    c.rotate(eye.yaw)
    c.beginPath()
    c.moveTo(0, -37 * u)
    c.lineTo(21 * u, -31 * u)
    c.lineTo(0, 0)
    c.lineTo(-21 * u, -31 * u)
    c.closePath()
    c.fillStyle = '#ffffff30'
    c.fill()
    c.beginPath()
    c.moveTo(0, -9 * u)
    c.lineTo(6 * u, 6 * u)
    c.lineTo(0, 3 * u)
    c.lineTo(-6 * u, 6 * u)
    c.closePath()
    c.fillStyle = white
    c.fill()
    c.restore()
    c.beginPath()
    c.arc(m, m, r, 0, Math.PI * 2)
    c.lineWidth = 1.5
    c.strokeStyle = '#fffc'
    c.stroke()
    const clock = Math.ceil(g.clock),
      count = (us) => players.filter((p) => p.hp && p.us === us).length
    rect(x - 138 * u, 13 * u, 276 * u, 51 * u)
    for (let side of [-1, 1]) {
      const col = side < 0 ? aqua : red
      txt(side < 0 ? g.us : g.them, x + side * 109 * u, 39 * u, 31, col, 'center', 'Anton')
      for (let i = 0; i < 5; i++)
        rect(
          x + side * (47 + i * 7) * u - 2 * u,
          32 * u,
          4.5 * u,
          14 * u,
          i < count(side < 0) ? col : '#456',
        )
    }
    txt(
      Math.floor(clock / 60) + ':' + String(clock % 60).padStart(2, '0'),
      x,
      39 * u,
      27,
      clock <= 10 ? red : white,
      'center',
      'Anton',
    )
    const status = g.duel
      ? 'RIFLE DUEL  /  ' + g.room + '  •  ' + g.ping + ' MS'
      : b.full
        ? (g.attack ? 'PROTECT BAG' : 'RETURN BAG') + '  •  CNG AT ' + b.site
        : g.attack
          ? b.owner === me
            ? 'TAKE BAG TO A OR B'
            : b.owner
              ? 'ESCORT BAG'
              : 'RECOVER BAG'
          : 'DEFEND A AND B'
    rect(x - 117 * u, 64 * u, 234 * u, 27 * u, bg)
    txt('R' + g.round + '   /   ' + status, x, 77 * u, 15, gold)
    g.feed.forEach((f, i) => {
      rect(w - 180 * u, (62 + i * 28) * u, 166 * u, 26 * u, bg)
      txt(f.text, w - 97 * u, (75 + i * 28) * u, 16, f.us ? aqua : red)
    })
    if (!g.result && g.until > g.age) {
      txt(g.notice, x, 122 * u, 24, white, 'center', 'Anton')
      const bangla =
        !g.duel && g.age < 3 && g.notice !== 'Fast sprint'
          ? g.attack
            ? 'ব্যাগ নিয়ে এগিয়ে যাও!'
            : 'এলাকা রক্ষা করো!'
          : g.notice.startsWith('Chada collected')
            ? g.attack
              ? 'টাকা তোলা হয়েছে!'
              : 'টাকা ফেরত দাও!'
            : ''
      if (bangla) txt(bangla, x, 151 * u, 17, gold)
    }
    if (me.hp) {
      let gap = (4 + g.kick * 7 + g.spray * 0.9 + Math.hypot(g.vx, g.vz) * 1.4 - g.crouch * 1.5) * u
      for (let i = 0; i < 4; i++) {
        c.save()
        c.translate(x, y)
        c.rotate((i * Math.PI) / 2)
        if (g.ads < 0.7) line(0, gap, 0, gap + 8 * u, '#001a20', 3)
        if (g.ads < 0.7) line(0, gap, 0, gap + 8 * u, white, 1.5)
        if (g.hit) line(8 * u, 8 * u, 17 * u, 17 * u, g.down ? red : gold, 3)
        c.restore()
      }
      dot(x, y, g.ads > 0.7 ? 1.45 : 1.8, g.ads > 0.7 ? red : white)
      if (g.prompt || g.reload) {
        let label = g.prompt ? 'HOLD E  •  ' + g.prompt.toUpperCase() : 'RELOADING'
        rect(x - 107 * u, y + 49 * u, 214 * u, 36 * u)
        txt(label, x, y + 67 * u, 18, gold)
        rect(
          x - 107 * u,
          y + 85 * u,
          214 * u * (g.prompt ? me.act / (g.attack ? 5 : 6) : 1 - g.reload / g.reloadDuration),
          4 * u,
          aqua,
        )
      }
    } else {
      rect(x - 136 * u, h - 111 * u, 272 * u, 38 * u)
      txt('SPECTATING  •  ' + eye.name.toUpperCase() + '   ×3', x, h - 92 * u, 18, gold)
    }
    const by = h - 49 * u
    rect(18 * u, by - 29 * u, 154 * u, 58 * u)
    txt(
      '+  ' + Math.ceil(eye.hp) + ' HP',
      34 * u,
      by - 6 * u,
      23,
      eye.hp < 30 ? red : white,
      'left',
      'Anton',
    )
    rect(34 * u, by + 13 * u, 121 * u, 5 * u, '#354554')
    rect(34 * u, by + 13 * u, 1.21 * eye.hp * u, 5 * u, eye.hp < 30 ? red : aqua)
    if (me.hp) {
      rect(w - 205 * u, by - 29 * u, 188 * u, 58 * u)
      txt(gear[g.gun][0].toUpperCase(), w - 112 * u, by - 13 * u, 16, gold)
      txt(
        g.gun > 2 ? 'MELEE' : g.ammo + ' / ' + gear[g.gun][5] + '     R',
        w - 112 * u,
        by + 10 * u,
        21,
        white,
        'center',
        'Anton',
      )
      const passive = [2, 4].includes(me.char)
      const ability = passive
        ? 'PASSIVE'
        : g.cool > 90
          ? 'USED'
          : g.cool
            ? Math.ceil(g.cool) + 's'
            : 'Q'
      if (w > 610) {
        const label = g.duel
          ? '1 V 1    /    FIRST TO 5'
          : ability +
            '   ' +
            chars[cfg.char][1].toUpperCase() +
            (g.items[5] ? '     G  FIRE' : '') +
            (g.items[6] ? '     T  GAS' : '')
        rect(x - 153 * u, by - 17 * u, 306 * u, 34 * u)
        txt(label, x, by, 16, gold)
        if (!g.duel && !g.touch && w > 960 && g.age < 8 && g.round === 1)
          txt(
            'WASD  MOVE    •    SHIFT  RUN    •    C  CROUCH    •    E  BAG    •    P  PAUSE',
            x,
            h - 13 * u,
            13,
          )
      }
    }
    if (g.result) {
      const a = g.result
      rect(0, 0, w, h, '#03142585')
      rect(0, y - 95 * u, w, 190 * u, bg)
      txt(
        a.draw ? 'DRAW' : a.us ? 'ROUND WON' : 'ROUND LOST',
        x,
        y - 38 * u,
        49,
        a.us ? aqua : red,
        'center',
        'Anton',
      )
      txt(g.duel ? a.reason : a.reason + '    /    +৳' + a.pay, x, y + 17 * u, 23)
      txt(
        a.final
          ? 'MATCH COMPLETE'
          : !g.duel && g.round === 6
            ? 'SWITCHING SIDES'
            : g.us === 7 || g.them === 7
              ? 'MATCH COMPLETE'
              : 'NEXT ROUND',
        x,
        y + 60 * u,
        17,
        gold,
      )
    }
  }
  return { resize, draw }
}
