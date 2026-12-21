import { outbound, checkArtifact, flags } from './protect.js'
import React, { useState } from 'react'
import {
  BookOpenCheck,
  ShieldAlert,
  ShieldCheck,
  FileCheck2,
  ArrowUpRight,
  UserRoundCheck,
  LockKeyhole,
  Sparkles,
  Download,
  History,
  NotebookPen,
  Check,
  ChevronRight,
  TriangleAlert,
  FileText,
  ClipboardList,
} from 'lucide-react'
import { evidenceLabel, decisionPatch, validEvidence } from './gates.js'
import { CreativeReview } from './Concept'
import { save } from './material'
import journal from './decision-log.md?raw'

export function DecisionLog() {
  return (
    <div className="decLog">
      {journal
        .trim()
        .split('\n')
        .map((t, i) =>
          t.startsWith('# ') ? (
            <h1 key={i}>{t.slice(2)}</h1>
          ) : t.startsWith('## ') ? (
            <h3 key={i}>{t.slice(3)}</h3>
          ) : t ? (
            <p key={i}>{t}</p>
          ) : null,
        )}
      {location.protocol !== 'file:' && (
        <a
          className="kdBtn"
          href="./decision-log.html"
          target="_blank"
          rel="noreferrer"
        >
          打开单页打印版
        </a>
      )}{' '}
      <button
        className="kdBtn"
        onClick={() =>
          save(
            '非遗造物局-决策日志-06.md',
            journal,
            'text/markdown;charset=utf-8',
          )
        }
      >
        <Download />
        保存独立日志
      </button>
    </div>
  )
}
export function policy(modal) {
  modal(['产品决策日志', <DecisionLog />, 'knowledgeDialog'])
}
const shortDate = () => {
  const t = new Date()
  return new Date(t - t.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
export function LevelStrip({ modal }) {
  return (
    <div className="decisionLevels">
      <span>
        <i />
        AI 可整理与推演
      </span>
      <span>
        <i />
        人工确认后采纳
      </span>
      <span>
        <i />
        签署与执行仅限责任人
      </span>
      <button onClick={() => policy(modal)}>
        <BookOpenCheck />
        决策日志
      </button>
    </div>
  )
}
function EventList({ book, account }) {
  const events = book.events || []
  return (
    <div className="kdStack">
      <p className="kdNote">
        {account.guest
          ? '访客演练只在当前页面保留。'
          : '保存在当前工作室，最近 150 条。'}
        记录人使用工作室名。复核人和依据由记录人填报，记录不具备电子签章效力。
      </p>
      {events.length ? (
        <p className="kdNote">
          {account.guest
            ? '演练记录退出即清空。'
            : '决策记录仅在本工作室查看，可从工作室菜单下载加密备份。'}
        </p>
      ) : (
        <p>尚无确认记录。</p>
      )}
      {events.map((e, i) => (
        <div key={i} className="evLog">
          <small>
            {new Date(e.at).toLocaleString('zh-CN')}　·　{e.actor}　·　第{' '}
            {e.revision} 版
          </small>
          <b>{e.kind}</b>
          <p>变更前　{e.before}</p>
          <p>变更后　{e.after}</p>
        </div>
      ))}
    </div>
  )
}
function reviewSheet(item, ref, name) {
  const data = JSON.stringify({
    ref,
    id: item.id,
    name,
    role: item.role,
    label: item.label,
    hint: item.hint,
  }).replaceAll('<', '\\u003c')
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>非遗造物局 · 专家复核单</title><style>body{margin:30px auto;padding:20px;max-width:570px;font:16px/1.75 system-ui;color:#203242}h1{font:700 30px serif;border-bottom:1px solid #dfd8ca;padding-bottom:20px}label{display:block;margin-top:15px}input,textarea,select,button{font:inherit;padding:10px;box-sizing:border-box;width:100%;border:1px solid #c8c7c2;border-radius:6px;background:white}button{margin:16px 0;color:white;background:#263d49}small{color:#9f3933}</style></head><body>
 <small>非遗造物局　/　独立复核回执</small><h1 id="title"></h1><p id="question"></p><p>请查阅委托方另行提供的对应版本材料，写明可查证的依据。回执仅供项目负责人核对。填写后将下载的文件交还委托方，页面不会上传资料。</p>
 <form id="review"><label>复核人<input required name="person" maxlength="38"></label><label>身份或机构<input required name="role" maxlength="60" id="role"></label><label>依据与编号<input name="basis" required minlength="4" maxlength="150"></label><label>结论<select name="status"><option value="reject">退回修改</option><option value="pass">同意本项</option></select></label><label>复核意见<textarea name="note" required minlength="4" maxlength="460"></textarea></label><button>下载复核回执（JSON）</button></form>
 <script>const d=${data};document.getElementById('title').textContent=d.name+' · '+d.label;document.getElementById('question').textContent='版本 '+d.ref+'　'+d.hint;document.getElementById('role').value=d.role;document.getElementById('review').onsubmit=e=>{e.preventDefault();const out={ref:d.ref,id:d.id,date:new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10),...Object.fromEntries(new FormData(e.target))};const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(out)],{type:'application/json'}));link.download='复核回执-'+d.ref+'-'+d.id+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),12000)}</script></body></html>`
}
function Signoff({ p, id, book, audit, item, apply, go, account }) {
  const release = !item
  const prior = item ? item.record : book[id]
  const role = item?.role || '项目经营负责人'
  const [status, select] = useState(prior?.status || 'pass')
  const [form, set] = useState({
    person: prior?.person || '',
    role: prior?.role || role,
    date: prior?.date || shortDate(),
    basis: prior?.basis || '',
    note: prior?.note || '',
    fileDigest: prior?.fileDigest || '',
  })
  const [confirming, agree] = useState(false),
    [error, warn] = useState(''),
    [receipt, imported] = useState(false)
  const change = (x) => {
    set({ ...form, ...x })
    agree(false)
    warn('')
  }
  const submit = (value) => {
    try {
      apply(decisionPatch(audit, book, id, value))
    } catch (e) {
      warn(e.message)
    }
  }
  async function load(file) {
    if (!file) return
    try {
      if (file.size > 24000) throw Error('回执过大。')
      const data = JSON.parse(await file.text())
      if (data.ref !== audit.ref || data.id !== id)
        throw Error('回执对应的版本或复核项不一致，不能套用。')
      if (
        !['pass', 'reject'].includes(data.status) ||
        !['person', 'role', 'date', 'basis', 'note'].every(
          (k) => typeof data[k] === 'string' && data[k].length <= 460,
        ) ||
        !validEvidence(data)
      )
        throw Error('回执字段不完整。')
      const { person, role, date, basis, note } = data
      change({ person, role, date, basis, note, fileDigest: '' })
      select(data.status)
      imported(true)
    } catch (e) {
      warn(e.message)
    }
  }
  async function fingerprint(file) {
    if (!file) return
    try {
      if (file.size > 30000000) throw Error('请选择 30 MB 以内的依据文件。')
      const bytes = await crypto.subtle.digest(
        'SHA-256',
        await file.arrayBuffer(),
      )
      change({
        fileDigest: Array.from(new Uint8Array(bytes), (b) =>
          b.toString(16).padStart(2, '0'),
        ).join(''),
      })
    } catch (e) {
      warn(e.message)
    }
  }
  return (
    <div className="kdStack signForm">
      <p className="kdNote">
        {p.name}　/　{audit.version}　/　{audit.ref}
      </p>
      <div className="kdQuote">
        <b>{role}</b>
        {item?.id === 'market' &&
          audit.outcome.map((x) => (
            <p key={x.title}>
              {x.title} · 实测 {x.label}　目标 {x.target}{' '}
              {x.bad ? ' · 请注明未达标原因' : ''}
            </p>
          ))}
        <p>
          {item?.hint ||
            '仅登记有权人员已作出的书面决定。该操作不会签署合同、支付费用、委托生产或上线发布。'}
        </p>
      </div>
      {item?.state === 'stale' && (
        <div className="kdAlert">旧版依据已失效，请重新核对本版内容。</div>
      )}
      {item?.lock && (
        <div className="kdAlert">
          {item.lock}
          {item.id === 'market' && (
            <button onClick={() => go(4)}>录入实测数据</button>
          )}
        </div>
      )}
      {!release && (
        <details>
          <summary>请专家或第三方复核</summary>
          <p className="kdNote">
            下载的空白复核单只含品名、版本和复核问题。自行审核后交给专家，取回
            JSON 回执并核对身份和依据。
          </p>
          <button
            className="kdBtn"
            onClick={() =>
              save(
                '复核单-' + item.label + '.html',
                reviewSheet(item, audit.ref, outbound(p) ? '内部项目' : p.name),
                'text/html;charset=utf-8',
              )
            }
          >
            <Download />
            下载空白复核单
          </button>
          <label>
            导入此项回执
            <input
              type="file"
              accept=".json"
              onChange={(e) => load(e.target.files[0])}
            />
          </label>
          {receipt && (
            <p>已读入，尚未确认。请核对原件，回执本身不证明签署人身份。</p>
          )}
        </details>
      )}
      {!release && (
        <div className="kdTabs">
          <button
            disabled={!!item.lock}
            className={status === 'pass' ? 'chosen' : ''}
            onClick={() => {
              select('pass')
              agree(false)
            }}
          >
            登记本项确认
          </button>
          <button
            className={status === 'reject' ? 'chosen' : ''}
            onClick={() => {
              select('reject')
              agree(false)
            }}
          >
            退回修改
          </button>
        </div>
      )}
      <div className="kdGrid">
        {[
          ['person', release ? '决定人' : '复核人'],
          ['role', '身份或机构'],
          ['date', '决定日期'],
          ['basis', '依据名称与编号'],
        ].map(([k, label]) => (
          <label key={k} className="kdLabel">
            {label}
            <input
              value={form[k]}
              type={k === 'date' ? 'date' : 'text'}
              max={k === 'date' ? shortDate() : undefined}
              maxLength={k === 'basis' ? 150 : 60}
              onChange={(e) => change({ [k]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <label className="kdLabel">
        {release ? '已批准的范围、数量与条件' : '复核意见与适用范围'}
        <textarea
          maxLength={460}
          rows={3}
          value={form.note}
          onChange={(e) => change({ note: e.target.value })}
        />
      </label>
      <details>
        <summary>登记原文件指纹（选填）</summary>
        <p className="kdNote">只保存 SHA-256 指纹，原件请另行妥善保管。</p>
        <input type="file" onChange={(e) => fingerprint(e.target.files[0])} />
        {form.fileDigest && <div className="kdNote">{form.fileDigest}</div>}
      </details>
      <label className="kdRow">
        <input
          type="checkbox"
          checked={confirming}
          onChange={(e) => agree(e.target.checked)}
        />
        {account.guest
          ? '仅作访客演练，不产生正式批准。'
          : '我已核对身份及依据，以上为真实决定。'}
      </label>
      {error && <div className="kdAlert">{error}</div>}
      <p className="kdNote">
        每项依据和意见至少 4 个字。修改已登记的结论会要求再次核对相关批准。
      </p>
      <div className="kdRow end">
        {prior && (
          <button className="kdBtn" onClick={() => submit(null)}>
            撤回本次登记
          </button>
        )}
        <button
          className="kdBtn fill"
          disabled={
            !confirming ||
            !validEvidence(form) ||
            form.date > shortDate() ||
            (!!item?.lock && status !== 'reject')
          }
          onClick={() => submit({ ...form, status, receipt })}
        >
          保存{status === 'reject' ? '退回意见' : '确认记录'}
        </button>
      </div>
    </div>
  )
}
function ApprovalList({ audit, p, open, account }) {
  const first = p.digital ? '原型开发' : '打样'
  const last = p.digital ? '上线发布' : '量产'
  return (
    <div className="kdStack">
      <div className="kdNote">
        先取得有权人员的书面决定，再登记范围与依据。此处只记录决定，无法替代签字、检测、签约或下单。
      </div>
      {account.guest && (
        <div className="kdAlert">
          访客可演练复核，不可登记正式决定。请登录工作室后操作。
        </div>
      )}
      {[
        [first, audit.sample, audit.sampleOK, 'sampleDecision'],
        [last, audit.final, audit.ready, 'finalDecision'],
      ].map(([title, done, enabled, id]) => (
        <div key={id} className="kdQuote">
          <b>{title}</b>
          <p>
            {done
              ? '已登记，可复核或撤回。'
              : enabled
                ? '所需复核记录已齐，请核实书面决定。'
                : id === 'sampleDecision'
                  ? '请先补齐首期六项依据，解决退回意见和文档缺口。'
                  : '须先登记首期决定，并补齐原型或样品验收、安全合规、市场与售后依据。'}
          </p>
          <button
            className="kdBtn"
            disabled={account.guest || !enabled}
            onClick={() => open(id)}
          >
            {done ? '查看' : '登记'}
            {title}决定
          </button>
        </div>
      ))}
    </div>
  )
}
export function GatePanel({
  p,
  audit,
  book,
  account,
  modal,
  patch,
  go,
  notify,
}) {
  const [filter, select] = useState('all')
  function show(id) {
    const item = audit.items.find((i) => i.id === id)
    const title =
      item?.label ||
      (id === 'sampleDecision'
        ? p.digital
          ? '原型开发'
          : '打样'
        : p.digital
          ? '上线发布'
          : '量产') + '决定'
    modal([
      title + ' · 人工登记',
      <Signoff
        {...{ p, book, account, id, audit, item }}
        apply={(delta) => {
          patch(delta)
          modal(null)
          notify('已更新复核记录')
        }}
        go={(s) => {
          modal(null)
          go(s)
        }}
      />,
      'knowledgeDialog',
    ])
  }
  function approvals() {
    modal([
      '登记外部决定',
      <ApprovalList {...{ audit, p, account }} open={show} />,
    ])
  }
  function history() {
    modal([
      '项目决策记录',
      <EventList {...{ book, account }} />,
      'knowledgeDialog',
    ])
  }
  function ask() {
    modal([
      '全案推演与辅助审读',
      <CreativeReview
        account={account}
        audit={audit}
        issue={book.issue}
        localFirst={account.localFirst}
        plans={[p]}
        a={p.a}
        onApply={(value) => {
          if (value.sections) {
            patch({ execution: value })
            modal(null)
            notify('已附上逐章建议。请重新核对本版报价和批准依据。')
            requestAnimationFrame(() =>
              document.getElementById('part0')?.scrollIntoView(),
            )
            return
          }
          patch({
            advice: { ...value, ref: audit.ref },
            auditEvent: {
              kind: '采纳审读备忘',
              before: book.advice?.text || '无',
              after: value.text,
            },
          })
          modal(null)
          notify('已保存建议，复核状态未改变')
        }}
      />,
      'knowledgeDialog',
    ])
  }
  const count = audit.items.length - audit.pending.length
  const next = audit.first[0] || audit.pending[0]
  const list =
    filter === 'all'
      ? audit.items
      : filter === 'critical'
        ? audit.flagged
        : audit.pending
  return (
    <div className="gatePanel">
      <LevelStrip modal={modal} />
      <div className="gateHead">
        <div className="gateTitle">
          <div>
            <span>
              <ClipboardList /> 商业落地完整性审查
            </span>
            <em>{audit.label}</em>
          </div>
          <h2>
            {audit.missing.length
              ? '先补齐文档缺口'
              : audit.final
                ? '已登记责任人的最终决定'
                : audit.ready
                  ? '请核实最终书面决定'
                  : audit.sampleOK && !audit.sample
                    ? '可登记' + (p.digital ? '原型开发' : '打样') + '决定'
                    : audit.sample
                      ? '进入' + (p.digital ? '上线前验证' : '量产前验证')
                      : '还需核对 ' + audit.first.length + ' 项首期依据'}
          </h2>
          <p>
            {audit.flagged.some((i) => i.state === 'reject')
              ? '存在退回项，解决后再登记决定。'
              : audit.final
                ? '依据以签署原件为准，平台不执行订单或发布。'
                : p.digital
                  ? '原型开发与上线分开登记。未获批准，请勿发布。'
                  : '打样与量产分开登记。未获批准，请勿投产。'}
          </p>
        </div>
        <div className="gateCount">
          <div>
            <b>{count}</b> / 10
          </div>
          人工依据已登记
          <div className="gateTicks">
            {audit.items.map((i) => (
              <i key={i.id} className={i.state} />
            ))}
          </div>
        </div>
      </div>
      <div className="gateChecks">
        <button
          onClick={() =>
            modal([
              '文档完整性核对',
              <div className="kdStack">
                <p>自动检查六个章节和两项计算，不代表真实性或安全性已核实。</p>
                {audit.checks.map(([title, ok]) => (
                  <div className="kdRow between" key={title}>
                    <span>{title}</span>
                    <b>{ok ? '已核对' : '缺失或不一致'}</b>
                  </div>
                ))}
              </div>,
            ])
          }
        >
          <FileCheck2 />
          文档与计算 {audit.checks.filter((x) => x[1]).length} / 8
        </button>
        <button onClick={() => select('critical')}>
          <ShieldAlert />
          关键待办 {audit.flagged.length}
        </button>
        <button onClick={history}>
          <History />
          决策记录 {book.events?.length || 0}
        </button>
        <button onClick={ask}>
          <Sparkles />
          {account.session?.ai && !account.localFirst
            ? 'Astra 全案推演'
            : '大模型审读'}
        </button>
      </div>
      {book.execution && (
        <div className="advice">
          <b>{book.execution.model} · 六章执行建议</b>
          <p>
            已附在每章末尾并纳入导出评审稿。修改报价、工艺批注或反馈方向后需重新推演。
          </p>
          <button
            className="kdBtn"
            onClick={() => document.getElementById('part0')?.scrollIntoView()}
          >
            查看建议
          </button>
          <button
            className="kdBtn"
            onClick={() => {
              patch({ execution: null })
              notify('已移除执行建议，生成新评审版本')
            }}
          >
            移除并建立新版本
          </button>
        </div>
      )}
      {book.advice?.ref === audit.ref && (
        <div className="advice">
          <b>{book.advice.model} · 核实建议</b>
          <p>{book.advice.text}</p>
          <small>模型推演，未计入人工依据。</small>
        </div>
      )}
      <div className="gateTools">
        <strong>证据与负责人</strong>
        <div>
          {[
            ['all', '全部'],
            ['todo', '待核对'],
            ['critical', '关键项'],
          ].map(([id, name]) => (
            <button
              key={id}
              aria-pressed={filter === id}
              onClick={() => select(id)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="gateRows">
        {list.map((item) => (
          <button
            className={'gateItem ' + item.state}
            key={item.id}
            title={item.lock || item.hint}
            onClick={() => show(item.id)}
          >
            <span className="gatePoint" />
            <span>
              <b>{item.label}</b>
              <small>{item.lock || item.role}</small>
            </span>
            <em>{evidenceLabel(item)}</em>
            <ChevronRight />
          </button>
        ))}
      </div>
      {!list.length && <p className="gateEmpty">本组已核对完毕。</p>}
      <div className="gateFoot">
        <p>
          {audit.version}　·　{p.aiModel || '规则推演'}　·　
          {p.a.personal ? '个人资料' : p.a.id >= 0 ? '名录档案' : '名称推演'}
        </p>
        <div>
          {next && (
            <button className="kdBtn" onClick={() => show(next.id)}>
              <NotebookPen />
              继续核对
            </button>
          )}
          <button className="kdBtn" onClick={approvals}>
            <LockKeyhole />
            登记外部决定
          </button>
          <button className="kdBtn fill" onClick={() => go(3)}>
            查看交付评审稿
          </button>
        </div>
      </div>
    </div>
  )
}
export function ReleaseDialog({
  audit,
  p,
  action,
  proceed,
  preview,
  detected,
}) {
  const [read, check] = useState(false)
  const [brief, setBrief] = useState('')
  const reason = outbound(p)
  if (reason)
    return (
      <div className="kdAlert" role="alert">
        <b>暂停外发</b>
        <p>{reason}</p>
        <p>可继续在工作室内查看和修订，也可以下载加密备份。</p>
      </div>
    )
  return (
    <div className="kdStack">
      <div className="kdQuote">
        <b>
          {p.name}　·　{audit.version}
        </b>
        <p>
          {audit.label}　/　
          {audit.final
            ? '正式执行仍以签署文件为准'
            : '仅限评审，禁止直接生产或上线'}
        </p>
      </div>
      <p>
        本次{action}
        含工艺说明、已采纳的修订与成本估算。打包文件另含图样和
        {p.digital ? '试玩原型' : '三维模型'}
        。原文、私人证据与复核人信息不随交接文件导出。
      </p>
      {detected.length > 0 && (
        <div className="kdAlert">
          发现{detected.join('、')}
          。内部想法默认不外发，其他匹配字段已遮盖。请核对下方全文和图稿。
        </div>
      )}
      <label className="kdLabel">
        对外说明（选填，与内部想法分开）
        <textarea
          maxLength={300}
          rows={2}
          value={brief}
          onChange={(e) => {
            setBrief(e.target.value)
            check(false)
          }}
        />
      </label>
      {flags(brief).length > 0 && (
        <div role="alert" className="kdAlert">
          请移除{flags(brief).join('、')}后继续。
        </div>
      )}
      <details open>
        <summary>预览对外正文与工艺图样</summary>
        {p.stamp?.src && (
          <img width="88" alt="将用于设计稿的纹样" src={p.stamp.src} />
        )}
        <pre className="exportPreview">{preview(brief)}</pre>
      </details>
      {audit.pending.length > 0 && (
        <div className="kdAlert">
          尚未确认　{audit.pending.map((x) => x.label).join('、')}
        </div>
      )}
      <label className="kdRow">
        <input
          type="checkbox"
          checked={read}
          onChange={(e) => check(e.target.checked)}
        />
        我已核对授权及敏感信息，仅在允许的范围内使用未加密文件。
      </label>
      <button
        className="kdBtn fill"
        disabled={!read || !!flags(brief).length}
        onClick={() => proceed(brief)}
      >
        确认{action}
        {audit.final ? '交接材料' : '评审稿'}
      </button>
    </div>
  )
}
