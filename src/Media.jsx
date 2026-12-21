import { outbound, checkArtifact, flags } from './protect.js'
import React, { useEffect, useState, useRef } from 'react'
import {
  Box,
  Download,
  RotateCcw,
  Layers3,
  Camera,
  Rotate3D,
  Pause,
  Play,
  Hand,
  ArrowDownToLine,
  AudioLines,
} from 'lucide-react'

import { layersById } from './forms.js'
import { save, motifStyle } from './material'
import { art, img } from './art'
import cuts from './media/cuts.json'
import stories from './media/stories.json'
import movie0 from './media/guide0.mp4'
import movie1 from './media/guide1.mp4'
import movie2 from './media/guide2.mp4'
import movie3 from './media/guide3.mp4'
import movie4 from './media/guide4.mp4'
const movies = [movie0, movie1, movie2, movie3, movie4]
const clock = (t) => '0:' + String(Math.round(t)).padStart(2, '0')
export function GuideButton({ a, modal }) {
  if (a.id < 0) return null
  return (
    <button
      onClick={() =>
        modal([a.name + ' · 有声工艺短片', <Film a={a} />, 'filmDialog'])
      }
    >
      <Play fill="currentColor" />
      工艺短片 <small>{clock(cuts[a.id][3])}</small>
    </button>
  )
}
function Film({ a }) {
  const v = useRef(),
    [scene, setScene] = useState(0),
    [error, setError] = useState(false)
  const times = cuts[a.id],
    url = movies[a.id]
  useEffect(() => {
    const el = v.current
    el?.play().catch(() => {})
    return () => el?.pause()
  }, [])
  function jump(i) {
    const node = v.current
    if (node) {
      node.currentTime = times[i] + 0.39
      node.play().catch(() => {})
    }
    setScene(i)
  }
  return (
    <div className="film">
      {!error && (
        <video
          ref={v}
          controls
          autoPlay
          playsInline
          controlsList="nodownload"
          onError={() => setError(true)}
          src={url}
          onTimeUpdate={(e) =>
            setScene(
              e.target.currentTime < times[1]
                ? 0
                : e.target.currentTime < times[2]
                  ? 1
                  : 2,
            )
          }
        />
      )}
      <div className="chapters">
        {['缘起', '工序示意', '纹样赏析'].map((t, i) => (
          <button
            key={t}
            className={scene === i ? 'on' : ''}
            onClick={() => jump(i)}
          >
            <small>{clock(times[i])}</small>
            {t}
          </button>
        ))}
      </div>
      <div className="lineText">
        <AudioLines />
        <p>{stories[a.id][scene]}</p>
      </div>
      <div className="filmBase">
        <small>
          {error
            ? '浏览器无法播放，可查看上方解说或下载视频。'
            : 'AI 配音与概念插图 · 动画为工艺示意'}
        </small>
        <a href={url} download={a.name + '-工艺短片.mp4'}>
          <Download />
          下载短片
        </a>
      </div>
    </div>
  )
}

export function Viewer({ p, onPick, showGallery }) {
  const [toggle, setToggle] = useState(false)
  const act = {
    8: ['关闭灯光', '点亮灯光'],
    11: ['打开盒盖', '合上盒盖'],
    14: ['同步时间', '恢复示意'],
  }[p.i]
  const view = useRef(),
    engine = useRef(),
    drag = useRef()
  const [spinning, spin] = useState(false),
    [apart, explode] = useState(false),
    [fallback, fail] = useState(false),
    [ready, loaded] = useState(false),
    [zoom, setZoom] = useState(100),
    [info, say] = useState('')
  const position = useRef({
    x: 0.28,
    y: -0.2,
    z: 0,
    split: 0,
    zoom: 1,
    toggle: 0,
  })
  const layerList = p.lantern
    ? ['榉木底座', '弧肋与压环', '独立灯芯', '可拆透光罩']
    : layersById[p.i]
  function update(data = {}) {
    const pose = Object.assign(position.current, data)
    if (engine.current) engine.current.draw(pose)
    else if (view.current) {
      const el = view.current.parentElement
      el.style.setProperty(
        '--tilt',
        'rotateY(' +
          pose.y +
          'rad) rotateX(' +
          pose.x +
          'rad) scale(' +
          pose.zoom +
          ')',
      )
    }
  }
  function reset() {
    const [x, y, z] = engine.current?.pose || [0.25, -0.25, 0]
    spin(false)
    explode(false)
    setZoom(100)
    setToggle(false)
    update({ x, y, z, split: 0, zoom: 1, toggle: 0 })
  }
  useEffect(() => {
    let dead = false
    const el = view.current
    const observe = new ResizeObserver(() => update())
    function degrade() {
      if (!dead) {
        loaded(true)
        fail(true)
        engine.current = null
      }
    }
    el.addEventListener('webglcontextlost', degrade)
    import('./model')
      .then((m) => m.renderProduct(el, p))
      .then((api) => {
        if (dead) {
          api.close()
          return
        }
        engine.current = api
        reset()
        loaded(true)
        observe.observe(el)
      })
      .catch(degrade)
    return () => {
      dead = true
      observe.disconnect()
      el.removeEventListener('webglcontextlost', degrade)
      engine.current?.close()
      engine.current = null
    }
  }, [p])
  useEffect(() => {
    let frame,
      prev = 0
    function animate(ms) {
      const pose = position.current
      const split = Number(apart)
      const move = split - pose.split
      const dt = Number(toggle) - pose.toggle
      const interval = prev ? Math.min(60, ms - prev) : 16
      prev = ms
      update({
        toggle: Math.abs(dt) < 0.008 ? Number(toggle) : pose.toggle + dt * 0.16,
        split: Math.abs(move) < 0.008 ? split : pose.split + move * 0.16,
        y: pose.y + (spinning ? interval * 0.00068 : 0),
      })
      if (spinning || pose.split !== split || pose.toggle !== Number(toggle))
        frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [spinning, apart, toggle])
  function pointer(e) {
    const last = drag.current
    if (!last) return
    const pose = position.current
    update({
      x: pose.x + (e.clientY - last[1]) * 0.011,
      y: pose.y + (e.clientX - last[0]) * 0.011,
    })
    drag.current = [e.clientX, e.clientY]
  }
  async function exportFile(asModel) {
    if (!checkArtifact(p)) return
    if (
      (p.a.personal || p.stamp?.src) &&
      !confirm(
        '导出内容含纹样或设计。请先核对使用授权，仅在允许的范围内用于评审。',
      )
    )
      return
    try {
      if (asModel)
        save(
          p.name + '.glb',
          await (await import('./model')).glb(p),
          'model/gltf-binary',
        )
      else
        save(
          p.name + '-样品视图.png',
          await engine.current.snapshot(),
          'image/png',
        )
      say(asModel ? '已导出 GLB，模型按米计量' : '已保存当前视角')
    } catch {
      say('导出失败，请重新打开样品再试。')
    }
  }
  const picture = img(art(p, 0, true))
  return (
    <div className="viewer">
      <div className={'studio ' + (apart ? 'apart' : '')}>
        <div className="modelLabel">
          {p.motif}　/　{p.i >= 8 ? '主纹宽' : 'Ø'} {p.d} mm
        </div>
        <canvas
          ref={view}
          aria-label="拖动查看样品，方向键旋转"
          tabIndex={0}
          onKeyDown={(e) => {
            if (!e.key.startsWith('Arrow')) return
            e.preventDefault()
            spin(false)
            const pos = position.current
            update({
              x:
                pos.x +
                (e.key === 'ArrowUp'
                  ? -0.25
                  : e.key === 'ArrowDown'
                    ? 0.25
                    : 0),
              y:
                pos.y +
                (e.key === 'ArrowLeft'
                  ? -0.25
                  : e.key === 'ArrowRight'
                    ? 0.25
                    : 0),
            })
          }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            spin(false)
            drag.current = [e.clientX, e.clientY]
          }}
          onPointerMove={pointer}
          onLostPointerCapture={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          onPointerUp={() => (drag.current = null)}
        />
        {fallback && (
          <div className="modelFallback">
            <div>
              <img src={picture} />
              <img src={picture} />
              <span style={motifStyle(p)} />
            </div>
          </div>
        )}
        {!ready && (
          <div className="preload">
            <img src={picture} />
          </div>
        )}
        {act && ready && !fallback && (
          <button
            className="objectAction"
            aria-pressed={toggle}
            onClick={() => {
              explode(false)
              setToggle(!toggle)
            }}
          >
            {act[+toggle]}
          </button>
        )}
        <div className="hand">
          <Hand />
          拖动旋转 · {fallback ? '分层简图' : '3D 概念样品'}
        </div>
      </div>
      <div className="tools3d">
        <button
          disabled={!ready}
          onClick={() => spin(!spinning)}
          aria-pressed={spinning}
        >
          {spinning ? <Pause /> : <Rotate3D />}
          {spinning ? '暂停旋转' : '自动旋转'}
        </button>
        <button
          disabled={!ready}
          aria-pressed={apart}
          onClick={() => {
            const [x, y, z] = engine.current?.pose || [0.2, -0.5, 0]
            spin(false)
            setToggle(false)
            update({
              x: apart
                ? x
                : p.i >= 8
                  ? p.i === 11
                    ? 0.77
                    : 0.37
                  : Math.min(-0.6, x),
              y: apart ? y : p.i === 11 ? -0.31 : -0.68,
              z,
              zoom: 1,
            })
            setZoom(100)
            explode(!apart)
          }}
        >
          <Layers3 />
          {apart ? '合拢结构' : '拆解结构'}
        </button>
        <button onClick={reset}>
          <RotateCcw />
          复位
        </button>
        <label>
          缩放
          <input
            aria-label="缩放"
            type="range"
            min="65"
            max="180"
            value={zoom}
            onChange={(e) => {
              setZoom(e.target.value)
              update({ zoom: Number(e.target.value) / 100 })
            }}
          />
          {zoom}%
        </label>
      </div>
      <div className="modelInfo">
        {apart ? (
          layerList.map((s, i) => (
            <span key={s}>
              {i + 1}　{s}
            </span>
          ))
        ) : (
          <>
            <b>
              {p.size.join(' × ')} mm　/　{p.g} g
            </b>
            {p.part}
          </>
        )}
      </div>
      <div className="mediaFoot">
        <button onClick={() => exportFile(true)}>
          <ArrowDownToLine />
          下载 3D 模型
        </button>
        {fallback ? (
          <a
            href={outbound(p) ? undefined : picture}
            onClick={(e) => {
              if (
                !checkArtifact(p) ||
                !confirm('图样会保存为未加密文件，请确认在授权范围内使用。')
              )
                e.preventDefault()
            }}
            download="产品示意.svg"
          >
            <Download />
            导出图样
          </a>
        ) : (
          <button onClick={() => exportFile(false)} disabled={!ready}>
            <Camera />
            保存视角
          </button>
        )}
        {showGallery && (
          <button onClick={showGallery}>
            <Box />
            切换款式
          </button>
        )}
        {onPick && (
          <button className="primary" onClick={onPick}>
            选定此方案
          </button>
        )}
      </div>
      <small role="status">
        {info || '用于外观、比例与层次沟通。开模前请复核配合间隙和加工公差。'}
      </small>
    </div>
  )
}
export function openViewer(modal, p, onPick, showGallery) {
  modal([
    p.name + ' · 3D 样品',
    <Viewer p={p} onPick={onPick} showGallery={showGallery} />,
    'modelDialog',
  ])
}
