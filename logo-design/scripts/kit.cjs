// Extra assets for a chosen mark. Keep the reviewed drawings untouched.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { build, color } = require('./draw.cjs')
const { svg, rect, esc, fitArt } = require('./render.cjs')
const { readSpec, withPalette, sharpForPNG } = require('./output.cjs')

function identity(input, small) {
  const spec = withPalette(input)
  const { name, ink, paper } = spec
  assert(typeof name==='string' && name.trim(),'Supply the brand name')
  assert(!small || small.name===name,'Small mark must match the brand')
  color(ink)
  color(paper)
  assert(ink.toLowerCase()!==paper.toLowerCase(),'Choose contrasting colors')
  const g=build(spec), icon=small?build(small):g
  assert(g.margin>=0 && icon.margin>=0,'Check round avatar fit')
  const square = geo => svg(1000,1000,rect(1000,1000,ink)+
    fitArt(geo,500,500,geo.avatarWidth,geo.symbol(paper)))
  const units=[...name].reduce((n,c)=>n+(/[ -~]/.test(c)?(/[MW@]/.test(c)?1:.7):1.05),0)
  const label=(x,y,size)=>`<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" font-weight="600" font-family="Helvetica Neue, PingFang SC, Noto Sans CJK SC, sans-serif" fill="${ink}">${esc(name)}</text>`
  const width=Math.ceil(104*units+80)
  const stacked=Math.max(640,Math.ceil(82*units)+100)
  return {
    horizontal:svg(320+width,320,fitArt(g,160,160,270,g.symbol(ink))+label(300+width/2,197,104)),
    stacked:svg(stacked,600,fitArt(g,stacked/2,232,420,g.symbol(ink))+label(stacked/2,536,82)),
    white:svg(1000,1000,fitArt({...g,offset:[0,0]},500,500,900,g.symbol('#FFFFFF'))),
    favicon:square(icon),
    app:square(g)
  }
}
async function kit(input,dir,small,png=false) {
  const files=identity(input,small)
  const sharp=png && sharpForPNG()
  fs.mkdirSync(path.dirname(path.resolve(dir)),{recursive:true})
  fs.mkdirSync(dir)
  const save=(name,data)=>fs.writeFileSync(path.join(dir,name),data,{flag:'wx'})
  for(const [key,data] of Object.entries(files)) save(key+'.svg',data)
  const {name,ink,paper}=withPalette(input)
  if(png) {
    const icons=[]
    for(const [key,sizes] of [['favicon',[16,32,48]],['app',[180,192,512,1024]]]) {
      for(const n of sizes) {
        const src=key+'-'+n+'.png'
        await sharp(Buffer.from(files[key]),{density:180}).resize(n).png().toFile(path.join(dir,src))
        if(n===192 || n===512) icons.push({src,sizes:n+'x'+n,type:'image/png'})
      }
    }
    save('site.webmanifest',JSON.stringify({name,icons,background_color:ink,theme_color:ink},null,2))
  }
  save('usage.txt',[
    name+' · 标志使用说明','',
    '主色 '+ink+'，底色 '+paper+'。透明底白稿 white.svg 用于深色背景。',
    '横向空间用 horizontal.svg，居中版面用 stacked.svg。名称是可编辑文字，交付前请核对字体、字距和缺字，印刷版需另行转曲。',
    '组合稿先保留图形四周至少相当于图形宽度 1/8 的空白，放入实际版面复核。请勿拉伸、描边或添加投影。',
    '应用图标用 app.svg，浏览器标签用 favicon.svg。'+(small?'网站图标使用单独提供的小尺寸稿。':'网站图标沿用主稿。'),
    png?'网站可配合 site.webmanifest 使用，保留同目录下的 192 和 512 像素图标。':'本套件仅含 SVG。',
    '最小可用尺寸以实际场景复核为准。'
  ].join('\n')+'\n')
}
if(require.main===module) {
  const [file,dir,alt]=process.argv.slice(2).filter(x=>x!=='--png')
  kit(readSpec(file),dir,alt&&readSpec(alt),process.argv.includes('--png')).catch(e=>{console.error(e.message);process.exitCode=1})
}
module.exports={identity,kit}
