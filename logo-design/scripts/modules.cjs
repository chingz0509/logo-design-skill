// Recover a rectangular partition from the actual polygon, independent of the
// background grid. Units are design coordinates. This never edits the paths.
const {fmt} = require('./draw.cjs')
const distinct = values => [...new Set(values)].sort((a,b)=>a-b)

function partition(row) {
  if (!Array.isArray(row) || row.some((p,i)=>{
    const q=row.at(i-1)
    return p[2] || (p[0]!==q[0] && p[1]!==q[1])
  })) return []
  const xs=distinct(row.map(p=>p[0])), ys=distinct(row.map(p=>p[1]))
  const vertical=row.flatMap(([x,y],i)=>{
    const [u,v]=row.at(i-1)
    return u===x && v!==y ? [[x,Math.min(v,y),Math.max(v,y)]] : []
  })
  // Interior spans at each horizontal strip, using even-odd fill.
  const strips=ys.slice(1).map((_,i)=>{
    const y=ys[i]
    const cuts=vertical.filter(([,lo,hi])=>lo<=y && y<hi).map(([x])=>x).sort((a,b)=>a-b)
    const spans=[]
    for(let k=1;k<cuts.length;k+=2)
      if(cuts[k-1]<cuts[k])spans.push([cuts[k-1],cuts[k]])
    return spans
  })
  // For dense pixel art coalesce identical runs without searching all subboxes.
  if(xs.length>18 || ys.length>18){
    const out=[]
    let prev=new Map()
    strips.forEach((runs,i)=>{
      const next=new Map()
      for(const [x,u] of runs){
        const key=x+','+u
        const box=prev.get(key)||[x,ys[i],u-x,0]
        if(!prev.has(key))out.push(box)
        box[3]=ys[i+1]-box[1]
        next.set(key,box)
      }
      prev=next
    })
    return out
  }
  // Use only existing edge coordinates. Prefer a few legible blocks over slivers.
  const table=[xs.map(()=>0)]
  strips.forEach((runs,i)=>{
    let sum=0
    table.push(xs.map((x,j)=>{
      if(j && runs.some(([l,r])=>l<x && x<=r))sum++
      return table[i][j]+sum
    }))
  })
  const memo=new Map()
  function solve(l,t,r,b){
    const key=[l,t,r,b].join(',')
    if(memo.has(key))return memo.get(key)
    const count=table[b][r]-table[t][r]-table[b][l]+table[t][l]
    if(!count)return {cost:0,boxes:[]}
    const w=xs[r]-xs[l], h=ys[b]-ys[t]
    if(count===(r-l)*(b-t)){
      return {cost:1+0.55*Math.abs(Math.log(w/h)),boxes:[[xs[l],ys[t],w,h]]}
    }
    let best={cost:Infinity,boxes:[]}
    function split(a,c){
      const cost=a.cost+c.cost
      if(cost<best.cost)best={cost,boxes:a.boxes.concat(c.boxes)}
    }
    for(let i=l+1;i<r;i++)split(solve(l,t,i,b),solve(i,t,r,b))
    for(let j=t+1;j<b;j++)split(solve(l,t,r,j),solve(l,j,r,b))
    memo.set(key,best)
    return best
  }
  return solve(0,0,xs.length-1,ys.length-1).boxes
}

function modulesOf(spec){
  return spec.parts.flatMap(({contours},part)=>contours.flatMap((row,index)=>{
    const boxes=partition(row)
    return boxes.length ? [{part,index,boxes}]:[]
  }))
}

function moduleGuides(groups,unit,ink) {
  if(!groups.length)return ''
  const body=groups.map(({part,index,boxes})=>{
    const borders=[],diagonals=[],centers=[]
    for(const [x,y,w,h] of boxes){
      borders.push(`<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}"/>`)
      if(Math.min(w,h)<10*unit)continue
      const [l,t,r,b]=[x,y,x+w,y+h].map(fmt)
      diagonals.push(`M${l} ${t}L${r} ${b}M${l} ${b}L${r} ${t}`)
      centers.push(`<circle cx="${fmt(x+w/2)}" cy="${fmt(y+h/2)}" r="${fmt(unit*2.1)}"/>`)
    }
    return `<g data-contour="${part}.${index}">`+
      `<g fill="none" stroke="${ink}" stroke-width="${unit*1.65}" opacity=".88">${borders.join('')}</g>`+
      (diagonals.length?`<path fill="none" stroke="#33484A" stroke-width="${unit*1.1}" opacity=".72" d="${diagonals.join('')}"/>`+
      `<g fill="#33484A">${centers.join('')}</g>`:'')+'</g>'
  }).join('')
  return '<g data-geometry="rectangles">'+body+'</g>'
}
module.exports={partition,modulesOf,moduleGuides}

if(require.main===module){
  const {readSpec}=require('./output.cjs')
  const {build}=require('./draw.cjs')
  const spec=readSpec(process.argv[2])
  build(spec)
  console.log(JSON.stringify(modulesOf(spec),null,2))
}
