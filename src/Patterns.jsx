import React, { useRef, useState } from 'react'
import { ImagePlus, Check, Shuffle } from 'lucide-react'
import { canvas, motifStyle } from './material'
export function Patterns({ guest, login, a, stamp, apply }) {
  const [chosen, set] = useState(stamp || null)
  const [file, put] = useState(stamp?.src ? stamp : null)
  const [msg, error] = useState('')
  const fileInput = useRef()
  async function choose(e) {
    const upload = e.target.files?.[0]
    if (!upload) return
    e.target.value = ''
    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(upload.type) ||
      upload.size > 12 * 1024 * 1024
    ) {
      error('请使用 12 MB 以内的 JPG、PNG 或 WebP 文件。')
      return
    }
    const u = URL.createObjectURL(upload)
    try {
      const image = new Image()
      image.src = u
      await image.decode()
      const c = canvas(512),
        ctx = c.getContext('2d'),
        s = Math.min(image.width, image.height)
      ctx.fillStyle = '#fffae9'
      ctx.fillRect(0, 0, 512, 512)
      ctx.drawImage(
        image,
        (image.width - s) / 2,
        (image.height - s) / 2,
        s,
        s,
        0,
        0,
        512,
        512,
      )
      const entry = {
        name: '自备纹样',
        src: c.toDataURL('image/webp', 0.87),
        id: 'local-' + Date.now(),
      }
      error('')
      put(entry)
      set(entry)
    } catch {
      error('读取图片失败，请换一张图片。')
    } finally {
      URL.revokeObjectURL(u)
    }
  }
  return (
    <div className="patterns">
      <p>
        默认让四款方案搭配不同纹样。也可以选一枚，看看它在不同产品上是什么样。
      </p>
      <div className="tileGrid">
        {a.motifs.map((motif, i) => (
          <button
            className={chosen?.id === 'ref' + i ? 'selected' : ''}
            key={motif}
            onClick={() => set({ id: 'ref' + i, name: motif })}
          >
            <span style={motifStyle({ a, motif, i: 0 })} />
            {motif}
          </button>
        ))}
      </div>
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp"
        hidden
        ref={fileInput}
        onChange={choose}
      />
      <button
        className="upload"
        onClick={guest ? login : () => fileInput.current.click()}
      >
        <ImagePlus />
        {guest ? '登录后导入纹样' : file ? '重新选择图片' : '导入自己的纹样'}
        <small>JPG、PNG、WebP · 12 MB 以内</small>
      </button>
      {msg && (
        <p role="alert" className="formError">
          {msg}
        </p>
      )}
      {file && (
        <div className="localPattern">
          <button
            className={chosen?.src ? 'selected' : ''}
            onClick={() => set(file)}
          >
            <img src={file.src} alt="本机纹样" />
          </button>
          <label>
            纹样名称
            <input
              value={file.name}
              onChange={(e) => {
                const f = { ...file, name: e.target.value, external: false }
                put(f)
                set(f)
              }}
              maxLength={12}
            />
          </label>
        </div>
      )}
      {chosen?.src && (
        <label className="kdRow">
          <input
            type="checkbox"
            checked={!!chosen.external}
            onChange={(e) => {
              const next = { ...chosen, external: e.target.checked }
              set(next)
              put(next)
            }}
          />
          已获本图样的第三方展示与交付许可
        </label>
      )}
      <p className="fine">
        请选用有权使用的图案。取图片正中方形区域，随生成记录加密保存。导出文件会包含选中的纹样。
      </p>
      <div className="mediaFoot">
        <button onClick={() => apply(null)}>
          <Shuffle />
          自动搭配
        </button>
        <button
          className="primary"
          onClick={() => apply({ ...chosen, name: chosen.name.trim() })}
          disabled={!chosen?.name?.trim()}
        >
          <Check />
          使用这枚纹样
        </button>
      </div>
    </div>
  )
}
