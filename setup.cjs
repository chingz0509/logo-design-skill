#!/usr/bin/env node
// No network, shell commands, auto-update, telemetry, or implicit installation.
'use strict'
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const source = path.join(__dirname, 'logo-design')
const home = os.homedir()
const target = path.join(home, '.agents', 'skills', 'logo-design')
let entries
const at = (root, file) => path.join(root, ...file.split('/'))
const present = p => !!fs.lstatSync(p, { throwIfNoEntry: false })
const fail = message => { throw new Error(message) }
function validate(root) {
  if (!present(root)) fail('找不到 logo-design 文件夹。请完整解压试用包，或先安装。')
  if (fs.lstatSync(root).isSymbolicLink()) fail('发现同名符号链接，已停止。请自行确认它指向的版本。')
  for (const [file, sum] of entries) {
    if (!/^(?:[a-z][a-z0-9-]*\/)?[a-zA-Z0-9_-]+\.(?:md|cjs|yaml)$/.test(file)) fail('清单文件名异常。')
    const p = at(root, file)
    if (fs.lstatSync(path.dirname(p)).isSymbolicLink() || !fs.lstatSync(p).isFile()) fail('不是常规文件 ' + file)
    const actual = createHash('sha256').update(fs.readFileSync(p)).digest('hex')
    if (actual !== sum) fail('文件与本版不一致，请重新解压或检查自定义修改。' + file)
  }
}
async function check(root) {
  validate(root)
  const script = name => require(path.join(root, 'scripts', name + '.cjs'))
  const { assets } = script('render')
  // An in-memory compatibility test, never used as a drawing template.
  const sample = { name:'自检', size:40, caption:'圆与方。', parts:[{
    contours:[{circle:[11,20,7]},[[22,14],[32,14],[32,24],[22,24]]], stages:[0,0]
  }] }
  const views = assets(sample)
  assert.match(views.board, /data-geometry="rectangles"/)
  assert.match(views.construction, /<circle /)
  assert.match(views.board, /#F3F0E7/)
  assert.match(views.board, /#494635/)
  assert.match(views.construction, /圆与方。/)
  assert.doesNotMatch(script('plate').prints(sample).print, /<text|data-geometry=/)
  assert.doesNotMatch(views.logo, /data-geometry|<mask/)
  console.log('通过  ' + entries.length + ' 个技能文件、SVG 展板、构造图和独立标志')
  let sharp
  try {
    sharp = script('output').sharpForPNG()
    const { info } = await sharp(Buffer.from(views.avatar)).resize(32).png().toBuffer({resolveWithObject:true})
    assert.equal(info.width, 32)
    assert.equal(info.height, 32)
    console.log('通过  PNG 导出可用，sharp ' + sharp.versions.sharp)
  } catch {
    console.log('仅 SVG  当前环境无法完成 PNG 自检。仍可试用，详见 START.html。')
  }
}
function install() {
  const legacy = path.join(process.env.CODEX_HOME || path.join(home,'.codex'),'skills','logo-design')
  if (present(target) || present(legacy)) fail('已有同名技能，未覆盖。请按 START.html 的更新说明处理。')
  const parent = path.dirname(target)
  fs.mkdirSync(parent, { recursive:true })
  // mkdir is exclusive. Only remove files that this invocation created on failure.
  fs.mkdirSync(target)
  const written = []
  const dirs = new Set()
  try {
    for (const [file] of entries) {
      const dest = at(target, file), dir = path.dirname(dest)
      if (dir !== target && !dirs.has(dir)) { fs.mkdirSync(dir); dirs.add(dir) }
      fs.copyFileSync(at(source, file), dest, fs.constants.COPYFILE_EXCL)
      written.push(dest)
    }
    validate(target)
  } catch (err) {
    for (const p of written) { try { fs.unlinkSync(p) } catch {} }
    for (const p of [...dirs,target]) { try { fs.rmdirSync(p) } catch {} }
    throw err
  }
}
async function main() {
  const args = process.argv.slice(2)
  if (!args.length || args[0] === '--help') {
    console.log('node setup.cjs check     检查解压包，不写入个人目录\nnode setup.cjs install   安装到个人技能目录，已有版本会停止\nnode setup.cjs verify    检查已安装版本')
    return
  }
  if (args.length!==1 || !['check','install','verify'].includes(args[0])) fail('不支持的命令。请运行 node setup.cjs --help')
  if (Number(process.versions.node.split('.')[0]) < 18) fail('需要 Node.js 18 或更新版本。建议使用当前 LTS。')
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'manifest.json'), 'utf8'))
  entries = Object.entries(manifest.skill || {})
  for (const key of ['SKILL.md', 'agents/openai.yaml', 'scripts/render.cjs', 'scripts/output.cjs']) {
    if (!manifest.skill?.[key]) fail('清单不完整，请重新解压。')
  }
  console.log('Logo Design  ' + manifest.version + '  ·  Node.js ' + process.versions.node)
  if (args[0] === 'install') {
    await check(source)
    install()
    console.log('已安装到个人目录 ~/.agents/skills/logo-design')
  }
  await check(args[0] === 'check' ? source : target)
  if (args[0] !== 'check') console.log('在 Codex 中输入 $logo-design 进行试用。未显示时请重启 Codex。')
}
if (require.main === module) main().catch(err=>{
  const msg = err.code === 'ENOENT' ? '文件不完整，请检查解压位置和版本。' :
    ['EACCES','EPERM'].includes(err.code) ? '当前目录无访问权限，可改用免安装方式。' : err.message
  console.error('未通过  '+msg)
  process.exitCode = 1
})
