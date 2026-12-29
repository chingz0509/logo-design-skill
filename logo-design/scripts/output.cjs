const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')

function sharpForPNG() {
  try {
    return require('sharp')
  } catch {
    try {
      return require(
        path.join(
          os.homedir(),
          '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp',
        ),
      )
    } catch {
      throw Error(
        'PNG export requires sharp. Run npm install --no-save sharp in the skill directory or use SVG output.',
      )
    }
  }
}

function readSpec(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    throw Error(file + ' — ' + error.message)
  }
}

function withPalette(spec) {
  return { ink: '#494635', paper: '#F3F0E7', ...spec }
}

module.exports = { sharpForPNG, readSpec, withPalette }
