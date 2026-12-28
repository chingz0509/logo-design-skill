// Optional free silhouettes on a common 100 x 100 artboard. No image or SVG document imports.
const fs = require('node:fs')
const assert = require('node:assert/strict')
const {svg,place,rect} = require('./render.cjs')
const {sharpForPNG,readSpec} = require('./output.cjs')
function sheet(drawings) {
  assert(Array.isArray(drawings) && drawings.length>0 && drawings.length<=36,'Provide 1–36 sketches')
  const cols=Math.min(4,drawings.length), w=cols*240, h=Math.ceil(drawings.length/cols)*240
  let page=rect(w,h,'#ffffff')
  for(const [i,d] of drawings.entries()) {
    assert(typeof d==='string' && /^\s*[Mm][MmLlQqTtCcSsAaVvHhZz0-9.,+eE\s-]+[Zz]\s*$/.test(d),'Expected closed SVG path data at '+(i+1))
    const mark=`<path d="${d}" fill-rule="evenodd"/>`
    const cell=`<defs><clipPath id="frame${i}"><rect width="240" height="240"/></clipPath></defs>`+
      `<g clip-path="url(#frame${i})">`+place(20,0,2,mark)+place(104,199,.32,mark)+
      `<text x="16" y="221" fill="#555" font-family="sans-serif" font-size="14">${i+1}</text></g>`
    page+=place(240*(i%cols),240*Math.floor(i/cols),1,cell)
  }
  return svg(w,h,page)
}
async function main() {
  const [input,out]=process.argv.slice(2)
  assert(input && out && /\.(png|svg)$/.test(out),'sketch.cjs paths.json sheet.svg|sheet.png')
  const data=sheet(readSpec(input))
  if(out.endsWith('.svg'))fs.writeFileSync(out,data)
  else await sharpForPNG()(Buffer.from(data)).png().toFile(out)
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1})
module.exports={sheet}
