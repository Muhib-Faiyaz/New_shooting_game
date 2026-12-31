# Chadabaj Strike

Open the standalone HTML file in a current WebGL 2 browser. The download includes the game's art, fonts, sound and code. It runs locally with one human and nine computer players. A mouse and keyboard are recommended. Touch controls work best in landscape.

## Play

Pick a map and character, select **Play 5v5**, choose your gear at the tong shop and select **Start Round**. You start with ৳2,000. A rifle is preselected for ৳1,600 in the first round. Choose the free pistol to get the full budget back before deployment. Each purchase lasts one round. A win earns ৳1,450 and a loss earns ৳1,000. An elimination earns ৳150 and personally returning the bag earns ৳500.

Your team wears teal armbands. Opponents wear red armbands. Win seven rounds to take the match. After round six your team switches from Para Guards to Chadabaj. If you fall, the game follows a surviving teammate and speeds up the action.

- As a Guard, stop the gang or defend the sites for 90 seconds. If the gang collects the money, stand near the bag and hold E for six uninterrupted seconds before the getaway timer expires.
- As the carrier, take the bag to the gold ring at A or B and hold E for five uninterrupted seconds. Protect the money for 35 seconds. Anyone on your team can recover the dropped bag by moving close to it.
- The getaway is represented by a countdown. Vehicles are fixed cover.

| Action | Desktop | Touch |
|---|---|---|
| Move | WASD | Left stick |
| Aim | Mouse or arrows | Drag on the screen |
| Fire | Left click or Space | Crosshair button |
| Aim down sights | Hold right click | Tap the sight icon |
| Crouch | Hold C | Hold C |
| Run | Hold Shift while moving forward | Use the Rickshaw Puller’s sprint skill |
| Reload | R | Circular arrow |
| Collect or return | Hold E | Hold E • Bag |
| Active skill | Q | Q |
| Cocktail or tear gas | G or T | Flame or cloud |
| Pause | P or Esc | Top right button |

If your browser blocks mouse capture, use the arrows or drag with the right mouse button. Settings include vertical field of view, aim sensitivity, bot difficulty, sound and graphics quality. For slower devices try Performance graphics and Low lighting.

### Explore the maps

Look for fruit stalls and tea shops in Old Dhaka Bazar, Bengali route boards at Bus Stand and moored boats beyond the River Ghat dock wall. The scenery works offline. [Compare the three maps and review the browser tests](benchmarks/environment/README.md).

### Surface detail

Use **Settings → Graphics** to select render resolution and texture detail. Performance uses 256 px base textures and reduces the shading work on matte surfaces. Balanced uses 448 px textures and keeps distant shopfronts diffuse. High uses 624 px textures and adds relief and roughness detail to the shopfronts. Changes to the texture tier take effect on deployment or resume. The browser chooses antialiasing when the renderer starts.

See the [matched screenshots, performance results and texture memory estimates](benchmarks/materials/README.md). The standalone build includes all surface data.

### Lighting

Open **Settings → Lighting** before a match or from the offline pause menu. Changes take effect on the next rendered frame. High is the default. Low uses a 512 px sun shadow map, a smaller sky and soft foot contacts. Medium, High and Ultra request 1024, 2048 and 4096 px respectively, add directional character shadows and enable filtered sky reflections on compatible WebGL 2 devices. Ultra allocates four times as many shadow pixels as High. Graphics controls render resolution separately.

See the [lighting comparison and measurements](benchmarks/lighting/README.md) for fixed-camera captures and test conditions.

## Build and test

The source archive requires Node.js and npm. Run the following from the project directory.

```sh
npm ci
npm test
npm run build
npm run test:online
npm start
```

Use Node 22 or later. The server serves the built game on port 8080 by default. Set PORT to change it. Rebuild and restart after edits. The standalone dist/index.html supports offline play. Settings are saved in browser storage when available.

## Private online duel

Open the same server in two WebGL 2 browsers. Choose **Online duel**, share the six-character code and press **Connect**. The second player enters that code and connects. The first connection selects the map. Each player gets a rifle. First to five wins, with 90 seconds per round and remaining health breaking ties at timeout. Click the game to capture the pointer. Press P to release it and use × to leave. Online rounds continue when you release the pointer.

The Node process runs fixed 60 Hz simulation steps and sends snapshots at 20 Hz. The browser interpolates positions and handles aiming locally. A lost connection pauses the room for up to 12 seconds for automatic reconnection in the same tab. Reloading the page discards the session token. Unstarted rooms expire after three minutes.

For Internet hosting use one Node instance behind HTTPS, forward WebSocket upgrades on /duel, preserve the public Host header, and keep idle timeouts above the 10-second heartbeat. Rooms live in memory. Restarting clears them. This is a private playtest server without accounts, competitive matchmaking or lag compensation. Before public launch, test latency across regions and set connection limits at the proxy.

## Assets and controls

Sprint lowers the weapon for 180 ms. Stop moving, crouch or use the sights to tighten spread. Short bursts let the recoil pattern reset. The crosshair expands with movement and sustained fire.

Run `blender -b -t 2 -P tools/case.py` to rebuild the equipment case and optic dial geometry with Blender 4.3. Generated models are included.

The default build uses the supplied voice clips. To generate six Bangla lines with ElevenLabs, configure ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID securely in the build environment with a voice you have permission to use. Run `npm run voices` (uses account credits), review the MP3s in scratch/voices, then run `USE_ELEVENLABS=1 npm run build`. The key stays outside the browser bundle.

The simulation tests check spawns, interrupted collection, collection and return timing, the CNG deadline, rewards, loadout spending, side changes and match completion on every map.

## Credits

Based on the supplied Chadabaj Strike game plan. Original menu art, portraits and surface textures were generated with OpenAI image generation. OpenAI Sound supplied the market ambience, weapon and reload samples and fictional Bangla announcer. The game uses a trimmed set of six voice clips and a faded ambience loop. Gameplay effects use Web Audio. Three.js renders original articulated characters, animated view models and textured scenery. Lucide provides interface icons. Fonts are Anton, Barlow Condensed and Noto Sans Bengali. Dependency license notices are included in the built HTML.

## Development notes

The browser version uses Three.js 0.176. Gameplay logic lives in src/sim.js. The character joints, animation and first-person weapon models are in src/models.js. Lighting, scenery and rendering are in src/render.js. The images in src/art are original generated JPEG texture sheets and key art. The 8216 sheet supplies facades, 6fc9 supplies surface materials, e6ca is the menu backdrop, and 6c2a supplies portraits and map thumbnails.

The development workflow used the [game development router, FPS, game visuals, asset creation, Three.js lighting and web playtest skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) and adapted the [Codex GameDev Kit performance profile](https://github.com/IlyasGameDev/codex-gamedev-kit) to browser instrumentation. The game has no runtime dependency on either toolkit.

### Original build measurements

The test setup used Chromium with software WebGL on Linux at 960 × 540 in the default bazaar spawn, with a rifle equipped. The median opening view drew 43 calls versus 72 in the earlier build. Median frame intervals over ten early frames were approximately 717 ms versus 450 ms on that software renderer with the final antialiasing settings. These are short virtual-machine samples. Desktop GPU, physical mobile performance and memory budgets were unmeasured. Use a browser with hardware acceleration enabled. To prioritize frame rate, choose Performance before starting a match. Graphics controls resolution and material detail. The browser selects antialiasing when it creates the first WebGL context, so reload after saving Performance to disable it.

The cadence test uses a large test magazine to isolate timing. It recorded 82 shots over 10 seconds each at simulated 30, 60 and 144 FPS. At the default 67° vertical field of view, sighted sensitivity is 59.5% of hip sensitivity. The following ideal close-range figures assume 100 HP, body hits and no misses. Time starts at the first hit. The rifle targets a mid-speed tactical encounter. The pistol and bat trade speed for price, and heavy close-range weapons can finish an encounter in one hit.

| Weapon | Body hits | Time to eliminate |
|---|---:|---:|
| Pistol | 5 | 1.04 s |
| Rifle | 4 | 0.366 s |
| Shotgun at 4 m or less | 1 | 0 s |
| Bat | 3 | 0.78 s |
| Ram da | 1 | 0 s |

The project uses simplified 3D models and collision shapes. Bots fight and play objectives locally. The screenshots in the menu are conceptual artwork. The gameplay view is rendered in real time.

## Deploying on Render

Create a Node Web Service from main with one instance, build command `npm ci && npm run build`, and start command `npm start`. Render supplies PORT.

For a one-time ElevenLabs build, set the two voice variables described above and run `npm run build:voices` in a trusted development environment. Successful clips are cached by voice, model and script so an interrupted run can resume. Listen to the six numbered files under scratch/voices before publishing. To use the approved audio on Render, copy scratch/voices/pack.json to src/announcer.json and commit that file if you have distribution rights. The normal build uses the committed audio automatically. This keeps API credentials and repeated generation charges out of Render deployments.

## Development profiling

Run `npm run start:profile`, start a match and press **F8** to toggle the developer panel. Append `?seed=42` to a profile URL for repeatable offline random choices. The production build removes the profiling hooks and dashboard.

For automated offline captures install Python Playwright and Chromium, then run `npm run benchmark`. See [measurement definitions and options](benchmarks/README.md), [the cloud baseline](benchmarks/baseline.md) and [raw data](benchmarks/baseline.json). To verify, run `npm test`, `npm run build`, `npm run test:online`, `npm run build:profile` and `npm run test:profile`.
