import { defineConfig } from 'vite'
import { existsSync } from 'node:fs'
import tailwind from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// The desktop build is portable. Sites serves fingerprinted media on demand.
export default defineConfig(({ mode }) => {
  const hosted =
    mode === 'pages' ||
    mode === 'site' ||
    (mode !== 'offline' && existsSync('.openai/hosting.json'))
  return {
    define: { __FEIYI_PAGES__: mode === 'pages' },
    plugins: [tailwind(), ...(hosted ? [] : [viteSingleFile()])],
    base: './',
    esbuild: { jsx: 'automatic' },
    build: hosted ? { assetsInlineLimit: 0, chunkSizeWarningLimit: 750 } : {},
  }
})
