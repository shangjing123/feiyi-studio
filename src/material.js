import atlas from './assets/tiles.webp'
import { art, img } from './art'
export function save(name, data, type = 'application/octet-stream') {
  const u = URL.createObjectURL(new Blob([data], { type }))
  const el = document.createElement('a')
  el.href = u
  el.download = name.replace(/[\\/:*?"<>|]/g, '-')
  document.body.append(el)
  el.click()
  el.remove()
  setTimeout(() => URL.revokeObjectURL(u), 30000)
}
export function canvas(width, height = width) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  return c
}
const cache = new Map()
export async function texture(p) {
  const row = p.a.motifs.indexOf(p.motif),
    col = p.a.id
  const key = p.stamp?.src ? p.stamp.id : [col, row, p.a.colors[0]].join()
  if (!cache.has(key)) {
    const make = async () => {
      const c = canvas(512),
        ctx = c.getContext('2d'),
        source = new Image()
      if (p.stamp?.src) {
        source.src = p.stamp.src
        await source.decode()
        ctx.drawImage(source, 0, 0, 512, 512)
      } else if (col >= 0) {
        source.src = atlas
        await source.decode()
        const w = source.width / 5,
          h = source.height / 3
        ctx.drawImage(
          source,
          w * col + 2,
          h * row + 2,
          w - 4,
          h - 4,
          0,
          0,
          512,
          512,
        )
      } else {
        source.src = img(
          art(
            { ...p, i: 0, digital: false, size: [90, 90, 8], d: 75 },
            0,
            true,
          ),
        )
        await source.decode()
        ctx.fillStyle = p.a.colors[0]
        ctx.fillRect(0, 0, 512, 512)
        ctx.drawImage(source, 52, 47, 126, 126, 0, 0, 512, 512)
      }
      return c
    }
    if (cache.size >= 24) cache.delete(cache.keys().next().value)
    cache.set(key, make())
  }
  return cache.get(key)
}
export function motifStyle(p) {
  if (p.stamp?.src)
    return {
      backgroundImage: 'url(' + p.stamp.src + ')',
      backgroundSize: 'cover',
    }
  const row = p.a.motifs.indexOf(p.motif)
  return p.a.id < 0
    ? {
        backgroundImage:
          'url("' +
          img(
            art(
              { ...p, i: 0, digital: false, size: [90, 90, 8], d: 78 },
              0,
              true,
            ),
          ) +
          '")',
        backgroundSize: '175%',
        backgroundPosition: 'center',
      }
    : {
        backgroundImage: 'url("' + atlas + '")',
        backgroundPosition: p.a.id * 25 + '% ' + row * 50 + '%',
        backgroundSize: '501% 301%',
      }
}
export async function png(c) {
  return new Promise((res, rej) =>
    c.toBlob(
      (blob) => (blob ? res(blob) : rej(new Error('无法生成图像'))),
      'image/png',
    ),
  )
}
export const clearTextures = () => cache.clear()
