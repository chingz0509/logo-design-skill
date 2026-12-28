// Compare outline, structural cuts, detail, reverse and distance without branding.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { build } = require('./draw.cjs')
const { svg, rect, place } = require('./render.cjs')
const { readSpec, sharpForPNG } = require('./output.cjs')

function stages(spec) {
  const full = build(spec)
  const steps = spec.parts.map(({ contours, stages = contours.map((_, i) => i ? 1 : 0) }) => {
    assert(Array.isArray(stages) && stages.length === contours.length &&
      stages.every(v => [0, 1, 2].includes(v) && v >= stages[0]), 'Check contour stages')
    return stages
  })
  const early = [0, 1].map(limit => {
    const parts = spec.parts.map(({ contours }, i) => ({
      contours: contours.filter((_, j) => steps[i][j] <= limit),
    })).filter(part => part.contours.length)
    assert(parts.length, 'Mark at least one body contour with stage 0')
    return build({ ...spec, parts })
  })
  return [...early, full]
}

function sheet(specs) {
  assert(specs.length > 0 && specs.length <= 9, 'Expected 1 to 9 designs')
  const ink = '#181818', paper = '#ffffff', width = 1060, height = specs.length * 220
  let rows = rect(width, height, paper)
  for (const [i, spec] of specs.entries()) {
    const [base, cut, full] = stages(spec)
    const [x, y, right, bottom] = full.bounds
    const span = Math.max(right - x, bottom - y)
    assert(span > 0, 'Empty bounds')
    const mark = (g, center, extent, color) => {
      const scale = extent / span
      return place(center - scale * (x + right) / 2, 110 - scale * (y + bottom) / 2,
        scale, g.symbol(color))
    }
    const label = '<text x="22" y="116" fill="#686868" font-size="17" font-family="sans-serif">' +
      String.fromCharCode(65 + i) + '</text>'
    rows += place(0, 220 * i, 1, label + mark(base, 156, 176, ink) +
      mark(cut, 378, 176, ink) + mark(full, 600, 176, ink) +
      place(710, 0, 1, rect(220, 220, ink)) + mark(full, 820, 176, paper) +
      mark(full, 995, 40, ink))
  }
  return svg(width, height, rows)
}
async function main() {
  const [dest, ...files] = process.argv.slice(2)
  assert(dest && /\.(png|svg)$/.test(dest), 'Usage: silhouette.cjs sheet.png|sheet.svg a.json ...')
  const data = sheet(files.map(readSpec))
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  if (dest.endsWith('.svg')) fs.writeFileSync(dest, data)
  else await sharpForPNG()(Buffer.from(data)).png().toFile(dest)
}
if (require.main === module) main().catch(e => {
  console.error(e.message)
  process.exitCode = 1
})
module.exports = { sheet, stages }
