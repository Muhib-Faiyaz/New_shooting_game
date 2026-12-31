import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Original shop names. The sign painter uses the bundled Bengali typeface,
// including its shaping tables, before any surfaces are uploaded to WebGL.
export const shops = [
  ['সোনাঝুরি ফলঘর', '#9c281c', '#ffe588'],
  ['রোদেলা চা ঘর', '#146552', '#ffeabb'],
  ['গলির মোড় বস্ত্রালয়', '#293e73', '#fff0c5'],
  ['সাতরঙা মসলা', '#d79124', '#561f15'],
  ['নীলঘুড়ি টেলিকম', '#116272', '#f8f1c8'],
  ['শাপলা সবজি ঘর', '#466126', '#fff2b1'],
  ['বকুলতলা ভাণ্ডার', '#853329', '#ffecc0'],
  ['চন্দ্রবিন্দু বইঘর', '#e2c997', '#233e4a'],
]
export const lines = [
  ['ভোরপাখি পরিবহন', '#135044', '#ffe790'],
  ['মেঘডানা এক্সপ্রেস', '#8d2420', '#fff3c4'],
  ['জোনাকি পরিবহন', '#1d4069', '#ffdf91'],
  ['দিগন্তরেখা বাস সার্ভিস', '#9d451a', '#fff2cb'],
]
export const routes = [
  'ঢাকা  •  কুমিল্লা',
  'ঢাকা  •  সিলেট',
  'ঢাকা  •  খুলনা',
  'ঢাকা  •  চট্টগ্রাম',
]
const ivory = '#f5e6bf',
  dark = '#282529'
function board(c, w, h, [name, bg, fg = ivory]) {
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)
  c.lineWidth = 3
  c.strokeStyle = fg
  c.strokeRect(8, 8, w - 16, h - 16)
  for (const x of [31, w - 31]) {
    c.save()
    c.translate(x, h / 2)
    c.rotate(Math.PI * 0.25)
    c.fillStyle = fg
    c.fillRect(-10, -10, 20, 20)
    c.fillStyle = bg
    c.fillRect(-5, -5, 10, 10)
    c.restore()
  }
  c.fillStyle = fg
  c.font = '700 76px Bangla'
  c.textAlign = 'center'
  c.fillText(name, w / 2, 91, w - 109)
  const grime = c.createLinearGradient(0, 0, 0, h)
  grime.addColorStop(0, '#160f0c77')
  grime.addColorStop(0.34, '#fff5c905')
  grime.addColorStop(1, '#31180d40')
  c.fillStyle = grime
  c.fillRect(0, 0, w, h)
}

// Draw shallow interiors into the same atlas as facade trim. Shelves and
// stock sit behind the counter, without a new opaque prop in a playable lane.
function interior(c, w, h, kind, rand) {
  const tickets = kind === 'tickets',
    produce = kind === 'market'
  function box(color, x, y, a, b) {
    c.fillStyle = color
    c.fillRect(x, y, a, b)
  }
  box('#241c19', 0, 0, w, h)
  const hues = ['#b6411e', '#89712d', '#bf8424', '#337365', '#985330', '#dcc9a7']
  for (let j = 0; j < 3; j++) {
    const y = 54 + j * 57
    for (let x = 7; x < w; x += 17) {
      const tall = 20 + rand() * 25
      box(hues[Math.floor(rand() * hues.length)], x, y - tall, 14, tall)
      box(ivory, x, y - tall * 0.67, 14, 5)
      box('#0f0c1250', x, y - tall, 4, tall)
    }
    box('#8a6042', 0, y, w, 6)
  }
  box('#0a0d11a4', 0, 0, w, h)
  if (tickets) {
    box('#214349', 0, 0, w, 166)
    for (let i = 0; i < 4; i++) {
      box('#122526', 14 + 126 * i, 19, 105, 134)
      box('#436467', 18 + 126 * i, 23, 96, 65)
      box('#d6cc9c', 30 + 126 * i, 96, 51, 38)
      for (let j = 0; j < 4; j++) box('#3b3934', 33 + 126 * i, 102 + j * 8, 41, 3)
    }
    for (let x = 0; x < w; x += 22) box('#0d1a20', x, 0, 4, 163)
  } else if (produce) {
    for (let i = 0; i < 6; i++) {
      box('#955d2c', 6 + i * 84, 140, 79, 37)
      for (let j = 0; j < 17; j++) {
        c.fillStyle = ['#aabb42', '#ee8720', '#bf3420', '#779b25', '#e2b63a', '#598327'][i]
        c.beginPath()
        c.ellipse(16 + i * 84 + rand() * 55, 143 - rand() * 25, 10, 8, 0, 0, 7)
        c.fill()
      }
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const x = 18 + i * 33
      box('#89795e', x, 107, 29, 50)
      box(hues[i], x + 2, 116, 25, 38)
      box('#e0ccb6aa', x + 4, 113, 6, 40)
      box('#ad3328', x - 1, 103, 31, 9)
    }
    for (let i = 0; i < 7; i++) box(ivory, 360 + i * 19, 136, 14, 21)
    const kettle = c.createLinearGradient(235, 0, 323, 0)
    ;['#635b4b', '#f8ecd0', '#564837', '#867c6d'].forEach((v, i) => kettle.addColorStop(i / 3, v))
    box(kettle, 235, 89, 86, 69)
    box('#908678', 229, 84, 98, 6)
    box(dark, 259, 77, 34, 7)
  }
  box(tickets ? '#23605b' : '#714327', 0, 165, w, 91)
  for (let x = 0; x < w; x += 18) box('#1b110f66', x, 167, 3, 90)
  box('#b08757', 0, 158, w, 11)
  box('#20191a', 0, 169, w, 6)
  c.fillStyle = ivory
  c.textAlign = 'center'
  c.font = '700 43px Bangla'
  c.fillText(
    tickets ? 'টিকিট কাউন্টার' : produce ? 'তাজা ফল ও সবজি' : 'চা  •  বিস্কুট  •  সিঙ্গারা',
    256,
    232,
    470,
  )
}

export function streetAtlas() {
  const regions = new Map(),
    panels = []
  let seed = 125
  function rand() {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  }
  function region(key, rows, paint) {
    if (regions.has(key)) return regions.get(key)
    const tile = { rows, paint, used: false }
    regions.set(key, tile)
    return tile
  }
  function paintTile(c, { paint, x, y, rows }) {
    const h = 128 * rows
    c.save()
    c.translate(x, y)
    c.beginPath()
    c.rect(0, 0, 512, h)
    c.clip()
    paint(c, 512, h)
    for (let i = 0; i < 940 * rows; i++) {
      c.fillStyle = i % 3 ? '#271a1129' : '#fff6d925'
      c.fillRect(rand() * 512, rand() * h, 1 + rand() * 5, 1 + rand() * 2)
    }
    c.restore()
  }
  for (const k of ['tea', 'market', 'tickets'])
    region(k, 2, (c, w, h) => interior(c, w, h, k, rand))
  region('grille', 2, (c, w, h) => {
    c.fillStyle = '#231f1a'
    c.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 20)
      for (let x = 0; x < w; x += 24) {
        c.fillStyle = '#625b51'
        c.fillRect(x, y, 19, 15)
        c.fillStyle = '#161814'
        c.fillRect(x + 1, y + 1, 16, 11)
      }
  })
  region('poster', 2, (c, w, h) => {
    c.fillStyle = '#e3cc9b'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 4; i++) {
      c.fillStyle = ['#9b3f31', '#196453', '#b67d24', '#435378'][i]
      c.fillRect(i * 128 + 4, 5, 120, 240)
      c.fillStyle = ivory
      c.textAlign = 'center'
      c.font = '700 31px Bangla'
      c.fillText(['মেলা', 'নাটক', 'গানের', 'নতুন'][i], i * 128 + 64, 46)
      c.fillText(['আজ', 'কাল', 'আসর', 'বই'][i], i * 128 + 64, 202)
      c.beginPath()
      c.arc(i * 128 + 64, 110, 43, 0, 7)
      c.fill()
      for (let j = 0; j < 3; j++) c.fillRect(i * 128 + 20, 218 + j * 7, 88, 3)
    }
  })
  region('net', 2, (c, w, h) => {
    c.fillStyle = '#4d5446'
    c.fillRect(0, 0, w, h)
    for (let i = -h; i < w + h; i += 21)
      for (let d of [-1, 1]) {
        c.beginPath()
        c.moveTo(i, 0)
        c.lineTo(i + h * d, h)
        c.lineWidth = 3
        c.strokeStyle = '#b9a883'
        c.stroke()
      }
  })
  for (let i = 0; i < 4; i++)
    region('cloth' + i, 1, (ctx, w, h) => {
      for (let j = 0; j < 19; j++) {
        ctx.fillStyle = j % 2 ? ['#923732', '#30605e', '#a86a2f', '#344e66'][i] : '#d9b77a'
        ctx.fillRect((j * w) / 19, 0, w / 19 + 1, h)
      }
      const grad = ctx.createLinearGradient(0, 0, 0, h)
      grad.addColorStop(0, '#251a13ac')
      grad.addColorStop(0.56, '#57302921')
      grad.addColorStop(1, '#26191184')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, w, h)
    })
  function panel(parent, art, x, y, z, w, h, angle = 0) {
    const tile =
      typeof art === 'string'
        ? regions.get(art)
        : region(art.join('|'), 1, (c, w, h) => board(c, w, h, art))
    tile.used = true
    const geo = new T.PlaneGeometry(w, h)
    const mount = new T.Object3D()
    mount.position.set(x, y, z)
    mount.rotation.y = angle
    parent.add(mount)
    panels.push({ mount, geo, tile })
  }
  function finish(root) {
    // Pack only the art in use, always adding to the shortest of four columns.
    // WebGL 2 allows mipmaps on the resulting non-power-of-two atlas.
    const heights = [0, 0, 0, 0]
    const used = [...regions.values()].filter((t) => t.used).sort((a, b) => b.rows - a.rows)
    for (const tile of used) {
      const i = heights.indexOf(Math.min(...heights))
      tile.x = 512 * i
      tile.y = heights[i]
      heights[i] += 128 * tile.rows
    }
    const canvas = document.createElement('canvas')
    canvas.width = 2048
    canvas.height = Math.max(...heights)
    if (canvas.height > 2048) throw Error('Street atlas capacity exceeded')
    const c = canvas.getContext('2d')
    for (const tile of used) paintTile(c, tile)
    root.updateMatrixWorld(true)
    for (const {
      mount,
      geo,
      tile: { x, y, rows },
    } of panels) {
      const uv = geo.attributes.uv
      for (let j = 0; j < 4; j++)
        uv.setXY(
          j,
          (x + 4 + 504 * uv.getX(j)) / canvas.width,
          1 - (y + 4 + (128 * rows - 8) * (1 - uv.getY(j))) / canvas.height,
        )

      geo.applyMatrix4(mount.matrixWorld)
      mount.removeFromParent()
    }
    const tex = new T.CanvasTexture(canvas)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    const m = new T.MeshBasicMaterial({ map: tex, toneMapped: false })
    root.add(new T.Mesh(mergeGeometries(panels.map((p) => p.geo)), m))
  }
  return { panel, finish }
}
