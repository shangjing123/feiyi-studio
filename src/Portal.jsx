import React, { useState, useRef, useEffect } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  ArrowDown,
  ChevronDown,
  ArrowUp,
  BookOpenText,
  Box,
  Check,
  ChevronRight,
  Fingerprint,
  FolderLock,
  Images,
  Layers,
  NotebookPen,
  Palette,
  Paperclip,
  Plus,
  Search,
  Sparkles,
  UserRound,
  X,
  FileCheck2,
  Gamepad2,
  LockKeyhole,
  Settings2,
} from 'lucide-react'
import { Showcase, openGallery } from './Showroom'
import { GuideButton } from './Media'
import { db } from './archive'
import { useAstra, Answer } from './AstraChat'
import { ProjectDrawer } from './ProjectDrawer'
import { responseFor } from './ground'
import { shortNames } from './forms'
import { openGame } from './Experience'
import { plans } from './engine'
import { flags } from './protect'
import { DecisionLog } from './GatePanel'
import { Patterns } from './Patterns'
import { extract } from './knowledge'
import { isPages, repository } from './deployment'
import { BambooNotes } from './BambooNotes'
import hero from './assets/jing.webp'

import examples from './assets/examples.webp'

const themes = ['宣纸展厅', '黛蓝夜展', '朱印画册']
const directions = ['实体与数字', '实体周边', '虚拟游戏']
export function Privacy() {
  return (
    <div className="kdStack v7Read">
      <h3>你的工作室，由你选择保存位置</h3>
      <p>
        访客使用虚构的三期论坛资料，不保存到工作室。请勿在演示时填写真实联系方式或工艺秘密。公开站点中的演示图与程序可以被查看。
      </p>
      <p>
        个人空间默认仅在当前浏览器中加密保存资料、偏好、历史和复核记录。15
        分钟无操作自动锁定。忘记密码无法恢复。删除前可下载加密备份。
      </p>
      <h3>何时使用网络</h3>
      {isPages ? (
        <p>
          GitHub Pages
          只提供静态页面、短片和样品。访客案例使用本机检索，无需登录或填写 API
          Key。此页面没有云端同步和云端对话。打开外链、读取公开文章或主动下载本机模型时，浏览器会连接相应网站。
        </p>
      ) : (
        <>
          <p>
            打开站点时会请求页面资源和登录状态，托管平台可能处理网络地址等连接信息。选择
            ChatGPT
            登录后，站点根据账号标识区分工作室。仅在选择云端并同意后才同步加密文件，存储地点由托管服务决定，可能在境外。请勿上传未获许可的资料。
          </p>
          <p>
            Qwen2.5 本机推理首次从 Hugging Face 获取约 491 MB
            模型，模型下载请求不含资料正文。外链导入限公开文章。云端模式下会把经检查的链接交给站点中转。本机模式由设备直接访问来源。若有访问码请改用脱敏副本。
          </p>
          <p>
            登录后可使用 GPT-6 Luna 和 GPT-6.3
            Astra。仅在核对并同意本轮发送后，站点会把预览中的问题、选中片段、产品方向或试算，以及勾选的偏好、前一问题或已采纳创意交给
            OpenAI，可能在境外处理。关闭响应存储不等同于清除安全监测日志。
            <a
              href="https://developers.openai.com/api/docs/guides/your-data/"
              target="_blank"
              rel="noreferrer"
            >
              了解数据处理范围
            </a>
            。切换本机检索即可停止后续模型调用。
          </p>
        </>
      )}
      <h3>管理、撤回与删除</h3>
      <p>
        资料保存至你删除为止。进入知识库可更正、移除资料，进入工作室菜单可备份、撤回保存授权并删除当前空间。切换账号前请锁定并退出站点。各设备的副本、剪贴板与交接文件需分别清理。
      </p>
      <p>
        默认只供内部研究。向第三方交付必须同时具备产品开发与对外许可。创作估算与模型生成内容须人工核实。示例环境请使用虚构或已脱敏资料。
      </p>
    </div>
  )
}
export function Landing({ Brand, start, demo }) {
  const [tone, tint] = useState(() => {
    const m = location.hash.match(/^#style-([1-3])/)
    return m ? Number(m[1]) - 1 : 0
  })
  const [active, pick] = useState(0),
    [pop, modal] = useState(null)
  const a = db[active],
    dlg = useRef(null)
  const gallery = (i) =>
    openGallery(modal, a, '', null, i ?? 8, (p) => {
      modal(null)
      start(shortNames[p.i])
    })
  useEffect(() => {
    if (pop) {
      dlg.current?.showModal()
      dlg.current.scrollTop = 0
    } else dlg.current?.close()
  }, [pop])
  useEffect(() => {
    const change = () => {
      const m = location.hash.match(/^#style-([1-3])/)
      if (m) tint(Number(m[1]) - 1)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    if (location.hash.startsWith('#gallery'))
      gallery(Number(location.hash.split('=')[1]) || 8)
  }, [])
  function style(n) {
    tint(n)
    history.replaceState(null, '', '#style-' + (n + 1))
  }
  const slides = ['景泰蓝', '苏绣', '华县皮影戏', '建盏', '东阳木雕']
  const bg =
    active === 0
      ? { backgroundImage: 'url(' + hero + ')' }
      : {
          backgroundImage: 'url(' + examples + ')',
          backgroundPosition: 'right ' + ((active - 1) * 100) / 3 + '%',
          backgroundSize: 'auto 400%',
        }
  const go = () => start('')
  const exhibits = useRef(null)
  const explore = () =>
    exhibits.current?.scrollIntoView({
      block: 'start',
      behavior: window.matchMedia('(prefers-reduced-motion:reduce)').matches
        ? 'instant'
        : 'smooth',
    })
  return (
    <div className={'landing7 tone' + tone}>
      <div className="silkCover" role="region" aria-label="非遗造物局展厅">
        <div className="silkArt" aria-hidden="true" />
        <div className="l7top">
          <Brand />
          <div className="l7nav">
            <button onClick={() => gallery()}>3D 展厅</button>
            <button onClick={() => openGame(modal, plans(a, 2, '')[0])}>
              试玩互动
            </button>
            <button
              onClick={() =>
                modal(['谁来决定投产？', <DecisionLog />, 'knowledgeDialog'])
              }
            >
              决策日志
            </button>
          </div>
          <div className="l7headerEnd">
            <div className="l7style">
              {themes.map((s, i) => (
                <button
                  key={s}
                  aria-label={'切换至' + s}
                  title={s}
                  aria-pressed={i === tone}
                  onClick={() => style(i)}
                  style={{ background: ['#f6e6cd', '#233d50', '#c54b3b'][i] }}
                />
              ))}
            </div>
            <button className="l7login" onClick={go}>
              <UserRound /> 登录工作室
            </button>
          </div>
        </div>
        <div className="l7hero">
          <div className="l7intro">
            <span className="l7eyebrow">
              <i aria-hidden="true" /> 非遗文化产品策划工作台
            </span>
            <h1>
              让手艺，
              <br />
              长出新的<span>日常。</span>
            </h1>
            <div className="silkGap" aria-hidden="true" />
            <p>
              从一件手作、一篇研究出发，设计四款文创提案。
              <br className="silkBreak" />
              看实物，试玩法，把选中的方案交给工坊。
            </p>
            <div className="l7actions">
              <button className="l7main" onClick={isPages ? demo : go}>
                {isPages ? '体验竹编案例' : '进入造物局'} <ArrowRight />
              </button>
              {isPages ? (
                <a
                  className="sourceLink"
                  href={repository}
                  target="_blank"
                  rel="noreferrer"
                >
                  GitHub 源码 <ArrowUpRight />
                </a>
              ) : (
                <button onClick={demo}>
                  体验竹编案例 <ChevronRight />
                </button>
              )}
            </div>
          </div>
        </div>
        <div className="silkBottom">
          <button onClick={explore}>
            <ArrowDown /> 探索文创展厅
          </button>
        </div>
      </div>
      <div className="l7wrap" ref={exhibits}>
        <div className="l7exhibit">
          <div className={'l7poster ' + (active ? 'img7' : '')} style={bg}>
            <div className="l7posterText">
              <span>国 家 级 非 遗　 /　0{active + 1}</span>
              <h2>{a.name}</h2>
              <p>{a.alias?.split('、')[0]}</p>
            </div>
            <div className="l7postFoot">
              <div>
                {slides.map((s, i) => (
                  <button
                    key={s}
                    title={s}
                    aria-label={s}
                    aria-pressed={i === active}
                    onClick={() => pick(i)}
                  />
                ))}
              </div>
              <GuideButton a={a} modal={modal} />
            </div>
          </div>
          <div className="l7display">
            <Showcase a={a} q="" open={gallery} />
            <div className="exhibitLinks">
              <button onClick={() => openGame(modal, plans(a, 2, '')[0])}>
                <Gamepad2 />
                试玩互动
              </button>
              <button
                onClick={() =>
                  modal(['谁来决定投产？', <DecisionLog />, 'knowledgeDialog'])
                }
              >
                <FileCheck2 />
                决策日志
              </button>
            </div>
          </div>
        </div>
        <div className="l7process">
          <div>
            <span>01</span>
            <div>
              <strong>建立个人档案</strong>
              <p>导入论文、工序与手作样本</p>
            </div>
            <FolderLock />
          </div>
          <div>
            <span>02</span>
            <div>
              <strong>同一门手艺，四款提案</strong>
              <p>对比实体周边与数字互动</p>
            </div>
            <Layers />
          </div>
          <div>
            <span>03</span>
            <div>
              <strong>从打样到再生产</strong>
              <p>核对工序、成本与市场反馈</p>
            </div>
            <FileCheck2 />
          </div>
        </div>
        {isPages && <BambooNotes demo={demo} />}
        <div className="l7footer">
          <button onClick={() => modal(['资料与隐私', <Privacy />])}>
            <LockKeyhole />
            资料与隐私
          </button>
          <div>
            <Palette /> 展示风格{' '}
            {themes.map((s, i) => (
              <button
                key={s}
                aria-pressed={tone === i}
                onClick={() => style(i)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>
      <dialog
        className={pop?.[2] || ''}
        ref={dlg}
        onCancel={() => modal(null)}
        onClick={(e) => {
          if (e.target === dlg.current) modal(null)
        }}
      >
        {pop && (
          <div>
            <div className="sectionTitle">
              <h2>{pop[0]}</h2>
              <button aria-label="关闭" onClick={() => modal(null)}>
                <X />
              </button>
            </div>
            {pop[1]}
          </div>
        )}
      </dialog>
    </div>
  )
}
export function Workflow({
  drawerState,
  models,
  work,
  enter,
  form,
  update,
  source,
  library,
  account,
  knowledge,
  go,
  apply,
  notify,
  model,
  modal,
  login,
  cite,
  threads,
  thread,
}) {
  const reader = useRef(null),
    stage = useRef(null)
  const [below, showBelow] = useState(false)
  function checkEnd() {
    const box = reader.current
    if (box) showBelow(box.scrollHeight - box.scrollTop - box.clientHeight > 36)
  }
  function latest() {
    const box = reader.current
    if (box) {
      box.scrollTop = box.scrollHeight
      checkEnd()
    }
  }
  useEffect(() => {
    if (!work) return
    const box = reader.current
    const monitor = new ResizeObserver(checkEnd)
    monitor.observe(box)
    const view = window.visualViewport
    function scaleToViewport() {
      const root = stage.current
      if (!root || !view || view.scale > 1.05) return
      const h = Math.floor(view.height)
      root.style.setProperty('--usable-screen', h + 'px')
      root.classList.toggle(
        'keyboardOpen',
        h < 460 && !!root.querySelector('textarea:focus'),
      )
    }
    scaleToViewport()
    view?.addEventListener('resize', scaleToViewport)
    const pane = stage.current
    pane.addEventListener('focusin', scaleToViewport)
    pane.addEventListener('focusout', scaleToViewport)
    return () => {
      monitor.disconnect()
      view?.removeEventListener('resize', scaleToViewport)
      pane.removeEventListener('focusin', scaleToViewport)
      pane.removeEventListener('focusout', scaleToViewport)
    }
  }, [work])
  const last = threads[threads.length - 1]
  useEffect(() => {
    if (!work || !reader.current) return
    const id = requestAnimationFrame(() => {
      const box = reader.current
      if (!box) return
      const answer = box.querySelector('.d7msg:last-child p')
      if (answer && answer.offsetHeight > box.clientHeight - 38)
        box.scrollTop +=
          answer.getBoundingClientRect().top -
          box.getBoundingClientRect().top -
          12
      else if (last) latest()
      else box.scrollTop = 0
      checkEnd()
    })
    return () => cancelAnimationFrame(id)
  }, [last, work])
  const [draft, write] = useState(''),
    [add, record] = useState(false),
    [manual, fill] = useState({
      materials: '',
      steps: '',
      motifs: '',
      limits: '',
    })
  const { docs, missing, archive: a } = source
  const name = form.name.trim()
  const mine = library.docs.filter((d) => d.craft === name)
  const select = (x) => {
    if (x !== name) {
      fill({ materials: '', steps: '', motifs: '', limits: '' })
      write('')
    }
    const list = library.docs.filter((d) => d.craft === x)
    update({ name: x, sourceIds: list.map((d) => d.id) })
  }
  const ready = !missing.length
  const themeName = name || '我的非遗项目'
  function addNote() {
    if (
      !name ||
      !manual.steps.trim() ||
      !manual.materials.trim() ||
      !manual.motifs.trim()
    ) {
      notify('请补齐名称、材料、工序与作品特征')
      return
    }
    const t =
      '非遗：' +
      name +
      '\n材料：' +
      manual.materials +
      '\n工艺：' +
      manual.steps +
      '\n纹样：' +
      manual.motifs +
      '\n禁忌：' +
      manual.limits
    const d = extract(t, {
      ...manual,
      craft: name,
      title: name + ' · 我的手作记录 ' + (mine.length + 1),
    })
    const next = {
      ...library,
      docs: [d, ...library.docs],
      selected: [d.id, ...docs.map((d) => d.id)],
    }
    apply(next, name, false)
    record(false)
    fill({ materials: '', steps: '', motifs: '', limits: '' })
  }
  const artPick = () =>
    modal([
      '我的手作样本',
      <Patterns
        guest={account.guest}
        login={login}
        a={a || { id: -1, name, motifs: [] }}
        stamp={form.stamp}
        apply={(stamp) => {
          modal(null)
          update({ stamp: stamp || undefined })
        }}
      />,
    ])
  const jump = () => {
    if (flags(form.q).includes('密钥') || flags(form.name).includes('密钥')) {
      notify('请先移除密钥')
      return
    }
    if (!ready) {
      notify('还缺少' + missing.join('、'))
      return
    }
    enter(true)
  }
  const astra = useAstra({
    models,
    account,
    source,
    work,
    form,
    draft,
    write,
    thread,
    last,
    modal,
    notify,
  })
  const ask = (msg = draft, force = false) => {
    if (astra.busy) return
    astra.reset()
    const text = msg.trim()
    if (!text) return
    if (!ready) {
      notify('请先补齐' + missing.join('、'))
      return
    }
    if (flags(text).length) {
      notify('请先移除联系方式或保密信息')
      return
    }
    if (astra.active && !force) {
      astra.review(text)
      return
    }
    const needs =
      force ||
      (/生成|设计|调整|改成|改做|我想|做一|方案|换成|预算|试产|售价/.test(
        text,
      ) &&
        !/[?？]|什么|哪些|请问|多少/.test(text))
    let answer = responseFor(source, text)
    if (needs) {
      const mode = /只.*(游戏|互动|数字)/.test(text)
        ? 2
        : /只.*(实体|周边)/.test(text)
          ? 1
          : form.mode
      update({ q: [form.q, text].filter(Boolean).join('，').slice(-300), mode })
      answer =
        '已将要求加入本轮偏好，按勾选资料整理了四款方案。成本与规格为策划估算。'
    }
    thread((t) => [...t, { text, answer }].slice(-12))
    write('')
    if (needs) go(1)
  }
  const ideas = [
    '年轻人的日常好物',
    '高端商务伴手礼',
    '互动文化小游戏',
    '低成本小批量',
  ]
  if (!work)
    return (
      <div className="setup7">
        <div className="s7caption">02　/　开始创作</div>
        <h1>想把哪门手艺做成产品？</h1>
        <p>把资料和需求放在一起。进入工作台后，随时可以修改。</p>
        <div className="s7sheet">
          <div className="s7field">
            <strong>
              <span>01</span> 非遗名称
            </strong>
            <label className="s7search">
              <Search />
              <input
                id="craftName"
                list="myCrafts"
                maxLength={44}
                value={form.name}
                onChange={(e) => select(e.target.value)}
                placeholder="输入非遗名称，例如竹编、剪纸"
              />
            </label>
            <datalist id="myCrafts">
              {[
                ...new Set([
                  ...library.docs.map((d) => d.craft),
                  ...db.map((d) => d.name),
                ]),
              ].map((x) => (
                <option key={x} value={x} />
              ))}
            </datalist>
            <div className="s7chips">
              {[...new Set(library.docs.map((d) => d.craft))]
                .slice(0, 6)
                .map((x) => (
                  <button key={x} onClick={() => select(x)}>
                    {x}
                  </button>
                ))}
            </div>
          </div>
          <div className="s7field">
            <strong>
              <span>02</span> 我的知识库 <small>仅引用勾选资料</small>
            </strong>
            <div className="s7import">
              <button onClick={() => knowledge('add')}>
                <Plus />
                文章、链接或文件
              </button>
              <button onClick={() => record(!add)}>
                <NotebookPen />
                直接写工序
              </button>
              <button onClick={() => knowledge('docs')}>
                <FolderLock />
                管理资料 · {library.docs.length}
              </button>
            </div>
            {add && (
              <div className="s7manual">
                {[
                  ['materials', '材料', '如纸、棉线'],
                  ['steps', '手作步骤', '按实际顺序，顿号分隔'],
                  ['motifs', '纹样或作品特征', '如折枝花、留白轮廓'],
                  ['limits', '工艺限制（选填）', '不要填写秘方或个人联系方式'],
                ].map(([k, t, h]) => (
                  <label key={k}>
                    {t}
                    <input
                      value={manual[k]}
                      maxLength="180"
                      placeholder={h}
                      onChange={(e) => fill({ ...manual, [k]: e.target.value })}
                    />
                  </label>
                ))}
                <button className="l7main" onClick={addNote}>
                  保存为内部资料
                </button>
              </div>
            )}
            {mine.map((d) => (
              <label key={d.id} className="s7doc">
                <input
                  type="checkbox"
                  checked={docs.some((o) => o.id === d.id)}
                  onChange={(e) =>
                    update({
                      stamp: undefined,
                      sourceIds: e.target.checked
                        ? [...docs.map((o) => o.id), d.id]
                        : docs.filter((o) => o.id !== d.id).map((o) => o.id),
                    })
                  }
                />
                <span>{d.title}</span>
                <small>
                  {d.sample
                    ? '虚构案例'
                    : d.external
                      ? '已核外发许可'
                      : '内部使用'}
                </small>
              </label>
            ))}
            {!ready && (
              <p className="s7warn">
                还需补充{missing.join('、')}。名录检索只帮助定位名称。
              </p>
            )}
          </div>
          <div className="s7field">
            <strong>
              <span>03</span> 思路与方向
            </strong>
            <div className="s7mode">
              {directions.map((x, i) => (
                <button
                  key={x}
                  aria-pressed={form.mode === i}
                  onClick={() => update({ mode: i })}
                >
                  {[<Layers />, <Box />, <Gamepad2 />][i]}
                  {x}
                </button>
              ))}
            </div>
            <textarea
              id="idea"
              rows="2"
              placeholder="比如，想做年轻人能带走的礼物，小批量试产……"
              value={form.q}
              maxLength={300}
              onChange={(e) => update({ q: e.target.value })}
            />
            <div className="s7chips">
              {ideas.map((x) => (
                <button
                  key={x}
                  aria-pressed={form.q.includes(x)}
                  onClick={() =>
                    update({
                      q: (form.q.includes(x)
                        ? form.q.replace(x, '').replace(/^，|，$/g, '')
                        : [form.q, x].filter(Boolean).join('，')
                      ).slice(0, 300),
                    })
                  }
                >
                  {x}
                </button>
              ))}
            </div>
          </div>
          <div className="s7finish">
            <small>
              {account.guest
                ? '访客演示 · 不保存，请勿录入敏感信息'
                : '个人资料加密保存 · 想法默认不外发'}
            </small>
            <button className="l7main" onClick={jump}>
              进入我的工作台 <ArrowRight />
            </button>
          </div>
        </div>
      </div>
    )
  const { shown, step, resume } = drawerState
  function generate() {
    if (astra.busy) return
    if (astra.active) {
      if (flags(draft).length) {
        notify('请先移除联系方式或保密信息')
        return
      }
      const text = draft.trim()
      const mode = /只.*(游戏|互动|数字)/.test(text)
        ? 2
        : /只.*(实体|周边)/.test(text)
          ? 1
          : form.mode
      model({ text, mode, done: () => write('') })
      return
    }
    if (!draft.trim()) {
      go(1)
      return
    }
    ask(draft, true)
  }
  return (
    <>
      <ProjectDrawer
        {...drawerState}
        {...{ docs, form, a, knowledge, artPick, model, cite, go, generate }}
        busy={!!astra.busy}
        cloud={astra.active}
        modeName={directions[form.mode]}
        adjust={() => {
          go(0)
          enter(false)
        }}
      />
      <div
        className={
          'desk7 inkDesk quietDesk' +
          (threads.length ? ' hasMessages' : ' emptyDesk')
        }
        ref={stage}
      >
        <div className="treeWash" aria-hidden="true" />
        <div
          className="deskScroll"
          ref={reader}
          tabIndex={threads.length ? 0 : -1}
          aria-label="项目与对话记录"
          onScroll={checkEnd}
        >
          <div className="deskBody">
            <div
              className="d7talk"
              role="log"
              aria-live="polite"
              aria-relevant="additions text"
            >
              {threads.map((t, i) => (
                <div key={i} className="d7msg">
                  <div>{t.text}</div>
                  <Answer item={t} modal={modal} />
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="d7foot">
          {below && threads.length > 0 && (
            <button className="jumpEnd" onClick={latest}>
              <ChevronDown /> 跳到最新回复
            </button>
          )}
          {!threads.length && (
            <div className="welcomeInk">
              <div aria-hidden="true" className="inkSprout">
                <i>造</i>
              </div>
              <h1>
                {themeName.length < 9
                  ? '想用' + themeName + '做点什么？'
                  : '今天想做点什么？'}
              </h1>
              <button className="sourceNote" onClick={() => cite()}>
                <BookOpenText />
                已引用 {docs.length} 份资料
                <span /> {a?.evidence?.length || 0} 条原文依据
                <ChevronRight />
              </button>
            </div>
          )}
          {step > 0 && !shown && (
            <button className="resumeSlip" onClick={resume}>
              <Layers />
              {drawerState.product || '已生成 4 款产品方案'}
              <span>
                继续查看 <ChevronRight />
              </span>
            </button>
          )}
          {astra.status}
          <div className="d7composer">
            <textarea
              rows="2"
              maxLength={300}
              aria-label="输入创作问题"
              onPaste={(event) => {
                if (
                  flags(event.clipboardData.getData('text')).includes('密钥')
                ) {
                  event.preventDefault()
                  notify('已阻止粘贴密钥，请勿在对话中填写访问凭证')
                }
              }}
              placeholder={
                astra.active
                  ? '说说你的想法，发送前可核对模型和引用片段'
                  : threads.length
                    ? '继续提问，或说说你想怎么改…'
                    : '说说你的想法，或问问资料里的工艺…'
              }
              value={draft}
              onChange={(e) => write(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === 'Enter' &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault()
                  ask()
                }
              }}
            />
            <div>
              <button
                className="addClip"
                aria-label="补充资料"
                title="补充资料"
                onClick={() => knowledge('add')}
              >
                <Paperclip />
              </button>
              {threads.length > 0 && (
                <button
                  className="miniGenerate"
                  disabled={astra.busy}
                  onClick={generate}
                  title="生成 4 款方案"
                >
                  <Sparkles />
                  生成方案
                </button>
              )}
              {astra.switcher}
              <button
                className="d7send"
                aria-label="发送"
                disabled={astra.busy || !draft.trim()}
                onClick={() => ask()}
              >
                <ArrowUp />
              </button>
            </div>
          </div>
          {!threads.length && (
            <div className="suggestions">
              <button
                className="ideaShortcut"
                disabled={astra.busy}
                onClick={generate}
              >
                <Sparkles />
                生成 4 款方案
              </button>
              <button
                disabled={astra.busy}
                onClick={() => ask('工序和材料有哪些？')}
              >
                <Layers />
                查工序与材料
              </button>
              <button
                disabled={astra.busy}
                onClick={() => ask('哪些工艺限制需要注意？')}
              >
                <Fingerprint />
                查工艺限制
              </button>
            </div>
          )}
          {!threads.length && account.quickDemo && (
            <small className="bambooPreview">
              竹编案例体验，内容不保存　<a href={location.pathname}>返回首页</a>
            </small>
          )}
          {threads.length > 0 && (
            <small>
              {astra.active
                ? '回答仅供参考，工艺与成本请核实。'
                : '仅检索当前项目资料，工艺与成本请核实。'}
            </small>
          )}
        </div>
      </div>
    </>
  )
}
