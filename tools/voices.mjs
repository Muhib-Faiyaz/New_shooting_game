// Build-time only. Never ship API credentials to the browser.
import { mkdir, writeFile } from 'node:fs/promises'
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
await mkdir('scratch/voices', { recursive: true })
for (const [id, text] of Object.entries(lines)) {
  const response = await fetch(
    'https://api.elevenlabs.io/v1/text-to-speech/' +
      encodeURIComponent(voice) +
      '?output_format=mp3_44100_128',
    {
      method: 'POST',
      headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({ text, model_id: 'eleven_v3', language_code: 'bn' }),
    },
  )
  if (!response.ok || !response.headers.get('content-type')?.includes('audio/mpeg'))
    throw Error('Voice clip ' + id + ' failed, HTTP ' + response.status)
  await writeFile('scratch/voices/' + id + '.mp3', Buffer.from(await response.arrayBuffer()))
}
