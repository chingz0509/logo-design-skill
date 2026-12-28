// Hide filenames, brand stories, guides and palettes until the decision is recorded.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { randomInt, createHash } = require('node:crypto')
const { stages } = require('./silhouette.cjs')
const { crossings } = require('./curves.cjs')
const { svg, place, rect } = require('./render.cjs')
const { readSpec, sharpForPNG } = require('./output.cjs')
const digest = data => createHash('sha256').update(JSON.stringify(data)).digest('hex')
const codes = ['identity','mass','rhythm','detail','brief','craft','mood','expression']
// Exact repeat check after removing stage 2 and normalizing translation, rotation and scale.
// Use all anchors in drawing order, including circles. Human-declared lineage covers redraws.
function skeletonKey(spec) {
  const rows=[]
  for(const part of spec.parts) part.contours.forEach((row,i)=>{
    if((part.stages?.[i] ?? (i?1:0))<2)rows.push(row)
  })
  const anchors=rows.flatMap(r=>r.circle?[r.circle]:r)
  const [x,y]=anchors[0]
  const [a,b]=anchors.find(([u,v])=>Math.hypot(u-x,v-y)>1e-7) ?? [x,y]
  const d=Math.hypot(a-x,b-y)
  const scale=d || anchors[0][2], c=d?(a-x)/d:1, s=d?(b-y)/d:0
  const round=v=>Math.round(1e6*v/scale)
  const normalize=([u,v,h=0])=>[round((u-x)*c+(v-y)*s),round((v-y)*c-(u-x)*s),round(h)]
  return digest(rows.map(r=>r.circle?{circle:normalize(r.circle)}:r.map(normalize)))
}
function checkFamilies(specs) {
  const families=new Set(), outlines=new Set()
  for(const spec of specs){
    assert(typeof spec.family==='string' && spec.family.trim(),'Finalists need a family from their original sketch')
    const family=spec.family.trim().toLowerCase()
    assert(!families.has(family),'Only one finalist per family. Use open for refinements.')
    families.add(family)
    stages(spec)
    const hits=crossings(spec)
    if(hits.length) {
      assert(typeof spec.crossingIntent==='string' && spec.crossingIntent.trim(),
        'Review '+hits.length+' crossing(s) with curves.cjs before final comparison')
    }
    const key=skeletonKey(spec)
    assert(!outlines.has(key),'Same structure after hiding details. Compare genuinely different constructions.')
    outlines.add(key)
  }
}
// A second view omits decoration entirely, so a large separate accent cannot shrink the body.
function structurePanel(specs) {
  const width=828, height=specs.length*272
  let art=rect(width,height,'#ffffff')
  for(const [i,s] of specs.entries()){
    const [base,cut]=stages(s)
    const [x,y,r,b]=cut.bounds
    const k=210/Math.max(r-x,b-y)
    const at=(cx,content)=>place(cx-k*(r+x)/2,136-k*(b+y)/2,k,content)
    const ink='#183934'
    const trace='<g fill="none" stroke="'+ink+'" stroke-width="'+2/k+'">'+
      base.paths.map(({d})=>'<path d="'+d+'"/>').join('')+'</g>'
    art+=place(0,i*272,1,'<text x="18" y="143" font-size="18" fill="#656565">'+
      String.fromCharCode(65+i)+'</text>'+at(168,base.symbol(ink))+at(427,trace)+at(686,cut.symbol(ink)))
  }
  return svg(width,height,art)
}
function cards(specs) {
  assert(specs.length>=2 && specs.length<=9,'Compare 2 to 9 drafts')
  const height=specs.length*216
  const labels={}, figures=new Set()
  let sheet=rect(1180,height,'#FFFFFF')
  for(const [i,s] of specs.entries()) {
    const [base,cut,full]=stages(s)
    const key=digest(full.paths.map(p=>p.d))
    assert(!figures.has(key),'Identical monochrome paths are not alternatives')
    figures.add(key)
    const id=String.fromCharCode(65+i)
    labels[id]={read:'',form:'',rhythm:'',risk:'',veto:[],decision:''}
    const [x,y,r,b]=full.bounds
    function mark(geo,cx,len,flip=false,color='#191919') {
      const k=len/Math.max(r-x,b-y)
      const sx=flip?-k:k
      return '<g transform="translate('+(cx-sx*(r+x)/2)+' '+(108-k*(b+y)/2)+') scale('+
        sx+' '+k+')">'+geo.symbol(color)+'</g>'
    }
    const label='<text x="20" y="114" fill="#646464" font-size="18" font-family="sans-serif">'+id+'</text>'
    sheet+=place(0,216*i,1,label+mark(full,91,40)+mark(base,235,166)+mark(cut,440,166)+
      mark(full,645,166)+mark(full,850,166,true)+place(970,5,1,rect(206,206,'#191919'))+
      mark(full,1073,166,false,'#ffffff'))
  }
  return {image:svg(1180,height,sheet),ballot:{labels,comparison:''}}
}
function decide(ids,ballot) {
  const filled=v=>typeof v==='string'&&v.trim().length
  assert.deepEqual(Object.keys(ballot.labels).sort(),ids.slice().sort(),'Review every candidate')
  const picked=[]
  for(const id of ids) {
    const row=ballot.labels[id]
    for(const field of ['read','form','rhythm','risk'])
      assert(filled(row[field]),id+' needs '+field)
    assert(Array.isArray(row.veto)&&row.veto.every(k=>codes.includes(k)),id+' invalid veto')
    assert(['pick','drop','revise'].includes(row.decision),id+' invalid decision')
    if(row.decision==='pick'){
      assert(!row.veto.length,id+' unresolved veto')
      picked.push(id)
    }
  }
  assert(filled(ballot.comparison),'Explain the tradeoff or how to redraw')
  assert(picked.length<=1,'Choose at most one')
  return picked[0]||null
}
// In screened rounds keep the complete artwork back until initial reactions
// have been recorded. The reviewer, never a numeric proxy, evaluates meaning.
const directions=['identity','mass','mood']
const detailTests=['expression','detail','brief']
const blank=fields=>Object.fromEntries(fields.map(k=>[k,'']))
const evidence=(items,ids,fields)=>{
  assert.deepEqual(Object.keys(items).sort(),ids.slice().sort(),'Review every candidate')
  for(const id of ids)for(const f of fields)
    assert(typeof items[id][f]==='string' && items[id][f].trim(),id+' needs '+f)
}
function failures(row,tests) {
  return tests.filter(k=>{
    assert(['yes','no','unsure'].includes(row[k]),'Rate '+k+' yes, no or unsure')
    return row[k]!=='yes'
  })
}
function loadInputs(dir,key){
  return key.map(item=>{
    const spec=readSpec(path.resolve(dir,item.file))
    assert.equal(item.hash,digest(spec),'Source changed. Start a new review.')
    return spec
  })
}
async function reveal(dir){
  const read=k=>readSpec(path.join(dir,k+'.json'))
  const key=read('key'), first=read('first')
  assert(key.every(k=>k.mode==='screen'),'Use reveal after screen')
  const ids=key.map(k=>k.id)
  evidence(first,ids,['seen','alternative','reason',...directions])
  const specs=loadInputs(dir,key)
  const {image,ballot}=cards(specs)
  for(const id of ids){
    const veto=failures(first[id],directions)
    Object.assign(ballot.labels[id],{veto,...blank(['emotion','without','contrast',...detailTests])})
  }
  const write=(name,data)=>fs.writeFileSync(path.join(dir,name),data,{flag:'wx'})
  const frozen={first,sources:key.map(k=>k.hash)}
  const checkpoint=path.join(dir,'sealed.json')
  if(fs.existsSync(checkpoint))assert.deepEqual(read('sealed'),frozen,'Initial review changed')
  else write('sealed.json',JSON.stringify(frozen,null,2))
  if(!fs.existsSync(path.join(dir,'ballot.json')))write('ballot.json',JSON.stringify(ballot,null,2))
  if(!fs.existsSync(path.join(dir,'panel.svg')))write('panel.svg',image)
  let sharp
  try{sharp=sharpForPNG()}catch{return}
  await sharp(Buffer.from(image)).png().toFile(path.join(dir,'panel.png'))
}
async function openRound(dir,files,mode='open') {
  assert(['open','final','screen'].includes(mode),'Unknown review mode')
  const entries=files.map(f=>({file:path.relative(dir,f),s:readSpec(f)}))
  if(mode!=='open')checkFamilies(entries.map(e=>e.s))
  for(let i=entries.length-1;i>0;i--){
    const j=randomInt(i+1)
    ;[entries[i],entries[j]]=[entries[j],entries[i]]
  }
  const {image,ballot}=cards(entries.map(e=>e.s))
  const key=Object.keys(ballot.labels).map((id,i)=>({id,file:entries[i].file,hash:digest(entries[i].s),mode,...(mode==='final'?{family:entries[i].s.family}:{})}))
  fs.mkdirSync(path.dirname(path.resolve(dir)),{recursive:true})
  fs.mkdirSync(dir)
  const write=(name,data)=>fs.writeFileSync(path.join(dir,name),data,{flag:'wx'})
  const structure=mode!=='open'?structurePanel(entries.map(e=>e.s)):null
  if(structure)write('structure.svg',structure)
  write('key.json',JSON.stringify(key,null,2))
  if(mode==='screen'){
    const first=Object.fromEntries(key.map(({id})=>[id,blank(['seen','alternative','reason',...directions])]))
    write('first.json',JSON.stringify(first,null,2))
  }else{
    write('panel.svg',image)
    write('ballot.json',JSON.stringify(ballot,null,2))
  }
  let sharp
  try { sharp=sharpForPNG() } catch { return }
  if(structure)await sharp(Buffer.from(structure)).png().toFile(path.join(dir,'structure.png'))
  if(mode!=='screen')await sharp(Buffer.from(image)).png().toFile(path.join(dir,'panel.png'))
}
function closeRound(dir) {
  const read=k=>readSpec(path.join(dir,k+'.json'))
  const key=read('key'),ids=key.map(k=>k.id)
  loadInputs(dir,key)
  const screened=key[0].mode==='screen'
  let first
  if(screened){
    assert(fs.existsSync(path.join(dir,'sealed.json')),'Run reveal before closing')
    first=read('first')
    assert.deepEqual(read('sealed'),{first,sources:key.map(k=>k.hash)},'Initial review changed')
  }
  const ballot=read('ballot')
  if(screened){
    evidence(ballot.labels,ids,['emotion','without','contrast',...detailTests])
    for(const k of ids){
      const row=ballot.labels[k]
      assert(Array.isArray(row.veto),'Provide a veto list')
      row.veto=[...new Set([...row.veto,...failures(first[k],directions),...failures(row,detailTests)])]
      if(row.decision==='pick' && row.veto.length)row.decision='revise'
    }
  }
  const id=decide(ids,ballot)
  const result={mode:key[0].mode||'open',status:id?'selected':'redraw',winner:id,source:key.find(k=>k.id===id)?.file??null,
    reviews:key.map(k=>({ ...k,first:first?.[k.id],...ballot.labels[k.id] })),comparison:ballot.comparison}
  fs.writeFileSync(path.join(dir,'decision.json'),JSON.stringify(result,null,2),{flag:'wx'})
  return result
}
async function main(){
  const [action,dir,...files]=process.argv.slice(2)
  if(action==='reveal' && dir)return reveal(dir)
  assert(dir && ['open','final','screen','close'].includes(action),'jury.cjs open|final|screen NEW_DIR a.json b.json ... | reveal|close DIR')
  if(action!=='close')return openRound(dir,files,action)
  const {status,winner,source}=closeRound(dir)
  console.log(status,winner||'',source||'')
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1})
module.exports={reveal,cards,decide,openRound,closeRound,checkFamilies,structurePanel}
