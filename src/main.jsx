import React, { useState, useRef, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  Sparkles,
  Box,
  Gamepad2,
  Shuffle,
  ChevronDown,
  History,
  CircleHelp,
  MapPin,
  CalendarDays,
  Archive,
  Flower,
  Layers3,
  ShieldCheck,
  PenTool,
  X,
  ArrowRight,
  Copy,
  Download,
  Check,
  ChevronRight,
  BookOpen,
  PackageOpen,
  Lightbulb,
  Plus,
  ArrowLeft,
  ExternalLink,
  Expand,
  ChartNoAxesCombined,
} from 'lucide-react'
import { zipSync, strToU8 } from 'fflate'
import { db, identify } from './archive'
import { money, plans, issues, change, documentData } from './engine'
import { art, img } from './art'
import { Showcase, openGallery } from './Showroom'
import { showroom } from './forms.js'
import { GuideButton, openViewer } from './Media'
import { TryPage, TestDrive } from './Trial.jsx'
import { parseTrial } from './trial.js'

import { texture, png, motifStyle } from './material'
import { flags, outbound, scrub, publicSections } from './protect'
import { basis } from './ground'
import { Workflow } from './Portal'
import './portal.css'
import { StudioShell, useSafe, AccountMenu } from './Access'
import { Knowledge, CitePanel } from './LibraryStudio'
import { CreativeReview } from './Concept'
import { useStudioModels } from './AstraChat'
import { studioArchive } from './knowledge'
import { textile } from './design'
import { LockKeyhole, UserRound, FolderLock, Quote } from 'lucide-react'
import './style.css'
import './studio.css'
import './private.css'
import { GatePanel, LevelStrip, ReleaseDialog, policy } from './GatePanel'
import { inspect, revise, auditTables } from './gates'
import './gate.css'
import './ink.css'
import './drawer.css'
import { DrawerTrigger, SheetBar, openDrawer } from './ProjectDrawer'
import { Analytics } from './Analytics'
import { costing, handoff } from './handoff'
import { Library, Log } from './Library'
import { BookMarked } from 'lucide-react'
import { Patterns } from './Patterns'
import { Radar, PenLine, TriangleAlert, ImagePlus } from 'lucide-react'
import { adjust, attachReview } from './measure'
import { openBench, Score, FieldTest, openReview } from './Bench'
import { gameHtml, openGame, Sample } from './Experience'
const tags = [
  '年轻人的日常好物',
  '高端商务伴手礼',
  '互动文化小游戏',
  '低成本小批量试产',
]
const defaults = { catalog: 3, name: '', mode: 0, q: '', rev: 0 }
function save(name, data, type = 'text/markdown;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([data], { type })),
    a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 20000)
}
function Table({ rows }) {
  return (
    <div className="scroller">
      <table>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
function Report({
  account,
  remember,
  p,
  go,
  notify,
  modal,
  book,
  patch,
  benchmark,
  gallery,
}) {
  const k = book.issue ?? -1
  const setK = (issue) => patch({ issue })
  const { sections: base, sop, frames } = documentData(p)
  const { sections, add: extra } = attachReview(p, base, book)
  const audit = inspect(p, book, sections)
  const blocked = !audit.final
  const add = [
    ...(book.execution
      ? [
          [
            'GPT-6.3 Astra · 逐章执行建议（待验证）',
            [['对应章节', '建议与验证方法'], ...book.execution.sections],
          ],
        ]
      : []),
    ...auditTables(audit, p),
    ...extra.filter(
      ([title]) => !title.includes('批注') && !title.includes('反馈记录'),
    ),
  ]
  const financeIndex = p.digital ? 3 : 4
  const review = (i) =>
    openReview(modal, book, patch, i, base[i][1], base[i][0])
  const [sampleArt, setImage] = useState(null)
  const artKey = [p.a.name, p.motif, p.stamp?.id].join('-')
  useEffect(() => {
    let cancelled = false
    if (p.a.id >= 0 && !p.stamp?.src)
      texture(p)
        .then((c) => {
          if (!cancelled)
            setImage({ key: artKey, src: c.toDataURL('image/webp', 0.92) })
        })
        .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [artKey])
  const drawings = React.useMemo(
    () =>
      (p.digital ? frames : [['正面、侧面与纹样细节']]).map(([t], i) => [
        t,
        art(sampleArt?.key === artKey ? { ...p, stamp: sampleArt } : p, i),
      ]),
    [p.i, p.sec, artKey, sampleArt],
  )
  const [packing, busy] = useState(false)
  const mdTable = (rows) =>
    rows
      .map(
        (r, i) =>
          '| ' +
          r
            .map((v) =>
              String(v)
                .replaceAll('<', '＜')
                .replaceAll('>', '＞')
                .replaceAll('](', ']（')
                .replaceAll('|', '｜')
                .replaceAll('\n', ' '),
            )
            .join(' | ') +
          ' |' +
          (i ? '' : '\n|' + ' --- |'.repeat(r.length)),
      )
      .join('\n')
  const mdFor = (brief = '') =>
    `# ${p.name.replace(/[<>\[\]\n]/g, ' ')} · 产品研发与落地评审方案 ${audit.version}\n\n${p.a.name.replace(/[<>\[\]\n]/g, ' ')} · ${p.a.code || '推演草案，须核实'} · 预算为模拟估算，按供应商回签执行。\n\n` +
    (p.aiModel || book.execution
      ? '> 本稿包含 AI 生成建议，需人工复核。\n\n'
      : '') +
    (blocked
      ? '> 仅作评审，暂停投产或上线。请先核对缺项与批准原件。\n\n'
      : '') +
    publicSections([...sections, ...add], brief)
      .map(([t, r], i) => '## ' + (i + 1) + ' ' + t + '\n\n' + mdTable(r))
      .join('\n\n') +
    '\n\n## 七天市场测款\n\n' +
    sop.join('\n\n') +
    (k < 0 ? '' : '\n\n## V2.0 改良建议\n\n' + mdTable(change(p, k)))
  const filename =
    (blocked ? '暂停投产-' : '') +
    p.name.replace(/[\\/:*?"<>|]/g, '-') +
    '-产品评审方案' +
    (k >= 0 ? '-V2.0' : '')
  function requestReview(action, run) {
    modal([
      '审核对外内容',
      <ReleaseDialog
        p={p}
        audit={audit}
        action={action}
        preview={mdFor}
        detected={flags(JSON.stringify([p.q, sections, add]))}
        proceed={(brief) => {
          if (outbound(p) || flags(brief).length) return
          modal(null)
          patch({
            auditEvent: {
              kind: '确认' + action + '范围',
              before: audit.version,
              after:
                audit.label + ' · ' + (blocked ? '仅供评审' : '核对原件后使用'),
            },
          })
          run(mdFor(brief), brief)
        }}
      />,
    ])
  }
  const download = (md) => {
    save(filename + '.md', md)
    notify('已导出 Markdown 评审稿')
  }
  const pack = async (md, brief) => {
    if (packing) return
    busy(true)
    try {
      const files = {
          'index.html': strToU8(
            handoff(
              { ...p, q: '' },
              publicSections([...sections, ...add], brief),
              sop,
              k,
              blocked,
            ),
          ),
          'budget.csv': strToU8(costing(p)),
        },
        refs = drawings.map(([title, s], i) => {
          const path = 'design-' + (i + 1) + '.svg'
          files[path] = strToU8(s)
          return '![手稿 ' + title + '](' + path + ')'
        })
      if (p.concept)
        files['concept.webp'] = Uint8Array.from(
          atob(p.concept.split(',')[1]),
          (c) => c.charCodeAt(0),
        )
      files['motif.png'] = new Uint8Array(
        await (await png(await texture(p))).arrayBuffer(),
      )
      if (!p.digital)
        files['sample.glb'] = new Uint8Array(
          await (await import('./model')).glb(p),
        )
      else files['demo.html'] = strToU8(await gameHtml(p, k === 3))

      files['brief.md'] = strToU8(
        md +
          '\n\n## 视觉设计稿\n\n纹样参考见 motif.png，图案为概念示意，需按实物重新核样。' +
          (p.digital
            ? '用浏览器单独打开 demo.html，可直接试玩核心交互。'
            : '外观模型见 sample.glb，单位为米，仅用于比例沟通。') +
          '\n\n' +
          refs.join('\n\n'),
      )
      save(filename + '.zip', zipSync(files), 'application/zip')
      notify('打包完成，解压后打开 index.html 查看交接单')
    } catch {
      notify('打包失败，可先导出文字全案，再重试视觉文件。')
    } finally {
      busy(false)
    }
  }
  async function copy(md) {
    try {
      await navigator.clipboard.writeText(md)
      notify('已复制，请按授权范围使用')
    } catch {
      const t = document.createElement('textarea')
      t.value = md
      document.body.append(t)
      t.select()
      const done = document.execCommand('copy')
      t.remove()
      if (done) notify('已复制评审方案')
      else
        modal([
          '复制全案',
          <textarea
            className="w-full h-80"
            onFocus={(e) => e.target.select()}
            readOnly
            value={md}
          />,
        ])
    }
  }
  return (
    <div className="report">
      <button className="back" onClick={() => go(1)}>
        <ArrowLeft />
        返回四款方案
      </button>
      <div className="reportLine">
        <h1>{p.name}</h1>
        <div>
          <span>
            {p.digital ? '开发预算' : '首批投入'} <b>{money(p.investment)}</b>
          </span>
          <span>预计 {p.days} 工作日</span>
        </div>
      </div>
      <p>
        产品研发与落地评审方案 · {audit.version}　/　
        {p.digital ? '数字互动' : '实体周边'}　/　预算为模拟估算
      </p>
      <GatePanel {...{ audit, p, account, book, patch, modal, go, notify }} />
      <div className={'reviewLine ' + (blocked ? '' : 'done')} id="delivery">
        <b>
          <PackageOpen />
          {p.digital ? '开发交付' : '打样交付'} ·{' '}
          {blocked ? '仅限评审' : '须核对批准原件'}
        </b>
        <button onClick={() => go(2)}>查看复核依据</button>
      </div>
      {audit.missing.length > 0 && (
        <div className="caution">
          <TriangleAlert />
          请核对文档缺口　{audit.missing.join('、')}
        </div>
      )}
      <div className="actions">
        <button onClick={benchmark}>
          <Radar />
          双维测款
        </button>
        {p.digital ? (
          <button onClick={() => openGame(modal, p, null, k === 3)}>
            <Gamepad2 />
            {k === 3 ? '试玩辅助版' : '试玩数字产品'}
          </button>
        ) : (
          <button
            onClick={() => openViewer(modal, p, null, () => gallery(p.i, p))}
          >
            <Box />
            查看 3D 样品
          </button>
        )}
        <button onClick={() => requestReview('复制', copy)}>
          <Copy />
          审核并复制对接文件
        </button>
        <button onClick={() => requestReview('下载', download)}>
          <Download />
          导出评审稿 (.md)
        </button>
        <button
          className="primary"
          disabled={packing}
          onClick={() => requestReview('打包', pack)}
        >
          <PackageOpen />
          {packing ? '正在打包…' : '审核并打包方案与视觉稿'}
        </button>
      </div>
      {p.concept && (
        <img className="kdConcept" src={p.concept} alt="经过确认的创意参考图" />
      )}
      <div className="jumpList" aria-label="全案目录">
        {(p.digital
          ? [
              '定位玩法',
              '交互分镜',
              '美术规范',
              '外包预算',
              '开发排期',
              '外包验收',
            ]
          : [
              '外观尺寸',
              '材料清单',
              '工序拆解',
              '包装防损',
              '成本预算',
              '工厂对接',
            ]
        ).map((s, i) => (
          <button
            key={s}
            onClick={() =>
              document
                .getElementById('part' + i)
                ?.scrollIntoView({ block: 'start' })
            }
          >
            {s}
          </button>
        ))}
        <button onClick={() => go(4)}>市场反馈</button>
      </div>
      {sections.map(([t, r], i) => (
        <section key={t} id={'part' + i}>
          <div className="headingReview">
            <h2>
              <em>0{i + 1}</em>
              {t}
            </h2>
            <button
              onClick={() => (i === financeIndex ? benchmark() : review(i))}
            >
              {i === financeIndex ? (
                <>
                  <Radar />
                  调整预算
                </>
              ) : (
                <>
                  <PenLine />
                  工艺批注
                </>
              )}
            </button>
          </div>
          {Object.values(book.notes || {})
            .filter((n) => n.id.startsWith(i + '-'))
            .map((n) => (
              <div
                className={
                  'reviewRow ' + (n.state === '暂停投产' ? 'danger' : '')
                }
                key={n.id}
              >
                <b>
                  {n.state}　{n.title.split(' / ').slice(1).join(' · ')}
                </b>
                <p>{n.text}</p>
                {n.state === '已采纳' && <small>原文　{n.before}</small>}
              </div>
            ))}
          {i === Number(!!p.digital) && (
            <div className={'drawings ' + (p.digital ? 'phones' : '')}>
              {drawings.map(([title, s], j) => (
                <button
                  key={title}
                  onClick={() =>
                    modal([
                      title,
                      <img
                        className="mx-auto max-h-[70vh] w-full"
                        src={img(s)}
                      />,
                    ])
                  }
                >
                  <img src={img(s)} alt={title} />
                  {p.digital ? '0' + (j + 1) + ' · ' : ''}
                  {title}
                  <Expand size={13} />
                </button>
              ))}
            </div>
          )}
          <Table rows={r} />
          {book.execution?.sections?.[i] && (
            <div className="kdQuote">
              <b>
                {book.execution.model} · {book.execution.sections[i][0]}建议
              </b>
              <p>{book.execution.sections[i][1]}</p>
            </div>
          )}
        </section>
      ))}
      <section id="feedback">
        <h2>
          <em>07</em>市场反馈与再生产
        </h2>
        <h3>7 天低成本测款</h3>
        {sop.map((t) => (
          <p key={t}>{t}</p>
        ))}
        <TestDrive p={p} book={book} patch={patch} modal={modal} />
        <FieldTest
          p={p}
          book={book}
          patch={patch}
          onIssue={(issue) => {
            setK(issue)
            requestAnimationFrame(() =>
              document
                .getElementById('v2')
                ?.scrollIntoView({ block: 'nearest' }),
            )
          }}
        />
        <h3>选择一条反馈，生成 V2.0 改良建议</h3>
        <div className="feedback">
          {issues.map((issue, j) => (
            <button
              className={j === k ? 'active' : ''}
              key={issue}
              onClick={() => {
                setK(j)
                setTimeout(
                  () =>
                    document
                      .getElementById('v2')
                      ?.scrollIntoView({ block: 'nearest' }),
                  30,
                )
              }}
            >
              {['消费者', '非遗工坊', '年轻用户', '游戏玩家'][j]} · {issue}
              <ChevronRight />
            </button>
          ))}
        </div>
        {k >= 0 && (
          <div id="v2">
            <div className="headingReview">
              <h2>V2.0 改良建议</h2>
              <button onClick={() => setK(-1)}>撤回本轮推演</button>
            </div>
            {blocked && (
              <div className="caution">
                <TriangleAlert />
                本轮仅供推演。更新方案需重新核实相关依据，由负责人决定是否再投入。
              </div>
            )}
            {p.digital && k === 3 && (
              <button
                className="replay"
                onClick={() => openGame(modal, p, null, true)}
              >
                <Gamepad2 />
                试玩 V2.0 辅助版
              </button>
            )}
            <Table rows={change(p, k)} />
            {p.a.personal && (
              <button className="kdBtn" onClick={() => remember(k)}>
                将这条反馈用于下一轮创作 <ArrowRight />
              </button>
            )}
            <div className="actions">
              <button onClick={() => requestReview('复制', copy)}>
                <Copy />
                复制更新版
              </button>
              <button onClick={() => requestReview('下载', download)}>
                <Download />
                导出含 V2.0 的评审稿
              </button>
              <button
                className="primary"
                disabled={packing}
                onClick={() => requestReview('打包', pack)}
              >
                <PackageOpen />
                {packing ? '正在打包…' : '审核并打包更新版'}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
function ArchiveView({ a, modal, preview, pattern, stamp, q }) {
  const items = [
    ['核心工艺', PenTool, a.process, a.steps],
    ['传统材质', Layers3, a.material, a.mats],
    ['经典纹样', Flower, a.pattern, a.motifs],
  ]
  const known = a.id >= 0
  const cover = known
    ? null
    : a.docs?.find((d) => d.src)?.src || textile(a, a.motifs[0])?.src
  return (
    <>
      <div className={'hero hero' + a.id}>
        <div
          className="heroArt"
          style={cover ? { background: '#f9f4e8' } : undefined}
        >
          {cover && <img className="kdHero" src={cover} alt="专属图案" />}
        </div>
        <div className="heroTools">
          <GuideButton a={a} modal={modal} />
          <button onClick={() => preview()}>
            <Box />
            3D 展厅 · 12 款
          </button>
        </div>
        <div className="relative">
          <div className="flex items-center gap-3">
            <b>
              {a.personal ? '我的知识库' : known ? '国家级非遗' : '名称推演'}
            </b>
            <span>{a.type}</span>
          </div>
          <h1 className={a.name.length > 7 ? 'long' : ''}>{a.name}</h1>
          <p>{a.alias}</p>
          <div className="meta">
            <MapPin />
            {a.place}
            {known && (
              <>
                <i />
                <Archive />
                {a.code}
                <i />
                <CalendarDays />
                {a.year} 年入选
              </>
            )}
          </div>
        </div>
      </div>
      <Showcase a={a} q={q} stamp={stamp} open={preview} />
      <div className="sectionTitle">
        <h2>
          <BookOpen />
          非遗档案解码
        </h2>
        <button className="patternPicker" onClick={pattern}>
          {stamp ? (
            <span style={motifStyle({ a, motif: stamp.name, stamp, i: 0 })} />
          ) : (
            <ImagePlus />
          )}
          {stamp ? stamp.name : '选用纹样'}
        </button>
        <button
          onClick={() =>
            modal([
              '完整非遗档案',
              <div className="details">
                <h2>{a.title}</h2>
                <p>
                  {a.place} · {a.type} · {a.code || a.alias}
                </p>
                {items.map(([title, , desc, list]) => (
                  <div key={title}>
                    <h3>{title}</h3>
                    <p>{list.join(' · ')}</p>
                    <p>{desc}</p>
                  </div>
                ))}
                <h3>设计参考色</h3>
                <div className="flex gap-2 flex-wrap">
                  {a.colors.map((c) => (
                    <span key={c}>
                      <div style={{ background: c, height: 25 }} />
                      {c}
                    </span>
                  ))}
                </div>
                <h3>文化禁忌与使用建议</h3>
                <p>{a.warning}</p>
                {known && (
                  <a
                    target="_blank"
                    rel="noreferrer"
                    href={
                      'https://www.ihchina.cn/project_details/' +
                      a.url +
                      '.html'
                    }
                  >
                    中国非物质文化遗产网 · 名录原文 <ExternalLink />
                  </a>
                )}
              </div>,
            ])
          }
        >
          查看完整档案
          <ChevronRight />
        </button>
      </div>
      <div className="cards">
        {items.map(([title, Icon, body, list], i) => (
          <article key={title}>
            <div
              style={
                cover
                  ? {
                      backgroundImage:
                        'url("' +
                        (i === 0 ? cover : textile(a, a.motifs[i], i)?.src) +
                        '")',
                      backgroundSize: 'cover',
                      backgroundPosition: '50% ' + (i * 38 + 12) + '%',
                    }
                  : { '--color': a.colors[i], '--pos': i * 50 + '%' }
              }
              className={'photo photo' + a.id + ' part' + i}
            />
            <div className="cardBody">
              <h3>
                <Icon />
                {title}
              </h3>
              <p>{body}</p>
              <div className="tags">
                {(i === 0 && a.id === 0
                  ? ['掐丝', '点蓝', '烧蓝']
                  : list.slice(0, 3)
                ).map((l) => (
                  <span key={l}>{l}</span>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="notice">
        <ShieldCheck />
        <div>
          <strong>文化禁忌与使用建议</strong>
          <p>{a.warning}</p>
        </div>
      </div>
    </>
  )
}
function Brand() {
  return (
    <div className="brand">
      <svg viewBox="0 0 40 40" width="39" height="39">
        <rect width="40" height="40" rx="8" fill="#C83E37" />
        <path
          d="M7 9h9V6m8 0v3h9M7 15h9v15l-5 4M24 15h9M24 15v17h9v-6M7 21h9m-9 6h8m9-6h9M20 6v28"
          fill="none"
          stroke="#fff9ef"
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
      非遗造物局
    </div>
  )
}
function App({ dashboard, account, exit }) {
  const [work, enter] = useState(account.quickDemo === true),
    [threads, thread] = useState([])
  const [library, setLibrary] = useState(account.data)
  const models = useStudioModels(account, work)
  const modelAccount = {
    ...account,
    session: models.session,
    localFirst: !models.active,
  }
  const [form, F] = useState(() => {
      const saved = account.data.docs.filter((d) =>
        account.data.selected.includes(d.id),
      )
      return saved.length
        ? {
            ...defaults,
            name: saved[0].craft,
            q: account.initialWish || '',
            sourceIds: account.data.selected,
            memory: account.data.profile['craft:' + saved[0].craft] || '',
          }
        : { ...defaults, q: account.initialWish || '' }
    }),
    [step, setStep] = useState(0),
    [sheet, setSheet] = useState(false),
    [expanded, setExpanded] = useState(false),
    [selected, P] = useState(-1),
    [records, setRecords] = useState(account.data.records),
    [open, O] = useState(false),
    [pop, M] = useState(null),
    [toast, T] = useState(''),
    [edit, E] = useState(false)
  const [history, H] = useState(account.data.history)
  const safe = useSafe(account, library, history, records, exit)
  const timer = useRef(),
    main = useRef(),
    drawer = useRef(null),
    search = useRef(),
    dialog = useRef()
  const { name, q, mode, rev } = form
  const source = React.useMemo(() => basis(library, form), [library, form])
  const a = source.archive
  const shown = !!(work && a && step && sheet)
  const historyOpen = () =>
    M(['生成记录', <Log items={history} load={restore} forget={forget} />])
  const hide = () => {
    setSheet(false)
    setExpanded(false)
    if (window.matchMedia('(pointer:fine)').matches)
      requestAnimationFrame(() =>
        document
          .querySelector('.d7composer textarea')
          ?.focus({ preventScroll: true }),
      )
  }
  function S(next) {
    setStep(next)
    setSheet(!!next)
    if (!next) setExpanded(false)
  }
  useEffect(() => {
    if (!shown || pop) return
    const escape = (e) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
        e.preventDefault()
        hide()
      }
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [shown, pop])
  useEffect(() => {
    thread([])
  }, [
    source.docs
      .map((d) =>
        JSON.stringify([
          d.id,
          d.text,
          d.steps,
          d.limits,
          d.motifs,
          d.materials,
          d.title,
          d.rights,
          d.external,
        ]),
      )
      .join('|'),
  ])
  const original = React.useMemo(
    () =>
      !a
        ? []
        : plans(
            a,
            mode,
            [q, a.memory].filter(Boolean).join('，'),
            rev,
            form.stamp,
            form.focus,
            !form.catalog,
          ).map((p) => ({ ...p, q, ...form.ideas?.[p.i] })),
    [form, a],
  )
  const scope = (x) =>
    JSON.stringify([
      x.name.trim(),
      x.mode,
      x.q,
      x.rev,
      x.focus,
      x.stamp ? [x.stamp.id, x.stamp.name, !!x.stamp.external] : undefined,
      x.sourceIds || [],
      x.ideaId,
      x.memory || '',
    ])
  const key = (j) => JSON.stringify([scope(form), original[j].i])
  function applyLibrary(next, craft, generate) {
    const changed = library.docs
      .filter(
        (d) =>
          JSON.stringify(d) !==
          JSON.stringify(next.docs.find((e) => e.id === d.id)),
      )
      .map((d) => d.id)

    const affected = (x) => x.sourceIds?.some((id) => changed.includes(id))
    H((h) => h.filter((x) => !affected(x)))
    setRecords((r) =>
      Object.fromEntries(
        Object.entries(r).filter(([k]) => {
          const x = JSON.parse(JSON.parse(k)[0])
          return !affected({ name: x[0], sourceIds: x[6] })
        }),
      ),
    )
    const profile = Object.fromEntries(
      Object.entries(next.profile).filter(([k]) =>
        next.docs.some((d) => 'craft:' + d.craft === k),
      ),
    )
    setLibrary({ ...next, history: [], records: {}, profile })
    F({
      ...defaults,
      name: craft || name || '',
      stamp:
        (craft || name) === name &&
        !affected(form) &&
        JSON.stringify(form.sourceIds) === JSON.stringify(next.selected)
          ? form.stamp
          : undefined,
      q,
      mode,
      sourceIds: next.selected,
      memory: profile['craft:' + craft] || '',
    })
    M(null)
    P(-1)
    const active = basis(
      { ...next, profile },
      {
        name: craft || name,
        sourceIds: next.selected,
        q,
        mode,
        memory: profile['craft:' + craft] || '',
      },
    )
    S(generate && active.archive && work ? 1 : 0)
    if (!active.archive) enter(false)
    notify(
      craft
        ? '已引用 ' + next.selected.length + ' 篇资料 · ' + craft
        : '已更新工作室',
    )
  }
  function knowledge(tab) {
    M([
      '我的知识库',
      <Knowledge
        value={{ ...library, selected: source.docs.map((d) => d.id) }}
        query={q}
        account={account}
        apply={applyLibrary}
        exit={safe.lock}
        initial={tab}
      />,
      'knowledgeDialog',
    ])
  }
  function startCreative({ text, mode: direction, done } = {}) {
    if (!a) {
      notify('请先补充' + source.missing.join('、'))
      return
    }
    if (!name.trim()) {
      notify('请输入非遗名称')
      return
    }
    const next = text
      ? {
          ...form,
          q: [q, text].filter(Boolean).join('，').slice(-300),
          mode: direction,
          rev: 0,
          focus: undefined,
          catalog: 3,
          ideas: undefined,
          ideaId: undefined,
        }
      : form
    const archive = text ? basis(library, next).archive : a
    const candidates = text
      ? plans(
          archive,
          next.mode,
          [next.q, archive.memory].filter(Boolean).join('，'),
          0,
          next.stamp,
        ).map((p) => ({ ...p, q: next.q }))
      : original
    function apply(ideas) {
      F(ideas ? { ...next, ideas, ideaId: crypto.randomUUID() } : next)
      done?.()
      M(null)
      P(-1)
      go(1)
      notify(
        ideas
          ? '已采用创意，原计划保留在生成记录中'
          : '已用本机规则整理四款方案',
      )
    }
    M([
      '创意提案 · 核对使用范围',
      <CreativeReview
        account={modelAccount}
        localFirst={modelAccount.localFirst}
        a={archive}
        plans={candidates}
        localDraft={() => apply(null)}
        onApply={apply}
      />,
      'knowledgeDialog',
    ])
  }
  function showCites(doc) {
    M([
      '方案依据 · 仅工作室内可见',
      <CitePanel
        docs={doc ? [doc] : a.docs}
        query={doc ? '' : q}
        initial={doc ? null : a.evidence}
      />,
      'knowledgeDialog',
    ])
  }
  const books = original.map((p, i) => records[key(i)] || {})
  const list = original.map((p, i) => adjust(p, books[i].pricing))
  useEffect(() => {
    if (selected >= 0 && !books[selected]?.caseId)
      patchBook(selected, {
        auditEvent: {
          kind: '选定方案并开始复核',
          before: original[selected].aiModel || '规则推演',
          after: original[selected].name,
        },
      })
  }, [selected, form])
  function patchBook(j, entry) {
    const storeKey = key(j)
    setRecords((old) => {
      const saved = { ...old }
      delete saved[storeKey]
      return {
        ...Object.fromEntries(Object.entries(saved).slice(-59)),
        [storeKey]: revise(
          old[storeKey] || {},
          entry,
          account.guest ? '访客演练' : account.name,
        ),
      }
    })
  }
  useEffect(() => {
    if (step > 0) {
      H((prev) => {
        const h = [
          form,
          ...prev.filter((x) => JSON.stringify(x) !== JSON.stringify(form)),
        ].slice(0, 15)
        return h
      })
    }
  }, [step, form])
  function benchmark(j) {
    openBench(M, original, j, books, (index, pricing) => {
      patchBook(index, { pricing })
      M(null)
      choose(index)
      notify('测款参数已更新，已同步全案')
    })
  }
  function notify(t) {
    T(t)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => T(''), 2400)
  }
  function update(x) {
    if (x.stamp?.src && !x.stamp.external) {
      H((prev) =>
        prev.map((entry) =>
          entry.stamp?.src === x.stamp.src
            ? { ...entry, stamp: { ...entry.stamp, external: false } }
            : entry,
        ),
      )
    }
    if (x.sourceIds) setLibrary((prev) => ({ ...prev, selected: x.sourceIds }))
    F({
      ...form,
      focus: undefined,
      catalog: 3,
      ...x,
      ideas: undefined,
      ideaId: undefined,
      ...(x.name !== undefined
        ? {
            stamp: undefined,
            memory: library.profile['craft:' + x.name.trim()] || '',
            sourceIds:
              x.sourceIds ??
              library.docs
                .filter(
                  (d) =>
                    d.craft === x.name.trim() &&
                    library.selected.includes(d.id),
                )
                .map((d) => d.id),
          }
        : {}),
      rev: 0,
    })
    S(0)
    P(-1)
    main.current.scrollTop = 0
  }
  function go(s, index = selected) {
    if (s && !a) {
      notify('请先补充' + source.missing.join('、'))
      return
    }
    if (!s) {
      enter(true)
      hide()
      return
    }
    if (s >= 2 && index < 0) {
      notify('请先选择一款产品方案')
      s = 1
    }

    S(s)
    E(false)
    O(false)
    requestAnimationFrame(() => {
      if (s === 4) document.getElementById('feedback')?.scrollIntoView()
      else if (s === 3) document.getElementById('delivery')?.scrollIntoView()
      else main.current.scrollTop = 0
    })
  }
  function restore(x) {
    if (!basis(library, x).archive) {
      notify('原资料不完整，请重新选择本项目资料')
      F({ ...defaults, name: x.name })
      S(0)
      P(-1)
      M(null)
      enter(false)
      return
    }
    enter(true)
    F(x)
    P(-1)
    S(1)
    O(false)
    E(false)
    M(null)
    main.current.scrollTop = 0
  }
  function forget(x) {
    const h = history.filter((entry) => entry !== x)
    H(h)
    setRecords((all) =>
      Object.fromEntries(
        Object.entries(all).filter(([k]) => JSON.parse(k)[0] !== scope(x)),
      ),
    )
    if (JSON.stringify(x) === JSON.stringify(form)) {
      F(defaults)
      enter(false)
      S(0)
      P(-1)
      main.current.scrollTop = 0
    }
    M(null)
    notify('已移除此组记录')
  }
  function choose(j) {
    P(j)
    go(2, j)
  }
  function gallery(initial, origin) {
    const starting =
      initial ?? form.focus ?? (original[0].i >= 8 ? original[0].i : 8)
    const pattern =
      origin?.stamp ||
      form.stamp ||
      (origin
        ? { id: 'ref' + a.motifs.indexOf(origin.motif), name: origin.motif }
        : null)
    openGallery(M, a, q, pattern, starting, (product, chosen) => {
      M(null)
      const current = !name.trim()
        ? -1
        : list.findIndex(
            (item) => item.i === product.i && item.motif === product.motif,
          )
      if (current >= 0) {
        choose(current)
        return
      }
      F({
        ...form,
        name: name.trim() || a.name,
        mode: mode === 2 ? 1 : mode,
        rev: 0,
        catalog: 3,
        focus: product.i,
        ideas: undefined,
        ideaId: undefined,
        stamp: chosen || undefined,
      })
      O(false)
      E(false)
      P(0)
      S(2)
      requestAnimationFrame(() => {
        main.current.scrollTop = 0
      })
    })
  }
  useEffect(() => {
    if (pop) {
      dialog.current.showModal()
      dialog.current.scrollTop = 0
    } else dialog.current.close()
  }, [pop])
  return (
    <>
      {dashboard && <Analytics Brand={Brand} />}
      <div
        className={'s7head' + (work ? ' studioHead' : '')}
        hidden={dashboard}
      >
        {work && <DrawerTrigger drawer={drawer} />}
        {account.quickDemo ? (
          <a href={location.pathname} aria-label="返回造物局首页">
            <Brand />
          </a>
        ) : (
          <Brand />
        )}
        {work ? (
          <button
            className="whichProject"
            title="项目与流程"
            onClick={() => openDrawer(drawer)}
          >
            <b>{name || '我的工作台'}</b>
            <ChevronDown />
          </button>
        ) : (
          <small>新建项目</small>
        )}
        <div>
          <button aria-label="生成记录" title="生成记录" onClick={historyOpen}>
            <History />
            <span>生成记录</span>
          </button>
          <button
            aria-label={
              account.guest
                ? '登录工作室'
                : account.cloud
                  ? '云端工作室'
                  : '本机工作室'
            }
            onClick={() =>
              account.guest
                ? safe.lock()
                : M([
                    '工作室与备份',
                    <AccountMenu account={account} safe={safe} />,
                  ])
            }
          >
            <UserRound />
            <span>
              {account.guest
                ? '登录工作室'
                : account.cloud
                  ? '云端工作室'
                  : '本机工作室'}
            </span>
          </button>
          {!account.guest && (
            <button aria-label="锁定并返回展厅" onClick={safe.lock}>
              <LockKeyhole />
            </button>
          )}
        </div>
      </div>
      <div
        hidden={dashboard}
        className={
          'workspace w7space start7 ' +
          (work ? 'paperWorkbench ' : '') +
          (shown ? 'withOutput ' : '') +
          (expanded && shown ? 'focusOutput ' : '')
        }
      >
        <main className={work ? 'studioMain' : ''}>
          <Workflow
            models={models}
            drawerState={{
              drawer,
              step,
              shown,
              selected,
              resume: () => setSheet(true),
              historyOpen,
              product: list[selected]?.name,
            }}
            {...{
              work,
              enter,
              form,
              source,
              library,
              account,
              knowledge,
              go,
              update,
              notify,
              threads,
              thread,
            }}
            apply={applyLibrary}
            modal={M}
            login={safe.lock}
            cite={showCites}
            model={startCreative}
          />
          <div
            className="outputSurface"
            hidden={!shown}
            role="region"
            aria-label="创作结果"
          >
            <SheetBar
              drawer={drawer}
              go={go}
              step={step}
              full={expanded}
              setFull={setExpanded}
              hide={hide}
            />
            <div ref={main} className="outputScroll">
              {a && step > 0 && (
                <div className="content" key={step >= 2 ? 2 : step}>
                  {safe.error && (
                    <div className="kdAlert">
                      {safe.error}　<button onClick={safe.backup}>备份</button>
                      　<button onClick={safe.persist}>重试</button>
                    </div>
                  )}
                  {step === 1 ? (
                    <>
                      <div className="sectionTitle">
                        <h2>{a.name} · 产品方案对比</h2>
                        <button
                          className="gateAI"
                          onClick={() => startCreative()}
                        >
                          <Sparkles />
                          {models.active ? 'Astra 创作' : '大模型创作'}
                        </button>
                        <button
                          className="testButton"
                          onClick={() => benchmark(0)}
                        >
                          <Radar />
                          双维测款
                        </button>
                        <button
                          onClick={() => {
                            F({
                              ...form,
                              catalog: 3,
                              ideas: undefined,
                              ideaId: undefined,
                              focus: undefined,
                              rev: rev + 1,
                            })
                            P(-1)
                            notify(
                              form.stamp
                                ? '已保留所选纹样，更新提案组合'
                                : '已更新产品组合与主纹',
                            )
                          }}
                        >
                          <Shuffle />
                          换一组
                        </button>
                      </div>
                      <p>
                        {q || '自由探索'}　·　
                        {list.filter((x) => !x.digital).length} 款实体 /{' '}
                        {list.filter((x) => x.digital).length} 款数字
                      </p>
                      <LevelStrip modal={M} />
                      <div className="choices">
                        {list.map((p, j) => (
                          <article key={p.i}>
                            <div className="concept">
                              {!p.digital && (
                                <button
                                  className="preview"
                                  onClick={() =>
                                    openViewer(
                                      M,
                                      p,
                                      () => {
                                        M(null)
                                        choose(j)
                                      },
                                      () => gallery(p.i, p),
                                    )
                                  }
                                >
                                  <Box />
                                  3D 样品
                                </button>
                              )}
                              <span>
                                {p.digital ? '虚拟数字 / 游戏' : '现实实体产品'}
                              </span>
                              {p.digital && (
                                <button
                                  className="preview"
                                  onClick={() =>
                                    openGame(
                                      M,
                                      p,
                                      () => {
                                        M(null)
                                        choose(j)
                                      },
                                      () => gallery(p.i, p),
                                    )
                                  }
                                >
                                  <Gamepad2 />
                                  试玩
                                </button>
                              )}
                              <button
                                className="cardSample"
                                aria-label={'预览' + p.name}
                                onClick={() => {
                                  const action = () => {
                                    M(null)
                                    choose(j)
                                  }
                                  p.digital
                                    ? openGame(M, p, action)
                                    : openViewer(M, p, action, () =>
                                        gallery(p.i, p),
                                      )
                                }}
                              >
                                <Sample p={p} />
                              </button>
                            </div>
                            <div className="cardBody">
                              <small>
                                0{j + 1}　{p.pos}
                              </small>
                              <h3>{p.name}</h3>
                              {p.aiModel && (
                                <small>{p.aiModel} · 模型创意</small>
                              )}
                              <p>{p.sell}</p>
                              <h4>非遗融合</h4>
                              <p>{p.link}</p>
                              {p.refId && (
                                <button
                                  className="kdRef"
                                  onClick={() =>
                                    showCites(
                                      a.docs.find(
                                        (d) =>
                                          d.id === (p.ideaDocId || p.refId),
                                      ),
                                    )
                                  }
                                >
                                  <Quote />
                                  {a.docs.find(
                                    (d) => d.id === (p.ideaDocId || p.refId),
                                  )?.period || '查原文'}{' '}
                                  · 设计依据
                                </button>
                              )}
                              <h4>目标客群</h4>
                              <p>{p.target}</p>
                              <div className="cost">
                                {p.digital ? '开发预算' : '单件成本'}{' '}
                                <strong>{money(p.cost)}</strong>
                              </div>
                              <Score p={p} onClick={() => benchmark(j)} />
                              <button
                                title="选定此方案，生成产品研发与落地评审方案"
                                onClick={() => choose(j)}
                              >
                                选定此方案，进入评审
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                    </>
                  ) : (
                    <Report
                      key={key(selected)}
                      account={modelAccount}
                      remember={(k) => {
                        const pref = [
                          '低成本小批量，优先降低单价',
                          '减少手工，简化装配，尽量可拆换',
                          '适合年轻人拍照分享的随身小物',
                          '互动游戏更简单，延长时限',
                        ][k]
                        applyLibrary(
                          {
                            ...library,
                            selected: form.sourceIds || library.selected,
                            profile: {
                              ...library.profile,
                              ['craft:' + a.name]: [a.memory, pref]
                                .filter(Boolean)
                                .join('，')
                                .slice(-480),
                            },
                          },
                          a.name,
                          true,
                        )
                      }}
                      gallery={gallery}
                      p={list[selected]}
                      book={books[selected]}
                      patch={(entry) => patchBook(selected, entry)}
                      benchmark={() => benchmark(selected)}
                      go={go}
                      notify={notify}
                      modal={M}
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
      <dialog
        className={pop?.[2] || ''}
        ref={dialog}
        onCancel={() => M(null)}
        onClick={(e) => {
          if (e.target === dialog.current) M(null)
        }}
      >
        {pop && (
          <div>
            <div className="sectionTitle">
              <h2>{pop[0]}</h2>
              <button aria-label="关闭" onClick={() => M(null)}>
                <X />
              </button>
            </div>
            {pop[1]}
          </div>
        )}
      </dialog>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  )
}
const root = createRoot(document.getElementById('root'))
const title = document.title
function display() {
  const p = parseTrial(location.hash)
  const dashboard = location.hash === '#analytics'
  if (!p)
    document.title = dashboard
      ? '用户活跃与效率 · 非遗造物局（模拟数据）'
      : title
  root.render(
    p ? (
      <TryPage key={location.hash} p={p} />
    ) : (
      <StudioShell App={App} Brand={Brand} dashboard={dashboard} />
    ),
  )
}
display()
window.addEventListener('hashchange', display)
