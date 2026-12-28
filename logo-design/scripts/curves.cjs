// Angles in degrees, clockwise in screen coordinates. Each step stores the incoming bow.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { build, fmt } = require('./draw.cjs')
const { readSpec, sharpForPNG } = require('./output.cjs')
const { svg, rect, place } = require('./render.cjs')
const rad = Math.PI / 180
const wrap = d => ((d % 360 + 540) % 360) - 180
const dir = a => [Math.cos(a * rad), Math.sin(a * rad)]
function chord(a,b) {
  const dx=b[0]-a[0], dy=b[1]-a[1], length=Math.hypot(dx,dy)
  assert(Number.isFinite(length) && length>1e-7, 'Distinct finite endpoints required')
  return {dx,dy,length,angle:Math.atan2(dy,dx)/rad}
}
function segment(a,b) {
  const {length,angle}=chord(a,b)
  const h=b[2] ?? 0, half=2*Math.atan(2*h/length)/rad
  return {start:wrap(angle-half),end:wrap(angle+half),sweep:2*half,
    curvature:8*h/(length*length+4*h*h)}
}
// Hold the start or end tangent and solve the signed sagitta directly.
function arc(a,b,heading,at='start') {
  assert(['start','end'].includes(at) && Number.isFinite(heading), 'Expected heading and start or end')
  const {length,angle}=chord(a,b)
  const half=wrap(at==='start'?angle-heading:heading-angle)
  assert(Math.abs(half)<179.999999,'Reverse tangent requires a different waypoint')
  return [b[0],b[1],length/2*Math.tan(half*rad/2)]
}
// Equal tangent lengths give a common contact point for the two arcs.
function biarc(a,b,entry,exit) {
  const {dx,dy,length}=chord(a,b)
  const u=dir(entry), v=dir(exit)
  const q=((u[0]-v[0])**2+(u[1]-v[1])**2)/2
  const p=dx*(u[0]+v[0])+dy*(u[1]+v[1])
  const root=Math.sqrt(p*p+2*q*length*length)
  const d=p>=0 ? length*length/(root+p) : (root-p)/(2*q)
  assert(Number.isFinite(d) && d>0 && d<1e6*length, 'Degenerate biarc, add a waypoint')
  const m=[0,1].map(i=>(a[i]+b[i]+d*(u[i]-v[i]))/2)
  const left=arc(a,m,entry), right=arc(m,b,exit,'end')
  assert(Math.abs(wrap(segment(a,left).end-segment(m,right).start))<1e-5,'Check tangent directions')
  return [left,right]
}
function joints(spec) {
  build(spec)
  const rows=[]
  spec.parts.forEach(({contours},p)=>contours.forEach((row,c)=>{
    if (row.circle) return
    const pts=row.slice()
    const first=pts[0], last=pts.at(-1)
    if (last[0]!==first[0] || last[1]!==first[1]) pts.push(first)
    const seg=pts.slice(1).map((b,i)=>segment(pts[i],b))
    seg.forEach((out,i)=>{
      const pre=seg.at(i-1)
      rows.push({id:[p,c,i].join('.'), point:pts[i].slice(0,2), incoming:fmt(pre.end),
        outgoing:fmt(out.start), turn:fmt(wrap(out.start-pre.end)),
        curvatureIn:fmt(pre.curvature*spec.size),curvatureOut:fmt(out.curvature*spec.size),
        sweepOut:fmt(out.sweep)})
    })
  }))
  return rows
}
// Transverse crossings inside two edges of the same even-odd path.
// Shared endpoints, tangency, coincident curves and separate layers are not errors here.
function crossings(spec) {
  build(spec)
  const eps=1e-7*spec.size, hits=[]
  function edge(a,b) {
    const {dx,dy,length}=chord(a,b)
    const u=dx/length,v=dy/length,h=b[2]||0
    const normal=(x,y)=>u*(y-a[1])-v*(x-a[0])
    const along=(x,y)=>u*(x-a[0])+v*(y-a[1])
    if(Math.abs(h)<eps) return {x:a[0],y:a[1],u,v,normal,along,
      has:(x,y)=>along(x,y)>eps && along(x,y)<length-eps}
    const k=length**2/(8*h)-h/2
    return {x:(a[0]+b[0])/2-v*k,y:(a[1]+b[1])/2+u*k,r:Math.abs(k+h),
      has:(x,y)=>normal(x,y)*Math.sign(h)<-eps}
  }
  function intersect(a,b) {
    if(a.r&&!b.r) return intersect(b,a)
    if(!b.r){
      const det=a.u*b.v-a.v*b.u
      if(Math.abs(det)<1e-10) return []
      const t=b.normal(a.x,a.y)/det
      return [[a.x+a.u*t,a.y+a.v*t]]
    }
    let x,y,u,v,squared
    if(!a.r) {
      const t=a.along(b.x,b.y), d=Math.abs(a.normal(b.x,b.y))
      if(d>=b.r-eps) return []
      x=a.x+a.u*t; y=a.y+a.v*t; u=a.u; v=a.v
      squared=(b.r-d)*(b.r+d)
    } else {
      const dx=b.x-a.x, dy=b.y-a.y, d=Math.hypot(dx,dy)
      if(d>=a.r+b.r-eps || d<=Math.abs(a.r-b.r)+eps) return []
      const t=((a.r-b.r)*(a.r+b.r)/d+d)/2
      x=a.x+t*dx/d; y=a.y+t*dy/d; u=-dy/d; v=dx/d
      squared=(a.r-t)*(a.r+t)
    }
    if(squared<=0) return []
    return [Math.sqrt(squared),-Math.sqrt(squared)].map(t=>[x+t*u,y+t*v])
  }
  spec.parts.forEach(({contours},p)=>{
    const edges=[]
    contours.forEach((row,c)=>{
      if(row.circle) {
        const [x,y,r]=row.circle
        edges.push({id:[p,c,0].join('.'),x,y,r,has:()=>true})
        return
      }
      const pts=row.slice(), last=pts.at(-1)
      if(last[0]!==row[0][0]||last[1]!==row[0][1]) pts.push(row[0])
      for(let i=1;i<pts.length;i++)
        edges.push({id:[p,c,i-1].join('.'),...edge(pts[i-1],pts[i])})
    })
    edges.forEach((a,i)=>{
      for(const b of edges.slice(i+1)){
        for(const [x,y] of intersect(a,b)){
          if(a.has(x,y)&&b.has(x,y))
            hits.push({edges:[a.id,b.id],point:[fmt(x),fmt(y)]})
        }
      }
    })
  })
  return hits
}
function audit(spec) {
  const geo=build(spec), rows=joints(spec)
  const smooth=new Set(spec.smooth ?? [])
  const unresolved=new Set(smooth)
  for(const r of rows) {
    unresolved.delete(r.id)
    r.expectedSmooth=smooth.has(r.id)
    r.flag=r.expectedSmooth && Math.abs(r.turn)>0.1
  }
  assert(!unresolved.size,'Unknown smooth node '+[...unresolved].join(', '))
  const [l,t,r,b]=geo.bounds, k=464/Math.max(r-l,b-t)
  const draw=(x,body)=>place(x-(l+r)*k/2,280-(t+b)*k/2,k,body)
  const ink='#183632'
  let detail=draw(840,'<g opacity=".12">'+geo.symbol(ink)+'</g><g stroke="'+ink+
    '" fill="none" stroke-width="'+1.25/k+'">'+geo.paths.map(({d})=>'<path d="'+d+'"/>').join('')+'</g>')
  for(const row of rows) {
    const x=840+(row.point[0]-(l+r)/2)*k, y=280+(row.point[1]-(t+b)/2)*k
    const color=row.flag?'#CF3925':row.expectedSmooth?'#007D70':'#576197'
    const line=(angle,len)=>{
      const [u,v]=dir(angle)
      return '<path d="M0 0L'+u*len+' '+v*len+'" stroke="'+color+'" stroke-width="2"/>'
    }
    detail+=place(x,y,1,line(row.incoming,-20)+line(row.outgoing,20)+
      '<circle r="3.6" fill="'+color+'"/><text x="5" y="-7" font-size="12" font-family="monospace" stroke="white" stroke-width="3" paint-order="stroke" fill="'+color+'">'+row.id+'</text>')
  }
  const hits=crossings(spec)
  for(const {point:[px,py]} of hits)
    detail+=place(840+(px-(l+r)/2)*k,280+(py-(t+b)/2)*k,1,
      '<circle r="8" fill="none" stroke="#DE5F00" stroke-width="2.5"/>')
  return {rows,hits,diagram:svg(1120,560,rect(1120,560,'#FFFFFF')+draw(280,geo.symbol(ink))+detail)}
}
async function main() {
  const [file,dest]=process.argv.slice(2)
  assert(file && dest,'Usage: curves.cjs design.json new-directory')
  const {rows,hits,diagram}=audit(readSpec(file))
  fs.mkdirSync(dest,{recursive:true})
  fs.writeFileSync(path.join(dest,'joints.json'),JSON.stringify(rows,null,2))
  fs.writeFileSync(path.join(dest,'crossings.json'),JSON.stringify(hits,null,2))
  fs.writeFileSync(path.join(dest,'joints.svg'),diagram)
  let sharp
  try {sharp=sharpForPNG()} catch { console.warn('SVG only') }
  if(sharp) await sharp(Buffer.from(diagram)).png().toFile(path.join(dest,'joints.png'))
  console.log('nodes',rows.length,'declared smooth',rows.filter(r=>r.expectedSmooth).length,
    'inspect',rows.filter(r=>r.flag).map(r=>r.id),'crossings',hits.length)
}
if(require.main===module) main().catch(e=>{console.error(e.message);process.exitCode=1})
module.exports={segment,arc,biarc,joints,crossings,audit}
