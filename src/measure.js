import { newForms } from './forms.js'
import { improvements } from './trial.js'
import { quantities } from './intent.js'
import { money } from './engine.js'
const clip = (x) => Math.max(0, Math.min(100, Math.round(x)))
const mean = (values) => clip(values.reduce((a, b) => a + b, 0) / values.length)
export function inferBudget(q) {
  const n = quantities(q)
  const hit = n.match(
    /(?:总投入|总预算|预算|启动资金|总价|投入|花费|总共|总成本)(?:大约|不超过|只有|最多|控制在|约|是|为|不高于|不要超过|别超过|控制到|上限|以内|不超|在|\s|[¥￥])*([0-9]+(?:\.\d+)?)\s*([万千]?)(?![0-9.万千]|\s*[个套份件枚])/,
  )
  if (!hit) return 0
  return Math.round(+hit[1] * ({ 万: 10000, 千: 1000 }[hit[2]] || 1))
}
export function adjust(p, config = {}) {
  const qty = Number(config.qty) || p.qty
  const cap =
    config.cap == null || config.cap === ''
      ? inferBudget(p.q)
      : Number(config.cap)
  const deadline = Number(config.deadline) || 30
  const common = { ...p, qty, cap, deadline }
  if (p.digital) {
    const daily = Number(config.daily) || p.budget[2][2]
    const budget = p.budget.map((row, i) =>
      i === 2 ? [row[0], row[1], daily, row[1] * daily] : row,
    )
    const cost = budget.reduce((n, r) => n + r[3], 0)
    return { ...common, budget, cost, investment: cost }
  }
  const capacity = Number(config.capacity) || 4
  const hours = (qty * p.labor) / 60,
    days = Math.max(p.days, 10 + Math.ceil(hours / (7 * capacity)))
  return {
    ...common,
    capacity,
    price: Number(config.price) || p.price,
    days,
    hours,
    investment: p.cost * qty + p.fee,
  }
}

export function measure(p) {
  const v = p.digital,
    id = p.i
  const tactile = p.a.id < 0 ? 14 : [8, 12, 6, 16, 10][p.a.id]
  const priorities = [
    /日常|喝|茶|杯|办公室/,
    /礼|摆件|商务|桌面/,
    /便宜|旅游|旅行|冰箱|低价/,
    /书|文具|读/,
    /体验|动手|亲子/,
    /解谜|拼图/,
    /色|分享|晒图/,
    /音乐|节拍|节奏/,
    ...newForms.map((f) => f[12]),
  ]
  const relevance = priorities[id].test(p.q)
    ? 97
    : p.q.length === 0
      ? 76
      : v && /游戏|互动|数字/.test(p.q)
        ? 88
        : !v && /实体|周边/.test(p.q)
          ? 85
          : 67
  const priceFit = v
    ? 93
    : p.gift
      ? 99 - p.price / 14
      : 101 - p.price / (p.cheap ? 2.5 : 4.5)
  const market = [
    relevance,
    priceFit,
    [94, 48, 71, 83, 67, 62, 70, 78, 86, 81, 78, 70, 64, 57, 89, 92][id],
    [65, 80, 79, 69, 84, 76, 96, 88, 94, 82, 91, 73, 96, 89, 78, 87][id],
    p.a.id < 0 ? 54 : v ? 94 : Math.min(97, 52 + p.d * 0.9),
  ].map(clip)
  const effort = v ? p.budget.reduce((s, r) => s + r[1], 0) : p.labor
  const pressure = p.cap
    ? Math.min(100, (65 * p.investment) / p.cap)
    : Math.min(100, 50 * Math.sqrt(p.investment / 24000))
  const difficulty = [
    v ? effort * 2.4 : 21 + effort * 0.85,
    v ? 43 + 4 * p.budget[1][1] : 37 + tactile + p.d * 0.38,
    v ? 48 + 1.5 * p.budget[2][1] : 35 + tactile + p.g * 0.12,
    pressure,
    (p.days * 66) / p.deadline,
  ].map(clip)
  const score = mean(market),
    hard = mean(difficulty)
  const ma = ['人群匹配', '价格友好', '使用频率', '分享吸引力', '文化辨识度']
  const da = [
    v ? '制作人天' : '手工工时',
    v ? '原画复杂度' : '工艺难度',
    v ? '开发难度' : '品控难度',
    '资金压力',
    '交期压力',
  ]
  const pain = da[difficulty.indexOf(Math.max(...difficulty))]
  const strength = ma[market.indexOf(Math.max(...market))]
  let action = v
    ? '先用独立试玩版验证操作，再按通过率决定开发范围。'
    : '先做三件封样，按工坊实际工时重新核算。'
  if (p.days > p.deadline)
    action =
      '预计比期望交期晚 ' +
      (p.days - p.deadline) +
      ' 个工作日。' +
      (v ? '建议首发只保留一套主题。' : '可降低首批数量或增加手作人数。')
  if (p.cap && p.investment > p.cap) {
    const max = v ? 0 : Math.max(0, Math.floor((p.cap - p.fee) / p.cost))
    action =
      '当前超出预算 ' +
      money(p.investment - p.cap) +
      '。' +
      (v
        ? '建议先做教学与挑战两帧验证。'
        : max
          ? '按当前单价，预算可覆盖 ' + max + ' 件。'
          : '预算不足以支付打样费与首件成本。')
  }
  return { market, difficulty, ma, da, score, hard, strength, pain, action }
}

export function metrics(p, inputs = []) {
  const rules = p.digital
    ? [
        ['开局率', '开局人数', '访问人数', 30, 2],
        ['第 3 帧通过率', '通过人数', '进入人数', 80, 3],
        ['海报保存率', '保存人数', '结算人数', 20, 2],
      ]
    : [
        ['点击率', '点击人数', '曝光人数', 5, 2],
        ['加购意愿', '愿意购买', '受访人数', 15, 0],
        ['同一负面反馈占比', '同类评论', '有效评论', 20, 1],
      ]
  return rules.map(([title, n, d, min, issue], i) => {
    const a = inputs[i * 2],
      b = inputs[i * 2 + 1],
      down = !p.digital && i === 2
    const filled = (x) => x !== undefined && x !== '' && x !== null
    const missing = !filled(a) || !filled(b)
    const invalid =
      !missing &&
      (+b <= 0 || +a > +b || +a < 0 || ![+a, +b].every(Number.isSafeInteger))
    const value = missing || invalid ? null : (+a * 100) / +b
    const bad = value != null && (down ? value >= min : value < min)
    return {
      title,
      n,
      d,
      invalid,
      issue,
      bad,
      value,
      label:
        value == null
          ? invalid
            ? '请检查数量'
            : '未录入'
          : value.toFixed(1) + '%',
      target: (down ? '< ' : '≥ ') + min + '%',
      counts: value == null ? '—' : a + ' / ' + b,
    }
  })
}
export function attachReview(p, sections, book) {
  const notes = Object.values(book.notes || {})
  const changed = sections.map(([title, rows], section) => [
    title,
    rows.map((row, idx) => {
      return row.map((cell, col) => {
        const note = book.notes?.[[section, idx, col].join('-')]
        return note?.state === '已采纳' ? note.text : cell
      })
    }),
  ])
  const report = measure(p)
  const ms = metrics(p, book.example ? book.test : book.inputs)
  const add = [
    [
      '双维测款 · 规则估算',
      [
        ['维度', '评分', '分项（满分 100）'],
        [
          '市场潜力',
          report.score,
          report.ma.map((a, i) => a + ' ' + report.market[i]).join(' / '),
        ],
        [
          '落地难度',
          report.hard,
          report.da.map((a, i) => a + ' ' + report.difficulty[i]).join(' / '),
        ],
        [
          '首期投入',
          money(p.investment),
          '预算 ' +
            (p.cap ? money(p.cap) : '未指定') +
            '，目标 ' +
            p.deadline +
            ' 个工作日。' +
            report.action,
        ],
      ],
    ],
  ]
  if (notes.length)
    add.push([
      '工艺批注与修订记录',
      [
        ['对应条目', '原文', '修订意见', '状态'],
        ...notes.map((n) => [n.title, n.before, n.text, n.state]),
      ],
    ])
  if (ms.some((m) => m.value !== null))
    add.push([
      '市场测款记录 · ' + (book.example ? '模拟样例' : '用户录入'),
      [
        ['指标', '人数或条数', '比率', '目标'],
        ...ms.map((m) => [m.title, m.counts, m.label, m.target]),
      ],
    ])
  if (book.receipts?.length)
    add.push([
      '试用反馈记录 · 顾客反馈卡',
      [
        ['版本', '意向', '建议', '补充意见'],
        ...book.receipts.map((r) => [
          r.version,
          r.like,
          improvements[r.issue],
          r.note || '未补充',
        ]),
      ],
    ])
  return {
    sections: changed,
    add,
    blocked: notes.some((n) => n.state === '暂停投产'),
  }
}
