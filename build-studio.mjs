import { build } from 'vite'
import { build as pack } from 'esbuild'
import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  renameSync,
  cpSync,
} from 'node:fs'
if (existsSync('.openai/hosting.json')) {
  const manifest = JSON.parse(readFileSync('.openai/hosting.json', 'utf8'))
  if (manifest.static || !manifest.r2)
    throw Error('Expected the encrypted studio Worker manifest')
  await build({ mode: 'site' })
  const html = readFileSync('dist/index.html', 'utf8')
  mkdirSync('dist/client', { recursive: true })
  renameSync('dist/assets', 'dist/client/assets')
  renameSync('dist/index.html', 'dist/client/index.html')
  cpSync('node_modules/pdfjs-dist/cmaps', 'dist/client/cmaps', {
    recursive: true,
  })
  renameSync('dist/forum', 'dist/client/forum')
  renameSync('dist/decision-log.html', 'dist/client/decision-log.html')
  mkdirSync('dist/.openai', { recursive: true })
  writeFileSync('dist/.openai/hosting.json', JSON.stringify(manifest))
  await pack({
    stdin: {
      contents: "export {default} from './worker/index.js'",
      resolveDir: process.cwd(),
    },
    bundle: true,
    platform: 'browser',
    format: 'esm',
    target: 'es2022',
    outfile: 'dist/server/index.js',
    define: { __HOME_PAGE__: JSON.stringify(html) },
  })
} else await build({ mode: 'offline' })
