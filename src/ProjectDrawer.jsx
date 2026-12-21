import React from 'react'
import {
  PanelLeftClose,
  PanelLeftOpen,
  FolderLock,
  SlidersHorizontal,
  Images,
  BookOpenText,
  ListTree,
  MessagesSquare,
  Settings2,
  ChevronRight,
  Layers,
  FileCheck2,
  PackageOpen,
  RefreshCw,
  Sparkles,
  Maximize2,
  Minimize2,
  X,
  ArrowLeft,
  History,
  ClipboardList,
} from 'lucide-react'
const trail = ['对话', '产品方案对比', '商业论证', '打样与交付', '反馈与再生产']
const icons = [MessagesSquare, Layers, FileCheck2, PackageOpen, RefreshCw]

export function openDrawer(drawer, flow = false) {
  const d = drawer.current
  if (!d) return
  if (!d.open) d.showModal()
  d.scrollTop = 0
  if (flow) {
    const el = d.querySelector('[data-flow]')
    el?.focus({ preventScroll: true })
    el?.scrollIntoView({ block: 'nearest' })
  }
}

export function ProjectDrawer({
  drawer,
  docs,
  form,
  modeName,
  a,
  knowledge,
  artPick,
  model,
  cite,
  adjust,
  go,
  step,
  shown,
  selected,
  resume,
  historyOpen,
  product,
  generate,
  cloud,
  busy,
}) {
  const close = () => drawer.current?.close()
  function act(callback) {
    return () => {
      close()
      callback()
    }
  }
  const sample = form.stamp?.src || docs.find((x) => x.src)?.src
  const items = [
    [
      FolderLock,
      '资料知识库',
      '已引用 ' + docs.length + ' 份资料',
      () => knowledge('docs'),
    ],
    [
      SlidersHorizontal,
      '我的偏好',
      [modeName, form.memory || form.q].filter(Boolean).join(' · '),
      () => knowledge('mind'),
    ],
    [
      Images,
      '我的手作',
      form.stamp?.name || a?.motifs?.join(' · ') || '添加作品或示意图',
      artPick,
    ],
  ]
  return (
    <>
      <div className="foldRail" role="group" aria-label="工作台快捷入口">
        <button
          title="回到对话"
          aria-label="回到对话"
          className={!shown ? 'picked' : ''}
          onClick={() => go(0)}
        >
          <MessagesSquare />
          <span>对话</span>
        </button>
        <i />
        {items.map(([Icon, label, , action], i) => (
          <button key={label} aria-label={label} title={label} onClick={action}>
            <Icon />
            <span>{['资料', '偏好', '手作'][i]}</span>
          </button>
        ))}
        <i />
        <button
          className={shown ? 'picked' : ''}
          title="展开创作流程"
          aria-label="展开创作流程"
          onClick={() => openDrawer(drawer, true)}
        >
          <ListTree />
          <span>流程</span>
        </button>
        {step > 0 && !shown && (
          <button
            className="railResume"
            title={'继续' + trail[step]}
            onClick={resume}
          >
            <ClipboardList />
            <span>继续</span>
          </button>
        )}
      </div>
      <dialog
        className="projectFold"
        ref={drawer}
        aria-label="项目抽屉"
        id="projectDrawer"
        onClick={(e) => {
          if (e.target === drawer.current) close()
        }}
      >
        <div className="foldPaper">
          <div className="foldTitle">
            <strong>项目工作台</strong>
            <button onClick={close} aria-label="收起项目抽屉">
              <PanelLeftClose />
            </button>
          </div>
          <button
            className="foldProject"
            onClick={act(adjust)}
            title="调整项目"
          >
            <span>{form.name}</span>
            <Settings2 />
            调整项目
          </button>
          <div className="foldGroup" aria-label="项目资料">
            {items.map(([Icon, label, note, action], i) => (
              <button key={label} onClick={act(action)}>
                <Icon />
                <span>
                  {label}
                  <small>{note}</small>
                </span>
                {i === 2 && sample ? (
                  <img src={sample} alt="手作样本" />
                ) : (
                  <ChevronRight />
                )}
              </button>
            ))}
            <button onClick={act(cite)}>
              <BookOpenText />
              <span>原文依据</span>
              <em>{a?.evidence.length || 0} 条</em>
              <ChevronRight />
            </button>
          </div>
          <div className="foldLabel">创作流程</div>
          <div className="foldGroup journey">
            {trail.map((label, k) => {
              const Icon = icons[k],
                active = shown ? step === k : k === 0
              return (
                <button
                  data-flow={k === 1 ? 'start' : undefined}
                  key={label}
                  className={active ? 'now' : ''}
                  disabled={busy && k === 1 && !step}
                  aria-current={active ? 'step' : undefined}
                  onClick={act(() => {
                    if (k === 1 && !step) generate()
                    else if (step > 0 && k === step && !shown) resume()
                    else go(k)
                  })}
                >
                  <Icon />
                  <span>{label}</span>
                  {k === 1 && <em>{step ? '4 款' : '生成 4 款'}</em>}
                  {k === 2 && selected < 0 && <em>先选方案</em>}
                  {k === step && step > 0 && !shown && <em>继续</em>}
                </button>
              )
            })}
            {product && <p className="foldSelected">已选　{product}</p>}
          </div>
          <div className="foldGroup foldTail">
            <button onClick={act(model)}>
              <Sparkles />
              <span>{cloud ? 'Astra 创意提案' : '本机大模型创作'}</span>
              <ChevronRight />
            </button>
            <button onClick={act(historyOpen)}>
              <History />
              <span>生成记录</span>
              <ChevronRight />
            </button>
          </div>
        </div>
      </dialog>
    </>
  )
}

export function SheetBar({ drawer, step, go, full, setFull, hide }) {
  return (
    <div className="sheetBar">
      <button
        className="sheetName"
        onClick={() => openDrawer(drawer, true)}
        title="切换创作流程"
        aria-label="切换创作流程"
      >
        <ListTree />
        {trail[step]}
        <ChevronRight />
      </button>
      <span className="sheetSpacer" />
      {step > 1 && (
        <button className="sheetBack" onClick={() => go(1)}>
          <ArrowLeft />
          方案
        </button>
      )}
      <button
        className="sheetExpand"
        title={full ? '并排查看' : '展开全屏'}
        aria-label={full ? '并排查看' : '展开全屏'}
        onClick={() => setFull(!full)}
      >
        {full ? <Minimize2 /> : <Maximize2 />}
      </button>
      <button
        className="sheetDismiss"
        onClick={hide}
        aria-label="收起结果，返回对话"
      >
        <X />
        收起
      </button>
    </div>
  )
}
export function DrawerTrigger({ drawer }) {
  return (
    <button
      type="button"
      className="foldTrigger"
      onClick={() => openDrawer(drawer)}
      aria-label="打开项目抽屉"
      title="打开项目抽屉"
      aria-haspopup="dialog"
      aria-controls="projectDrawer"
    >
      <PanelLeftOpen />
    </button>
  )
}
