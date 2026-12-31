import * as T from 'three'

// Colours are authored in sRGB. Lighting, the sky radiance field and its
// prefiltered reflections use Three's linear working space until ACES output.
export const climates = [
  {
    // Old Dhaka Bazar
    sun: 0xffe0b6,
    axis: [-0.86, 0.84, -0.47],
    direct: 3.85,
    zenith: 0x6499c5,
    horizon: 0xffe7ce,
    sky: 0xdbeaff,
    ground: 0xdfbfa0,
    diffuse: 1.97,
    bounce: 0.63,
    haze: 0xdecfc0,
    density: 0.016,
    exposure: 1.03,
    softness: 1.45,
  },
  {
    // Bus Stand
    sun: 0xfff3d8,
    axis: [0.46, 1.25, -0.57],
    direct: 4.35,
    zenith: 0x408dd0,
    horizon: 0xe1f3ff,
    sky: 0xd3e9ff,
    ground: 0xd8c6ad,
    diffuse: 2.1,
    bounce: 0.45,
    haze: 0xc5dbe6,
    density: 0.014,
    exposure: 0.96,
    softness: 1,
  },
  {
    // River Ghat
    sun: 0xffd4a0,
    axis: [-0.76, 0.55, -0.65],
    direct: 3.25,
    zenith: 0x7199b8,
    horizon: 0xffdcc0,
    sky: 0xd6e9f8,
    ground: 0xe3b895,
    diffuse: 2.04,
    bounce: 0.54,
    haze: 0xe1d6cb,
    density: 0.021,
    exposure: 1.08,
    softness: 2.15,
  },
]
const sizes = [512, 1024, 2048, 4096]
const span = 68 // fixed in world space, encloses the diagonal of the playable square
export function shadowSettings(level, maxSize, softness) {
  const size = Math.min(sizes[level] ?? sizes[2], maxSize)
  const texel = span / size
  return {
    size,
    bias: -Math.max(0.000052, texel * 0.0022),
    normalBias: Math.min(0.065, texel * 0.65 + 0.006),
    radius: Math.max(0.85, (softness * size) / 2048),
  }
}

// A seamless local sky for both the background and the r176 PMREM cache.
// Sample cloud cover in direction space to avoid a vertical longitude seam.
function skyMap(c, axis, hdr) {
  const w = hdr ? 512 : 256,
    h = w / 2
  const pixels = hdr ? new Uint16Array(w * h * 4) : new Uint8Array(w * h * 4)
  const encode = hdr ? T.DataUtils.toHalfFloat : (value) => Math.round(Math.min(1, value) * 255)
  const high = new T.Color(c.zenith),
    low = new T.Color(c.horizon)
  const earth = new T.Color(c.ground).multiplyScalar(0.42)
  const light = new T.Color(c.sun),
    rgb = new T.Color()
  const cloud = new T.Color(0xfffaf2)
  const table = Float32Array.from({ length: 4096 }, (_, i) =>
    T.MathUtils.euclideanModulo(Math.sin(i * 17.7) * 1357, 1),
  )
  function noise(x, y) {
    const a = Math.floor(x),
      b = Math.floor(y)
    const u = T.MathUtils.smoothstep(x - a, 0, 1),
      v = T.MathUtils.smoothstep(y - b, 0, 1)
    const i = a + 71 * b
    return (
      (1 - v) * ((1 - u) * table[i & 4095] + u * table[(i + 1) & 4095]) +
      v * ((1 - u) * table[(i + 71) & 4095] + u * table[(i + 72) & 4095])
    )
  }
  let i = 0
  for (let row = 0; row < h; row++) {
    const lat = Math.PI * ((row + 0.5) / h - 0.5),
      y = Math.sin(lat)
    for (let col = 0; col < w; col++) {
      const theta = 2 * Math.PI * ((col + 0.5) / w - 0.5)
      const x = Math.cos(lat) * Math.cos(theta),
        z = Math.cos(lat) * Math.sin(theta)
      if (y < 0) rgb.copy(low).lerp(earth, Math.min(1, -y * 5))
      else {
        rgb.copy(low).lerp(high, 1 - Math.exp(-3.25 * y))
        const a = (3 * x) / (y + 0.14),
          b = (5 * z) / (y + 0.14)
        const n = 0.58 * noise(a, b) + 0.29 * noise(2 * a, 2 * b) + 0.13 * noise(5 * a, 5 * b)
        const coverage = T.MathUtils.smoothstep(n, 0.48, 0.83) * Math.min(1, y * 5)
        rgb.lerp(cloud, coverage * 0.68)
        const angle = 1 - Math.min(1, x * axis.x + y * axis.y + z * axis.z)
        const glow =
          0.5 * Math.exp(-12 * angle) + 2 * Math.exp(-145 * angle) + 18 * Math.exp(-9400 * angle)
        rgb.r += light.r * glow
        rgb.g += light.g * glow
        rgb.b += light.b * glow
      }
      pixels[i++] = encode(rgb.r)
      pixels[i++] = encode(rgb.g)
      pixels[i++] = encode(rgb.b)
      pixels[i++] = hdr ? 0x3c00 : 255
    }
  }
  const map = new T.DataTexture(
    pixels,
    w,
    h,
    T.RGBAFormat,
    hdr ? T.HalfFloatType : T.UnsignedByteType,
  )
  map.colorSpace = T.LinearSRGBColorSpace
  map.mapping = T.EquirectangularReflectionMapping
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

// Approximate daylight on the weapon and ground decals without reading GPU depth.
// Intersect a rising ray against the same solid footprints as the simulation.
export function sunlight(obs, axis, x, y, z) {
  const sx = 1 / (axis.x || 1e-8),
    sz = 1 / (axis.z || 1e-8)
  let visible = 1
  for (const o of obs) {
    if (o.h < y - 0.12) continue
    const a = (o.l - x) * sx,
      b = (o.r - x) * sx,
      c = (o.t - z) * sz,
      d = (o.b - z) * sz
    const hit = Math.max(0, Math.min(a, b), Math.min(c, d))
    if (hit > Math.min(Math.max(a, b), Math.max(c, d))) continue
    visible = Math.min(visible, T.MathUtils.smoothstep(y + hit * axis.y - o.h, -0.12, 0.12))
    if (!visible) break
  }
  return visible
}

export function lighting(renderer, scene, obs, mapId) {
  const c = climates[mapId]
  const axis = new T.Vector3(...c.axis).normalize()
  const hdr =
    renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float')
  scene.environmentIntensity = 0.43
  scene.fog = new T.FogExp2(c.haze, c.density)
  renderer.toneMappingExposure = c.exposure

  const sun = new T.DirectionalLight(c.sun, c.direct)
  sun.position.copy(axis).multiplyScalar(66)
  sun.castShadow = true
  const half = span / 2
  Object.assign(sun.shadow.camera, {
    left: -half,
    right: half,
    top: half,
    bottom: -half,
    near: 14,
    far: 112,
  })
  sun.shadow.camera.updateProjectionMatrix()
  // Diffuse sky/ground irradiance and a broad return from sunlit facades.
  const fill = new T.HemisphereLight(c.sky, c.ground, c.diffuse)
  const bounce = new T.DirectionalLight(c.ground, c.bounce)
  bounce.position.set(-axis.x, 0.23, -axis.z)
  scene.add(fill, bounce, sun)
  let level, key, hemi, reflected, amount
  function quality(next) {
    if (next === level) return
    const useHDR = hdr && next !== 0
    if (!scene.background || !!scene.environment !== useHDR) {
      scene.background?.dispose()
      scene.background = skyMap(c, axis, useHDR)
      scene.environment = useHDR ? scene.background : null
      // A little diffusion lets r176 share a single PMREM for sky and reflections.
      scene.backgroundBlurriness = useHDR ? 0.04 : 0
    }
    level = next
    const { size, ...params } = shadowSettings(
      level,
      renderer.capabilities.maxTextureSize,
      c.softness,
    )
    sun.shadow.dispose()
    sun.shadow.map = null
    sun.shadow.mapSize.set(size, size)
    Object.assign(sun.shadow, params)
    renderer.shadowMap.needsUpdate = true
  }
  function equip(overlay) {
    overlay.environment = scene.environment
    overlay.environmentIntensity = 0.65
    hemi = fill.clone()
    key = new T.DirectionalLight(c.sun, c.direct)
    reflected = bounce.clone()
    amount = undefined
    overlay.add(hemi, key, reflected)
  }
  function weapon(overlay, cam, dt) {
    overlay.environment = scene.environment
    const { x, y, z } = cam.position
    const target = sunlight(obs, axis, x, y - 0.19, z)
    amount = T.MathUtils.damp(amount ?? target, target, 16, dt)
    key.intensity = c.direct * amount
    const view = cam.matrixWorldInverse
    key.position.copy(axis).transformDirection(view)
    reflected.position.copy(bounce.position).transformDirection(view)
    hemi.position.set(0, 1, 0).transformDirection(view)
    // r176 negates these Euler angles before sampling its environment.
    overlay.environmentRotation.set(
      -cam.rotation.x,
      -cam.rotation.y,
      -cam.rotation.z,
      cam.rotation.order,
    )
  }
  const length = (1.8 * Math.hypot(axis.x, axis.z)) / axis.y
  function contact(shadow, p, dt) {
    const u = shadow.material.uniforms
    const standing = 1 - Math.min(1, p.fall * 2.3)
    const projected = level !== 0 && p.y === 0 && standing > 0
    const target = projected ? sunlight(obs, axis, p.x, 0.12, p.z) : 0
    u.direct.value = T.MathUtils.damp(u.direct.value ?? target, target, 22, dt)
    u.reach.value = length * standing * (1 - 0.35 * (p.duck || 0))
    shadow.rotation.y = Math.atan2(-axis.x, -axis.z)
  }
  return { quality, equip, weapon, contact }
}

// One translucent receiver per visible actor. The compact contact lobe stays
// under the feet in shade. The sun-facing projection shortens on crouch/fall.
export function actorShadow() {
  const geometry = new T.PlaneGeometry(1.4, 4.8).rotateX(-Math.PI / 2).translate(0, 0, 1.7)
  return new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { direct: { value: null }, reach: { value: 1 } },
      vertexShader: `
      varying vec2 ground;
      varying float distanceToEye;
      void main(){
        ground=position.xz;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        distanceToEye=-mv.z;
        gl_Position=projectionMatrix*mv;
      }`,
      fragmentShader: `
      uniform float direct, reach;
      varying vec2 ground;
      varying float distanceToEye;
      float oval(vec2 point,vec2 radius){
        return 1.-smoothstep(.42,1.,length(point/radius));
      }
      void main(){
        vec2 p=ground;
        float contact=.49*exp(-dot(p,p)*11.)+.16*oval(p,vec2(.63,.57));
        float span=max(.01,reach);
        float body=oval(p-vec2(0.,reach*.57),vec2(.39,span*.44));
        float head=oval(p-vec2(0.,reach*.95),vec2(.21,.24));
        float legs=oval(vec2(abs(p.x)-.12,p.y-reach*.22),vec2(.15,span*.33));
        float silhouette=.39*max(max(body,head),legs)*direct;
        float fade=1.-smoothstep(15.,48.,distanceToEye);
        gl_FragColor=vec4(.035,.04,.055,fade*(contact+silhouette*(1.-contact)));
      }`,
    }),
  )
}
