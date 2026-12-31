---
name: fps-spatial-audio
description: "Use for Chadabaj Strike when changing sound direction, distance, mix, occlusion, voice cues or duel shot playback."
---

# Spatial Audio

## Activation

Use when changing sound direction, distance, mix, occlusion, voice cues or duel shot playback. Start with `src/main.js` audio/playClip/sound/speak, `src/sim.js` bot and shoot, `src/game.js` duel frames and `build.cjs` embedded audio.

## Implementation principles

- Keep Web Audio creation and resume behind a user gesture. Decode the shared effects buffer once and allocate fresh sources for overlapping events.
- Compute pan relative to the listening actor’s yaw. Use the current surviving spectator when the player is down. Attenuate for distance and cover. Keep a fallback when decode is pending.
- Separate action slices, Bangla speech and looping market ambience. Check the mute path for each. Deduplicate online shot events across snapshots and round changes.

## Technical constraints

The simulation accepts injected callbacks and runs in Node without an AudioContext. The four offsets in actions.mp3 are 0.112, 2.116, 4.116 and 6.94 seconds. Offline playback must use embedded assets. No paid generation or live API calls.

## Anti-patterns

Avoid one AudioContext per shot, positional changes tied to camera shake, speech triggered every frame below a threshold or audio inference from untrusted client damage.

## Tests

Run `npm test` and `npm run build` from the repository root. For changes affecting simulation, networking or duels, run `npm run test:online` after building. Use browser playtests and capture screenshots for visual changes.

- Record playClip arguments with an injected spy. Place equal-distance shooters left and right, rotate the listener by π and compare pan signs. Repeat behind cover and beyond the 32-unit bot sound radius.
- In a browser, test the first gesture, overlapping shots, a reload, mute, death, a round transition and a duel reconnect. Listen to both channels and note hardware used.

## Acceptance criteria

- Pan reverses with listener orientation and centered sources remain centered. Distant or occluded shots are quieter. Mute suppresses new cues.
- No duplicate reconnect volley, missing local fallback or network audio dependency. Report unverified listening checks separately.
