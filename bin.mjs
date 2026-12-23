#!/usr/bin/env node
/**
 * dsh-plugin-react — scaffold a DeepSeek Harness (DSH) web plugin.
 *
 * Generates a Vite + React/TSX project whose build emits the DSH Client
 * ModuleLoader bundle contract:
 *
 *   window.__ModuleLoader__.load({ id, factory(require) { ... } })
 *
 * Zero runtime dependencies. Usage:
 *   dsh-plugin-react [target-dir] [flags]
 * Flags:
 *   --name <pkg>      npm package name of the generated plugin (default @local/<id>)
 *   --id <pluginId>   DSH plugin row id (default: sanitized target dir name)
 *   --title <text>    English display title
 *   --title-zh <text> Chinese display title
 *   --slot <name>     client slot to register into (default conversation.composer.dock)
 *   --force           write into a non-empty target directory
 *   -h, --help        show help
 *   -v, --version     print version
 */
import { cp, mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import readline from 'node:readline/promises'
import { stdin as input, stdout as output } from 'node:process'

const binDir = path.dirname(fileURLToPath(import.meta.url))
const templateDir = path.join(binDir, 'template')
const pkg = JSON.parse(await readFile(path.join(binDir, 'package.json'), 'utf8'))

const help = `dsh-plugin-react v${pkg.version}

Scaffold a DeepSeek Harness (DSH) web plugin: Vite + React (TSX) sources,
built to the ModuleLoader client bundle contract (lib/client.js).

Usage:
  dsh-plugin-react [target-dir] [flags]

Flags:
  --name <pkg>       npm package name (default: @local/<plugin-id>)
  --id <pluginId>    DSH plugin row id (default: sanitized target dir name)
  --title <text>     English display title
  --title-zh <text>  Chinese display title
  --slot <name>      target client slot (default: conversation.composer.dock)
  --force            allow writing into a non-empty directory
  -h, --help         show this help
  -v, --version      print version

Examples:
  pnpm dlx git+https://github.com/esyion/dsh-plugin-react.git my-widget
  node bin.mjs my-widget --name @me/my-widget --title-zh "我的小组件"
`

const TEXT_TOKENS = {
  __PKG_NAME__: null,
  __PLUGIN_ID__: null,
  __TITLE__: null,
  __TITLE_ZH__: null,
  __SLOT__: null,
}
/** Only these template files carry tokens; everything else is copied verbatim,
 * so binary assets (icons, images) can be added to the template safely. */
const TEXT_FILES = new Set([
  'README.md',
  'cordis.patch.yml',
  'docs/DETAIL.md',
  'index.js',
  'locale/en.json',
  'locale/zh.json',
  'package.json',
  'src/client/main.tsx',
  'src/shared/constants.ts',
  'vite.config.ts',
])

function parseArgs(argv) {
  const opts = { _: [], help: false, version: false, force: false }
  const flagsWithValues = new Set(['--name', '--id', '--title', '--title-zh', '--slot'])
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '-h' || arg === '--help') opts.help = true
    else if (arg === '-v' || arg === '--version') opts.version = true
    else if (arg === '--force') opts.force = true
    else if (flagsWithValues.has(arg)) {
      const value = argv[++i]
      if (value === undefined) die(`missing value after ${arg}`)
      opts[arg.slice(2)] = value
    } else if (arg.startsWith('-') && arg !== '-') {
      die(`unknown flag: ${arg} (see --help)`)
    } else {
      opts._.push(arg)
    }
  }
  return opts
}

function die(message) {
  console.error(`✖ ${message}`)
  process.exit(1)
}

function sanitizeId(name) {
  let id = String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/^([0-9])/, 'p$1')
  if (!id) id = 'my-plugin'
  return id
}

async function ask(question, fallback) {
  const rl = readline.createInterface({ input, output })
  const suffix = fallback ? ` (${fallback})` : ''
  const answer = (await rl.question(`${question}${suffix}: `)).trim()
  rl.close()
  return answer || fallback
}

async function walk(dir, onFile) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) await walk(full, onFile)
    else await onFile(full)
  }
}

async function renderTemplate(from, to, values) {
  await rm(to, { recursive: true, force: true })
  await mkdir(path.dirname(to), { recursive: true })
  await cp(from, to, { recursive: true })
  await walk(to, async (file) => {
    const relative = path.relative(to, file).split(path.sep).join('/')
    if (!TEXT_FILES.has(relative)) return
    const text = await readFile(file, 'utf8')
    await writeFile(file, text.replace(/__(?:PKG_NAME|PLUGIN_ID|TITLE_ZH|TITLE|SLOT)__/g, (m) => values[m]))
  })
  const gitignoreTpl = path.join(to, '_gitignore')
  if (existsSync(gitignoreTpl)) await rename(gitignoreTpl, path.join(to, '.gitignore'))
}

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (opts.help) { console.log(help); return }
  if (opts.version) { console.log(pkg.version); return }

  let targetArg = opts._[0]
  if (!targetArg) {
    targetArg = await ask('Project name (also used as the DSH plugin id)', 'my-dsh-plugin')
  }
  const target = path.resolve(targetArg)

  const pluginId = sanitizeId(opts.id ?? path.basename(target))
  const pkgName = opts.name ?? `@local/${pluginId}`
  const title = opts.title ?? pluginId
  const titleZh = opts.titleZh ?? title
  const slot = opts.slot ?? 'conversation.composer.dock'

  if (!opts.force && existsSync(target)) {
    const existing = await stat(target)
    if (existing.isDirectory() && (await readdir(target)).length > 0) {
      die(`target directory is not empty: ${target} (use --force to overwrite)`)
    }
  }

  await renderTemplate(templateDir, target, {
    __PKG_NAME__: pkgName,
    __PLUGIN_ID__: pluginId,
    __TITLE__: title,
    __TITLE_ZH__: titleZh,
    __SLOT__: slot,
  })

  const lines = [
    '',
    `✔ Scaffolded ${pkgName} at ${target}`,
    '',
    'Next steps:',
    `  cd ${path.basename(target)}`,
    '  pnpm install            # or: npm install',
    '  pnpm verify             # type check + build + bundle contract self-check',
    '',
    'Install into DeepSeek Harness (pick one):',
    '  · Desktop app:        Settings → Plugins → Add plugin → select this directory',
    `  · Web/CLI profile:    dsh plugin --profile web add link:${target}`,
    '  · From a DSH session: ask the agent to install_bundle this directory',
    '',
    'Development loop:',
    '  pnpm dev                # watch build; open DSH pages hot-swap the rebuilt bundle',
    '',
  ]
  if (slot !== 'conversation.composer.dock') {
    lines.push(
      `Note: you chose slot "${slot}". Its registration options differ by slot kind:`,
      'list slots need { id, order?, label? }, keyed slots need { key }. Read the',
      "slot's registration with cordis_inspect (Client → Slots.listSubTree) and",
      'adjust src/client/main.tsx.',
      '',
    )
  }
  console.log(lines.join('\n'))
}

await main()
