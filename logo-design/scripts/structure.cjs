// Screen coordinates. Signed sweeps are clockwise; points interoperate with draw.cjs.
const assert = require('node:assert/strict')
const radians = Math.PI / 180
function point(p) {
  assert(Array.isArray(p) && p.length >= 2 && p.slice(0,2).every(Number.isFinite), 'Expected a point')
  return p.slice(0,2)
}
function angle(deg) {
  assert(Number.isFinite(deg) && Math.abs(deg)<360 && deg!==0, 'Sweep must be nonzero and under one turn')
  return deg*radians
}
const bow = (r,t) => Math.sign(t)*2*r*Math.sin(t/4)**2
function orbit(center,r,start,turn) {
  const [cx,cy]=point(center)
  const t=angle(turn)
  assert(Number.isFinite(start) && Number.isFinite(r) && r>0,'Check start angle and radius')
  const at=a=>[cx+r*Math.cos(a),cy+r*Math.sin(a)]
  return [at(start*radians),[...at(start*radians+t),bow(r,t)]]
}
// Integrate tangent arcs in local coordinates, then map the whole run onto a fixed chord.
// The similarity preserves all junctions, curvature signs and radius ratios.
function flowBetween(a,b,turns) {
  const [x,y]=point(a), [u,v]=point(b)
  assert(Math.hypot(u-x,v-y)>1e-7,'Use distinct anchors')
  assert(Array.isArray(turns) && turns.length,'Supply pairs of sweep and radius weight')
  let heading=0, dx=0, dy=0, length=0
  const chain=turns.map(([degrees,weight])=>{
    assert(Number.isFinite(weight) && weight>0,'Use positive radius weights')
    const t=angle(degrees), chord=2*weight*Math.sin(Math.abs(t)/2)
    dx+=chord*Math.cos(heading+t/2)
    dy+=chord*Math.sin(heading+t/2)
    heading+=t
    length+=weight*Math.abs(t)
    return [dx,dy,bow(weight,t)]
  })
  const n=Math.hypot(dx,dy)
  assert(n>1e-7*length,'Run folds back to its start. Split it at an earlier anchor.')
  const size=Math.hypot(u-x,v-y)/n, theta=Math.atan2(v-y,u-x)-Math.atan2(dy,dx)
  const c=Math.cos(theta)*size, s=Math.sin(theta)*size
  return chain.map(([px,py,h],i)=>i===chain.length-1?[u,v,h*size]:[x+c*px-s*py,y+s*px+c*py,h*size])
}
// The two bows are measured on the same directed chord. Moving one anchor updates both edges.
function lens(a,b,first,second) {
  const p=point(a), q=point(b)
  const d=Math.hypot(q[0]-p[0],q[1]-p[1])
  assert(d>1e-7 && [first,second].every(Number.isFinite) && first!==second,'Degenerate cut')
  return [p,[...q,first*d],[...p,-second*d]]
}
module.exports={orbit,flowBetween,lens}
