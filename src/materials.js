import * as T from 'three'

// Dimensions are metres per repeat. Facade artwork keeps its authored UVs.
// A shared batch uses per-part roughness and metallic response for small fittings.
export const surfaces = {
  grain: { tile: 7 },
  concrete: { tile: 5, span: [3.4, 3.4], rough: 0.89, relief: 1.05 },
  brick: { tile: 2, rough: 0.91, relief: 0.87 },
  plaster: { tile: 0, rough: 0.86, relief: 0.72 },
  mint: { tile: 1, rough: 0.87, relief: 0.73 },
  blue: { tile: 3, rough: 0.88, relief: 0.72 },
  corrugated: { tile: 7, span: [4.2, 3.7], rough: 0.61, metal: 0.67, relief: 1.38 },
  steel: { batch: 'fittings', span: [1, 1], rough: 0.46, metal: 0.78 },
  asphalt: { tile: 4, span: [4.5, 4.5], rough: 0.82, relief: 1.12 },
  dust: { tile: 4, span: [4.8, 4.8], rough: 0.94, relief: 1.15 },
  mud: { tile: 4, span: [2.8, 2.8], rough: 0.53, relief: 0.97 },
  wood: { tile: 6, span: [1.28, 2.45], rough: 0.76, relief: 1.2 },
  glass: { batch: 'fittings', span: [2, 2], rough: 0.18, metal: 0 },
  rubber: { batch: 'fittings', span: [0.38, 0.38], rough: 0.91, metal: 0 },
  paint: { batch: 'fittings', span: [1.65, 1.65], rough: 0.43, metal: 0.08 },
  fabric: { span: [0.18, 0.18], rough: 0.96, metal: 0 },
  gunmetal: { batch: 'fittings', span: [0.17, 0.17], rough: 0.39, metal: 0.79 },
  polymer: { batch: 'fittings', span: [0.12, 0.12], rough: 0.69, metal: 0 },
  water: { span: [4.5, 3.6], rough: 0.21, relief: 0.65 },
}
export const tiers = [
  { base: 256, detail: 128, aniso: 2 },
  { base: 448, detail: 224, aniso: 4 },
  { base: 624, detail: 312, aniso: 8 },
]
const clamp = (v) => Math.max(0, Math.min(1, v))
const masks = Uint8Array.from(atob(SURFACE_DETAIL), (c) => c.charCodeAt(0))
export const dirt = (x, y) => masks[3 * ((Math.floor(x) & 127) + 128 * (Math.floor(y) & 127))] / 255

function canvas(size) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  return c.getContext('2d', { willReadFrequently: true })
}
function baseImage(images, key, size) {
  const ctx = canvas(size)
  const { tile } = surfaces[key]
  if (tile !== undefined) {
    const im = images[tile >> 2],
      w = im.width / 2,
      h = im.height / 2
    ctx.drawImage(im, (tile % 2) * w + 2, ((tile >> 1) % 2) * h + 2, w - 4, h - 4, 0, 0, size, size)
  }
  if (!['asphalt', 'corrugated', 'fabric', 'mud', 'dust'].includes(key)) return ctx.canvas
  const image = ctx.getImageData(0, 0, size, size),
    pixels = image.data
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = 4 * (y * size + x)
      const patch = dirt((x * 128) / size, (y * 128) / size)
      const fleck = masks[3 * ((x & 127) + 128 * (y & 127)) + 1] / 255
      const lum = (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3
      if (key === 'fabric') {
        const thread = (((x + y) & 3) < 2 ? 1 : -1) * 8 + fleck * 14 + patch * 15
        pixels[i] = pixels[i + 1] = pixels[i + 2] = 224 + thread
      } else if (key === 'corrugated') {
        // Narrow runoff streaks break up broad patches. Oxide collects in valleys.
        const rib = Math.cos((2 * Math.PI * 24 * x) / size)
        const runoff = dirt((x * 640) / size, (y * 128) / size)
        const rust = clamp((patch * 0.6 + runoff * 0.4 + 0.21 * fleck - 0.665 - rib * 0.04) * 7)
        const zinc = (lum * 1.26 + 16) * (0.89 + 0.11 * rib)
        pixels[i] = zinc + (126 - zinc) * rust
        pixels[i + 1] = zinc + (71 - zinc) * rust
        pixels[i + 2] = zinc + (44 - zinc) * rust
      } else if (key === 'dust') {
        // Reduce the contrast of identifiable scraps repeated by the road tile.
        const wash = Math.max(0, lum - 142) * 0.78
        pixels[i] -= wash
        pixels[i + 1] -= wash
        pixels[i + 2] -= wash
      } else if (key === 'asphalt') {
        const tar = Math.min(lum, 121) * 0.47 + 23 * fleck + 19 * patch
        pixels[i] = tar + 3
        pixels[i + 1] = tar + 2
        pixels[i + 2] = tar
      } else {
        const s = lum * 0.42 + patch * 38
        pixels[i] = s * 1.16
        pixels[i + 1] = s * 0.87
        pixels[i + 2] = s * 0.64
      }
      pixels[i + 3] = 255
    }
  ctx.putImageData(image, 0, 0)
  return ctx.canvas
}

// Build linear normals and packed occlusion / roughness / metalness (ORM).
// Canvas rows run downwards so the tangent-space Y slope has opposite sign.
export function detailPixels(key, size, base) {
  const spec = surfaces[key],
    height = new Float32Array(size * size)
  const normals = new Uint8Array(size * size * 4),
    orm = new Uint8Array(normals.length)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const j = y * size + x,
        i = j * 4
      const mi = 3 * (Math.floor((x * 128) / size) + 128 * Math.floor((y * 128) / size))
      const grime = masks[mi] / 255,
        speck = masks[mi + 1] / 255
      const l = base ? (base[i] + 2 * base[i + 1] + base[i + 2]) / 1020 : 0.5
      const rust = key === 'corrugated' ? clamp((base[i] - base[i + 2]) / 82) : 0
      const ridge = key === 'corrugated' ? 0.53 * Math.cos((2 * Math.PI * 24 * x) / size) : 0
      const water = key === 'water'
      height[j] = water ? masks[mi + 2] / 255 : l + ridge + 0.065 * speck + 0.06 * grime
      const damp = key === 'mud' ? 0.23 * (grime - 0.5) : 0
      orm[i] = 255 * clamp(0.96 + (l - 0.4) * 0.29 - 0.08 * rust)
      orm[i + 1] =
        255 * clamp(spec.rough + 0.2 * (grime - 0.5) + 0.11 * (speck - 0.5) + 0.23 * rust - damp)
      orm[i + 2] = 255 * (spec.metal || 0) * (1 - rust)
      orm[i + 3] = 255
    }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4
      const dx = height[y * size + ((x + size - 1) % size)] - height[y * size + ((x + 1) % size)]
      const dy = height[((y + 1) % size) * size + x] - height[((y + size - 1) % size) * size + x]
      const length = 127.5 / Math.sqrt(dx * dx + dy * dy + 1)
      normals[i] = 128 + dx * length
      normals[i + 1] = 128 + dy * length
      normals[i + 2] = 128 + length
      normals[i + 3] = 255
    }
  return { normals, orm }
}

// Keep mixed metal, plastic and rubber within one draw per batch/joint.
function coated(map) {
  const mat = new T.MeshStandardMaterial({ map, vertexColors: true })
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec2 response; varying vec2 vResponse;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vResponse=response;',
      )
    shader.fragmentShader =
      'varying vec2 vResponse;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        vec3 wear=texture2D(map,vMapUv).rgb;
        diffuseColor.rgb*=clamp(.6+wear*3.15,.63,1.52);
        // Light road film and fine streaks on windows and lower bodywork.
        float film=smoothstep(.16,.29,vResponse.x)*(1.-smoothstep(.6,.8,vResponse.x));
        diffuseColor.rgb+=vec3(.032,.024,.016)*film*smoothstep(.11,.29,wear.r);
      `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          'float roughnessFactor=clamp(vResponse.x + .38*(wear.g-.13),.14,1.);',
        )
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vResponse.y;')
  }
  return mat
}

function clothing(map) {
  const mat = new T.MeshLambertMaterial({ map, vertexColors: true })
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `
      #include <lights_fragment_end>
      float edge = 1.0 - saturate(dot(normal,normalize(vViewPosition)));
      reflectedLight.indirectDiffuse *= 1.42 + .65 * edge * edge;
      reflectedLight.indirectDiffuse += vec3(.014,.018,.022)*edge*edge;
    `,
    )
  }
  return mat
}

// Library owns every shared map and material until a map or graphics tier change.
export function materialLibrary(images, quality, maxAnisotropy) {
  const tier = tiers[quality],
    textures = new Map(),
    materials = new Map()
  function texture(name, image, linear = false) {
    const t = linear
      ? new T.DataTexture(image, tier.detail, tier.detail)
      : new T.CanvasTexture(image)
    t.name = name
    if (!linear) t.colorSpace = T.SRGBColorSpace
    t.flipY = true
    t.generateMipmaps = true
    t.minFilter = T.LinearMipmapLinearFilter
    t.magFilter = T.LinearFilter
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.anisotropy = Math.max(1, Math.min(linear ? 2 : tier.aniso, maxAnisotropy))
    t.needsUpdate = true
    textures.set(name, t)
    return t
  }
  function base(key) {
    if (!textures.has(key))
      texture(key, baseImage(images, key, key === 'fabric' ? tier.detail : tier.base))
    return textures.get(key)
  }
  function create(key) {
    if (key === 'props') return new T.MeshLambertMaterial({ vertexColors: true })
    if (key === 'fabric') return clothing(base(key))
    if (key === 'fittings') return coated(base('grain'))
    const spec = surfaces[key]
    if (!spec) throw new Error('Unknown surface ' + key)
    const water = key === 'water'
    const map = water ? null : base(key)
    if ((quality === 0 && !water && !spec.metal) || (quality === 1 && spec.tile < 4))
      return new T.MeshLambertMaterial({ map, vertexColors: true })
    const mat = new T.MeshStandardMaterial({
      map,
      vertexColors: true,
      roughness: spec.rough,
      metalness: spec.metal || 0,
    })
    const ctx = canvas(tier.detail)
    if (map) ctx.drawImage(map.image, 0, 0, tier.detail, tier.detail)
    const data = map ? ctx.getImageData(0, 0, tier.detail, tier.detail).data : null
    const { normals, orm } = detailPixels(key, tier.detail, data)
    mat.normalMap = texture(key + ' normal', normals, true)
    mat.normalScale.setScalar((spec.relief * tier.detail) / 312)
    if (water) {
      // Two crossed wave trains, both sampled from one packed ripple field.
      mat.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <normal_fragment_maps>',
          `
          vec2 wave=texture2D(normalMap,vNormalMapUv).xy*2.-1.;
          vec2 crossWave=texture2D(normalMap,vec2(-vNormalMapUv.y,vNormalMapUv.x)*1.67).xy*2.-1.;
          vec2 slope=(wave+.53*crossWave)*normalScale;
          normal=normalize(tbn*vec3(slope,1.));
        `,
        )
      }
    }
    if (!water) {
      mat.aoMap = mat.roughnessMap = texture(key + ' ORM', orm, true)
      // All three channels share the UV set and transform. Reuse the
      // roughness sample in r176's AO and metalness chunks.
      mat.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <aomap_fragment>',
            T.ShaderChunk.aomap_fragment.replace('texture2D( aoMap, vAoMapUv )', 'texelRoughness'),
          )
          .replace(
            '#include <metalnessmap_fragment>',
            T.ShaderChunk.metalnessmap_fragment.replace(
              'texture2D( metalnessMap, vMetalnessMapUv )',
              'texelRoughness',
            ),
          )
      }
      mat.roughness = 1
      if (spec.metal) {
        mat.metalnessMap = mat.aoMap
        mat.metalness = 1
      }
    }
    return mat
  }
  function get(name) {
    const key = surfaces[name]?.batch || name
    if (!materials.has(key)) {
      const m = create(key)
      m.userData.surface = key
      materials.set(key, m)
    }
    return materials.get(key)
  }
  return {
    quality,
    textures,
    get,
    update(time) {
      const water = materials.get('water')
      if (water) water.normalMap.offset.set(time * 0.031, time * 0.014)
    },
    dispose() {
      materials.forEach((m) => m.dispose())
      textures.forEach((t) => t.dispose())
    },
  }
}
