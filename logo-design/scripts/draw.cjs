// Geometry kernel. Coordinates run right and down. A signed sagitta fixes an arc exactly.
const assert = require('node:assert/strict')
const fmt = (n) => +n.toFixed(6)
const xy = (a) => a.map(fmt).join(' ')
const valid = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite)
const color = (s) => {
  assert(typeof s === 'string' && /^#[a-f0-9]{6}$/i.test(s), 'Use #RRGGBB colors')
  return s
}
function build(spec) {
  const { size, parts, offset = [0, 0], avatarWidth = 604 } = spec
  assert(
    Number.isFinite(size) && size > 0 && Array.isArray(parts) && parts.length,
    'Expected size and parts',
  )
  assert(
    valid(offset, 2) && offset.every((n) => Math.abs(n) <= size * 0.12),
    'Check optical offset',
  )
  assert(
    Number.isFinite(avatarWidth) && avatarWidth > 0 && avatarWidth < 1000,
    'Invalid avatar width',
  )
  const circles = [],
    lines = [],
    points = new Map()
  const centerX = size / 2 - offset[0],
    centerY = size / 2 - offset[1]
  let reach = 0
  const bounds = [Infinity, Infinity, -Infinity, -Infinity]
  function include(x, y) {
    bounds[0] = Math.min(bounds[0], x)
    bounds[1] = Math.min(bounds[1], y)
    bounds[2] = Math.max(bounds[2], x)
    bounds[3] = Math.max(bounds[3], y)
  }
  function measure(x, y) {
    reach = Math.max(reach, Math.hypot(x - centerX, y - centerY))
  }
  function circle(x, y, r) {
    assert(valid([x, y, r], 3) && r > 0, 'Invalid radius')
    if (!circles.some((c) => Math.hypot(x - c[0], y - c[1], r - c[2]) < 1e-6))
      circles.push([x, y, r])
  }
  function contour(row) {
    if (row?.circle) {
      assert(valid(row.circle, 3), 'Circle needs cx, cy, r')
      const [x, y, r] = row.circle
      circle(x, y, r)
      include(x - r, y - r)
      include(x + r, y + r)
      reach = Math.max(reach, Math.hypot(x - centerX, y - centerY) + r)
      return (
        'M' +
        xy([x - r, y]) +
        'a' +
        xy([r, r]) +
        ' 0 1 0 ' +
        xy([2 * r, 0]) +
        'a' +
        xy([r, r]) +
        ' 0 1 0 ' +
        xy([-2 * r, 0]) +
        'Z'
      )
    }
    assert(Array.isArray(row) && row.length >= 3 && valid(row[0], 2), 'Expected a closed contour')
    let a = row[0],
      d = 'M' + xy(a)
    const steps = row.slice(1)
    assert(Array.isArray(row.at(-1)), 'Invalid endpoint')
    if (row.at(-1)[0] !== a[0] || row.at(-1)[1] !== a[1]) steps.push(a)
    for (const step of steps) {
      assert(valid(step, 2) || valid(step, 3), 'Use [x,y] or [x,y,h]')
      const [x, y, h = 0] = step,
        b = [x, y]
      const dx = x - a[0],
        dy = y - a[1],
        len = Math.hypot(dx, dy)
      assert(len > 1e-7, 'Duplicate endpoints')
      points.set(xy(a), a)
      measure(...a)
      include(...a)
      if (h === 0) {
        lines.push([a, b])
        d += 'L' + xy(b)
      } else {
        const r = (len * len) / (8 * Math.abs(h)) + Math.abs(h) / 2
        const k = (Math.sign(h) * (r - Math.abs(h))) / len
        const cx = (x + a[0]) / 2 - dy * k,
          cy = (y + a[1]) / 2 + dx * k
        circle(cx, cy, r)
        // The endpoints and cardinal points on this side of the chord bound the arc.
        const onArc = (u, v) => h * (dx * (v - a[1]) - dy * (u - a[0])) <= 0
        for (const [u, v] of [[cx - r, cy], [cx + r, cy], [cx, cy - r], [cx, cy + r]]) {
          if (onArc(u, v)) include(u, v)
        }
        // A circle's farthest point counts only when it lies on this arc.
        // The signed sagitta identifies its side of the directed chord.
        const distance = Math.hypot(cx - centerX, cy - centerY)
        if (distance > 0) {
          const px = cx + (r * (cx - centerX)) / distance,
            py = cy + (r * (cy - centerY)) / distance
          if (onArc(px, py)) measure(px, py)
        }
        d += 'A' + xy([r, r]) + ' 0 ' + +(Math.abs(h) > len / 2) + ' ' + +(h > 0) + ' ' + xy(b)
      }
      a = b
    }
    return d + 'Z'
  }
  const paths = parts.map((part) => {
    assert(Array.isArray(part.contours) && part.contours.length, 'Empty part')
    return { d: part.contours.map(contour).join(''), accent: !!part.accent }
  })
  function symbol(ink, accent = ink) {
    return (
      '<g fill-rule="evenodd">' +
      paths
        .map(
          ({ d, accent: alt }) => '<path fill="' + color(alt ? accent : ink) + '" d="' + d + '"/>',
        )
        .join('') +
      '</g>'
    )
  }
  const margin = 500 - (reach * avatarWidth) / size
  return {
    size,
    bounds,
    paths,
    lines,
    circles,
    nodes: [...points.values()],
    symbol,
    offset,
    avatarWidth,
    margin,
  }
}
module.exports = { build, fmt, xy, color }
