import { metrics } from './measure.js'
import { hash } from './knowledge.js'
export function requirements(p) {
  const v = p.digital
  return [
    [
      'origin',
      '资料来源',
      '资料持有人',
      '核对作者、出处及本次使用的版本。名称推演需补充真实来源。',
    ],
    [
      'rights',
      '权利与授权',
      '权利人或授权代表',
      '确认图样、文章、署名与改编许可覆盖本次产品及使用范围。',
    ],
    [
      'craft',
      '文化与工艺',
      '传承人或工坊负责人',
      v
        ? '逐帧核对动作、称谓与文化禁忌，明确可简化的演示步骤。'
        : '核对保留的手工步骤、代工边界、材料替换和宣传口径。',
    ],
    [
      'design',
      v ? '玩法与交互' : '结构与选材',
      v ? '产品负责人' : '工程师',
      v
        ? '核对核心手势、分镜、适配设备及体验验收标准。'
        : '按尺寸图和材料清单检查装配公差、固定方式及打样条件。',
    ],
    [
      'budget',
      '首期投入',
      '经营负责人',
      v
        ? '确认开发范围、人天、付款节点及成本上限。'
        : '确认建议售价、试制数量、损耗及总预算，核对真实成本。',
    ],
    [
      'quote',
      v ? '外包与排期' : '报价与履约',
      v ? '外包负责人' : '供应商负责人',
      v
        ? '提交外包方书面报价、源文件清单与排期依据。'
        : '提交实际供应商报价、最小起订量、工时和交期依据。',
    ],
    [
      'sample',
      v ? '原型验收' : '打样验收',
      v ? '测试负责人' : '工坊与质检负责人',
      v
        ? '核对真机测试、第三帧通过情况与已修复缺陷。'
        : '核对签样编号、实测工时、良品率和尺寸偏差。',
    ],
    [
      'safety',
      v ? '隐私与上线合规' : '安全与适用标准',
      v ? '合规负责人' : '质量负责人',
      v
        ? '核对收集字段、用户同意、适龄及发行所需审查结论。'
        : '依据产品类别核验所需安全测试和适用标准，注明报告或专业判断依据。',
    ],
    [
      'market',
      '市场验证',
      '经营负责人',
      '录入三项实测指标并核对样本、未达标原因及继续投入依据。',
    ],
    [
      'service',
      v ? '运维与回退' : '售后与追溯',
      v ? '运维负责人' : '售后负责人',
      v
        ? '确认异常处理、用户反馈渠道、版本回退与值守安排。'
        : '确认返修、退换、批次追溯与异常处理安排。',
    ],
  ].map(([id, label, role, hint], i) => ({
    id,
    label,
    role,
    hint,
    phase: i < 6 ? 1 : 2,
    critical: ['rights', 'safety', 'craft'].includes(id),
  }))
}
export const stageNames = (p) =>
  p.digital
    ? ['创意草案', '待人工复核', '已记录原型批准', '已记录上线批准', '反馈迭代']
    : ['创意草案', '待人工复核', '已记录打样批准', '已记录生产批准', '反馈迭代']
function scopeHash(p) {
  return hash(
    JSON.stringify([
      p.name,
      p.q,
      p.i,
      p.motif,
      p.a.name,
      p.a.steps,
      p.a.warning,
      p.part,
      p.cost,
      p.qty,
      p.price,
      p.days,
      p.cap,
      p.deadline,
      p.sell,
      p.link,
      p.a.colors,
      p.stamp?.id,
    ]),
  ).toString(36)
}
export function inspect(p, book, sections) {
  const notes = Object.values(book.notes || {})
  const held = notes.some((n) => n.state === '暂停投产')
  const waiting = notes.some((n) => n.state === '需复核')
  const outcome = metrics(p, book.inputs || [])
  const marketReady = outcome.every((x) => x.value != null)
  const rows = sections.filter(
    ([title, rs]) =>
      title &&
      rs.length > 1 &&
      rs.every(
        (row) =>
          row.length >= 2 &&
          row.every(
            (c) =>
              c != null && String(c).trim() && !/NaN|undefined/.test(String(c)),
          ),
      ),
  )
  const checks = [
    ...sections.map(([name], i) => [name, rows.some(([k]) => k === name)]),
    [
      '成本加总',
      p.digital
        ? p.budget.every(([, n, fee, sum]) => n * fee === sum) &&
          p.budget.reduce((s, r) => s + r[3], 0) === p.cost
        : Math.abs(p.cost - (p.mat + p.labor + p.pack + 4)) < 0.01,
    ],
    [
      '首期投入',
      Number.isFinite(p.investment) &&
        Math.abs(p.investment - (p.digital ? p.cost : p.fee + p.cost * p.qty)) <
          0.01,
    ],
  ]
  const evidence = book.evidence || {}
  const revision = book.revision || 1
  const ref = scopeHash(p) + '-' + (book.caseId || '') + '-' + revision
  const current = (x) => x?.ref === ref
  const items = requirements(p).map((item) => {
    const input = evidence[item.id]
    const record = current(input) ? input : null
    let lock = ''
    if (item.id === 'rights' && p.a.internal)
      lock = '资料限内部使用。请由权利人授权后在知识库更新使用范围。'
    if (item.id === 'craft' && (held || waiting))
      lock = '还有未解决的工艺批注，请在对应章节处理。'
    if (item.id === 'market' && !marketReady)
      lock = '请在市场反馈录入三项有效实测值，样例数据不计入。'
    if (item.id === 'budget' && p.cap > 0 && p.investment > p.cap)
      lock = '首期投入超出预算，请先在双维测款调整。'
    const state =
      record?.status === 'reject'
        ? 'reject'
        : lock
          ? 'blocked'
          : record?.status === 'pass' && validEvidence(record)
            ? 'pass'
            : input
              ? 'stale'
              : 'todo'
    return { ...item, record, state, lock }
  })
  const pending = items.filter((i) => i.state !== 'pass')
  const first = pending.filter((i) => i.phase === 1)
  const missing = checks.filter((c) => !c[1]).map((c) => c[0])
  if (sections.length !== 6) missing.push('六个必需章节')
  const flagged = pending.filter(
    (i) => i.critical || i.state === 'reject' || i.state === 'blocked',
  )
  const sampleOK =
    first.length === 0 &&
    !missing.length &&
    !held &&
    !waiting &&
    !pending.some((i) => i.state === 'reject')
  const sample =
    sampleOK &&
    current(book.sampleDecision) &&
    validEvidence(book.sampleDecision)
  const ready = sample && !pending.length
  const final =
    ready && current(book.finalDecision) && validEvidence(book.finalDecision)
  const change = (book.issue ?? -1) >= 0
  const state = final ? 3 : change ? 4 : sample ? 2 : 1
  return {
    checks,
    missing,
    items,
    pending,
    first,
    flagged,
    sampleOK,
    sample,
    ready,
    final,
    ref,
    revision,
    state,
    label: stageNames(p)[state],
    outcome,
    change,
    version: (change ? 'V2.0' : 'V1.0') + ' · 第 ' + revision + ' 版',
  }
}
export function validEvidence(x) {
  return !!(
    x?.person?.trim() &&
    x?.role?.trim() &&
    x?.basis?.trim()?.length >= 4 &&
    x?.note?.trim()?.length >= 4 &&
    /^\d{4}-\d{2}-\d{2}$/.test(x.date || '') &&
    x.date <= new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  )
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
export function revise(old, delta, actor, time = new Date().toISOString()) {
  const next = {
    ...old,
    ...delta,
    caseId: old.caseId || delta.caseId || crypto.randomUUID().slice(0, 8),
  }
  const keys = [
    'pricing',
    'notes',
    'issue',
    'inputs',
    'receipts',
    'execution',
  ].filter((k) => k in delta && !same(old[k], delta[k]))
  const log = (kind, before, after) => ({
    at: time,
    actor,
    kind,
    before,
    after,
    revision: next.revision || 1,
  })
  let events = []
  if (keys.length) {
    const structural = keys.some((k) =>
      ['pricing', 'notes', 'issue', 'execution'].includes(k),
    )
    if (structural) {
      if (!keys.includes('execution') && next.execution) next.execution = null
      next.revision = (old.revision || 1) + 1
      next.sampleDecision = null
    } else if (old.evidence?.market) {
      next.evidence = {
        ...old.evidence,
        market: { ...old.evidence.market, ref: 'expired' },
      }
    }
    next.finalDecision = null
    const labels = {
      execution: '全案执行建议变更',
      pricing: '预算与数量变更',
      notes: '工艺批注变更',
      issue: '反馈方案变更',
      inputs: '实测数据变更',
      receipts: '反馈卡变更',
    }
    for (const k of keys) {
      const fmt = (x) =>
        k === 'issue'
          ? ['定价', '工序', '传播', '交互'][x] || '无改良'
          : k === 'receipts'
            ? (x || []).length + ' 份'
            : k === 'notes'
              ? Object.values(x || {})
                  .map((n) => n.title + ' ' + n.state + ' ' + n.text)
                  .join(' / ') || '无批注'
              : JSON.stringify(x || '未录入')
      events.push(log(labels[k], fmt(old[k]), fmt(delta[k])))
    }
  }
  if (delta.auditEvent) {
    const { kind, before, after } = delta.auditEvent
    events.push(log(kind, before, after))
    delete next.auditEvent
  }
  if (events.length)
    next.events = [...events, ...(old.events || [])].slice(0, 150)
  return next
}
export function decisionPatch(audit, book, id, data) {
  const item = audit.items.find((i) => i.id === id)
  const value = data ? { ...data, ref: audit.ref } : null
  if (data && (!validEvidence(value) || (!item && value.status !== 'pass')))
    throw Error('请准确填写复核人、日期、依据和意见。')
  if (!item && !['sampleDecision', 'finalDecision'].includes(id))
    throw Error('未知复核项。')
  if (data && item?.lock && data.status !== 'reject') throw Error(item.lock)
  const old = item ? book.evidence?.[id] : book[id]
  if (
    !item &&
    data &&
    !(id === 'sampleDecision' ? audit.sampleOK : audit.ready)
  )
    throw Error('还缺少前置依据。')
  const fmt = (r) =>
    r
      ? [
          r.status === 'reject' ? '退回' : '确认',
          r.role,
          r.person,
          r.date,
          r.basis,
          r.note,
          r.fileDigest,
        ]
          .filter(Boolean)
          .join(' · ')
      : '未确认'
  const auditEvent = {
    kind:
      (item?.label ||
        (id === 'sampleDecision' ? '试制或原型决定' : '投产或上线决定')) +
      (value ? ' · 登记' : ' · 撤回'),
    before: fmt(old),
    after: fmt(value),
  }
  if (item)
    return {
      evidence: { ...book.evidence, [id]: value },
      ...(item.phase === 1 || value?.status === 'reject'
        ? { sampleDecision: null }
        : {}),
      finalDecision: null,
      auditEvent,
    }
  return {
    [id]: value,
    ...(id === 'sampleDecision' ? { finalDecision: null } : {}),
    auditEvent,
  }
}
const stateText = {
  pass: '已登记',
  reject: '已退回',
  blocked: '受阻',
  todo: '待核对',
  stale: '变更后待重核',
}
export const evidenceLabel = (item) => stateText[item.state]
export function auditTables(audit, p) {
  return [
    [
      '商业落地完整性审查',
      [
        ['审查项', '进度', '责任方'],
        ...audit.items.map((i) => [i.label, evidenceLabel(i), i.role]),
      ],
    ],
    [
      '版本与使用范围',
      [
        ['项目', '说明'],
        [
          '文档核对',
          audit.checks.filter((x) => x[1]).length +
            ' / ' +
            audit.checks.length +
            ' 项，仅核对字段与计算',
        ],
        ['版本', audit.version + ' · ' + audit.label],
        [
          '使用限制',
          audit.final
            ? '已由用户登记外部批准决定。请核对签署原件。'
            : '仅供评审，禁止据此直接量产或发布。',
        ],
        [
          '出处',
          (p.aiModel ? '模型创意 · ' + p.aiModel : '本地规则推演') +
            '，预算、周期及视觉稿为估算与示意。',
        ],
        [
          '复核说明',
          '用户自行录入复核结果，平台未作身份认证、安全检测或法律鉴证。此文件不构成合同或订单。',
        ],
      ],
    ],
  ]
}

export function creativeRisk(p, idea) {
  const copy = [idea.name, idea.sell, idea.link].join(' ')
  if (
    /保证(?:盈利|畅销|销量|回本)|稳赚|已获授权|已批准|通过(?:认证|质检)|包过审|绝对安全/.test(
      copy,
    )
  )
    return '含未经核实的承诺或批准结论，请改成待验证的设想。'
  if (
    p.i === 11 &&
    /(?:佩戴|穿上|穿戴|戴上).{0,16}(首饰盒|收纳盒|换芯盒)/.test(copy)
  )
    return '收纳盒用于放置首饰。请核对开合、收纳或换芯的实际动作。'
  if (p.i === 15 && /折扇|扇骨|扇面/.test(copy))
    return '布袋方案混入折扇描述，请核对产品和使用情境。'
  if (
    p.digital &&
    /灯芯|量产开模|批量生产/.test(idea.sell) &&
    !/玩家|游戏|模拟|互动/.test(idea.sell)
  )
    return '该款是数字互动产品，请核对玩法和触控动作。'
  if (p.noGlue && /胶水粘|热熔胶|点胶|胶粘|胶黏固定/.test(idea.sell))
    return '资料限制用胶。请核实连接工艺。'
  return ''
}
