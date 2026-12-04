import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { checkSource, projectRoot } from './validation.mjs'

try {
  const result = checkSource()
  for (const name of result.js) {
    const checked = spawnSync(process.execPath, ['--check', join(projectRoot, name)], { encoding: 'utf8', windowsHide: true })
    if (checked.error) throw checked.error
    if (checked.status !== 0) throw Error('Syntax error in ' + name + '\n' + checked.stderr)
  }
  await import('./package-regression.mjs')
  await import('./settings-regression.mjs')
  await import('./persona-regression.mjs')
  await import('./pet-bookmark-regression.mjs')
  await import('./feature-regression.mjs')
  await import('./watermark-regression.mjs')
  await import('./model-library-regression.mjs')
  await import('./storage-regression.mjs')
  await import('./zip-model-regression.mjs')
  await import('./gateway-action-regression.mjs')
  await import('./adaptive-regression.mjs')
  await import('./fullscreen-keyboard-regression.mjs')
  await import('./renderer-regression.mjs')
  await import('./model-viewport-regression.mjs')
  await import('./projection-regression.mjs')
  await import('./performance-regression.mjs')
  console.log('Static validation passed: ' + result.js.length + ' JS/MJS files; local literal references, JSON and ' + result.secretChecked + ' text files checked.')
  console.log('Regression fixtures were isolated; no desktop process, screenshots, real input, visual acceptance or historical functional test suites were run.')
} catch (error) {
  console.error('Static validation failed: ' + error.message)
  process.exitCode = 1
}
