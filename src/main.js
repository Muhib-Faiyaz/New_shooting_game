import {
  Volume2,
  VolumeX,
  Maximize,
  Settings,
  Users,
  Trophy,
  Bot,
  ChevronRight,
  ChevronsRight,
  ChevronDown,
  X,
  Pause,
  Flame,
  Cloud,
  Target,
  Shield,
  Scan,
  Footprints,
  Radio,
  Hand,
  RotateCw,
  Wind,
  MousePointerClick,
  Sword,
  Crosshair,
} from 'lucide'
import { chars, maps, gear } from './data'
import { game } from './game'
const icons = {
  Volume2,
  VolumeX,
  Maximize,
  Settings,
  Users,
  Trophy,
  Bot,
  ChevronRight,
  ChevronsRight,
  ChevronDown,
  X,
  Pause,
  Flame,
  Cloud,
  Target,
  Shield,
  Scan,
  Footprints,
  Radio,
  Hand,
  RotateCw,
  Wind,
  MousePointerClick,
  Sword,
  Crosshair,
}
function icon(i) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
    icons[i]
      .map(
        ([tag, o]) =>
          '<' +
          tag +
          ' ' +
          Object.entries(o)
            .map(([a, b]) => a + '="' + b + '"')
            .join(' ') +
          '/>',
      )
      .join('') +
    '</svg>'
  )
}
const $ = (id) => document.getElementById(id),
  screen = $('screen'),
  home = $('home')
const cfg = { map: 0, char: 0, sound: true, sens: 100, fov: 67, level: 1, quality: 1, lighting: 2 }
try {
  Object.assign(cfg, JSON.parse(localStorage.getItem('chadabaj1')))
} catch {}
function save() {
  try {
    localStorage.setItem('chadabaj1', JSON.stringify(cfg))
  } catch {}
}
const speech = new Audio()
function speak(i) {
  speech.pause()
  if (cfg.sound && VOICES[i]) {
    speech.src = VOICES[i]
    speech.volume = 0.68
    speech.play().catch(() => {})
  }
}
const market = new Audio(MARKET)
market.loop = true
market.volume = 0.54
let ctx
function sound(f, d = 0.07, amp = 0.045, noise = false) {
  if (!cfg.sound || !ctx) return
  const t = ctx.currentTime,
    g = ctx.createGain()
  let s
  if (noise) {
    s = ctx.createBufferSource()
    const buf = ctx.createBuffer(1, Math.floor(24000 * d), 24000),
      a = buf.getChannelData(0)
    let last = 0
    for (let i = 0; i < a.length; i++) a[i] = last = last * 0.56 + (Math.random() - 0.5)
    s.buffer = buf
  } else {
    s = ctx.createOscillator()
    s.type = 'triangle'
    s.frequency.setValueAtTime(f, t)
    s.frequency.exponentialRampToValueAtTime(f * 0.44, t + d)
  }
  s.connect(g).connect(ctx.destination)
  g.gain.setValueAtTime(amp, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  s.start()
  s.stop(t + d)
}
let clips, loading
function playClip(id, volume = 1, pan = 0, rate = 1) {
  if (!clips || !cfg.sound) return false
  const source = ctx.createBufferSource(),
    gain = ctx.createGain(),
    stereo = ctx.createStereoPanner()
  source.buffer = clips
  source.playbackRate.value = rate * (0.979 + Math.random() * 0.042)
  gain.gain.value = volume * 0.54
  stereo.pan.value = pan
  source.connect(gain).connect(stereo).connect(ctx.destination)
  source.start(0, [0.112, 2.116, 4.116, 6.94][id], id === 3 ? 1.55 : 1.29)
  return true
}
function audio() {
  if (cfg.sound) {
    ctx ??= new AudioContext()
    ctx.resume()
    if (!loading) {
      loading = true
      const buffer = Uint8Array.from(atob(ACTIONS.split(',')[1]), (c) => c.charCodeAt(0))
      ctx
        .decodeAudioData(buffer.buffer)
        .then((data) => (clips = data))
        .catch(() => {
          loading = false
        })
    }
    market.play().catch(() => {})
  } else {
    market.pause()
    speech.pause()
  }
}
function logo() {
  const c = $('title').getContext('2d')
  let seed = 453,
    rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  c.save()
  c.transform(1, 0, 0, 1, 77, 49)
  function word(txt, w, h, y, color) {
    c.save()
    c.font = '300px Anton'
    const m = c.measureText(txt)
    c.translate(0, y)
    c.scale(w / m.width, h / m.actualBoundingBoxAscent)
    c.fillStyle = '#151512'
    c.strokeStyle = '#151512'
    c.lineWidth = 9
    c.strokeText(txt, 7, 10)
    c.fillText(txt, 7, 10)
    c.fillStyle = color
    c.fillText(txt, 0, 0)
    c.restore()
  }
  word('CHADABAJ', 1195, 243, 243, '#eee9dd')
  word('STRIKE', 1192, 396, 680, '#e9ae53')
  c.fillStyle = '#e9ae53'
  for (let i = 0; i < 4800; i++) {
    let x = rand() * 1340 - 55,
      y = rand() * 690
    c.globalAlpha = rand() * 0.83
    c.globalCompositeOperation = 'destination-out'
    c.fillRect(x, y, rand() ** 5 * 11 + 1, rand() ** 3 * 5 + 1)
    if (i % 71 === 0) {
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + rand() * 120, y - 39)
      c.lineTo(x + 5, y + 1)
      c.fill()
    }
  }
  c.globalCompositeOperation = 'source-over'
  c.restore()
}
Promise.all([
  document.fonts.load('300px Anton'),
  document.fonts.load('700 30px Bangla', 'ঢাকা'),
]).then(logo)
const pic = (i, t = 'avatar') =>
  '<span class="' + t + '" style="--x:' + i * (t === 'avatar' ? 25 : 50) + '%"></span>'
const btn = (cmd, txt, cls = 'flat') =>
  '<button data-do="' + cmd + '" class="' + cls + '">' + txt + '</button>'
const tool = (cmd, i, label) =>
  '<button class="icon" data-do="' +
  cmd +
  '" title="' +
  label +
  '" aria-label="' +
  label +
  '">' +
  icon(i) +
  '</button>'
$('mode').innerHTML = [
  ['Users', '5 vs 5'],
  ['Trophy', 'First to 7'],
  ['Bot', 'Vs Bots'],
]
  .map(([i, t]) => '<span>' + icon(i) + t + '</span>')
  .join('<b></b>')
$('start').innerHTML += icon('ChevronsRight')
function refresh() {
  $('tools').innerHTML =
    tool('mute', cfg.sound ? 'Volume2' : 'VolumeX', cfg.sound ? 'Mute' : 'Unmute') +
    tool('full', 'Maximize', 'Fullscreen') +
    tool('settings', 'Settings', 'Settings')
  $('map').innerHTML =
    pic(cfg.map, 'thumb') +
    '<span class="stack"><small>Map</small><strong>' +
    maps[cfg.map] +
    '</strong></span>' +
    icon('ChevronDown')
  $('profile').innerHTML =
    pic(cfg.char) +
    '<span class="stack"><small>Your character</small><strong>' +
    chars[cfg.char][0] +
    '</strong></span>' +
    icon('ChevronRight')
  save()
}
refresh()
let view = '',
  back = '',
  active = false
const match = game({ cfg, sound, playClip, speak, icon, open, close, home: leave })
function leave() {
  active = false
  speech.pause()
  match.disconnect()
  match.stop()
  home.hidden = false
  close()
  refresh()
}
function close() {
  screen.hidden = true
  view = ''
  screen.innerHTML = ''
}
const box = (title, desc) => '<div class="info"><h3>' + title + '</h3><p>' + desc + '</p></div>'
function open(page) {
  const g = match.state
  view = page
  screen.hidden = false
  let title = '',
    content = '',
    action = '',
    esc = active ? 'pause' : 'play',
    closeable = true
  if (page === 'characters' || page === 'maps') {
    const ch = page === 'characters',
      arr = ch ? chars : maps,
      n = ch ? cfg.char : cfg.map
    title = ch ? 'Choose character' : 'Choose map'
    content =
      '<div class="grid" style="--n:' +
      arr.length +
      '">' +
      arr
        .map((a, i) =>
          btn(
            (ch ? 'char' : 'map') + i,
            pic(i, ch ? 'avatar' : 'thumb') + '<strong>' + (ch ? a[0] : a) + '</strong>',
            'tile ' + (i === n ? 'selected' : ''),
          ),
        )
        .join('') +
      '</div>'
    content += ch
      ? box(chars[n][1] + ' &nbsp; / &nbsp; 100 HP', chars[n][2])
      : box(
          maps[n],
          [
            'Fight through narrow lanes, shuttered shops and rickshaw stands.',
            'Use the buses as cover and flank through the ticket counters.',
            'Cross the wooden piers and take cover behind cargo at the ferry landing.',
          ][n],
        )
    action = btn('play', 'Done', 'yellow')
  } else if (page === 'armory' || page === 'shop') {
    let buy = page === 'shop'
    title = buy
      ? 'Tong shop &nbsp; <span class="aqua">৳' +
        (g.money - match.cost()) +
        '</span> <small class="wallet">left</small>'
      : 'Armory'
    closeable = !buy
    content =
      '<p>' +
      (buy
        ? 'Round ' +
          g.round +
          ' &nbsp; / &nbsp; ' +
          (g.attack
            ? 'Chadabaj • Take the bag to A or B. Hold E for 5s.'
            : 'Para Guards • Protect A and B. Hold E for 6s to return collected money.')
        : 'Pick a weapon and up to two throwables before each round. Earn taka for each round, elimination and bag return.') +
      '</p>'
    content +=
      '<div class="grid" style="--n:4">' +
      gear
        .map(([name, price, desc], i) => {
          const sel = buy && match.selected(i),
            can = buy && match.can(i)
          return (
            '<button ' +
            (can ? 'data-do="buy' + i + '"' : buy ? 'disabled' : 'disabled style="opacity:1"') +
            ' class="item ' +
            (sel ? 'selected' : '') +
            '">' +
            icon(['Crosshair', 'Scan', 'Target', 'Sword', 'Sword', 'Flame', 'Cloud'][i]) +
            '<strong>' +
            name +
            '</strong><p>' +
            desc +
            '</p><b>' +
            (sel ? '✓ Equipped' : price ? '৳' + price : 'Free') +
            '</b></button>'
          )
        })
        .join('') +
      '</div>'
    if (buy) {
      content += box(chars[cfg.char][0] + ' • ' + chars[cfg.char][1], chars[cfg.char][2])
      action =
        btn('quit', 'Leave match') + btn('deploy', 'Start round ' + icon('ChevronsRight'), 'yellow')
    } else action = btn('play', 'Done', 'yellow')
  } else if (page === 'settings') {
    title = 'Settings'
    const sel = (name, list) =>
      '<select data-setting="' +
      name +
      '">' +
      list
        .map(
          (s, i) =>
            '<option value="' +
            i +
            '" ' +
            (cfg[name] === i ? 'selected' : '') +
            '>' +
            s +
            '</option>',
        )
        .join('') +
      '</select>'
    const row = (s, b) => '<label class="row setting">' + s + b + '</label>'
    content =
      row('Sound', btn('sound', cfg.sound ? 'On' : 'Off')) +
      row(
        'Aim sensitivity',
        '<input type="range" min="30" max="210" value="' + cfg.sens + '" data-setting="sens">',
      ) +
      row(
        'Field of view',
        '<input type="range" min="54" max="86" value="' + cfg.fov + '" data-setting="fov">',
      ) +
      row('Graphics', sel('quality', ['Performance', 'Balanced', 'High'])) +
      row('Lighting', sel('lighting', ['Low', 'Medium', 'High', 'Ultra'])) +
      row('Enemy bots', sel('level', ['Easy', 'Normal', 'Hard']))
    action = btn(esc, 'Done', 'yellow')
  } else if (page === 'help') {
    title = 'How to play'
    content =
      '<p>Win 7 rounds. Switch sides after round 6. All players have 100 HP. If you fall, watch your teammates finish the round.</p><div class="grid" style="--n:2">' +
      box(
        'Para Guards',
        'Defend both sites for 90 seconds or stop the gang before collection. If they collect, hold E beside the bag for 6 seconds before the CNG leaves.',
      ) +
      box(
        'Chadabaj',
        'Carry the bag to A or B. Hold E for 5 seconds to collect. Defend the bag for 35 seconds. Walk over a dropped bag to pick it up.',
      ) +
      '</div>' +
      box(
        'Controls',
        '<kbd>W A S D</kbd> Move　 <kbd>Mouse</kbd> Aim　 <kbd>Left click</kbd> Fire　 <kbd>Right click</kbd> Aim down sights　 <kbd>C</kbd> Crouch　 <kbd>Shift</kbd> Run　 <kbd>R</kbd> Reload　 <kbd>Q</kbd> Skill　 <kbd>E</kbd> Bag　 <kbd>G</kbd> Cocktail　 <kbd>T</kbd> Tear gas　 <kbd>Esc / P</kbd> Pause<br>Use arrow keys to turn and Space to fire without a mouse. On touchscreens, drag to look, use the left stick to move and tap the sight button to aim. Play in landscape for best visibility.',
      )
    action = btn(esc, 'Got it', 'yellow')
  } else if (page === 'pause' || page === 'quit') {
    closeable = false
    title = page === 'pause' ? 'Match paused' : 'Leave match?'
    content =
      '<p>' +
      maps[cfg.map] +
      ' &nbsp; / &nbsp; Round ' +
      g.round +
      ' &nbsp; / &nbsp; ' +
      g.us +
      ' – ' +
      g.them +
      '</p>'
    action =
      page === 'quit'
        ? btn('cancel', 'Cancel') + btn('home', 'Leave match', 'yellow')
        : btn('quit', 'Leave match') +
          btn('settings', 'Settings') +
          btn('help', 'Controls') +
          btn('resume', 'Resume', 'yellow')
  } else if (page === 'end') {
    closeable = false
    title = g.us === 7 ? 'Victory' : 'Defeat'
    content =
      '<h1 class="aqua">' +
      g.us +
      ' – ' +
      g.them +
      '</h1><p>' +
      maps[cfg.map] +
      ' &nbsp; • &nbsp; ' +
      g.kills +
      ' eliminations &nbsp; • &nbsp; ' +
      g.returns +
      ' bag returns</p>'
    action = btn('home', 'Main menu') + btn('start', 'Play again', 'yellow')
  } else if (page === 'error') {
    title = '3D unavailable'
    content = '<p>Enable WebGL 2 in a current browser and reopen the game.</p>'
    esc = 'home'
  }
  screen.innerHTML =
    '<section class="panel"><div class="row"><h1>' +
    title +
    '</h1>' +
    (closeable ? tool(esc, 'X', 'Close') : '') +
    '</div>' +
    content +
    '<div class="actions">' +
    action +
    '</div></section>'
}
screen.oninput = (e) => {
  if (e.target.dataset.setting) {
    cfg[e.target.dataset.setting] = +e.target.value
    save()
  }
}
function command(c) {
  if (c === 'sound' || c === 'mute') {
    cfg.sound = !cfg.sound
    refresh()
    if (c === 'sound') open('settings')
  }
  audio()
  sound(630, 0.07)
  if (c === 'full') {
    if (document.fullscreenElement) document.exitFullscreen()
    else document.documentElement.requestFullscreen?.().catch(() => {})
  }
  if (c === 'start') {
    active = true
    home.hidden = true
    close()
    match.start()
  }
  if (c === 'deploy' || c === 'resume') {
    close()
    match.run(c === 'deploy')
  }
  if (c === 'home') leave()
  if (c === 'play') close()
  if (c === 'quit') back = view
  if (c === 'cancel') open(back)
  if (['characters', 'maps', 'help', 'armory', 'settings', 'pause', 'quit'].includes(c)) open(c)
  if (/^char\d/.test(c)) {
    cfg.char = +c[4]
    refresh()
    open('characters')
  }
  if (/^map\d/.test(c)) {
    cfg.map = +c[3]
    refresh()
    open('maps')
  }
  if (/^buy\d/.test(c)) {
    match.buy(+c[3])
    open('shop')
  }
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-do]')
  if (el) command(el.dataset.do)
})
document.addEventListener('keydown', (e) => {
  if ($('lobby').open || e.repeat || e.defaultPrevented) return
  if (e.code === 'Escape' && view) {
    if (view === 'quit') open(back)
    else if (view === 'pause') command('resume')
    else if (!['end', 'shop'].includes(view)) active ? open('pause') : close()
  }
  if (e.code === 'Enter' && document.activeElement.tagName !== 'BUTTON') {
    if (view === 'shop') command('deploy')
    else if (!active && !view) command('start')
  }
})
const lobby = $('lobby'),
  code = $('code'),
  info = $('info')
function resetLobby(message) {
  info.textContent = message
  code.disabled = $('join').disabled = false
}
$('online').onclick = () => {
  resetLobby('Share your code. The first player picks the map.')
  code.value = Array.from(
    crypto.getRandomValues(new Uint8Array(6)),
    (n) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n % 32],
  ).join('')
  lobby.showModal()
  code.select()
}
$('cancelRoom').onclick = () => lobby.close()
lobby.addEventListener('close', () => {
  if (home.hidden) return
  leave()
})
$('roomForm').onsubmit = (e) => {
  e.preventDefault()
  if (location.protocol === 'file:')
    return resetLobby('Online duels require the game server. Run npm start.')
  active = true
  audio()
  info.textContent = 'Connecting…'
  code.disabled = $('join').disabled = true
  match.duel(
    code.value.toUpperCase(),
    (msg) => (info.textContent = msg),
    (msg) => {
      leave()
      resetLobby(msg)
      if (!lobby.open) lobby.showModal()
    },
  )
}
