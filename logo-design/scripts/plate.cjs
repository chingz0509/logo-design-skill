// The presentation is independent of the shape. SVG output needs only Node.js.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { deflateSync } = require('node:zlib')
const { build, color } = require('./draw.cjs')
const { svg, fitArt, esc, rect, place, line, circ, cross } = require('./render.cjs')
const { modulesOf, moduleGuides } = require('./modules.cjs')
const { readSpec, sharpForPNG, withPalette } = require('./output.cjs')
const font = 'PingFang SC, Noto Sans CJK SC, sans-serif'
function label(x, y, s, t, ff = font, sp = 0, wt = 400, anchor = 'start', fill = '#494635') {
  return (
    '<text x="' +
    x +
    '" y="' +
    y +
    '" fill="' +
    fill +
    '" font-family="' +
    ff +
    '" font-size="' +
    s +
    '" letter-spacing="' +
    sp +
    '" font-weight="' +
    wt +
    '" text-anchor="' +
    anchor +
    '">' +
    esc(t) +
    '</text>'
  )
}

// A tiny, deterministic grayscale PNG tile. No network, fonts or raster library required.
let texture
function makeGrain() {
  if (texture) return texture
  function word(n) {
    const b = Buffer.alloc(4)
    b.writeUInt32BE(n >>> 0)
    return b
  }
  function chunk(type, data) {
    const bytes = Buffer.concat([Buffer.from(type), data])
    let crc = -1
    for (const byte of bytes) {
      crc ^= byte
      for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
    }
    return Buffer.concat([word(data.length), bytes, word(~crc)])
  }
  const side = 180,
    pixels = Buffer.alloc((side + 1) * side)
  let seed = 73
  for (let row = 0; row < side; row++)
    for (let col = 1; col <= side; col++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      pixels[row * (side + 1) + col] = seed >>> 24
    }
  texture = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([word(side), word(side), Buffer.from([8, 0, 0, 0, 0])])),
    chunk('IDAT', deflateSync(pixels)),
    chunk('IEND', Buffer.alloc(0)),
  ]).toString('base64')
  return texture
}
function notes(text) {
  assert(typeof text === 'string' && [...text].length <= 48, 'Use at most 48 characters for caption')
  const a = [...text.trim()]
  const choices = a.map((ch, i) => i + 1).filter((i) => i < a.length && i <= 24 && a.length - i <= 24)
  const best = (chars) =>
    choices
      .filter((i) => chars.test(a[i - 1]))
      .sort((i, j) => Math.abs(a.length - 2 * i) - Math.abs(a.length - 2 * j))[0]
  const split =
    best(/[。！？\n]/u) || (a.length > 21 ? best(/[，、,.!? ]/u) || Math.ceil(a.length / 2) : a.length)
  return [a.slice(0, split).join('').trim(), a.slice(split).join('').trim()]
}
function prints(input, geo = build(input)) {
  const d = withPalette(input)
  const { ink, paper, plateSpan: span = 468, folio = 1, grid = geo.size / 10 } = d
  color(ink)
  color(paper)
  assert(typeof d.name === 'string' && d.name.trim(), 'Expected a brand name')
  assert(Number.isInteger(folio) && folio >= 1 && folio <= 999, 'Use a folio from 1 to 999')
  assert(Number.isFinite(span) && span >= 330 && span <= 590, 'Use a plateSpan from 330 to 590')
  assert(Number.isFinite(grid) && grid >= geo.size / 128 && grid <= geo.size, 'Check grid spacing')
  const [l1, l2] = notes(d.caption ?? '')
  const noise = makeGrain()
  const { size, offset, lines, nodes, circles, paths, symbol, bounds } = geo
  const titleCount = [...d.name].length
  const titleScale = Math.min(1, 790 / (titleCount * 52))
  const titleWidth = Math.min(880, titleCount * 51 * titleScale + 68)
  const sheet =
    paper.toUpperCase() === '#F3F0E7' ? ['#F7F5EF', '#F2F0E8', '#EDEADF'] : [paper, paper, paper]
  const captionInk = ink.toUpperCase() === '#494635' ? '#645F50' : ink
  const noteSize = (str) => Math.min(26, 570 / Math.max(1, [...str].length) - 0.6)
  const icon = symbol(ink)
  const extent = 2 * Math.max(...bounds.map((n, i) => Math.abs(n + offset[i % 2] - size / 2)))
  const at = (x, y, w, elem) => fitArt(geo, x, y, (w * size) / extent, elem)
  const prefix =
    '<defs><linearGradient id="sheet" x1="0%" y1="0%" x2="63%" y2="100%"><stop stop-color="' +
    sheet[0] +
    '"/><stop offset=".46" stop-color="' +
    sheet[1] +
    '"/><stop offset="1" stop-color="' +
    sheet[2] +
    '"/></linearGradient><linearGradient id="fade" x2="0" y2="1"><stop stop-color="white"/><stop offset=".72" stop-color="white"/><stop offset="1" stop-color="black"/></linearGradient><mask id="f"><rect x="46" y="46" width="908" height="910" fill="url(#fade)"/></mask><clipPath id="area"><rect x="46" y="46" width="908" height="910"/></clipPath><pattern id="paper" patternUnits="userSpaceOnUse" width="144" height="144"><image width="144" height="144" xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="data:image/png;base64,' +
    noise +
    '"/></pattern></defs>'
  const u = extent / span,
    guides = (w, o, b) =>
      '<g fill="none" stroke="' +
      ink +
      '" stroke-width="' +
      w * u +
      '" opacity="' +
      o +
      '">' +
      b +
      '</g>'
  const axes = new Set(),
    centers = new Set(),
    rays = new Set()
  for (const [x, y, r] of circles) {
    axes.add(line([x - r, y], [x + r, y]) + line([x, y - r], [x, y + r]))
    centers.add(cross(x, y, 7 * u))
  }
  for (const [[x, y], [a, b]] of lines) {
    const len = Math.hypot(a - x, b - y),
      vx = (a - x) / len,
      vy = (b - y) / len,
      t = x * vy - y * vx
    const end = (k) => [vy * t + k * vx * size, -vx * t + k * vy * size]
    rays.add(line(...[end(-4), end(4)].sort((a, b) => a[0] - b[0] || a[1] - b[1])))
  }
  const stroke = lines.length > 20 ? 0.46 : 0.63
  const diagram =
    guides(1.55, 0.72, circles.map((c) => circ(...c)).join('')) +
    guides(1.46, stroke, [...rays].join('')) +
    '<g stroke-dasharray="' +
    [5 * u, 5 * u].join(' ') +
    '">' +
    guides(1.08, 0.53, [...axes].join('')) +
    '</g>' +
    guides(1.55, 0.82, [...centers].join('')) +
    '<g opacity=".20">' +
    icon +
    '</g>' +
    moduleGuides(modulesOf(d), u, ink).replaceAll('#33484A', ink) +
    guides(2.32, 0.95, paths.map((p) => '<path d="' + p.d + '"/>').join('')) +
    '<g fill="' +
    paper +
    '" stroke="' +
    ink +
    '" stroke-width="' +
    1.6 * u +
    '">' +
    nodes.map(([x, y]) => circ(x, y, 3.55 * u)).join('') +
    '</g>'
  let minor = '',
    major = ''
  const step = grid / (grid / u >= 16 ? 4 : grid / u >= 8 ? 2 : 1),
    count = Math.ceil((2 * size) / step)
  for (let k = -count; k <= count; k++) {
    const v = k * step,
      t = line([v, -2 * size], [v, 3 * size]) + line([-2 * size, v], [3 * size, v])
    if (k % 4 === 0) major += t
    else minor += t
  }
  const lattice = guides(0.85, 0.16, minor) + guides(1, 0.28, major)
  const framing =
    '<g fill="none" stroke="' +
    ink +
    '" opacity=".28" stroke-width="1.15"><rect x="46" y="46" width="908" height="1158"/><path d="M46 954H954 M706 954V1204"/></g>'
  const draft =
    rect(1000, 1250, paper) +
    '<g clip-path="url(#area)" mask="url(#f)">' +
    at(500, 502, span, lattice + diagram) +
    '</g>' +
    framing +
    '<rect x="' +
    (500 - titleWidth / 2) +
    '" y="65" width="' +
    titleWidth +
    '" height="78" rx="1" fill="' +
    paper +
    '" opacity=".94"/>' +
    label(
      502,
      120,
      46 * titleScale,
      d.name,
      'Songti SC, STSong, Noto Serif CJK SC, serif',
      6 * titleScale,
      700,
      'middle',
      ink,
    ) +
    label(
      85,
      1028,
      21,
      (l1 ? 'CONCEPT' : 'FIG.') + '   /   ' + String(folio).padStart(2, '0'),
      'Avenir Next, Helvetica, sans-serif',
      3.4,
      600,
      'start',
      ink,
    ) +
    label(84, 1090, noteSize(l1), l1, font, 0.6, 400, 'start', captionInk) +
    label(84, 1135, noteSize(l2), l2, font, 0.6, 400, 'start', captionInk) +
    at(830, 1079, 147, icon)
  const print = rect(1000, 1250, 'url(#sheet)') + at(500, 625, span, icon)
  const wrap = (w, body) =>
    svg(
      w,
      1250,
      prefix + body + '<rect width="' + w + '" height="1250" fill="url(#paper)" opacity=".035"/>',
    )

  return {
    pair: wrap(2016, rect(2016, 1250, '#FFFFFF') + draft + place(1016, 0, 1, print)),
    draft: wrap(1000, draft),
    print: wrap(1000, print),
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
  for (const [key, data] of Object.entries(result)) fs.writeFileSync(path.join(dir, key + '.svg'), data)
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
