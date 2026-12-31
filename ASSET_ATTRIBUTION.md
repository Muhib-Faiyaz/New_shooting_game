# Asset attribution

The original project and its media were provided in `Chadabaj-Strike.zip`. The source README credits OpenAI image generation and OpenAI Sound. These credits describe provenance as supplied. No independent review of generation records or redistribution rights has been performed. The project package declares UNLICENSED. Third-party components retain their own terms.

| Source paths | Content and provenance | Packaging |
| --- | --- | --- |
| `src/art/e6ca.jpg`, `src/art/6c2a.jpg` | User-supplied menu illustration and portrait/map sheet, credited to OpenAI image generation | CSS artwork and thumbnails |
| `src/art/8216.jpg`, `src/art/6fc9.jpg` | User-supplied facade and surface atlases, same credit | Embedded as SHOP_ATLAS and SURFACE_ATLAS |
| `src/0.mp3`, `1.mp3`, `2.mp3`, `3.mp3`, `6.mp3`, `7.mp3` (all under src) | Supplied fictional Bangla announcer clips credited to OpenAI Sound | Defend, carry, collection, response, time warning and successful return |
| `src/actions.mp3`, `src/market.mp3` | Supplied effects sheet and market ambience credited to OpenAI Sound | Decoded action slices and looping ambience in src/main.js |
| `src/index.html`, `src/main.js`, `src/hud.js` | Project tiger SVG, painted title, HUD and procedural sound effects | Embedded markup and JS |
| `src/render.js`, `src/models.js`, `src/mesh.js` | Project scenery, articulated models, weapon geometry and mesh conversion | Procedural geometry and animation |
| `tools/surface-detail.cjs`, `src/materials.js` | Original periodic surface masks, weave and water patterns. Weathered variants, normals and material channels derived locally from those patterns and the supplied 8216 and 6fc9 atlases. | Mask data and both JPEGs are embedded by build.cjs. No new third-party content. |
| `src/streets.js`, `src/street-atlas.js`, `src/materials.js` | Original procedural street, vehicle and river scenery, fictional business and service names, posters, patterns and crossed ripple shading. Bengali text uses the bundled Noto Sans Bengali face. Route destinations use real place names. | Generated locally from the bundled code and font. No external art requests. |
| `benchmarks/environment/` | Chromium captures of this project with the scenery above | Development documentation only |
| `benchmarks/materials/` | Browser captures of the same game and assets | Development comparisons only |
| `src/lighting.js` | Original procedural daylight panoramas, cloud noise, environment lighting and character contact shader | Generated locally at runtime, no external maps or services |
| `benchmarks/lighting/` | In-engine browser captures of the project assets credited above | Development documentation only |
| `src/case.json`, `src/optic.json` | Project-authored equipment case and optic geometry from `tools/case.py`, using Blender and scripted triangle generation | Static imports, no runtime Blender dependency |

## Included third-party content

`build.cjs` embeds the dependency license notices in the HTML. Preserve them when distributing the standalone game.

- Three.js 0.176.0 and its bundled addons, MIT, three.js authors.
- Lucide 1.96.0, ISC, Lucide Icons and Contributors. Its license also includes MIT terms for the listed Feather-derived icons by Cole Bemis.
- Anton 400, Anton Project Authors. Barlow Condensed 600, 700 and 800, Barlow Project Authors. Noto Sans Bengali 700, Noto Project Authors. All are Fontsource WOFF2 subsets under SIL Open Font License 1.1.
- esbuild and ws are build and server dependencies under MIT. Development skills have [separate notices](.agents/NOTICE.md).

## Future additions

Record the exact file, creator, origin or source URL, license or permission, changes and required distribution notices. Keep evidence of any usage restrictions. No generated ElevenLabs pack is present in this baseline. If a voice pack is supplied later, document its voice permissions and provenance before distribution. Never include credentials.
