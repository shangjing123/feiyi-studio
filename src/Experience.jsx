import { outbound, checkArtifact, flags } from './protect.js'
import React, { useState, useEffect } from 'react'
import template from './experience.html?raw'
import { texture, save, motifStyle } from './material'
import { Download, Gamepad2 } from 'lucide-react'
import { art, img } from './art'
const samples = import.meta.glob('./samples/*.webp', {
  eager: true,
  import: 'default',
})
export function sample(p) {
  if (p.stamp?.src) return img(art(p, 0, true))
  return (
    samples[
      './samples/sample' + p.a.id + p.a.motifs.indexOf(p.motif) + p.i + '.webp'
    ] || img(art(p, 0, true))
  )
}
export function Sample({ p }) {
  if (p.concept)
    return (
      <img
        className="productSample"
        src={p.concept}
        alt={p.name + ' 创意参考图'}
      />
    )
  if (!p.digital)
    return (
      <img
        className="productSample"
        src={sample(p)}
        alt={p.name + ' 三维外观'}
      />
    )
  return (
    <div
      className="gameSample"
      style={{ '--dark': p.a.colors[0], '--accent': p.a.colors[1] }}
    >
      <small>{p.name.split(' · ').at(-1)}</small>
      <div className={'coverIcon t' + p.i} style={motifStyle(p)} />
      <b>开始体验</b>
    </div>
  )
}
export async function gameHtml(p, relaxed = false) {
  const src = (await texture(p)).toDataURL('image/webp', 0.94)
  const settings = {
    archive: p.a.name,
    colors: p.a.colors,
    motif: p.motif,
    i: p.i,
    name: p.name,
    kind: p.kind,
    sec: p.sec,
    process: p.a.process,
    steps: p.a.steps,
    relaxed,
    allowPoster: !outbound(p),
    src,
  }
  return template.replace('__SETTINGS__', () =>
    JSON.stringify(settings).replaceAll('<', '\\u003c'),
  )
}
function Game({ p, onPick, relaxed }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    gameHtml(p, relaxed).then(setSrc)
  }, [p, relaxed])
  return (
    <div className="gamePreview">
      <div className="device">
        {src ? (
          <iframe
            sandbox={
              outbound(p) ? 'allow-scripts' : 'allow-scripts allow-downloads'
            }
            srcDoc={src}
            title={p.name + '试玩'}
          />
        ) : (
          <Sample p={p} />
        )}
      </div>
      <div className="gameAside">
        <div>
          <small>
            <Gamepad2 />
            {p.kind} · {p.sec} 秒
          </small>
          <h3>{p.name}</h3>
          <p>{p.sell}</p>
        </div>
        <div className="how">
          <h4>试玩方法</h4>
          <p>
            {relaxed
              ? [
                  '点亮起点即可自动描完一笔。',
                  '点击白框图块自动转正。',
                  '选色后点击画面，依次填满三个区域。',
                  '跟随金环点击，节拍容差已放宽。',
                ][p.i - 4]
              : [
                  '沿金色线条描出三笔。使用键盘时，点击画面后每笔按住一次空格键。',
                  '把四块图拼回原样。点按方块旋转，也可用数字键 1–4。',
                  '选色后点击三个扇区，体验不同配色。数字键 1–3 对应三个分区。',
                  '光圈与金环重合时点击，或按空格。点「提示」可以放宽节拍容差。',
                ][p.i - 4]}
          </p>
          <p>
            {relaxed
              ? 'V2.0 辅助模式 · 超时保留进度，可再加 30 秒。'
              : '试玩用于验证核心操作，完整功能以全案分镜为准。'}
          </p>
        </div>
        <div className="mediaFoot">
          {onPick && (
            <button className="primary" onClick={onPick}>
              选定此方案
            </button>
          )}
          <button
            disabled={!src}
            onClick={() =>
              checkArtifact(p) &&
              (!(p.a.personal || p.stamp?.src) ||
                confirm(
                  '独立原型将包含操作步骤和图样。已核对保密内容和授权范围？',
                )) &&
              save(p.name + '-互动试玩.html', src, 'text/html;charset=utf-8')
            }
          >
            <Download />
            下载独立试玩版
          </button>
        </div>
      </div>
    </div>
  )
}
export function openGame(modal, p, onPick, relaxed = false) {
  modal([
    p.a.name + ' · 互动试玩',
    <Game p={p} onPick={onPick} relaxed={relaxed} />,
    'playDialog',
  ])
}
