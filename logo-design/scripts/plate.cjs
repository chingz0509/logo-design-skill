// Two portrait prints. Every guide comes from a path segment or the base grid.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { modulesOf, moduleGuides } = require('./modules.cjs')
const { build, xy, color } = require('./draw.cjs')
const { readSpec, sharpForPNG } = require('./output.cjs')
const { svg, esc, place, rect, line, circ, cross } = require('./render.cjs')

function prints(spec) {
  const geo = build(spec)
  const { name, caption = '', grid = geo.size / 16 } = spec
  assert(typeof name === 'string' && name.trim(), 'Expected brand label')
  assert(
    typeof caption === 'string' && [...caption].length <= 48,
    'Use at most 48 characters for caption',
  )
  assert(Number.isFinite(grid) && grid >= geo.size / 128 && grid <= geo.size, 'Check grid spacing')
  const ink = color(spec.ink),
    paper = color(spec.paper)
  const { size, offset, nodes, paths, lines, circles, symbol } = geo
  const base = rect(1000, 1250, paper)
  const at = (x, y, w, body) =>
    place(x + w * (offset[0] / size - 0.5), y + w * (offset[1] / size - 0.5), w / size, body)
  const weight = (w, alpha, body) =>
    `<g fill="none" stroke="${ink}" opacity="${alpha}" stroke-width="${(w * size) / 480}">${body}</g>`
  const u = size / 480
  let minor = '',
    major = ''
  for (let i = -Math.ceil((2 * size) / grid); i <= (4 * size) / grid; i++) {
    const t = (i * grid) / 2
    const pair = line([t, -size], [t, 2 * size]) + line([-size, t], [2 * size, t])
    if (i % 4 === 0) major += pair
    else minor += pair
  }
  const axes = new Set(),
    centers = new Set()
  for (const [x, y, r] of circles) {
    centers.add(cross(x, y, u * 5))
    axes.add(line([x - r, y], [x + r, y]) + line([x, y - r], [x, y + r]))
  }
  const rays = new Set()
  for (const [a, b] of lines) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      len = Math.hypot(dx, dy)
    const vx = dx / len,
      vy = dy / len,
      t = a[0] * vy - a[1] * vx
    const end = (k) => [vy * t + k * size * vx, -vx * t + k * size * vy]
    rays.add(line(...[end(-4), end(4)].sort((a, b) => a[0] - b[0] || a[1] - b[1])))
  }
  const guides =
    weight(0.65, 0.14, minor) +
    weight(0.9, 0.23, major) +
    weight(1.05, 0.52, circles.map((c) => circ(...c)).join('') + [...rays].join('')) +
    `<g stroke-dasharray="${xy([u * 4, u * 4])}">${weight(0.85, 0.54, [...axes].join(''))}</g>` +
    weight(1.25, 0.9, [...centers].join('')) +
    `<g opacity=".18">${symbol(ink)}</g>` +
    moduleGuides(modulesOf(spec),u,ink) +
    weight(2, 1, paths.map(({ d }) => `<path d="${d}"/>`).join('')) +
    `<g fill="${paper}" stroke="${ink}" stroke-width="${1.4 * u}">${nodes.map(([x, y]) => circ(x, y, 3 * u)).join('')}</g>`
  const gridArea = '<rect x="50" y="50" width="900" height="900"/>'
  const drawing = `<defs><clipPath id="draft">${gridArea}</clipPath></defs><g clip-path="url(#draft)">${at(500, 500, 480, guides)}</g>`
  const label = (x, y, font, txt, tracking = 0, weight = 400) =>
    `<text x="${x}" y="${y}" fill="${ink}" font-family="Avenir Next, PingFang SC, sans-serif" font-size="${font}" font-weight="${weight}" letter-spacing="${tracking}">${esc(txt)}</text>`
  const notes = [...caption.trim()]
  // Break on punctuation when available and keep both lines balanced.
  const middle = Math.ceil(notes.length / 2)
  let split = notes.length
  if (split > 24) {
    split = middle
    for (let i = 0; i <= 6; i++) {
      const j = [middle + i, middle - i].find(
        (n) => n <= 24 && notes.length - n <= 24 && /[，。；、！？, ]/.test(notes[n - 1]),
      )
      if (j) {
        split = j
        break
      }
    }
  }
  const footer =
    label(51, 1019, 16, 'CONSTRUCTION', 3, 600) +
    label(50, 1089, Math.min(46, 600 / [...name].length), name, 1, 600) +
    label(51, 1145, 23, notes.slice(0, split).join('')) +
    label(51, 1184, 23, notes.slice(split).join('')) +
    `<g stroke="${ink}" fill="none" opacity=".36">${gridArea}<rect x="735" y="985" width="215" height="215"/></g>` +
    at(842.5, 1092.5, 146, symbol(ink))
  const construction = base + drawing + footer
  const mark = base + at(500, 625, 583, symbol(ink))
  return {
    draft: svg(1000, 1250, construction),
    print: svg(1000, 1250, mark),
    pair: svg(2002, 1250, rect(2002, 1250, ink) + construction + place(1002, 0, 1, mark)),
  }
}

async function main() {
  const [file, dir, flag] = process.argv.slice(2)
  assert(
    file && dir && (!flag || flag === '--png'),
    'Usage: node plate.cjs design.json directory [--png]',
  )
  const result = prints(readSpec(file))
  fs.mkdirSync(dir, { recursive: true })
  for (const [key, data] of Object.entries(result))
    fs.writeFileSync(path.join(dir, key + '.svg'), data)
  if (flag) {
    const sharp = sharpForPNG()
    for (const [key, data] of Object.entries(result))
      await sharp(Buffer.from(data), { density: 144 })
        .png()
        .toFile(path.join(dir, key + '.png'))
  }
}
if (require.main === module)
  main().catch((e) => {
    console.error(e.message)
    process.exitCode = 1
  })
module.exports = { prints }
