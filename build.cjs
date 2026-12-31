const fs = require('fs'),
  esbuild = require('esbuild'),
  read = (p) => fs.readFileSync(p, 'utf8')
const uri = (type, p) => 'data:' + type + ';base64,' + fs.readFileSync(p).toString('base64')
const dev = process.argv.includes('--profile')
const output = dev ? 'scratch/profile' : 'dist'
const dropLabels = dev ? [] : ['PROFILE']
const art = (n) => uri('image/jpeg', 'src/art/' + n + '.jpg')
let css = [
  ['Anton', 'anton', 400],
  ['Barlow', 'barlow-condensed', 600],
  ['Barlow', 'barlow-condensed', 700],
  ['Barlow', 'barlow-condensed', 800],
  ['Bangla', 'noto-sans-bengali', 700, 'bengali'],
]
  .map(
    ([face, file, w, lang = 'latin']) =>
      '@font-face{font-family:' +
      face +
      ';font-weight:' +
      w +
      ';src:url(' +
      uri(
        'font/woff2',
        'node_modules/@fontsource/' +
          file +
          '/files/' +
          file +
          '-' +
          lang +
          '-' +
          w +
          '-normal.woff2',
      ) +
      ')}',
  )
  .join('')
css += read('src/style.css')
  .replaceAll('var(--art)', 'url(' + art('e6ca') + ')')
  .replace('var(--sheet)', 'url(' + art('6c2a') + ')')
const script = esbuild.buildSync({
  entryPoints: ['src/main.js'],
  dropLabels,
  bundle: true,
  write: false,
  minify: true,
  legalComments: 'inline',
  define: {
    SURFACE_DETAIL: JSON.stringify(require('./tools/surface-detail.cjs')()),
    SHOP_ATLAS: JSON.stringify(art('8216')),
    SURFACE_ATLAS: JSON.stringify(art('6fc9')),
    VOICES:
      process.env.USE_ELEVENLABS === '1'
        ? read('scratch/voices/pack.json')
        : fs.existsSync('src/announcer.json')
          ? read('src/announcer.json')
          : JSON.stringify(
              Object.fromEntries(
                [0, 1, 2, 3, 6, 7].map((i) => [i, uri('audio/mpeg', 'src/' + i + '.mp3')]),
              ),
            ),
    ACTIONS: JSON.stringify(uri('audio/mpeg', 'src/actions.mp3')),
    MARKET: JSON.stringify(uri('audio/mpeg', 'src/market.mp3')),
  },
}).outputFiles[0].text
const licenses = [
  'three/LICENSE',
  ...['anton', 'barlow-condensed', 'noto-sans-bengali'].map((f) => '@fontsource/' + f + '/LICENSE'),
  'lucide/LICENSE',
]
  .map((p) => read('node_modules/' + p))
  .join('\n')
fs.mkdirSync(output, { recursive: true })
fs.writeFileSync(
  output + '/index.html',
  read('src/index.html')
    .replace('/*CSS*/', () => css)
    .replace('/*SCRIPT*/', () => script.replace(/<\/script/gi, '<\\/script')) +
    '\n<!--' +
    licenses.replaceAll('--', '—') +
    '-->',
)
if (!dev)
  esbuild.buildSync({
    entryPoints: ['src/sim.js'],
    dropLabels,
    bundle: true,
    platform: 'node',
    outfile: 'dist/sim.cjs',
  })
