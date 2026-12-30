// Compare transparent peer symbols without storing their artwork in the skill.
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {randomInt}=require('node:crypto')
const {sharpForPNG,readSpec}=require('./output.cjs')
const {build}=require('./draw.cjs')
const {svg,place}=require('./render.cjs')

async function silhouette(file,sharp) {
  let input
  const design=/\.json$/i.test(file)
  if(design) {
    const g=build(readSpec(file))
    const [l,t,r,b]=g.bounds
    const scale=864/Math.max(r-l,b-t)
    input=Buffer.from(svg(900,900,place(18-l*scale,18-t*scale,scale,g.symbol('#000000'))))
  } else {
    assert(/\.png$/i.test(file),'Use transparent PNG or design JSON')
    input=fs.readFileSync(file)
    assert(input.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')),'Expected a transparent PNG')
  }
  const image=sharp(input,{limitInputPixels:25000000})
  const meta=await image.metadata()
  assert(meta.hasAlpha,'Expected a transparent PNG')
  const {data,info}=await image.extractChannel('alpha').raw().toBuffer({resolveWithObject:true})
  let x0=info.width,y0=info.height,x1=-1,y1=-1,clear=0
  for(let i=0;i<data.length;i++) {
    if(data[i]<16) {clear++;continue}
    const x=i%info.width, y=Math.floor(i/info.width)
    x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
  }
  assert(x1>=0 && clear,'Use a visible symbol on a transparent background')
  const mask=await sharp(data,{raw:{width:info.width,height:info.height,channels:1}})
    .extract({left:x0,top:y0,width:x1-x0+1,height:y1-y0+1})
    .negate().png().toBuffer()
  return mask
}
async function shelf(dir,files) {
  assert(files.length>=2 && files.length<=9,'Supply a candidate and 1–8 peer symbols')
  const sharp=sharpForPNG()
  const entries=files.map((file,i)=>({file,candidate:i===0}))
  for(let i=entries.length-1;i>0;i--) {
    const j=randomInt(i+1)
    ;[entries[i],entries[j]]=[entries[j],entries[i]]
  }
  const layers=[], width=224*files.length
  for(const [i,entry] of entries.entries()) {
    entry.id=String.fromCharCode(65+i)
    const mark=await silhouette(entry.file,sharp)
    for(const [side,top] of [[152,32],[32,220]]) {
      const input=await sharp(mark).resize(side,side,{fit:'contain',background:'#FFFFFF'}).png().toBuffer()
      layers.push({input,left:224*i+(224-side)/2,top})
    }
    layers.push({input:Buffer.from(svg(224,44,'<text x="112" y="28" text-anchor="middle" font-size="18" font-family="sans-serif">'+entry.id+'</text>')),left:224*i,top:270})
  }
  fs.mkdirSync(path.dirname(path.resolve(dir)),{recursive:true})
  fs.mkdirSync(dir)
  await sharp({create:{width,height:324,channels:3,background:'#FFFFFF'}}).composite(layers).png().toFile(path.join(dir,'shelf.png'))
  fs.writeFileSync(path.join(dir,'key.json'),JSON.stringify(entries,null,2))
}
if(require.main===module) shelf(process.argv[2],process.argv.slice(3)).catch(e=>{console.error(e.message);process.exitCode=1})
module.exports={shelf}
