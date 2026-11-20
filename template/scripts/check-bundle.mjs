/**
 * Bundle contract self-check: asserts lib/client.js matches the DSH Client
 * ModuleLoader expectations. Run after the build (part of `npm run verify`).
 */
import { readFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const bundlePath = join(root, 'lib', 'client.js')

if (!existsSync(bundlePath)) {
  console.error('✖ lib/client.js is missing — run `npm run build` first.')
  process.exit(1)
}

const code = readFileSync(bundlePath, 'utf8')
const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const problems = []

if (!code.startsWith('window.__ModuleLoader__.load(')) {
  problems.push('must start with `window.__ModuleLoader__.load(`')
}
// Minifiers may collapse whitespace inside the banner, so match `id:"..."` loosely.
const idLiteral = JSON.stringify(manifest.name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
if (!new RegExp(`id:\\s*${idLiteral}`).test(code)) {
  problems.push(`factory id must equal the package name "${manifest.name}"`)
}
if (/(^|[;{\s])import\s*(?:[\s{"'(]|['"])/.test(code)) {
  problems.push('still contains ESM `import` statements (must compile to require)')
}
if (/\bfrom\s*['"]react/.test(code)) {
  problems.push('looks like react was bundled; react must stay external (require)')
}
if (/__[A-Z_]+__/.test(code)) {
  problems.push('unreplaced template tokens remain')
}

if (problems.length > 0) {
  console.error(`✖ lib/client.js fails the ModuleLoader contract:\n${problems.map((p) => `  - ${p}`).join('\n')}`)
  process.exit(1)
}
console.log('✔ lib/client.js matches the DSH ModuleLoader contract')
