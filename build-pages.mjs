import { cp } from 'node:fs/promises'
import { build } from 'vite'

// Publish only Vite's static output. Never copy workspace files or Worker bindings.
await build({ mode: 'pages', build: { outDir: 'dist-pages' } })
await cp('node_modules/pdfjs-dist/cmaps', 'dist-pages/cmaps', {
  recursive: true,
})
