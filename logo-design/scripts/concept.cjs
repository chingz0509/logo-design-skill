// The designer writes the ideas and draws the paths. This tool compares what survives
// without the name, colour and decorative contours. It never looks up a brand or image.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { readSpec, sharpForPNG } = require('./output.cjs')
const { svg, place } = require('./render.cjs')
const { stages } = require('./silhouette.cjs')
const { openRound } = require('./jury.cjs')
const { segment } = require('./curves.cjs')
const { build } = require('./draw.cjs')
const { proof } = require('./review.cjs')

const filled = x => typeof x === 'string' && x.trim().length > 0
const save = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 2), {flag:'wx'})
function start(dir, name) {
  assert(filled(name), 'Supply the actual brand name')
  const plan = {
    name:name.trim(), reading:'', avoid:'', mood:'', motion:'', expression:'',
    facts:[], assumptions:[], audience:'', uses:[],
    research:{peers:[], conventions:[], keep:'', avoid:'', limitations:''},
    longlist:[],
    ideas:Array.from({length:3}, () => ({family:'', intent:'', operation:'', ifGeneric:''}))
  }
  fs.mkdirSync(path.dirname(path.resolve(dir)),{recursive:true})
  fs.mkdirSync(dir)
  fs.mkdirSync(path.join(dir,'drafts'))
  save(path.join(dir,'brief.json'),plan)
  return plan
}
function validate(plan, specs) {
  assert(filled(plan.name) && filled(plan.reading) && filled(plan.avoid),'Complete reading and avoid')
  assert([plan.mood,plan.motion,plan.expression].every(filled),'Set mood, motion and expression before review')
  assert(specs.length >= 2 && specs.length <= 9 && plan.ideas.length === specs.length,
    'Draw each idea once, with 2–9 distinct constructions')
  // A short or legacy brief can go directly to drawings. Keep discarded ideas out of the jury.
  if (plan.longlist?.length) {
    const seen=new Set(), selected=new Set()
    for (const row of plan.longlist) {
      assert(filled(row.concept) && filled(row.reason), 'Describe the idea and selection reason')
      const text=row.concept.normalize().replace(/\s+/g,'').toLowerCase()
      assert(!seen.has(text),'Merge repeated concepts')
      seen.add(text)
      if (row.family) {
        assert(!selected.has(row.family),'Shortlist each family only once')
        selected.add(row.family)
      }
    }
    assert.deepEqual(selected,new Set(plan.ideas.map(i=>i.family)),'Match shortlisted concepts to drawn families')
  }
  const used = new Set(), actions = new Set()
  for(const s of specs) {
    assert(s.name === plan.name, 'Name does not match brief')
    const idea = plan.ideas.find(a=>a.family === s.family)
    assert(idea && filled(idea.family) && filled(idea.operation), 'Link each family to a drawing operation')
    if ('intent' in idea || 'ifGeneric' in idea) {
      assert(filled(idea.intent) && filled(idea.ifGeneric), 'Set intent and describe the generic alternative')
    } else {
      // Existing name-based studies remain reproducible.
      assert(filled(idea.cue) && filled(idea.ifRenamed) &&
        plan.name.normalize().includes(idea.cue.trim().normalize()), 'cue must be text from the name')
    }
    const action = idea.operation.replace(/\s+/g,'').toLowerCase()
    assert(!actions.has(action) && !used.has(idea.family),'Give revisions of one idea to jury open')
    actions.add(action)
    used.add(idea.family)
    assert(s.parts.every(p=>Array.isArray(p.stages)), 'Declare the role of every contour')
    const g=stages(s)[2]
    assert(g.margin >= -1e-6 && g.bounds.every((n,i)=>i<2?n>=-1e-6:n<=g.size+1e-6),
      'Check artboard and round avatar fit')
  }
}
// Absolute area of one simple closed contour. Never sum overlapping parts blindly.
function contourArea(row) {
  if (row.circle) return Math.PI * row.circle[2] ** 2
  let area=0
  for (let i=0;i<row.length;i++) {
    const a=row[i], b=row[(i+1)%row.length]
    area+=(a[0]*b[1]-b[0]*a[1])/2
    if (b[2]) {
      const {sweep,curvature}=segment(a,b)
      const theta=sweep*Math.PI/180
      area+=(theta-Math.sin(theta))/(2*curvature**2)
    }
  }
  return Math.abs(area)
}
// Paths in separate filled parts may intentionally overlap. Flag only shared ink,
// which the within-path crossing test cannot see.
async function sharedInk(s,sharp) {
  const n=256, used=new Uint8Array(n*n), hits=[]
  if (s.parts.length<2) return hits
  for (const [i,part] of s.parts.entries()) {
    const layer=build({...s,parts:[part]}).symbol('#000000')
    const data=svg(n,n,place(0,0,n/s.size,layer))
    const pixels=await sharp(Buffer.from(data)).ensureAlpha().extractChannel('alpha').raw().toBuffer()
    let count=0
    for (let j=0;j<pixels.length;j++) if (pixels[j]>127) {
      if (used[j]) count++
      used[j]=1
    }
    if (count) hits.push({part:i, pixelsOnPriorParts:count})
  }
  return hits
}
const side=96
async function mask(s, sharp) {
  const g = stages(s)[1], [l,t,r,b] = g.bounds
  const k=(side-4)/Math.max(r-l,b-t)
  const a=svg(side,side,place((side-k*(l+r))/2,(side-k*(t+b))/2,k,g.symbol('#000000')))
  const pixels=await sharp(Buffer.from(a)).ensureAlpha().extractChannel('alpha').raw().toBuffer()
  assert(pixels.some(x=>x>127),'Empty structural mask')
  return pixels
}
// Compare normalized structural ink under reflections and quarter turns. A warning
// is a reason to look at the pair, never a score for design quality.
function overlap(a,b) {
  let best=0
  for(let mode=0;mode<8;mode++){
    let intersection=0,union=0
    for(let i=0;i<a.length;i++){
      let x=i%side,y=Math.floor(i/side)
      if(mode&1) x=side-1-x
      if(mode&2) y=side-1-y
      const j=(mode&4)?x*side+y:y*side+x
      if(a[i]>=128 && b[j]>=128)intersection++
      if(a[i]>=128 || b[j]>=128)union++
    }
    best=Math.max(best,intersection/union)
  }
  return best
}
async function compare(specs, sharp) {
  const masks=await Promise.all(specs.map(s=>mask(s,sharp)))
  const pairs=[]
  for(let i=0;i<masks.length;i++)for(let j=0;j<i;j++){
    const score=overlap(masks[j],masks[i])
    pairs.push({pair:[j,i],overlap:+score.toFixed(4),reviewTogether:score>=.86})
  }
  return pairs
}
async function check(dir, dest) {
  const folder=path.resolve(dir,'drafts')
  const files=fs.readdirSync(folder).filter(f=>f.endsWith('.json')).sort().map(f=>path.join(folder,f))
  const specs=files.map(readSpec)
  const plan=readSpec(path.join(dir,'brief.json'))
  validate(plan,specs)
  let sharp
  try { sharp=sharpForPNG() } catch { console.warn('SVG only. Compare silhouettes and small sizes manually.') }
  const pairs=sharp ? await compare(specs,sharp) : null
  const pixels=sharp ? await Promise.all(specs.map(async s=>({
    ...(await proof(s,sharp)).report,
    sharedInk:await sharedInk(s,sharp)
  }))) : null
  await openRound(dest,files,'screen')
  const {reading,avoid,mood,motion,expression}=plan
  save(path.join(dest,'criteria.json'),{reading,avoid,mood,motion,expression})
  const key=readSpec(path.join(dest,'key.json'))
  const labels=files.map(file=>key.find(k=>path.resolve(dest,k.file)===file).id)
  save(path.join(dest,'checks.json'),{
    pairs:pairs?.map(p=>({...p,pair:p.pair.map(i=>labels[i]).sort()}))??null,
    pixels:pixels?Object.fromEntries(key.map(({id})=>[id,pixels[labels.indexOf(id)]])):null
  })
}
if(require.main===module){
  const [action,dir,arg]=process.argv.slice(2)
  assert(dir && arg && ['start','check'].includes(action),'concept.cjs start NEW_DIR NAME | check DIR NEW_JURY_DIR')
  if(action==='start') start(dir,arg)
  else check(dir,arg).catch(e=>{console.error(e.message);process.exitCode=1})
}
module.exports={start,validate,check,compare,contourArea,sharedInk}
