const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict')
const { readSpec, sharpForPNG, withPalette } = require('./output.cjs')
const { modulesOf, moduleGuides } = require('./modules.cjs')
const { build, xy, color } = require('./draw.cjs')
const svg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`
const rect = (w, h, c) => `<rect width="${w}" height="${h}" fill="${c}"/>`
const place = (x, y, z, body) => `<g transform="translate(${x} ${y}) scale(${z})">${body}</g>`
const line = (a, b) => '<path d="M' + xy(a) + 'L' + xy(b) + '"/>'
const circ = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`
const cross = (x, y, r) => line([x - r, y], [x + r, y]) + line([x, y - r], [x, y + r])
const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
function guides(geo, spec, id = '', detailSize = 600, viewport) {
  const { size: s, lines, circles, nodes, symbol, paths } = geo
  const { ink, paper, grid = s / 16 } = spec
  assert(Number.isFinite(grid) && grid >= s / 128 && grid <= s, 'Check grid spacing')
  const unit = s / detailSize
  const sub = grid / 2
  const groups = spec.parts ? modulesOf(spec) : []
  const stroke = (c, w, o, body) =>
    `<g stroke="${c}" stroke-width="${w * unit}" fill="none" opacity="${o}">${body}</g>`
  const both = (t) => line([t, -s], [t, 2 * s]) + line([-s, t], [2 * s, t])
  const segments = new Set()
  for (const [a, b] of lines) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    let u = (b[0] - a[0]) / len,
      v = (b[1] - a[1]) / len
    if (u < 0 || (u === 0 && v < 0)) {
      u = -u
      v = -v
    }
    const t = a[0] * v - a[1] * u
    const at = (k) => [v * t + k * u * s, -u * t + k * v * s]
    segments.add(line(at(-3), at(3)))
  }
  const centers = new Set(circles.map(([x, y]) => cross(x, y, 9 * unit)))
  let g = `<defs><radialGradient id="soft${id}"><stop offset="${viewport ? 0.68 : 0.83}" stop-color="white"/><stop offset="1" stop-color="black"/></radialGradient>`
  const box = viewport
    ? `x="${viewport.x}" y="${viewport.y}" width="${viewport.w}" height="${viewport.h}"`
    : `x="${-0.31 * s}" y="${-0.31 * s}" width="${1.62 * s}" height="${1.62 * s}"`
  g += `<mask id="fade${id}" maskUnits="userSpaceOnUse" ${box}><rect ${box} fill="url(#soft${id})"/></mask></defs>`
  let gridlines = ''
  for (let i = -Math.ceil(s / sub); i <= (2 * s) / sub; i++) gridlines += both(i * sub)
  g += `<g mask="url(#fade${id})">` + stroke('#445950', 0.78, 0.31, gridlines)
  g += stroke('#435551', 1.45, 0.76, circles.map((c) => circ(...c)).join(''))
  g += stroke(
    '#435551',
    groups.length ? 1.05 : 1.45,
    groups.length ? 0.46 : 0.76,
    [...segments].join(''),
  )
  g += stroke('#344942', 1.6, 0.9, [...centers].join(''))
  let axes = ''
  for (const [x, y, r] of circles) axes += line([x - r, y], [x + r, y]) + line([x, y - r], [x, y + r])
  g +=
    '<g stroke-dasharray="' +
    xy([5 * unit, 5 * unit]) +
    '">' +
    stroke('#435551', 1, 0.65, axes) +
    '</g></g>'
  g += '<g opacity=".14">' + symbol(ink) + '</g>'
  g += moduleGuides(groups, unit, ink)
  g += stroke(ink, 2.75, 1, paths.map(({ d }) => '<path d="' + d + '"/>').join(''))
  g +=
    `<g stroke="${ink}" stroke-width="${unit * 2}" fill="${paper}">` +
    nodes.map(([x, y]) => circ(x, y, unit * 4.7)).join('') +
    '</g>'
  return g
}
// Keep review views and exported avatars on the same artboard, including optical shifts.
function fitArt({ size: s, offset }, cx, cy, w, art) {
  return place(cx - w / 2 + (offset[0] * w) / s, cy - w / 2 + (offset[1] * w) / s, w / s, art)
}
function assets(input, geo = build(input)) {
  const spec = withPalette(input)
  const { name, latin = '' } = spec
  const { ink, paper, accent = paper } = spec
  ;[ink, paper, accent].forEach(color)
  assert(typeof name === 'string' && name.trim() && typeof latin === 'string', 'Expected brand label')
  const { size: s, symbol, offset, avatarWidth: iconSize } = geo
  const fit = (cx, cy, w, art) => fitArt(geo, cx, cy, w, art)
  const mark = symbol(ink),
    reverse = symbol(paper, accent)
  const square = (body, bg) => svg(1000, 1000, (bg ? rect(1000, 1000, bg) : '') + body)
  const clean = {
    logo: square(place(50, 50, 900 / s, mark)),
    mono: square(place(50, 50, 900 / s, symbol('#000000'))),
    avatar: square(fit(500, 500, iconSize, reverse), ink),
    light: square(fit(500, 500, iconSize, mark), paper),
  }
  if (spec.presentation !== 'classic') {
    const { pair, draft } = require('./plate.cjs').prints(spec, geo)
    return { board: pair, construction: draft, ...clean }
  }
  const label = (str, y, px, space, font, weight) => {
    const n = [...str].length
    const f = Math.min(px, 760 / (n * (space + 1)))
    return `<text x="500" y="${y}" text-anchor="middle" font-family="${font}" font-weight="${weight}" font-size="${f}" letter-spacing="${space * f}">${esc(str)}</text>`
  }
  const word =
    '<g fill="' +
    paper +
    '">' +
    label(
      name,
      latin ? 954 : 966,
      78,
      0.14,
      'PingFang SC, Hiragino Sans GB, Noto Sans CJK SC, sans-serif',
      600,
    ) +
    (latin ? label(latin, 1018, 24, 0.26, 'Avenir Next, Helvetica, sans-serif', 600) : '') +
    '</g>'
  // Keep the optical centre, while scaling both halves by the same visible extent.
  const [l, t, r, b] = geo.bounds
  const span = 2 * Math.max(...geo.bounds.map((n, i) => Math.abs(n + offset[i % 2] - s / 2)))
  const width = (target) => (target * s) / span
  const proof = (id, h, y, w) => {
    // Fade only the supporting geometry, never the ink or anchor points.
    const viewport = {
      x: s / 2 - offset[0] - (500 * s) / w,
      y: s / 2 - offset[1] - (y * s) / w,
      w: (1000 * s) / w,
      h: (h * s) / w,
    }
    return (
      `<defs><clipPath id="${id}Edge"><rect width="1000" height="${h}"/></clipPath></defs>` +
      `<g clip-path="url(#${id}Edge)">` +
      fit(500, y, w, guides(geo, spec, id, w * 0.72, viewport)) +
      '</g>'
    )
  }
  const left = rect(1000, 1090, paper) + proof('board', 860, 434, width(590))
  const right = rect(1000, 1090, ink) + fit(500, 434, width(590), reverse) + word
  const base = spec.parts
    .map(({ contours, stages }) => ({
      contours: contours.filter((_, i) => (stages ? stages[i] === 0 : i === 0)),
    }))
    .filter((part) => part.contours.length)
  const outline = (paths) =>
    `<g fill="none" stroke="${ink}" stroke-width="${(2.6 * span) / 104}" stroke-linejoin="round">` +
    paths.map(({ d }) => `<path d="${d}"/>`).join('') +
    '</g>'
  const skeleton = base.length ? build({ ...spec, parts: base }).paths : geo.paths
  const envelope = [
    { d: 'M' + xy([l, t]) + 'L' + xy([r, t]) + 'L' + xy([r, b]) + 'L' + xy([l, b]) + 'Z' },
  ]
  const start =
    skeleton.map((p) => p.d).join('') === geo.paths.map((p) => p.d).join('') ? envelope : skeleton
  const minis = [outline(start), outline(geo.paths), mark]
    .map((art, i) => fit(314 + 186 * i, 940, width(104), art))
    .join('')
  return {
    board: svg(2000, 1090, left + minis + place(1000, 0, 1, right)),
    construction: square(proof('detail', 1000, 500, width(675)), paper),
    ...clean,
  }
}
async function render(spec, dir, pngDir, prefix) {
  assert(
    spec && dir && (!pngDir || /^[a-zA-Z0-9_-]+$/.test(prefix || '')),
    'node render.cjs design.json svgDir [pngDir prefix]',
  )
  const geo = build(spec)
  const files = assets(spec, geo)
  if (geo.margin < -1e-6)
    console.warn(
      'Round avatar clips the outline. Reduce avatarWidth to ' +
        Math.floor((geo.avatarWidth * 500) / (500 - geo.margin)) +
        ' or less, or adjust offset.',
    )
  fs.mkdirSync(dir, { recursive: true })
  for (const [name, data] of Object.entries(files))
    fs.writeFileSync(path.join(dir, name + '.svg'), data)
  if (!pngDir) return
  fs.mkdirSync(pngDir, { recursive: true })
  const sharp = sharpForPNG()
  for (const [key, width] of [
    ['board', 2400],
    ['construction', 1800],
    ['logo', 2048],
    ['mono', 1024],
    ['avatar', 1024],
    ['light', 1024],
    ['avatar', 32],
    ['avatar', 16],
  ]) {
    const dest = path.join(pngDir, prefix + '-' + key + (width < 100 ? '-' + width : '') + '.png')
    await sharp(Buffer.from(files[key]), { density: 180 }).resize(width).png().toFile(dest)
    console.log(dest)
  }
}
async function main() {
  const [source, ...args] = process.argv.slice(2)
  return render(source && readSpec(source), ...args)
}
module.exports = { fitArt, render, assets, guides, svg, esc, place, rect, line, circ, cross }
if (require.main === module)
  main().catch((e) => {
    console.error(e.message)
    process.exitCode = 1
  })
