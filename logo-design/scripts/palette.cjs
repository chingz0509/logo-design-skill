// Compare the same geometry under different color relationships. Never rank by contrast.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { readSpec, sharpForPNG } = require('./output.cjs')
const { svg, rect, place } = require('./render.cjs')
const { build } = require('./draw.cjs')
const { luminance, type, resolveColors, artwork, selected, cardMark } = require('./promo.cjs')

function gray(hex) {
  const y=luminance(hex)
  const value=y<=.0031308 ? 12.92*y : 1.055*y**(1/2.4)-.055
  return '#'+Math.round(value*255).toString(16).padStart(2,'0').repeat(3)
}
function centered(g,art,x,y,extent) {
  const [l,t,r,b]=g.bounds
  const k=extent/Math.max(r-l,b-t)
  return place(x-k*(l+r)/2,y-k*(t+b)/2,k,art)
}
const round=v=>Number(v.toFixed(2))
// Render a separate coverage mask per ink. Later parts occlude earlier ones.
async function coverage(sharp,g,colors,scale) {
  const areas={},shares={}
  const palette=colors.map(c=>c.toUpperCase())
  let sum=0
  for(const ink of new Set(palette)) {
    const mask=palette.map(c=>c===ink?'#FFFFFF':'#000000')
    const scene=rect(600,600,'#000000')+cardMark(g,mask,600,scale)
    const red=await sharp(Buffer.from(svg(600,600,scene))).extractChannel(0).raw().toBuffer()
    const fraction=red.reduce((a,v)=>a+v,0)/(255*red.length)
    areas[ink]=round(100*fraction)
    shares[ink]=fraction
    sum+=fraction
  }
  if(sum>0)for(const ink in shares)shares[ink]=round(100*shares[ink]/sum)
  return {squareAreaPercent:{background:round(100*(1-sum)),inks:areas},markSharePercent:shares}
}
// Compare color roles across the picked designs without rearranging the candidates.
function swatches(rows) {
  const inks=({colors,squareAreaPercent:area})=>{
    const unique=[...new Set(colors.map(c=>c.toUpperCase()))]
    return area ? unique.sort((a,b)=>area.inks[b]-area.inks[a]) : unique
  }
  const count=Math.max(...rows.map(({record})=>inks(record).length))
  const nameWidth=Math.max(116,...rows.map(({record:r})=>Math.max([...r.brand].length*21,[...r.name].length*17)))
  const bgX=136+nameWidth,inkX=bgX+146,textX=inkX+count*116, width=textX+142, height=66+rows.length*110
  const chip=(x,c)=>place(x,21,1,
    `<rect width="94" height="39" rx="3" fill="${c}" stroke="#15161A" stroke-opacity=".08"/>`+
    type(0,64,16,500,c.toUpperCase(),'#41433E'))
  const label=(x,s)=>type(x,40,17,600,s,'#494B44')
  const header=label(24,'标志与配色')+label(bgX,'底色')+label(inkX,'图形用色')+label(textX,'文字')
  return svg(width,height,rect(width,height,'#FAF9F5')+header+
    rows.map(({record:r,g,art},i)=>place(0,62+i*110,1,
      rect(width,108,'#FFFFFF')+
      place(22,10,1,rect(88,88,r.background)+centered(g,art,44,44,58))+
      type(128,48,20,600,r.brand,'#20221D',nameWidth)+type(128,79,16,400,r.name,'#62635A',nameWidth)+
      chip(bgX,r.background)+inks(r).map((c,n)=>chip(inkX+n*116,c)).join('')+chip(textX,r.text)
    )).join(''))
}
async function study(file,dir,png=false) {
  const {items,markScale}=readSpec(file)
  assert(Array.isArray(items) && items.length,'Supply items')
  const report=[],assets=[],masks=[],picks=[]
  const columns=Math.max(...items.map(it=>it.options?.length??1))
  assert(columns<=6,'Compare up to six palettes per sheet')
  const cells=items.map((item,i)=>{
    const spec=readSpec(path.resolve(path.dirname(file),item.design)),g=build(spec)
    const options=item.options??[item]
    assert(Array.isArray(options) && options.length,'Supply color options')
    if(item.pick!=null) selected(item)
    return options.map((opt,j)=>{
      const {bg,text,palette,ratios,textRatio}=resolveColors(g,opt)
      const chosen=item.pick===j+1 || !item.options
      const name=opt.label || '方案 '+(j+1)
      const art=artwork(g,palette)
      const sample=side=>place(0,0,1,rect(side,side,bg)+centered(g,art,side/2,side/2,side*.8))
      const review=[]
      if(textRatio<4.5)review.push('文字与底色反差不足')
      ratios.forEach((v,n)=>{if(v<3)review.push('复看部件 '+(n+1)+' 的小尺寸辨识度')})
      const record={brand:spec.name,option:j+1,name,chosen,background:bg,text,colors:palette,
        textContrast:round(textRatio),partContrast:ratios.map(round),review}
      report.push(record)
      if(png)masks.push(async sharp=>{
        Object.assign(record,await coverage(sharp,g,palette,item.markScale??markScale))
      })
      if(chosen) {
        picks.push({record,g,art})
        const id=String(i+1).padStart(2,'0')
        assets.push([id+'-color',svg(1000,1000,centered(g,art,500,500,860))],
          [id+'-on-color',svg(1000,1000,rect(1000,1000,bg)+centered(g,art,500,500,680))])
      }
      return place(364*j,236*i,1,rect(360,232,bg)+
        type(19,30,17,600,spec.name,text,156)+
        type(341,30,16,500,String.fromCharCode(65+j)+'  '+name,text,156,'end')+
        centered(g,art,157,133,136)+
        place(277,63,1,rect(60,60,gray(bg))+centered(g,artwork(g,palette.map(gray)),30,30,49))+
        place(291,137,1,sample(32))+place(299,185,1,sample(16))+
        (chosen?type(19,211,15,600,'入选',text):''))
    }).join('')
  }).join('')
  const width=364*columns-4,height=236*items.length-4
  const sheet=svg(width,height,rect(width,height,'#FFFFFF')+cells)
  const sharp=png && sharpForPNG()
  fs.mkdirSync(path.dirname(path.resolve(dir)),{recursive:true})
  fs.mkdirSync(dir)
  for(const measure of masks)await measure(sharp)
  if(picks.length)assets.push(['swatches',swatches(picks)])
  const save=(name,data)=>fs.writeFileSync(path.join(dir,name),data,{flag:'wx'})
  save('report.json',JSON.stringify(report,null,2)+'\n')
  for(const [name,data] of [['palettes',sheet],...assets]) {
    save(name+'.svg',data)
    if(sharp) await sharp(Buffer.from(data)).png().toFile(path.join(dir,name+'.png'))
  }
}
if(require.main===module)study(process.argv[2],process.argv[3],process.argv.includes('--png')).catch(e=>{console.error(e.message);process.exitCode=1})
module.exports={study,gray}
