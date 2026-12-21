import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  UsersRound,
  Files,
  PackageCheck,
  Timer,
  ChartNoAxesCombined,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  PanelsTopLeft,
  BookOpen,
  Maximize,
  Minimize,
  Search,
  X,
  FlaskConical,
  TrendingUp,
  TrendingDown,
  Info,
  ListFilter,
} from 'lucide-react'
import {
  roles,
  projects,
  steps,
  reportFor,
  duration,
  clock,
  reportCsv,
} from './usage'
import { save } from './material'
import './analytics.css'

const pct = (n) => (n == null ? '—' : n.toFixed(1) + '%')
const dayLabel = (date) => date.slice(5).replace('-', '/')
const shortDay = (date) => dayLabel(date).replace('/', '.')
const colors = ['#c53f35', '#277d78', '#b67523', '#536b9c']
const metrics = [
  [
    'dau',
    '日均活跃用户',
    UsersRound,
    '人',
    '将每日去重的活跃人数（DAU）相加，再除以统计天数。打开档案或查看样品计为活跃。',
  ],
  [
    'output',
    '人均每日生成全案',
    Files,
    '份',
    '全案总份数除以活跃人日。每名用户一天最多计一个活跃人日，未生成全案的活跃用户也计入分母。',
  ],
  [
    'rate',
    '全案导出率',
    PackageCheck,
    '%',
    '当日至少导出一份全案的用户计一个导出人日。导出人日除以活跃人日，得到整个周期的导出率。',
  ],
  [
    'time',
    '首次导出中位用时',
    Timer,
    '',
    '每个导出人日从首次浏览到首次导出的时长，取中位数。未导出者不计入耗时。',
  ],
]
function curve(values, top, width, height, floor = 0) {
  const dx = width / (values.length - 1)
  const y = (v) => height - ((v - floor) / (top - floor)) * height
  let path = ''
  values.forEach((v, i) => {
    if (v == null) return
    const x = i * dx
    const last = values[i - 1]
    if (last == null) path += 'M' + x + ',' + y(v)
    else
      path +=
        ' C' +
        (x - dx * 0.58) +
        ',' +
        y(last) +
        ' ' +
        (x - dx * 0.42) +
        ',' +
        y(v) +
        ' ' +
        x +
        ',' +
        y(v)
  })
  return path
}
function Spark({ values, idx }) {
  const vals = values.filter((v) => v != null)
  if (!vals.length) return null
  const top = Math.max(...vals),
    low = Math.min(...vals)
  const path = curve(values, top === low ? top + 1 : top, 108, 34, low)
  return (
    <svg className="uSpark" viewBox="-1 -3 110 46" aria-hidden="true">
      <defs>
        <linearGradient id={'spark' + idx} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor={colors[idx]} stopOpacity=".17" />
          <stop offset="1" stopColor={colors[idx]} stopOpacity="0" />
        </linearGradient>
      </defs>
      {vals.length === values.length && (
        <path d={path + ' V43 H0 Z'} fill={'url(#spark' + idx + ')'} />
      )}
      <path
        d={path}
        fill="none"
        stroke={colors[idx]}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  )
}

function Numbers({ report }) {
  const { summary, previous, days, daily } = report
  return (
    <div className="uNumbers">
      {metrics.map(([key, label, Icon, unit, description], idx) => {
        const now = summary[key],
          prev = previous[key]
        const diff =
          now == null || !prev
            ? null
            : key === 'rate'
              ? now - prev
              : ((now - prev) / prev) * 100
        const positive = key === 'time' ? diff < 0 : diff > 0
        const Trend = diff > 0 ? TrendingUp : TrendingDown
        return (
          <div key={key} className="uMetric" style={{ '--tone': colors[idx] }}>
            <div className="uLabel" title={description}>
              <Icon />
              {label}
              {idx === 0 && <small>DAU</small>}
            </div>
            <div className="uReading">
              <strong>
                {now == null ? (
                  '—'
                ) : key === 'time' ? (
                  <>
                    {Math.floor(now / 60)}
                    <small>分</small>
                    {String(now % 60).padStart(2, '0')}
                    <small>秒</small>
                  </>
                ) : (
                  <>
                    {now.toFixed(key === 'output' ? 2 : 1)}
                    <small>{unit}</small>
                  </>
                )}
              </strong>
              <Spark values={daily.map((d) => d[key])} idx={idx} />
            </div>
            <div className="uChange">
              较前 {days} 天
              {diff == null ? (
                '—'
              ) : Math.abs(diff) < 0.05 ? (
                '持平'
              ) : (
                <span className={positive ? 'isBetter' : 'isLower'}>
                  <Trend />
                  {diff > 0 ? '+' : '−'}
                  {Math.abs(diff).toFixed(1)}
                  {key === 'rate' ? ' 个百分点' : '%'}
                </span>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function TrendChart({ report, onDay }) {
  const [hover, setHover] = useState(null)
  const [mode, setMode] = useState(0)
  useEffect(() => setHover(null), [report])
  const daily = report.daily
  const series =
    mode === 0
      ? [
          ['日活用户', daily.map((d) => d.people), colors[0]],
          ['导出用户', daily.map((d) => d.counts[3]), colors[1]],
        ]
      : mode === 1
        ? [['人均全案（份）', daily.map((d) => d.output), colors[1]]]
        : [
            [
              '首次导出（分钟）',
              daily.map((d) => (d.time == null ? null : d.time / 60)),
              colors[3],
            ],
          ]
  const peak = Math.max(...series.flatMap((s) => s[1]))
  const step =
    [0.25, 0.5, 1, 2, 2.5, 4, 5, 10, 15, 20].find((n) => n * 4 >= peak) || 30
  const max = step * 4
  const n = daily.length - 1,
    active = hover == null ? null : daily[hover]
  const offset = (i) => (i / n) * 100 + '%'
  const ticks =
    n === 29
      ? [0, 5, 10, 15, 20, 25, 29]
      : n === 13
        ? [0, 2, 4, 6, 8, 10, 13]
        : [0, 1, 2, 3, 4, 5, 6]
  return (
    <div className="uPanel uTrend">
      <div className="uPanelHead">
        <h2>{['活跃与导出趋势', '人均产出趋势', '首次导出耗时趋势'][mode]}</h2>
        <div className="uSegment">
          {['人数', '产出', '耗时'].map((t, i) => (
            <button
              key={t}
              aria-pressed={mode === i}
              onClick={() => {
                setMode(i)
                setHover(null)
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <div className="uLegend">
        {series.map(([name, , color]) => (
          <span key={name}>
            <i style={{ color }} />
            {name}
          </span>
        ))}
        <small>点击图表查看当日记录</small>
      </div>
      <div className="uPlot">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="uGrid" style={{ top: i * 25 + '%' }}>
            <span>{step * (4 - i)}</span>
          </div>
        ))}
        <svg
          viewBox="0 0 720 208"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {series.map(([name, values, color], i) => {
            const path = curve(values, max, 720, 208)
            return (
              <g key={name}>
                <defs>
                  <linearGradient id={'area' + i} x1="0" x2="0" y1="0" y2="1">
                    <stop stopColor={color} stopOpacity=".135" />
                    <stop offset="1" stopColor={color} stopOpacity=".012" />
                  </linearGradient>
                </defs>
                {!values.includes(null) && (
                  <path fill={'url(#area' + i + ')'} d={path + ' V208 H0Z'} />
                )}
                <path
                  fill="none"
                  stroke={color}
                  strokeWidth="2.5"
                  vectorEffect="non-scaling-stroke"
                  d={path}
                />
              </g>
            )
          })}
        </svg>
        {ticks.map((i) => (
          <span key={i} className="uX" style={{ left: offset(i) }}>
            {dayLabel(daily[i].date)}
          </span>
        ))}
        {active && <div className="uCursor" style={{ left: offset(hover) }} />}
        {daily.map((d, i) => (
          <button
            type="button"
            key={d.date}
            className="uPoint"
            style={{ left: offset(i), width: 100 / n + '%' }}
            aria-label={
              d.date +
              '，日活 ' +
              d.people +
              ' 人，导出 ' +
              d.counts[3] +
              ' 人，查看详情'
            }
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            onClick={() => {
              setHover(null)
              onDay(d)
            }}
          >
            {series.map(
              ([name, values, color]) =>
                values[i] != null && (
                  <i
                    key={name}
                    className={
                      (hover === i ? 'on' : '') + (n > 15 ? ' dense' : '')
                    }
                    style={{ top: (1 - values[i] / max) * 100 + '%', color }}
                  />
                ),
            )}
          </button>
        ))}
        {active && (
          <div
            className="uTip"
            style={
              hover > n / 2
                ? { right: offset(n - hover) }
                : { left: offset(hover) }
            }
          >
            <b>{active.date}</b>
            <div>
              日活用户 <strong>{active.people} 人</strong>
            </div>
            <div>
              导出用户 <strong>{active.counts[3]} 人</strong>
            </div>
            <div>
              人均全案 <strong>{active.output?.toFixed(2) ?? '—'} 份</strong>
            </div>
            <div>
              首次导出 <strong>{duration(active.time)}</strong>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function Funnel({ summary }) {
  const { counts } = summary
  const losses = counts.slice(1).map((v, i) => 1 - v / counts[i])
  const j = losses.indexOf(Math.max(...losses))
  const names = ['浏览', '生成方案', '生成全案', '导出']
  return (
    <div className="uPanel uFunnel">
      <div className="uPanelHead">
        <h2>创作转化漏斗</h2>
        <span>按活跃人日统计</span>
      </div>
      <div className="uStages">
        {steps.map((label, i) => {
          const part = counts[i] / counts[0]
          return (
            <div className="uStage" key={label}>
              <div className="uStageText">
                {label}
                <b>{counts[i].toLocaleString('zh-CN')}</b>
                <span>{pct(part * 100)}</span>
              </div>
              <div className="uTrack">
                <i style={{ width: part * 100 + '%' }} />
              </div>
            </div>
          )
        })}
      </div>
      <div className="uLoss">
        <Info />从{names[j]}到{names[j + 1]}的流失率最高，达{' '}
        {pct(100 * losses[j])}
      </div>
    </div>
  )
}

function Craft({ index }) {
  return (
    <span className="uCraft">
      <i style={{ backgroundPosition: index * 25 + '% 0%' }} />
      {projects[index]}
    </span>
  )
}
function Rate({ value }) {
  return (
    <span className="uRate">
      <i>
        <i style={{ width: (value || 0) + '%' }} />
      </i>
      {pct(value)}
    </span>
  )
}
function Grid({ head, children }) {
  return (
    <div className="uScroll" tabIndex={0}>
      <table>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

function Breakdown({ report, open }) {
  const [tab, setTab] = useState(0)
  const [term, setTerm] = useState('')
  const [page, setPage] = useState(0)
  useEffect(() => {
    setPage(0)
    setTerm('')
  }, [report.role])
  const { crafts, daily, customers } = report
  const users = customers.filter((c) =>
    c.id.toLowerCase().includes(term.trim().toLowerCase()),
  )
  const pageSize = 8
  const lastPage = Math.max(0, Math.ceil(users.length / pageSize) - 1)
  return (
    <div className="uPanel uBreak">
      <div className="uTables">
        <div className="uTabs">
          {['非遗项目表现', '用户明细', '每日数据'].map((t, i) => (
            <button key={t} aria-pressed={i === tab} onClick={() => setTab(i)}>
              {t}
            </button>
          ))}
        </div>
        {tab === 1 ? (
          <div className="uFind">
            <Search />
            <input
              type="search"
              value={term}
              aria-label="搜索用户编号"
              placeholder="搜索用户编号"
              onChange={(e) => {
                setTerm(e.target.value)
                setPage(0)
              }}
            />
          </div>
        ) : (
          <span className="uMeta">
            {tab === 0
              ? '按活跃人数排序，同一用户可体验多个项目'
              : '点击日期查看当日记录'}
          </span>
        )}
      </div>
      {tab === 0 ? (
        <Grid
          head={[
            '非遗项目',
            '活跃人数',
            '活跃人日',
            '方案组数',
            '全案份数',
            '导出人日',
            '全案导出率',
            '首次导出中位用时',
          ]}
        >
          {crafts.map((c) => (
            <tr key={c.name}>
              <td>
                <Craft index={c.index} />
              </td>
              <td>{c.people}</td>
              <td>{c.counts[0]}</td>
              <td>{c.groups}</td>
              <td>{c.total}</td>
              <td>{c.counts[3]}</td>
              <td>
                <Rate value={c.rate} />
              </td>
              <td>{duration(c.time)}</td>
            </tr>
          ))}
        </Grid>
      ) : tab === 1 ? (
        <>
          <Grid
            head={[
              '用户编号',
              '用户类型',
              '活跃天数',
              '全案份数',
              '导出天数',
              '首次导出中位用时',
              '最近活跃',
            ]}
          >
            {users.slice(page * pageSize, (page + 1) * pageSize).map((c) => (
              <tr
                key={c.id}
                className="uClickable"
                onClick={() => open({ user: c })}
              >
                <td>
                  <button>
                    {c.id}
                    <ChevronRight />
                  </button>
                </td>
                <td>{roles[c.role]}</td>
                <td>{c.counts[0]}</td>
                <td>{c.total}</td>
                <td>{c.counts[3]}</td>
                <td>{duration(c.time)}</td>
                <td>{c.last || '—'}</td>
              </tr>
            ))}
          </Grid>
          {!users.length && (
            <p className="uEmpty">
              没有匹配的编号，请试试其他编号或切换用户类型。
            </p>
          )}
          <div className="uPagination">
            <span>共 {users.length} 位用户</span>
            <button
              aria-label="上一页"
              disabled={!page}
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeft />
            </button>
            {page + 1} / {lastPage + 1}
            <button
              aria-label="下一页"
              disabled={page >= lastPage}
              onClick={() => setPage(page + 1)}
            >
              <ChevronRight />
            </button>
          </div>
        </>
      ) : (
        <Grid
          head={[
            '日期',
            '日活用户',
            '日活率',
            '全案份数',
            '导出用户',
            '全案导出率',
            '首次导出中位用时',
          ]}
        >
          {daily
            .slice()
            .reverse()
            .map((d) => (
              <tr
                key={d.date}
                className="uClickable"
                onClick={() => open({ day: d })}
              >
                <td>
                  <button>
                    {d.date}
                    <ChevronRight />
                  </button>
                </td>
                <td>{d.people}</td>
                <td>{pct((100 * d.people) / customers.length)}</td>
                <td>{d.total}</td>
                <td>{d.counts[3]}</td>
                <td>
                  <Rate value={d.rate} />
                </td>
                <td>{duration(d.time)}</td>
              </tr>
            ))}
        </Grid>
      )}
    </div>
  )
}

function Details({ data, report, close }) {
  const dialog = useRef()
  useEffect(() => {
    dialog.current.showModal()
  }, [])
  const { day, user } = data
  const logs = user
    ? user.logs
    : day
      ? report.rows
          .filter((r) => r.date === day.date)
          .sort((a, b) => a.start - b.start)
      : null
  return (
    <dialog
      className={'uDialog ' + (logs ? 'wide' : '')}
      ref={dialog}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
      aria-labelledby="uDetailTitle"
    >
      <div>
        <div className="uPanelHead">
          <h2 id="uDetailTitle">
            {user
              ? user.id + ' · ' + roles[user.role]
              : day
                ? day.date + ' 使用记录'
                : '指标口径'}
          </h2>
          <button aria-label="关闭" onClick={close}>
            <X />
          </button>
        </div>
        {logs ? (
          <>
            <p>
              模拟数据　
              {user
                ? '本期活跃 ' +
                  user.counts[0] +
                  ' 天，生成 ' +
                  user.total +
                  ' 份全案，导出 ' +
                  user.counts[3] +
                  ' 天'
                : '日活 ' +
                  day.people +
                  ' 人，生成 ' +
                  day.total +
                  ' 份全案，导出 ' +
                  day.counts[3] +
                  ' 人'}
            </p>
            {logs.length ? (
              <Grid
                head={[
                  user ? '日期' : '用户编号',
                  '非遗项目',
                  '开始时间',
                  '方案组数',
                  '全案份数',
                  '首次导出',
                  '导出耗时',
                ]}
              >
                {logs.map((r) => (
                  <tr key={r.date + r.id}>
                    <td>{user ? r.date : r.id}</td>
                    <td>{projects[r.craft]}</td>
                    <td>{clock(r.start)}</td>
                    <td>{r.groups}</td>
                    <td>{r.reports}</td>
                    <td>
                      {r.seconds === null ? '—' : clock(r.start + r.seconds)}
                    </td>
                    <td>{duration(r.seconds)}</td>
                  </tr>
                ))}
              </Grid>
            ) : (
              <p className="uEmpty">该用户在所选周期内没有活跃记录。</p>
            )}
          </>
        ) : (
          <div className="uDefinitions">
            <p>
              本页以 100
              位虚构用户模拟工作台使用情况，用于产品演示。所有图表、明细和导出文件均来自同一组模拟记录。
            </p>
            {metrics.map(([key, label, , , desc]) => (
              <div key={key}>
                <b>{label}</b>
                <p>{desc}</p>
              </div>
            ))}
            <b>创作转化漏斗</b>
            <p>
              同一用户同一天在每一步只计一次，跨天累加。每一步的百分比以活跃人日为分母，流失率以上一步人日为分母。每个活跃人日归入当天的主要非遗项目。
            </p>
            <b>统计周期</b>
            <p>
              按北京时间自然日统计，和紧邻的等长前一周期比较。日活率为当天活跃人数除以所选用户群总人数。无导出记录时耗时显示为“—”。
            </p>
          </div>
        )}
      </div>
    </dialog>
  )
}

export function Analytics({ Brand }) {
  const [days, setDays] = useState(14)
  const [role, setRole] = useState(-1)
  const [detail, open] = useState(null)
  const [full, setFull] = useState(!!document.fullscreenElement)
  const report = useMemo(() => reportFor(days, role), [days, role])
  const { start, end, summary, customers } = report
  useEffect(() => {
    const sync = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])
  function download() {
    save(
      '非遗造物局-模拟数据-' +
        (roles[role] || '全部用户') +
        '-' +
        start +
        '至' +
        end +
        '.csv',
      reportCsv(report),
      'text/csv;charset=utf-8',
    )
  }
  return (
    <div className="usage">
      <div className="uTop">
        <div className="uWrap">
          <Brand />
          <div className="uPages">
            <a href="#studio">
              <PanelsTopLeft />
              工作台
            </a>
            <span aria-current="page">
              <ChartNoAxesCombined />
              数据看板
            </span>
          </div>
          <button
            className="uHelp"
            onClick={() => open({})}
            aria-label="指标口径"
          >
            <BookOpen />
            <span>指标口径</span>
          </button>
          {document.fullscreenEnabled && (
            <button
              className="uFull"
              aria-label={full ? '退出全屏' : '全屏展示'}
              title={full ? '退出全屏' : '全屏展示'}
              onClick={() =>
                full
                  ? document.exitFullscreen()
                  : document.documentElement.requestFullscreen()
              }
            >
              {full ? <Minimize /> : <Maximize />}
            </button>
          )}
        </div>
      </div>
      <div className="uWrap uBody">
        <div className="uIntro">
          <div>
            <div className="uHeading">
              <h1>用户活跃与效率</h1>
              <span>
                <FlaskConical />
                模拟数据
              </span>
            </div>
            <div className="uSample">
              <span>
                样本用户 <b>{customers.length}</b> 人
              </span>
              <i />
              <span>
                周期活跃 <b>{summary.people}</b> 人
              </span>
              <i />
              <span>
                累计生成 <b>{summary.total.toLocaleString('zh-CN')}</b> 份全案
              </span>
            </div>
          </div>
          <div className="uTools">
            <div className="uPick">
              <ListFilter />
              <span>{roles[role] || '全部用户'}</span>
              <select
                aria-label="用户类型"
                value={role}
                onChange={(e) => setRole(+e.target.value)}
              >
                <option value={-1}>全部用户</option>
                {roles.map((r, i) => (
                  <option key={r} value={i}>
                    {r}
                  </option>
                ))}
              </select>
              <ChevronDown />
            </div>
            <div className="uPick uDates">
              <CalendarDays />
              <span data-short={shortDay(start) + ' – ' + shortDay(end)}>
                {start.replaceAll('-', '.')} – {shortDay(end)}
              </span>
              <b aria-hidden="true">{days} 天</b>
              <select
                aria-label="统计周期"
                value={days}
                onChange={(e) => setDays(+e.target.value)}
              >
                {[7, 14, 30].map((n) => (
                  <option key={n} value={n}>
                    {n} 天
                  </option>
                ))}
              </select>
              <ChevronDown />
            </div>
            <button
              className="uDownload"
              onClick={download}
              aria-label="导出报表"
              title="导出模拟数据 CSV"
            >
              <Download />
              <span>导出报表</span>
            </button>
          </div>
        </div>
        <Numbers report={report} />
        <div className="uCharts">
          <TrendChart report={report} onDay={(day) => open({ day })} />
          <Funnel summary={summary} />
        </div>
        <Breakdown report={report} open={open} />
        <div className="uNote">
          本页为产品演示，所有指标均由 100 位虚构用户的模拟使用记录计算得出。
        </div>
      </div>
      {detail && (
        <Details data={detail} report={report} close={() => open(null)} />
      )}
    </div>
  )
}
