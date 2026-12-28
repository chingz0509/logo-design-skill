const fs = require('node:fs')
const path = require('node:path')
const { build } = require('./draw.cjs')
const { guides, svg, rect, place, circ } = require('./render.cjs')
const { readSpec, sharpForPNG } = require('./output.cjs')

// One row per design. In refinement mode the first row is the previous drawing.
function compare(specs, from = '') {
  if (specs.length < (from ? 2 : 1) || specs.length > 5)
    throw Error(from ? 'Expected a reference and 1–4 revisions' : 'Expected 1–5 JSON files')
  if (from !== '' && !/^[A-E][1-4]*(?:\.[1-4]+)*$/.test(from))
    throw Error('Expected a reference label such as B or B2')
  const ink = '#1C1B19',
    paper = '#F9F8F4',
    width = 960,
    rowHeight = 400,
    height = rowHeight * specs.length
  const items = specs.map((spec, i) => {
    const label = !from
      ? String.fromCharCode(65 + i)
      : i === 0
        ? from
        : from + (from.length > 1 ? '.' : '') + i
    const bg = from && i === 0 ? '#ECEBE6' : paper
    let geo, draft
    try {
      geo = build(spec)
      draft = guides(geo, { ...spec, ink, paper: bg }, i, 360)
    } catch (error) {
      throw Error(label + ' — ' + error.message)
    }
    const { size, offset, avatarWidth, symbol } = geo
    const show = (x, w, body) =>
      place(x + w * (offset[0] / size - 0.5), rowHeight / 2 + w * (offset[1] / size - 0.5), w / size, body)
    const avatar = circ(856, rowHeight / 2, 48)
    const row = [
      rect(width, rowHeight, bg),
      i ? '<path d="M40 0H920" stroke="#D9D7D0" stroke-width="2"/>' : '',
      `<text x="66" y="208" font-family="Avenir Next, sans-serif" font-weight="600" font-size="${Math.min(24, 118 / label.length)}" fill="#686460" text-anchor="middle">${label}</text>`,
      show(302, 210, draft),
      show(622, 210, symbol(ink)),
      `<g fill="${ink}">${avatar}</g>`,
      `<clipPath id="a${i}">${avatar}</clipPath>`,
      `<g clip-path="url(#a${i})">${show(856, (96 * avatarWidth) / 1000, symbol(paper))}</g>`,
    ].join('')
    return place(0, i * rowHeight, 1, row)
  })
  return svg(width, height, items.join(''))
}

async function main() {
  const [out, ...args] = process.argv.slice(2)
  if (!out || !/\.(png|svg)$/i.test(out))
    throw Error(
      'Usage: node compare.cjs output.svg [--from B] first.json [more.json ...]',
    )
  let from = ''
  if (args[0] === '--from') {
    args.shift()
    from = args.shift()
    if (!from) throw Error('Missing label after --from')
  }
  const data = compare(args.map(readSpec), from)
  fs.mkdirSync(path.dirname(out), { recursive: true })
  if (/\.svg$/i.test(out)) return fs.writeFileSync(out, data)
  const sharp = sharpForPNG()
  await sharp(Buffer.from(data), { density: 144 }).png().toFile(out)
}
if (require.main === module)
  main().catch((e) => {
    console.error(e.message)
    process.exitCode = 1
  })
module.exports = { compare }
