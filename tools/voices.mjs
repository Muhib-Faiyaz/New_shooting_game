// Build-time only. Never ship API credentials to the browser.
import { mkdir, writeFile, readFile, rename } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const { ELEVENLABS_API_KEY: key, ELEVENLABS_VOICE_ID: voice } = process.env
if (!key || !voice)
  throw Error('Set ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID in the build environment.')
const lines = {
  0: 'এলাকা রক্ষা করো! দুই দিকেই নজর রাখো।',
  1: 'ব্যাগ নিয়ে এগিয়ে যাও! সাবধানে।',
  2: 'টাকা তোলা হয়েছে! ব্যাগ পাহারা দাও।',
  3: 'ওরা টাকা তুলে ফেলেছে! ব্যাগ ফেরত আনো।',
  6: 'আর দশ সেকেন্ড বাকি!',
  7: 'টাকা ফেরত এসেছে!',
}
const cache = 'scratch/voices'
await mkdir(cache, { recursive: true })
const pack = {}
function valid(bytes) {
  return (
    bytes.length > 1024 &&
    (bytes.toString('ascii', 0, 3) === 'ID3' || (bytes[0] === 255 && (bytes[1] & 224) === 224))
  )
}
for (const [id, text] of Object.entries(lines)) {
  const body = JSON.stringify({ text, model_id: 'eleven_v3', language_code: 'bn' })
  const hash = createHash('sha256')
    .update(voice + body)
    .digest('hex')
  const file = cache + '/' + hash + '.mp3'
  let bytes = await readFile(file).catch((e) => {
    if (e.code !== 'ENOENT') throw e
  })
  if (!bytes || !valid(bytes)) {
    const response = await fetch(
      'https://api.elevenlabs.io/v1/text-to-speech/' +
        encodeURIComponent(voice) +
        '?output_format=mp3_44100_128',
      {
        method: 'POST',
        headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
        body,
        redirect: 'error',
        signal: AbortSignal.timeout(60000),
      },
    )
    if (!response.ok || !response.headers.get('content-type')?.includes('audio/mpeg'))
      throw Error('Voice clip ' + id + ' failed, HTTP ' + response.status)
    bytes = Buffer.from(await response.arrayBuffer())
    if (!valid(bytes)) throw Error('Invalid MP3 for clip ' + id)
    await writeFile(file, bytes)
  }
  pack[id] = 'data:audio/mpeg;base64,' + bytes.toString('base64')
  await writeFile(cache + '/' + id + '.mp3', bytes)
}
// Publish only complete sets. A failed request leaves the last good pack intact.
await writeFile(cache + '/pack.tmp', JSON.stringify(pack))
await rename(cache + '/pack.tmp', cache + '/pack.json')
console.log('Six Bangla clips ready in scratch/voices')
