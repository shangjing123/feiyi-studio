import React, { useState, useMemo, useEffect, useRef } from 'react'
import {
  Plus,
  BookOpenText,
  Link2,
  FileUp,
  ArrowRight,
  Trash2,
  Pencil,
  RefreshCw,
  LockKeyhole,
  FolderOpen,
  Quote,
} from 'lucide-react'
import { retrieve, samplePapers, extract } from './knowledge'
import { readFile, readLink, demoURL, still, transcribe } from './importFiles'
const fields = {
  title: '资料标题',
  craft: '非遗名称',
  author: '作者 / 传承人',
  period: '论坛期次',
  materials: '材料',
  steps: '操作步骤',
  motifs: '纹样 / 母题',
  style: '色彩与美学',
  limits: '禁忌与工艺红线',
}
const short = (u) => {
  try {
    return new URL(u).hostname
  } catch {
    return '示例论坛'
  }
}
const rights = ['仅供内部研究', '已获产品开发授权', '虚构示例 · 仅供试样']
const sample = () => samplePapers.map((d) => ({ ...d }))
const label = (d) =>
  [d.period, d.author].filter(Boolean).join(' · ') || '个人资料'
const dataKey = (d) => d.source || d.id

export function CitePanel({ docs, query, initial }) {
  const [q, type] = useState(query || '')
  const evidence = useMemo(
    () => (q === query && initial ? initial : retrieve(docs, q, 10)),
    [q, docs],
  )
  return (
    <div className="kdStack">
      <label className="kdLabel">
        在选定的 {docs.length} 份资料里查找依据
        <input
          value={q}
          onChange={(e) => type(e.target.value)}
          placeholder="例如　薄篾厚度、压边、试片"
        />
      </label>
      <div className="kdNote">
        按中文词片检索相关段落。以下正文只在工作室内查看，页码对应 PDF
        或幻灯片，其他资料按段定位。
      </div>
      {evidence
        .filter((c) => !q.trim() || c.score > 0)
        .map(({ doc, raw, page, n }, i) => (
          <div key={i} className="kdQuote">
            <b>
              <Quote /> {doc.title}
            </b>
            <small>
              {label(doc)}　/　
              {doc.text.includes('\f') ? '第 ' + page + ' 页 · ' : ''}第 {n} 段
            </small>
            <p>{raw}</p>
          </div>
        ))}
      {!evidence.some((c) => !q.trim() || c.score > 0) && (
        <p>未检索到相关文章。换个材料名或工序试试。</p>
      )}
    </div>
  )
}
function Player({ media }) {
  const [url, set] = useState('')
  useEffect(() => {
    const src = URL.createObjectURL(media)
    set(src)
    return () => URL.revokeObjectURL(src)
  }, [media])
  return media.type.startsWith('video') ? (
    <video src={url} controls playsInline />
  ) : (
    <audio src={url} controls />
  )
}
export function Knowledge({ value, account, apply, exit, query, initial }) {
  const [lib, replace] = useState(value),
    [tab, show] = useState(initial || (!value.docs.length ? 'add' : 'docs'))
  const [input, type] = useState(''),
    [url, setUrl] = useState(''),
    [text, setText] = useState(''),
    [file, setFile] = useState(null)
  const [busy, wait] = useState(''),
    [error, warn] = useState(''),
    [directory, list] = useState(null),
    [filter, author] = useState(''),
    [picked, tick] = useState([])
  const [queue, push] = useState([]),
    [index, open] = useState(0),
    [consent, allow] = useState(false),
    [sec, time] = useState(0)
  const [title, setTitle] = useState('')
  const dirty = useRef(false)
  const current = queue[index],
    doc = current?.doc
  const selected = lib.docs.filter((d) => lib.selected.includes(d.id))
  const jump = () =>
    requestAnimationFrame(() => {
      const dialog = document.querySelector('dialog[open]')
      if (dialog) dialog.scrollTop = 0
    })
  function nav(t) {
    show(t)
    warn('')
    jump()
  }
  function mutate(next) {
    dirty.current = true
    replace(next)
  }
  function stage(entries) {
    push(entries)
    open(0)
    allow(false)
    time(0)
    nav('review')
  }
  function edit(values) {
    push((rows) =>
      rows.map((row, i) =>
        i === index
          ? { ...row, doc: { ...row.doc, external: false, ...values } }
          : row,
      ),
    )
  }
  async function run(work) {
    if (busy) return
    warn('')
    try {
      wait('正在读取…')
      await work()
    } catch (e) {
      warn(e.message || '读取失败，请粘贴正文。')
    } finally {
      wait('')
    }
  }
  function scan(link = url, dir = false, filterBy = '') {
    run(async () => {
      const result = await readLink(link, account)
      if (dir || !result.doc) {
        if (!result.links?.length)
          throw Error('未找到文章链接。可选择读取单篇或粘贴正文。')
        const old = lib.docs.map(dataKey)
        const entries = result.links
        list({ url: link, entries })
        author(filterBy)
        tick(
          entries
            .filter(
              (x) =>
                !old.includes(x.href) &&
                (!filterBy ||
                  [x.author, x.title, x.row].join('').includes(filterBy)),
            )
            .slice(0, 12)
            .map((x) => x.href),
        )
        nav('directory')
      } else stage([result])
    })
  }
  function readBatch() {
    run(async () => {
      const entries = directory.entries.filter((x) => picked.includes(x.href)),
        result = [],
        failed = []
      if (entries.length > 12) throw Error('每批最多核对 12 篇。')
      for (const item of entries) {
        wait(
          '正在读取 ' +
            (result.length + failed.length + 1) +
            ' / ' +
            entries.length,
        )
        try {
          const row = await readLink(item.href, account)
          if (!row.doc?.text && !row.doc?.src) throw Error()
          result.push({
            ...row,
            doc: {
              ...row.doc,
              period: row.doc.period || item.period,
              author: row.doc.author || item.author,
              source: item.href,
            },
          })
        } catch {
          failed.push(item.title)
        }
      }
      if (!result.length) throw Error('所选文章不可读取，请逐篇上传或粘贴。')
      const source = { url: directory.url, filter }
      mutate({
        ...lib,
        sources: [
          source,
          ...lib.sources.filter((s) => s.url !== source.url),
        ].slice(0, 30),
      })
      stage(result)
      if (failed.length) warn('以下文章需手动导入　' + failed.join('、'))
    })
  }
  function store(generate) {
    const drafts = queue.map((r) => r.doc)
    const invalid = drafts.findIndex(
      (d) => !d.title.trim() || !d.craft.trim() || (!d.text.trim() && !d.src),
    )
    if (invalid >= 0) {
      open(invalid)
      warn('请填写标题、非遗名称和正文或纹样。')
      return
    }
    if (!consent) {
      warn('请核对资料并确认使用范围。')
      return
    }
    const nextDocs = lib.docs.slice(),
      added = []
    for (let d of drafts) {
      const j = nextDocs.findIndex(
        (x) =>
          x.id === d.id ||
          (d.source && x.source === d.source) ||
          (x.title === d.title && x.text === d.text),
      )
      const next = {
        ...d,
        craft: d.craft.trim(),
        id: j >= 0 ? nextDocs[j].id : d.id,
      }
      if (j >= 0) nextDocs[j] = next
      else nextDocs.push(next)
      added.push(next)
    }
    const craft = added[0].craft
    const next = {
      ...lib,
      docs: nextDocs,
      selected: nextDocs
        .filter(
          (x) =>
            x.craft === craft &&
            (lib.selected.includes(x.id) || added.includes(x)),
        )
        .map((x) => x.id),
    }
    apply(next, craft, generate)
  }
  const choose = (d, on) =>
    mutate({
      ...lib,
      selected: on
        ? [
            ...selected.filter((e) => e.craft === d.craft).map((e) => e.id),
            d.id,
          ]
        : lib.selected.filter((id) => id !== d.id),
    })
  const matches = lib.docs.filter((d) =>
    [d.title, d.craft, d.author, d.period, d.text, d.steps]
      .join('')
      .toLowerCase()
      .includes(input.toLowerCase()),
  )
  const visible = directory?.entries.filter((x) =>
    [x.title, x.author, x.row, x.period]
      .join('')
      .toLowerCase()
      .includes(filter.toLowerCase().trim()),
  )
  const login = account.guest ? (
    <button className="kdBtn fill" onClick={() => exit()}>
      <LockKeyhole />
      登录后导入个人资料
    </button>
  ) : null
  return (
    <div className="kdStack kdLibrary">
      <div className="kdTabs">
        {[
          ['docs', '我的资料 · ' + lib.docs.length],
          ['add', '导入资料'],
          ['cite', '检索原文'],
          ['mind', '创作偏好'],
        ].map(([k, t]) => (
          <button
            key={k}
            className={tab === k ? 'chosen' : ''}
            onClick={() => nav(k)}
          >
            {t}
          </button>
        ))}
        {queue.length > 0 && (
          <button
            className={tab === 'review' ? 'chosen' : ''}
            onClick={() => nav('review')}
          >
            待核对 {queue.length}
          </button>
        )}
      </div>
      {tab === 'docs' && (
        <>
          <div className="kdRow">
            <input
              value={input}
              onChange={(e) => type(e.target.value)}
              placeholder="搜索作者、期次、技艺或正文"
            />
            <button className="kdBtn fill" onClick={() => nav('add')}>
              <Plus />
              添加资料
            </button>
          </div>
          {lib.sources.map((s) => (
            <div className="kdRow between kdNote" key={s.url}>
              <span>
                {s.url === demoURL ? '虚构论坛' : short(s.url)} ·{' '}
                {s.filter || '全部作者'}
              </span>
              <button onClick={() => scan(s.url, true, s.filter)}>
                <RefreshCw />
                检查新一期
              </button>
            </div>
          ))}
          {!matches.length && (
            <div className="kdBlank">
              <FolderOpen />
              {lib.docs.length
                ? '没有匹配的资料'
                : '导入文章、论坛目录或作品，建立自己的技艺档案。'}
            </div>
          )}
          {matches.map((d) => (
            <div
              key={d.id}
              className={
                'kdDoc ' + (lib.selected.includes(d.id) ? 'active' : '')
              }
            >
              <input
                type="checkbox"
                aria-label={'引用 ' + d.title}
                checked={lib.selected.includes(d.id)}
                onChange={(e) => choose(d, e.target.checked)}
              />
              {d.src ? <img src={d.src} alt="样本" /> : <BookOpenText />}
              <div>
                <small>
                  {d.craft}　/　{label(d)}
                </small>
                <strong>{d.title}</strong>
                <small>
                  {d.rights} · {d.text.length} 字　{d.sample ? '虚构' : ''}
                </small>
              </div>
              <button onClick={() => stage([{ doc: d }])}>
                <Pencil />
                核对
              </button>
              <button
                aria-label={'移除 ' + d.title}
                onClick={() => {
                  if (
                    confirm(
                      '移除此资料后将同时清除引用它的旧方案与对应批注。点击保存后生效。',
                    )
                  )
                    mutate({
                      ...lib,
                      docs: lib.docs.filter((x) => x.id !== d.id),
                      selected: lib.selected.filter((id) => id !== d.id),
                    })
                }}
              >
                <Trash2 />
              </button>
            </div>
          ))}
          <div className="kdNote">
            同一门技艺可多篇合用。
            {selected.length
              ? '当前引用 ' +
                selected.length +
                ' 篇「' +
                selected[0].craft +
                '」。'
              : '未引用私人资料，使用内置档案。'}
            {dirty.current ? ' 有更改待保存。' : ''}
          </div>
          <div className="kdRow end">
            <button
              className="kdBtn"
              onClick={() => apply(lib, selected[0]?.craft, false)}
            >
              保存并查看档案
            </button>
            <button
              className="kdBtn fill"
              disabled={!selected.length}
              onClick={() => apply(lib, selected[0]?.craft, true)}
            >
              生成 4 款方案 <ArrowRight />
            </button>
          </div>
          {login}
        </>
      )}
      {tab === 'add' && (
        <>
          <div className="kdDemo">
            <div>
              <strong>三期学术论坛 · 虚构示例</strong>
              <small>林知遥的江南竹编，从薄篾透光到无胶拆换。</small>
            </div>
            <button
              className="kdBtn"
              onClick={() => {
                setUrl(demoURL)
                scan(demoURL, true)
              }}
            >
              试读目录
            </button>
            <button
              className="kdBtn"
              onClick={() => stage(sample().map((doc) => ({ doc })))}
            >
              载入三篇
            </button>
          </div>
          {login || (
            <>
              <label className="kdLabel">
                <span>
                  <Link2 /> 公开文章或论坛目录
                </span>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://…  文章、栏目目录或公开文档地址"
                />
              </label>
              <div className="kdNote">
                {account.cloud
                  ? '读取时仅将所填公开链接提交给站点中转。请求不带论坛的登录状态。'
                  : '本机模式由浏览器直接读取允许跨站访问的链接。'}{' '}
                请勿粘贴含私密令牌的地址。需要登录、动态加载或无法读取的文章请改用文件或正文。
              </div>
              <div className="kdRow">
                <button
                  className="kdBtn fill"
                  onClick={() => scan()}
                  disabled={!url.trim() || !!busy}
                >
                  读取单篇
                </button>
                <button
                  className="kdBtn"
                  disabled={!url.trim() || !!busy}
                  onClick={() => scan(url, true)}
                >
                  识别目录与期次
                </button>
              </div>
              <div className="kdDivider" />
              <label className="kdLabel">
                <span>
                  <FileUp /> 从设备读取
                </span>
                <input
                  type="file"
                  accept=".pdf,.pptx,.docx,.md,.txt,.html,image/jpeg,image/webp,image/png,video/*,audio/*"
                  onChange={(e) => setFile(e.target.files[0])}
                />
              </label>
              <div className="kdNote">
                PDF、Word、PPTX、文字或图片，也可截取视频画面、边听录音边整理口述。扫描件请补录文字。单份不超过
                60 MB，只保存确认后的文字与方形取样。
              </div>
              {file && (
                <button
                  className="kdBtn"
                  onClick={() => run(async () => stage([await readFile(file)]))}
                >
                  解析文件
                </button>
              )}
              <div className="kdDivider" />
              <label className="kdLabel">
                粘贴文章或写下口述
                <input
                  placeholder="标题（可选）"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
                <textarea
                  rows={5}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={
                    '非遗：江南竹编\n作者：林知遥\n我把竹篾劈成细丝，挑一压二……'
                  }
                />
              </label>
              <button
                className="kdBtn fill"
                disabled={!text.trim()}
                onClick={() =>
                  stage([{ doc: extract(text, title ? { title } : undefined) }])
                }
              >
                提取工艺信息
              </button>
            </>
          )}
        </>
      )}
      {tab === 'directory' && directory && (
        <>
          <div className="kdRow between">
            <strong>
              {directory.url === demoURL ? '虚构论坛' : short(directory.url)} ·
              共 {directory.entries.length} 条链接
            </strong>
            <button onClick={() => nav('add')}>更换地址</button>
          </div>
          <input
            value={filter}
            onChange={(e) => {
              author(e.target.value)
              tick([])
            }}
            placeholder="按作者、期次或标题筛选"
          />
          <div className="kdRow">
            <button
              onClick={() =>
                tick(
                  visible
                    .filter((x) => !lib.docs.some((d) => dataKey(d) === x.href))
                    .slice(0, 12)
                    .map((x) => x.href),
                )
              }
            >
              仅选新文章
            </button>
            <button
              onClick={() => tick(visible.slice(0, 12).map((x) => x.href))}
            >
              选择筛选结果
            </button>
            <button onClick={() => tick([])}>清空</button>
          </div>
          {!visible.length && (
            <p>目录里没有匹配项。作者信息可能只在正文内显示。</p>
          )}
          {visible.map((x) => (
            <label className="kdDoc" key={x.href}>
              <input
                type="checkbox"
                checked={picked.includes(x.href)}
                onChange={(e) =>
                  tick(
                    e.target.checked
                      ? [...picked, x.href]
                      : picked.filter((u) => u !== x.href),
                  )
                }
              />
              <div>
                <small>
                  {label(x)}　
                  {lib.docs.some((d) => dataKey(d) === x.href)
                    ? '已导入 · 可更新'
                    : '新文章'}
                </small>
                <strong>{x.title}</strong>
                <small>{x.href}</small>
              </div>
            </label>
          ))}
          <button
            className="kdBtn fill"
            onClick={readBatch}
            disabled={!picked.length || !!busy}
          >
            读取选中的 {picked.length} 篇并核对
          </button>
        </>
      )}
      {tab === 'review' && doc && (
        <>
          <div className="kdRow between">
            <b>
              逐篇核对 · {index + 1} / {queue.length}
            </b>
            <div className="kdRow">
              {queue.map(({ doc }, i) => (
                <button
                  key={i}
                  className={'kdPill ' + (index === i ? 'chosen' : '')}
                  onClick={() => {
                    open(i)
                    time(0)
                    jump()
                  }}
                >
                  {doc.period || '第 ' + (i + 1) + ' 篇'}
                </button>
              ))}
            </div>
          </div>
          {doc.source && <div className="kdNote">来源　{doc.source}</div>}
          {current.media && (
            <>
              <Player media={current.media} />
              <div className="kdRow">
                <label>
                  从第{' '}
                  <input
                    type="number"
                    min="0"
                    step=".1"
                    value={sec}
                    onChange={(e) => time(+e.target.value)}
                  />{' '}
                  秒
                </label>
                {current.media.type.startsWith('video') && (
                  <button
                    className="kdBtn"
                    onClick={() =>
                      run(async () => edit(await still(current.media, sec)))
                    }
                  >
                    截取当前秒画面
                  </button>
                )}
                {account.session?.audio === true && (
                  <button
                    className="kdBtn"
                    onClick={() => {
                      if (
                        confirm(
                          '将所选起点后最多 3 分钟音频发给 OpenAI 转写，是否继续？',
                        )
                      )
                        run(async () =>
                          edit({
                            text:
                              doc.text +
                              '\n' +
                              (await transcribe(current.media, account, sec)),
                          }),
                        )
                    }}
                  >
                    授权转写 3 分钟
                  </button>
                )}
              </div>
            </>
          )}
          {current.preview && !doc.src && (
            <button className="kdBtn" onClick={() => edit(current.preview)}>
              采用文档首图作为纹样
            </button>
          )}
          {current.images?.length > 0 && (
            <details>
              <summary>文中图片 · 按需读取</summary>
              {current.images.map((url, i) => (
                <button
                  key={i}
                  className="kdBtn"
                  onClick={() =>
                    run(async () => {
                      const r = await readLink(url, account)
                      if (!r.doc.src) throw Error('请上传原图。')
                      edit({ src: r.doc.src, colors: r.doc.colors })
                    })
                  }
                >
                  图 {i + 1} · {short(url)}
                </button>
              ))}
            </details>
          )}
          {doc.src && (
            <div className="kdRow">
              <img width="96" src={doc.src} alt="提取纹样" />
              {doc.colors?.map((c, i) => (
                <i
                  key={i}
                  className="kdColor"
                  style={{ background: c }}
                  title={c}
                />
              ))}
              <button onClick={() => edit({ src: null, colors: null })}>
                移除取样
              </button>
            </div>
          )}
          <label className="kdLabel">
            原文 / 口述整理
            <textarea
              rows={5}
              maxLength={360000}
              value={doc.text}
              onChange={(e) => edit({ text: e.target.value })}
            />
          </label>
          <div className="kdRow between">
            <button
              onClick={() => {
                const next = extract(doc.text)
                edit(
                  Object.fromEntries(
                    Object.keys(fields)
                      .filter((k) => k !== 'title' && next[k])
                      .map((k) => [k, next[k]]),
                  ),
                )
              }}
            >
              <RefreshCw />
              从正文重新提取
            </button>
            {queue.length > 1 && (
              <button
                onClick={() =>
                  push(
                    queue.map((r) => ({
                      ...r,
                      doc: { ...r.doc, craft: doc.craft, author: doc.author },
                    })),
                  )
                }
              >
                作者与技艺同步到本批
              </button>
            )}
          </div>
          <div className="kdGrid">
            {Object.entries(fields).map(([k, label]) => (
              <label key={k} className="kdLabel">
                {label}
                <input
                  maxLength={k === 'craft' ? 48 : 130}
                  value={doc[k] || ''}
                  onChange={(e) => edit({ [k]: e.target.value })}
                  placeholder={
                    ['title', 'craft'].includes(k)
                      ? '请填写'
                      : '未识别，可手动补充'
                  }
                />
              </label>
            ))}
            <label className="kdLabel">
              资料使用范围
              <select
                value={doc.rights}
                onChange={(e) =>
                  edit({ rights: e.target.value, external: false })
                }
              >
                {rights.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
          </div>
          {doc.rights === '已获产品开发授权' && (
            <label className="kdRow">
              <input
                type="checkbox"
                checked={!!doc.external}
                onChange={(e) => edit({ external: e.target.checked })}
              />
              权利人另行允许将本份工艺内容和图样交给第三方评审
            </label>
          )}
          <div className="kdNote">
            资料缺少材料、工序或作品特征时，先补齐再生成。请删除不希望写入产品说明的工艺秘密。已导入的同源文章会更新并清除关联的旧方案。
          </div>
          <label className="kdRow">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => allow(e.target.checked)}
            />
            我已核对本批内容，确认有权按所选范围使用。
          </label>
          <div className="kdRow end">
            <button
              className="kdBtn"
              disabled={!consent}
              onClick={() => store(false)}
            >
              入库并查看档案
            </button>
            <button
              className="kdBtn fill"
              disabled={!consent}
              onClick={() => store(true)}
            >
              入库并生成 4 款方案
            </button>
          </div>
        </>
      )}
      {tab === 'cite' && (
        <CitePanel docs={selected.length ? selected : lib.docs} query={query} />
      )}
      {tab === 'mind' && (
        <>
          {selected.length ? (
            <Preferences lib={lib} doc={selected[0]} apply={apply} />
          ) : (
            <p>请先在「我的资料」勾选同一技艺的文章。</p>
          )}
        </>
      )}
      {busy && (
        <div role="status" className="kdNote">
          {busy}
        </div>
      )}
      {error && (
        <div className="kdAlert" role="alert">
          {error}
        </div>
      )}
    </div>
  )
}
function Preferences({ lib, doc, apply }) {
  const key = 'craft:' + doc.craft
  const [text, type] = useState(lib.profile[key] || '')
  return (
    <>
      <label className="kdLabel">
        {doc.craft} · 下次创作要记住什么
        <textarea
          rows={5}
          value={text}
          onChange={(e) => type(e.target.value)}
          maxLength={480}
          placeholder="例如　偏爱留白的床头灯，小批量试产，避免大面积金色。"
        />
      </label>
      <p className="kdNote">
        参与下一轮资料检索、选品和预算推演。工艺禁忌请在原文核对页单独填写。清空后保存即可忘记。
      </p>
      <button
        className="kdBtn fill"
        onClick={() =>
          apply(
            { ...lib, profile: { ...lib.profile, [key]: text } },
            doc.craft,
            false,
          )
        }
      >
        记住偏好并重新生成
      </button>
    </>
  )
}
