// Compare finished marks with a deliberately ordinary, non-deliverable control.
// The reviewer chooses from unbranded artwork. No shape metric decides quality.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { createHash, randomInt } = require('node:crypto')
const { cards } = require('./jury.cjs')
const { crossings } = require('./curves.cjs')
const { build, color } = require('./draw.cjs')
const { readSpec, sharpForPNG, withPalette } = require('./output.cjs')
const { render, fitArt, svg, place, rect } = require('./render.cjs')

const digest = s => createHash('sha256').update(JSON.stringify(s)).digest('hex')
const get = (dir,k) => readSpec(path.join(dir,k+'.json'))
const save = (dir,k,v) => fs.writeFileSync(path.join(dir,k+'.json'),JSON.stringify(v,null,2),{flag:'wx'})
const voteForm=()=>({choice:'',memory:'',comparison:'',risk:'',riskStatus:''})
const filled=v=>typeof v==='string' && v.trim().length>0
const label=(id,x,y)=>'<text x="'+x+'" y="'+y+'" font-family="sans-serif" font-size="16" fill="#555555">'+id+'</text>'
async function sheet(dir,name,image) {
  fs.writeFileSync(path.join(dir,name+'.svg'),image,{flag:'wx'})
  let sharp
  try { sharp=sharpForPNG() } catch { return }
  await sharp(Buffer.from(image)).png().toFile(path.join(dir,name+'.png'))
}
// No stage breakdown or proof marks until a free reading has been recorded.
function glance(specs,ids) {
  const cols=Math.min(3,specs.length), w=cols*224,h=208*Math.ceil(specs.length/cols)
  let art=rect(w,h,'#ffffff')
  specs.forEach((s,i)=>{
    const g=build(s),[x,y,r,b]=g.bounds,k=128/Math.max(r-x,b-y)
    art+=place(i%cols*224,Math.floor(i/cols)*208,1,label(ids[i],106,190)+
      place(112-(x+r)*k/2,94-(y+b)*k/2,k,g.symbol('#111111')))
  })
  return svg(w,h,art)
}
// A/B the zero-offset baseline against the actual avatar, holding its scale fixed.
function context(specs,ids) {
  const h=specs.length*176
  let art=rect(700,h,'#efefef')
  specs.forEach((spec,i)=>{
    const s=withPalette(spec)
    const g=build(s)
    const tile=(x,n,bg,body,geo=g)=>place(x,(176-n)/2,1,rect(n,n,color(bg))+
      fitArt(geo,n/2,n/2,n*g.avatarWidth/1000,body))
    const ink=g.symbol('#111111'), negative=g.symbol('#ffffff')
    const reverse=g.symbol(s.paper,s.accent)
    art+=place(0,i*176,1,label(ids[i],10,94)+
      tile(36,144,'#ffffff',ink,{...g,offset:[0,0]})+tile(188,144,'#ffffff',ink)+
      tile(340,144,'#111111',negative)+tile(492,144,s.ink,reverse)+
      tile(644,32,s.ink,reverse)+tile(680,16,s.ink,reverse))
  })
  return svg(700,h,art)
}
function sources(dir,key) {
  const specs=key.map(k=>readSpec(path.resolve(dir,k.file)))
  assert(key.every((k,i)=>digest(specs[i])===k.hash),'Artwork changed. Repeat comparison.')
  return specs
}
async function open(dir, files, staged=false) {
  assert(files.length >= 2 && files.length <= 9,'Provide the control and 1–8 finished drawings')
  const rows = files.map((file,i) => {
    const s = readSpec(file)
    if(staged) {const {ink,paper,accent=paper}=withPalette(s);[ink,paper,accent].forEach(color)}
    assert(!crossings(s).length || s.crossingIntent?.trim(), 'Resolve unintended crossings')
    const g = build(s)
    assert(g.margin >= -1e-6 && g.bounds.every((x,j)=>j<2 ? x>=-1e-6 : x<=s.size+1e-6),'Check bounds and avatar')
    return {s,file:path.relative(dir,file),control:i===0,hash:digest(s)}
  })
  assert(rows.every(({s})=>s.name?.trim() && s.name===rows[0].s.name),'Use the same brief')
  for(let i=rows.length-1;i>0;i--){
    const j=randomInt(i+1)
    ;[rows[i],rows[j]]=[rows[j],rows[i]]
  }
  const {image,ballot} = cards(rows.map(r=>r.s))
  const ids = Object.keys(ballot.labels)
  const key = rows.map(({s,...row},i)=>({...row,id:ids[i],...(staged?{mode:'observe'}:{})}))
  fs.mkdirSync(path.dirname(path.resolve(dir)),{recursive:true})
  fs.mkdirSync(dir)
  save(dir,'key',key)
  if(staged){
    const specs=rows.map(r=>r.s)
    save(dir,'first',Object.fromEntries(ids.map(id=>[id,{seen:'',grouping:'',fit:''}])))
    await sheet(dir,'glance',glance(specs,ids))
    return
  }
  save(dir,'ballot',voteForm())
  await sheet(dir,'panel',image)
}
async function reveal(dir) {
  const key=get(dir,'key'), first=get(dir,'first')
  assert(key.every(k=>k.mode==='observe'),'Use observe before reveal')
  const specs=sources(dir,key),ids=key.map(k=>k.id)
  assert.deepEqual(Object.keys(first).sort(),ids.slice().sort(),'Review every candidate')
  for(const id of ids) {
    const row=first[id]
    assert(filled(row.seen) && filled(row.grouping),id+' needs seen and grouping')
    assert(['clear','compatible','conflict','unsure'].includes(row.fit),id+' needs fit')
  }
  const application=context(specs,ids)
  const seal=digest({key,first})
  if(fs.existsSync(path.join(dir,'sealed.json')))assert.equal(get(dir,'sealed'),seal,'First reading changed')
  else save(dir,'sealed',seal)
  if(!fs.existsSync(path.join(dir,'panel.svg')))await sheet(dir,'panel',cards(specs).image)
  if(!fs.existsSync(path.join(dir,'context.svg')))await sheet(dir,'context',application)
  if(!fs.existsSync(path.join(dir,'ballot.json')))
    save(dir,'ballot',{...voteForm(),rival:'',advantage:'',optical:''})
}
function inspect(dir) {
  const key=get(dir,'key')
  const staged=key.some(k=>k.mode==='observe')
  let first
  if(staged) {
    first=get(dir,'first')
    assert(fs.existsSync(path.join(dir,'sealed.json')),'Record the first reading and reveal before closing')
    assert.equal(get(dir,'sealed'),digest({key,first}),'First reading changed')
  }
  const vote=get(dir,'ballot')
  const matches=key.filter(k=>k.id===vote.choice)
  assert(vote.choice==='redraw' || matches.length===1,'Choose one panel letter or redraw')
  for(const k of ['memory','comparison','risk'])
    assert(typeof vote[k]==='string' && vote[k].trim(),'Describe '+k)
  assert(['open','unsure','minor','resolved'].includes(vote.riskStatus),'Assess riskStatus')
  const specs=sources(dir,key)
  const chosen=matches[0]
  if(staged && chosen) {
    assert(key.some(k=>k.id===vote.rival && k!==chosen),'Compare against a different rival')
    assert(['win','tie','loss','unsure'].includes(vote.advantage),'Assess advantage')
    assert(filled(vote.optical),'Describe optical tradeoff')
  }
  const reason=!chosen ? 'no-winner' : chosen.control ? 'control' :
    staged && ['conflict','unsure'].includes(first[chosen.id].fit) ? 'first-reading' :
    staged && vote.advantage!=='win' ? 'comparison' :
    ['open','unsure'].includes(vote.riskStatus) ? 'risk' : null
  const result={status:reason?'redraw':'selected',reason,
    winner:reason?null:chosen.id,source:reason?null:chosen.file,review:digest({key,vote,first})}
  return {result,spec:reason?null:specs[key.indexOf(chosen)]}
}
function close(dir) {
  const {result}=inspect(dir)
  save(dir,'decision',result)
  return result
}
async function publish(dir,...args) {
  const {result,spec}=inspect(dir)
  assert.deepEqual(result,get(dir,'decision'),'Review changed. Repeat comparison.')
  assert(spec,'No approved artwork. Redraw.')
  return render(spec,...args)
}
async function main() {
  const [action,dir,...args]=process.argv.slice(2)
  assert(dir && ['observe','reveal','open','close','export'].includes(action),'proof.cjs observe DIR control.json mark.json [...] | reveal DIR | close DIR | export DIR svgDir [pngDir prefix]')
  if(action==='open' || action==='observe')return open(dir,args,action==='observe')
  if(action==='reveal')return reveal(dir)
  if(action==='export')return publish(dir,...args)
  console.log(close(dir))
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1})
module.exports={open,reveal,close,publish,glance,context}
