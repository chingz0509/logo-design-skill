// Proofs at actual pixel sizes. Count components on the alpha mask before adding a background.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { build } = require('./draw.cjs')
const { svg, place } = require('./render.cjs')
const { sharpForPNG, readSpec } = require('./output.cjs')

function regions(alpha, n) {
  const visited = new Uint8Array(n * n)
  let objects = 0,
    holes = 0
  for (let i = 0; i < alpha.length; i++) {
    if (visited[i]) continue
    const filled = alpha[i] >= 128
    let border = false
    const stack = [i]
    visited[i] = 1
    while (stack.length) {
      const p = stack.pop(),
        x = p % n,
        y = Math.floor(p / n)
      if (x === 0 || y === 0 || x === n - 1 || y === n - 1) border = true
      // Eight-connected ink, four-connected white space.
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          if (!filled && dx && dy) continue
          if (x + dx < 0 || x + dx >= n || y + dy < 0 || y + dy >= n) continue
          const q = p + dx + dy * n
          if (!visited[q] && alpha[q] >= 128 === filled) {
            stack.push(q)
            visited[q] = 1
          }
        }
    }
    if (filled) objects++
    else if (!border) holes++
  }
  return { objects, holes }
}

async function proof(spec, sharp) {
  const geo = build(spec)
  const { offset, size, avatarWidth: w, symbol, margin } = geo
  const mask = svg(
    1000,
    1000,
    place(
      500 - w / 2 + (offset[0] * w) / size,
      500 - w / 2 + (offset[1] * w) / size,
      w / size,
      symbol('#242420'),
    ),
  )
  const counts = {},
    images = {}
  for (const n of [256, 32, 16]) {
    const img = sharp(Buffer.from(mask), { density: 180 }).resize(n)
    const alpha = await img.clone().extractChannel('alpha').raw().toBuffer()
    counts[n] = regions(alpha, n)
    images[n] = await img.png().toBuffer()
  }
  const changed = [32, 16].filter(
    (n) => counts[n].holes !== counts[256].holes || counts[n].objects !== counts[256].objects,
  )
  return { images, report: { counts, changed, roundMargin: +margin.toFixed(3) } }
}

async function review(files, dir) {
  assert(
    files.length >= 1 && files.length <= 9 && dir,
    'Usage: node review.cjs folder A.json [B.json ... up to 9]',
  )
  const sharp = sharpForPNG(),
    cols = Math.min(3, files.length),
    rows = Math.ceil(files.length / cols)
  const report = [],
    layers = []
  const width = cols * 380,
    height = rows * 336
  for (const [index, file] of files.entries()) {
    const { images, report: item } = await proof(readSpec(file), sharp)
    const id = String.fromCharCode(65 + index),
      left = (index % cols) * 380,
      top = Math.floor(index / cols) * 336
    report.push({ id, file: path.basename(file), ...item })
    const notes = [...item.changed.map((n) => n + 'px'), ...(item.roundMargin < 0 ? ['crop'] : [])]
    const label = svg(
      380,
      336,
      `<text x="24" y="34" font-size="18" font-weight="600" fill="#4d4c46" font-family="sans-serif">${id}</text><text x="356" y="34" text-anchor="end" font-size="14" fill="#98502b" font-family="sans-serif">${notes.join(' / ')}</text>`,
    )
    layers.push({ input: Buffer.from(label), left, top })
    for (const [n, cx, cy] of [
      [256, 190, 141],
      [32, 163, 292],
      [16, 214, 292],
    ])
      layers.push({ input: images[n], left: left + cx - n / 2, top: top + cy - n / 2 })
  }
  fs.mkdirSync(dir, { recursive: true })
  await sharp({ create: { width, height, channels: 3, background: '#f8f7f1' } })
    .composite(layers)
    .png()
    .toFile(path.join(dir, 'review.png'))
  fs.writeFileSync(path.join(dir, 'review.json'), JSON.stringify(report, null, 2) + '\n')
  return report
}
if (require.main === module)
  review(process.argv.slice(3), process.argv[2]).catch((e) => {
    console.error(e.message)
    process.exitCode = 1
  })
module.exports = { regions, proof, review }
