// A fixed interview scenario. No browser history, requests or customer identities.
export const roles = ['文创设计师', '文旅运营', '非遗工坊', '高校师生']
export const projects = [
  '北京景泰蓝',
  '苏州苏绣',
  '华县皮影戏',
  '建窑建盏',
  '东阳木雕',
]
export const periodEnd = '2026-12-13'
export const steps = [
  '浏览档案 / 样品',
  '生成产品方案',
  '生成落地全案',
  '导出全案',
]
const dayMs = 86400000
function dateBefore(offset) {
  return new Date(Date.parse(periodEnd) - dayMs * offset)
    .toISOString()
    .slice(0, 10)
}
function randomSequence(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function simulate() {
  const random = randomSequence(20261214)
  const users = Array.from({ length: 100 }, (_, i) => {
    const k = (i * 37 + 23) % 100
    const role = k < 38 ? 0 : k < 64 ? 1 : k < 85 ? 2 : 3
    const affinity = random()
    return {
      id: 'FY-' + String(i + 1).padStart(3, '0'),
      role,
      craft: Math.floor(random() * 5),
      frequency: 0.045 + 0.66 * affinity ** 1.3,
      skill: 0.4 * affinity + 0.6 * random(),
    }
  })
  // One row per active user-day, attributed to that day's primary craft.
  const rows = []
  for (let offset = 59; offset >= 0; offset--) {
    const date = dateBefore(offset)
    const weekday = new Date(date).getUTCDay()
    const growth = 1 - offset / 59
    const demand =
      [0.78, 1.06, 1.09, 1.14, 1.04, 0.98, 0.86][weekday] *
      (0.88 + random() * 0.22)
    for (const user of users) {
      const { id, role, skill } = user
      const prob =
        demand *
        user.frequency *
        (0.87 + growth * 0.48) *
        [1.12, 1.03, 0.94, 0.85][role]
      if (random() >= prob) continue
      const pick = random()
      const craft =
        random() < 0.49
          ? user.craft
          : pick < 0.34
            ? 0
            : pick < 0.57
              ? 1
              : pick < 0.71
                ? 2
                : pick < 0.89
                  ? 3
                  : 4
      const start = Math.floor((8.5 + random() * 12.5) * 3600)
      const groups =
        random() < 0.68 + skill * 0.15 + growth * 0.06
          ? 1 + Math.floor(random() ** 1.6 * 4)
          : 0
      const reports =
        groups && random() < 0.57 + skill * 0.21 + growth * 0.12
          ? 1 + Math.floor(random() ** 1.35 * (groups + 1))
          : 0
      const exported =
        !!reports &&
        random() <
          0.47 + skill * 0.23 + growth * 0.15 + [0.05, 0, 0.04, -0.08][role]
      const seconds = exported
        ? Math.round(
            (220 + random() ** 1.35 * 1050) *
              (1.34 - skill * 0.55 - growth * 0.21),
          )
        : null
      rows.push({ date, id, role, craft, start, groups, reports, seconds })
    }
  }
  return { users, rows }
}
export const scenario = simulate()

export function median(values) {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  const i = Math.floor(sorted.length / 2)
  return sorted.length % 2
    ? sorted[i]
    : Math.round((sorted[i - 1] + sorted[i]) / 2)
}
export function summarize(rows, days = 1) {
  const durations = rows.filter((r) => r.seconds !== null).map((r) => r.seconds)
  const counts = [
    rows.length,
    rows.filter((r) => r.groups).length,
    rows.filter((r) => r.reports).length,
    durations.length,
  ]
  const total = rows.reduce((n, r) => n + r.reports, 0)
  return {
    counts,
    people: new Set(rows.map((r) => r.id)).size,
    groups: rows.reduce((n, r) => n + r.groups, 0),
    total,
    dau: rows.length / days,
    output: rows.length ? total / rows.length : null,
    rate: rows.length ? (100 * durations.length) / rows.length : null,
    time: median(durations),
  }
}
export function reportFor(days, role) {
  const users = scenario.users.filter((u) => role === -1 || role === u.role)
  const dates = Array.from({ length: days }, (_, i) => dateBefore(days - i - 1))
  const rows = scenario.rows.filter((r) => role === -1 || role === r.role)
  const recent = rows.filter((r) => r.date >= dates[0])
  const prev = rows.filter(
    (r) => r.date < dates[0] && r.date >= dateBefore(days * 2 - 1),
  )
  const daily = dates.map((date) => ({
    date,
    ...summarize(recent.filter((r) => r.date === date)),
  }))
  const crafts = projects
    .map((name, i) => ({
      name,
      index: i,
      ...summarize(recent.filter((r) => r.craft === i)),
    }))
    .sort((a, b) => b.people - a.people)
  const customers = users
    .map((u) => {
      const logs = recent.filter((r) => r.id === u.id).reverse()
      return { ...u, ...summarize(logs), logs, last: logs[0]?.date }
    })
    .sort((a, b) => b.counts[0] - a.counts[0] || b.total - a.total)
  return {
    days,
    role,
    start: dates[0],
    end: periodEnd,
    summary: summarize(recent, days),
    previous: summarize(prev, days),
    daily,
    crafts,
    customers,
    rows: recent,
  }
}

export function duration(seconds) {
  return seconds == null
    ? '—'
    : Math.floor(seconds / 60) +
        '分' +
        String(seconds % 60).padStart(2, '0') +
        '秒'
}
export function clock(seconds) {
  return new Date(seconds * 1000).toISOString().slice(11, 19)
}
export function reportCsv(report) {
  const {
    start,
    end,
    customers,
    daily,
    crafts,
    summary: s,
    role,
    rows,
  } = report
  const data = [
    ['非遗造物局 · 模拟数据', '仅用于演示，非实际运营业绩'],
    [
      '起始日期',
      '结束日期',
      '用户类型',
      '样本人数',
      '活跃人数',
      '日均活跃用户',
      '每活跃人日生成全案数',
      '导出率',
      '首次导出中位秒数',
    ],
    [
      start,
      end,
      roles[role] || '全部用户',
      customers.length,
      s.people,
      s.dau.toFixed(1),
      s.output?.toFixed(2),
      s.rate?.toFixed(1) + '%',
      s.time,
    ],
    [],
    [
      '每日明细',
      '日活用户',
      '生成方案人数',
      '生成全案人数',
      '导出人数',
      '全案份数',
      '首次导出中位秒数',
    ],
    ...daily.map((d) => [d.date, ...d.counts, d.total, d.time]),
    [],
    [
      '非遗项目',
      '活跃人数',
      '活跃人日',
      '方案组数',
      '全案份数',
      '导出人日',
      '首次导出中位秒数',
    ],
    ...crafts.map((c) => [
      c.name,
      c.people,
      c.counts[0],
      c.groups,
      c.total,
      c.counts[3],
      c.time,
    ]),
    [],
    [
      '模拟用户',
      '用户类型',
      '活跃天数',
      '方案组数',
      '全案份数',
      '导出天数',
      '首次导出中位秒数',
      '最近活跃',
    ],
    ...customers.map((c) => [
      c.id,
      roles[c.role],
      c.counts[0],
      c.groups,
      c.total,
      c.counts[3],
      c.time,
      c.last,
    ]),
    [],
    [
      '模拟使用记录',
      '用户编号',
      '用户类型',
      '非遗项目',
      '开始时间',
      '方案组数',
      '全案份数',
      '首次导出时间',
      '首次导出耗时（秒）',
    ],
    ...rows.map((r) => [
      r.date,
      r.id,
      roles[r.role],
      projects[r.craft],
      clock(r.start),
      r.groups,
      r.reports,
      r.seconds === null ? '' : clock(r.start + r.seconds),
      r.seconds,
    ]),
  ]
  return '\ufeff' + data.map((row) => row.join(',')).join('\r\n')
}
