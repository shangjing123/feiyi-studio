import React, { useState, useRef, useEffect, useMemo } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, Box } from 'lucide-react'
import { plans } from './engine'
import { shortNames, showroom } from './forms'
import { Viewer } from './Media'
import { sample } from './Experience'
import { motifStyle } from './material'
function tile(p, open, selected) {
  return (
    <button
      type="button"
      key={p.i}
      aria-pressed={selected === p.i}
      onClick={() => open(p.i)}
      aria-label={'查看' + shortNames[p.i] + ' 3D 样品'}
    >
      <img src={sample(p)} alt="" draggable={false} />
      <span>{shortNames[p.i]}</span>
    </button>
  )
}
export function Showcase({ a, q, stamp, open }) {
  const list = plans(a, 1, q, 0, stamp, 'all')
  const rail = useRef()
  function shift(sign) {
    const node = rail.current
    const rem = node.scrollWidth - node.clientWidth
    const atEnd = sign === 1 ? node.scrollLeft >= rem - 2 : node.scrollLeft <= 2
    node.scrollTo({
      left: atEnd
        ? sign === 1
          ? 0
          : rem
        : node.scrollLeft + sign * node.clientWidth * 0.9,
      behavior: 'smooth',
    })
  }
  return (
    <div className="showcase">
      <div className="shelfHead">
        <h2>
          <Box />
          3D 文创展厅
        </h2>
        <small>12 款</small>
        <button aria-label="上一批样品" onClick={() => shift(-1)}>
          <ChevronLeft />
        </button>
        <button aria-label="下一批样品" onClick={() => shift(1)}>
          <ChevronRight />
        </button>
        <button onClick={() => open()}>
          查看全部
          <ArrowRight />
        </button>
      </div>
      <div className="shelf" ref={rail}>
        {list.map((p) => tile(p, open))}
      </div>
    </div>
  )
}
export function Gallery({ a, q, stamp, initial, onPick }) {
  const [id, setId] = useState(initial)
  const [fabric, change] = useState(stamp)
  const items = useMemo(() => plans(a, 1, q, 0, fabric, 'all'), [fabric, q, a])
  const p = items.find((x) => x.i === id) || items[0]
  const pos = showroom.indexOf(p.i)
  const rail = useRef()
  const colors = [
    ...a.motifs.map((name, i) => ({ name, id: 'ref' + i })),
    ...(stamp?.src ? [stamp] : []),
  ]
  function offset(n) {
    setId(showroom[(pos + n + showroom.length) % showroom.length])
  }
  useEffect(() => {
    const el = rail.current,
      active = el.querySelector('[aria-pressed=true]')
    if (el.scrollWidth > el.clientWidth && active)
      el.scrollTo({
        left: active.offsetLeft - (el.clientWidth - active.clientWidth) / 2,
        behavior: 'smooth',
      })
  }, [id])
  return (
    <div className="gallery">
      <div className="pieces">
        <div className="galleryTitle">
          <div>
            <small>
              {a.name}　/　{p.pos}
            </small>
            <h3>{p.name}</h3>
          </div>
          <div className="browse">
            <button aria-label="上一款" onClick={() => offset(-1)}>
              <ChevronLeft />
            </button>
            <span>{String(pos + 1).padStart(2, '0')} / 12</span>
            <button aria-label="下一款" onClick={() => offset(1)}>
              <ChevronRight />
            </button>
          </div>
        </div>
        <Viewer key={p.i + '-' + p.motif + '-' + (fabric?.id || '')} p={p} />
      </div>
      <div className="cabinet">
        <div className="displayList" ref={rail}>
          {items.map((o) => tile(o, setId, p.i))}
        </div>
        <div className="switchPattern">
          <h4>
            搭配纹样<span>{p.motif}</span>
          </h4>
          <div>
            {colors.map((s) => (
              <button
                aria-pressed={s.name === p.motif}
                key={s.id}
                title={s.name}
                onClick={() => change(s)}
              >
                <i style={motifStyle({ ...p, motif: s.name, stamp: s })} />
                {s.name}
              </button>
            ))}
          </div>
        </div>
        <div className="pickForm">
          <p>{p.sell}</p>
          <button className="primary" onClick={() => onPick(p, fabric)}>
            选定{shortNames[p.i]}，进入评审
            <ArrowRight />
          </button>
        </div>
      </div>
    </div>
  )
}
export function openGallery(modal, a, q, stamp, initial, onPick) {
  modal([
    '3D 文创展厅',
    <Gallery a={a} q={q} stamp={stamp} initial={initial} onPick={onPick} />,
    'galleryDialog',
  ])
}
