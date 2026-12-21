import { retrieve, samplePapers } from './knowledge.js'
import { flags } from './protect.js'

export const ASTRA_ID = 'gpt-6.3-astra'
export const ASTRA_LABEL = 'GPT-6.3 Astra'
export const LUNA_ID = 'gpt-6-luna'
export const LUNA_LABEL = 'GPT-6 Luna'
export const labels = { [ASTRA_ID]: ASTRA_LABEL, [LUNA_ID]: LUNA_LABEL }
export const chapters = {
  physical: [
    '尺寸与结构',
    '材料与替代',
    '手作和量产分工',
    '包装防损',
    '成本验证',
    '打样验收与测款',
  ],
  digital: [
    '定位与玩法',
    '五帧交互',
    '美术资产',
    '外包预算',
    '开发排期',
    '真机验收与留存',
  ],
}
// No task on legacy requests means the visitor explicitly picked Astra.
export function modelFor({ task, question }) {
  if (task !== 'auto') return ASTRA_ID
  return /创意|设计|策划|方案|改造|改成|商业|推演|盈利|试产|打样|投资|预算|定价|成本|市场|新品|开发|产品|游戏|全案|推荐|构思|我想做|量产|再生产|迭代|灵感|文创|卖给|怎么卖|创作|评审/.test(
    question,
  )
    ? ASTRA_ID
    : LUNA_ID
}

export function unsafeText(text) {
  return (
    flags(text).length > 0 ||
    /(?:sk-[A-Za-z0-9_-]{12,}|-----BEGIN.+KEY-----)/i.test(
      text.normalize('NFKC'),
    )
  )
}

export function reviewSnippets(docs, question) {
  const permitted = docs.filter(
    (d) =>
      (d.external === true && d.rights === '已获产品开发授权') ||
      (d.sample === true &&
        samplePapers.some(
          (s) => s.id === d.id && JSON.stringify(s) === JSON.stringify(d),
        )),
  )
  const withoutMeta = permitted.map((d) => ({
    ...d,
    text: (d.text || '')
      .replace(
        /^(?:作者|讲述人|撰文|单位|来源|网址|署名|期次|链接)[：:].*$/gm,
        '',
      )
      .trim(),
  }))
  const choices = []
  const add = (s, label, docId) => {
    const text = s.trim()
    if (
      !text ||
      text.length > 320 ||
      unsafeText(text) ||
      choices.some((c) => c.text === text)
    )
      return
    choices.push({ text, label, docId })
  }
  for (const e of retrieve(withoutMeta, question, 8)) {
    if (e.score > 0)
      add(e.raw, e.doc.title + ' · 第 ' + e.page + ' 页', e.doc.id)
  }
  for (const d of withoutMeta) {
    const detail = [
      ['工艺', d.steps],
      ['材料', d.materials],
      ['纹样', d.motifs],
      ['限制', d.limits],
    ]
      .filter(([, v]) => v)
      .map(([name, v]) => name + '：' + v)
      .join('\n')
    if (!d.text || !choices.some((c) => c.label === d.title + ' · 第 1 页'))
      add(detail, d.title + ' · 工艺记录', d.id)
  }
  return {
    choices: choices.slice(0, 6),
    excluded: docs.length - permitted.length,
  }
}

export function validAstraInput(body) {
  const valid = (s, n) =>
    typeof s === 'string' && s.trim() !== '' && s.length <= n && !unsafeText(s)
  return (
    !!body &&
    typeof body === 'object' &&
    !Array.isArray(body) &&
    Object.keys(body).every((k) =>
      ['question', 'snippets', 'preference', 'previous', 'task'].includes(k),
    ) &&
    [undefined, 'auto', 'ideas', 'physical', 'digital'].includes(body.task) &&
    valid(body.question, 300) &&
    Array.isArray(body.snippets) &&
    body.snippets.length > 0 &&
    body.snippets.length <= 4 &&
    body.snippets.every((s) => valid(s, 320)) &&
    (body.preference === undefined || valid(body.preference, 300)) &&
    (body.previous === undefined || valid(body.previous, 300))
  )
}

// Only generic catalogue labels and the estimates shown in the review are sent.
// No project names, raw uploads, supplier records, or approval data enter this text.
const forms = [
  '杯垫',
  '桌屏',
  '冰箱贴',
  '书签',
  '手势模拟游戏',
  '旋转拼图游戏',
  '配色游戏',
  '节拍游戏',
  '氛围灯',
  '茶壶',
  '流苏包挂',
  '首饰盒',
  '折扇',
  '花器',
  '座钟',
  '帆布包',
]
export function projectBrief(plans, audit, issue) {
  if (!audit)
    return {
      task: 'ideas',
      question:
        '依据所选工艺和材料，依次设计四款文创产品。载体依次为' +
        plans.map((p) => forms[p.i]).join('、') +
        '。请区分使用场景、目标客群和工艺转译方式，保持各载体和交互方式不变。',
    }
  const p = plans[0],
    task = p.digital ? 'digital' : 'physical'
  const spec = p.digital
    ? '单局约' + p.sec + '秒'
    : p.size.join('×') +
      ' mm，首批' +
      p.qty +
      '件，单件估算' +
      p.cost +
      '元，试售价' +
      p.price +
      '元'
  return {
    task,
    question:
      '为' +
      forms[p.i] +
      '起草六章落地与商业验证建议。' +
      spec +
      '。首期估算' +
      p.investment +
      '元，预计' +
      p.days +
      '个工作日。' +
      (p.cap ? '预算上限' + p.cap + '元。' : '') +
      (issue >= 0
        ? '反馈方向为' +
          ['定价高', '工时过长', '传播性弱', '第三帧过难'][issue] +
          '。'
        : '') +
      '待核实项目包括' +
      (audit.pending.map((x) => x.label).join('、') || '复核原件') +
      '。仅据原文陈述工艺，估算须验证。',
  }
}
