import { build } from 'esbuild'
import { readFile, writeFile, copyFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const source = await readFile('../src/vault.js', 'utf8')
await build({
  absWorkingDir: process.cwd(),
  entryPoints: ['native.js'],
  outfile: 'miniprogram/pages/studio/index.js',
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: ['es2019'],
  legalComments: 'inline',
  charset: 'utf8',
  minify: true,
  plugins: [
    {
      name: 'wx-local',
      setup(ctx) {
        ctx.onLoad({ filter: /\/vault\.js$/ }, () => ({
          contents: source.slice(
            source.indexOf('export const emptyStudio'),
            source.indexOf('export async function derive'),
          ),
          loader: 'js',
        }))
      },
    },
  ],
})
const licenses = await Promise.all(
  [
    './node_modules/@noble/ciphers/LICENSE',
    './node_modules/@noble/hashes/LICENSE',
    '../node_modules/fflate/LICENSE',
  ].map((path) => readFile(path, 'utf8')),
)
const target = 'miniprogram/pages/studio/index.js'
const generated = await readFile(target, 'utf8')
await writeFile(
  target,
  '/*! @noble/ciphers, @noble/hashes, fflate\n' +
    licenses.join('\n') +
    '\n*/\n' +
    generated,
)
const packed = await readFile('miniprogram/pages/studio/index.js', 'utf8')
if (
  /\beval\s*\(|new Function\(|wx\.(request|uploadFile|downloadFile|cloud|connectSocket)\b/.test(
    packed,
  )
)
  throw Error('unexpected cloud or dynamic code')
console.log('本机小程序逻辑已构建', Buffer.byteLength(packed))
