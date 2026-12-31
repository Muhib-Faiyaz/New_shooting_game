// Original periodic masks, baked once per build. No canvas, random seed or network at runtime.
module.exports = function surfaceDetail() {
  const size = 128
  const bytes = Buffer.alloc(size * size * 3)
  const fract = (a) => a - Math.floor(a)
  const fade = (a) => a * a * (3 - 2 * a)
  function field(u, v, n) {
    const x = Math.floor(u * n),
      y = Math.floor(v * n)
    const a = fade(fract(u * n)),
      b = fade(fract(v * n))
    const at = (i, j) => fract(Math.sin((i % n) * 73.17 + (j % n) * 139.3 + n) * 7583.531)
    return (
      (1 - b) * ((1 - a) * at(x, y) + a * at(x + 1, y)) +
      b * ((1 - a) * at(x, y + 1) + a * at(x + 1, y + 1))
    )
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = x / size,
        v = y / size,
        i = (y * size + x) * 3
      const dirt =
        0.42 * field(u, v, 4) +
        0.29 * field(u, v, 8) +
        0.18 * field(u, v, 16) +
        0.11 * field(u, v, 32)
      const waves = 2 * Math.PI * (v * 12 + u * 2 + dirt)
      bytes[i] = 255 * dirt
      bytes[i + 1] = 255 * field(u, v, size)
      bytes[i + 2] =
        128 +
        58 * Math.sin(waves) +
        33 * Math.sin(waves * 2 - 31.4159265359 * u) +
        25 * Math.cos(2 * Math.PI * (v * 25 + u * 6 + dirt))
    }
  return bytes.toString('base64')
}
