// Compose promotional artwork from the same paths as the production marks.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { readSpec, sharpForPNG } = require('./output.cjs')
const { svg, rect, place, esc } = require('./render.cjs')
const { build, color } = require('./draw.cjs')

function luminance(hex) {
  const [r,g,b] = color(hex).slice(1).match(/../g).map(p => {
    const v = parseInt(p,16)/255
    return v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4
  })
  return .2126*r + .7152*g + .0722*b
}
function contrast(a,b) {
  const x = luminance(a), y = luminance(b)
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)
}
function type(x,y,size,weight,str,ink,max=516,align='start') {
  assert(typeof str==='string' && str.trim(), 'Supply non-empty text')
  const em = [...str].reduce((sum,c) => sum + (/[ -~]/.test(c) ? (/[MW@]/.test(c)?1:.66) : 1.03),0)
  const px = Math.min(size,max/em)
  assert(px>=15,'Shorten the caption or title')
  return `<text x="${x}" y="${y}" text-anchor="${align}" fill="${color(ink)}" font-family="Helvetica Neue, PingFang SC, Noto Sans CJK SC, sans-serif" font-weight="${weight}" font-size="${px}">${esc(str)}</text>`
}
function resolveColors(g,item) {
  const {background:bg,ink,accent=ink,colors}=item
  const palette = colors ?? g.paths.map(p=>p.accent?accent:ink)
  assert(Array.isArray(palette) && palette.length===g.paths.length,'One color per part')
  // Keep explicit typography colors. Otherwise reuse a legible ink before adding a neutral.
  const text = item.text ?? [...new Set(palette),'#11111B','#FFFFFF','#000000']
    .find(c=>contrast(bg,c)>=4.5)
  return {bg,text,palette,ratios:palette.map(c=>contrast(bg,c)),textRatio:contrast(bg,text)}
}
function artwork(g,palette) {
  return '<g fill-rule="evenodd">'+g.paths.map(({d},i)=>
    `<path fill="${color(palette[i])}" d="${d}"/>`).join('')+'</g>'
}
function selected(item) {
  if(!item.options) return item
  assert(Array.isArray(item.options) && Number.isInteger(item.pick) && item.pick>=1 &&
    item.pick<=item.options.length,'Choose a palette using pick (1-based)')
  return item.options[item.pick-1]
}
function cardMark(g,palette,h,markScale=.85) {
  assert(Number.isFinite(markScale) && markScale>0 && markScale<=1.15,'Check markScale')
  const [l,t,r,b]=g.bounds
  const scale = markScale*Math.min(336/(r-l),h*.426/(b-t))
  return place(300-scale*(r+l)/2,h*.443-scale*(t+b)/2,scale,artwork(g,palette))
}
function card(spec,item,index,total,h) {
  const {tag,note,markScale}=item
  const g=build(spec)
  const {bg,text,palette,ratios,textRatio}=resolveColors(g,selected(item))
  assert(textRatio>=4.5,'Check text contrast for '+spec.name)
  assert(ratios.every(v=>v>=1.5),'Check mark contrast for '+spec.name)
  const n = v=>String(v).padStart(2,'0')
  return rect(600,h,bg) +
    type(42,58,21,600,n(index)+'  /  '+n(total),text,170) +
    type(558,58,21,500,tag,text,325,'end') +
    cardMark(g,palette,h,markScale) +
    type(42,h-101,49,700,spec.name,text) +
    type(43,h-52,23,400,note,text)
}
function cover(data,h) {
  const {title,eyebrow,lines,background='#121216',ink='#FFFFFF',accent='#D2FF3D'}=data
  assert(title.length===2 && lines.length===2,'Use two title lines and two footer lines')
  assert(contrast(background,ink)>=4.5 && contrast(background,accent)>=3,'Check cover contrast')
  return rect(600,h,background) + type(42,61,23,600,eyebrow,ink) +
    type(38,h*.365,88,800,title[0],ink) +
    type(38,h*.365+100,88,800,title[1],accent) +
    type(43,h-94,25,500,lines[0],ink) + type(43,h-50,25,500,lines[1],ink)
}
async function promo(file,dir,png=false) {
  const {items,columns,cover:lead,gap=8,markScale=.85,gutter='#FFFFFF'}=readSpec(file)
  assert(Array.isArray(items) && items.length,'Supply items')
  const total = items.length+Number(!!lead)
  assert(Number.isInteger(columns) && columns>0 && total%columns===0,'Choose columns that fill complete rows')
  assert(Number.isInteger(gap) && gap>=0 && gap<=40,'Gap must be 0–40')
  const entries=items.map((it,i)=>{
    const s=readSpec(path.resolve(path.dirname(file),it.design))
    return h=>card(s,{markScale,...it},i+1,items.length,h)
  })
  if(lead) entries.unshift(h=>cover(lead,h))
  const files=[]
  for(const h of [750,600]) {
    const w=600*columns+(columns-1)*gap, rows=total/columns
    const rowGap=gap*h/600
    const height=rows*h+(rows-1)*rowGap
    const grid = entries.map((render,i)=>{
      const body=render(h)
      if(h===750) files.push([lead&&i===0?'cover':'card-'+String(i+Number(!lead)).padStart(2,'0'),svg(600,h,body),1080])
      return place(i%columns*(600+gap),Math.floor(i/columns)*(h+rowGap),1,body)
    }).join('')
    files.push([h===750?'poster':'compact',svg(w,height,rect(w,height,color(gutter))+grid),Math.min(3600,900*columns)])
  }
  const sharp=png && sharpForPNG()
  fs.mkdirSync(path.dirname(path.resolve(dir)),{recursive:true})
  fs.mkdirSync(dir)
  for(const [name,data,width] of files) {
    fs.writeFileSync(path.join(dir,name+'.svg'),data)
    if(png) await sharp(Buffer.from(data),{density:144}).resize(width).png().toFile(path.join(dir,name+'.png'))
  }
}
if(require.main===module) promo(process.argv[2],process.argv[3],process.argv.includes('--png')).catch(e=>{console.error(e.message);process.exitCode=1})
module.exports={promo,contrast,luminance,type,resolveColors,artwork,selected,cardMark}
