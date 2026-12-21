import React, { useState } from 'react'
import {
  Radar,
  ChartNoAxesCombined,
  PenLine,
  Check,
  Trash2,
  Plus,
  Calculator,
  TriangleAlert,
  NotebookPen,
  CircleCheck,
  ChevronRight,
} from 'lucide-react'
import { adjust, measure, metrics } from './measure'
import { money } from './engine'

function Pentagon({ labels, values, accent, title, score }) {
  const xy = (i, r) => [
    144 + Math.sin((i * 2 * Math.PI) / 5) * r,
    116 - Math.cos((i * 2 * Math.PI) / 5) * r,
  ]
  const points = (v) => v.map((x, j) => xy(j, x * 0.79).join(',')).join(' ')
  return (
    <div className="pentagon">
      <h3>
        {title}
        <b style={{ color: accent }}>
          {score}
          <small> / 100</small>
        </b>
      </h3>
      <svg
        viewBox="0 0 288 230"
        role="img"
        aria-label={
          title + ' ' + labels.map((s, i) => s + values[i]).join('，')
        }
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <polygon
            key={n}
            fill={n === 1 ? '#00000003' : 'none'}
            stroke="#d8d6ce"
            points={points(Array(5).fill(n * 20))}
          />
        ))}
        {labels.map((l, i) => (
          <path
            key={l}
            stroke="#dfddd7"
            d={'M144 116 L' + xy(i, 79).join(' ')}
          />
        ))}
        <polygon
          fill={accent}
          fillOpacity=".16"
          stroke={accent}
          strokeWidth="2"
          points={points(values)}
        />
        {labels.map((l, i) => {
          const [x, y] = xy(i, values[i] * 0.79),
            [tx, ty] = xy(i, 104)
          return (
            <g key={l}>
              <circle cx={x} cy={y} r="4" fill={accent} stroke="white" />
              <text
                x={tx}
                y={ty}
                textAnchor="middle"
                fontSize="13"
                fill="#444b52"
              >
                {l}
              </text>
              <text
                fill={accent}
                fontWeight="600"
                x={tx}
                y={ty + 16}
                textAnchor="middle"
                fontSize="14"
              >
                {values[i]}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
export function Score({ p, onClick }) {
  const m = measure(p)
  return (
    <button className="miniscore" onClick={onClick} title="打开双维造物测款仪">
      <span>
        潜力 <b>{m.score}</b>
      </span>
      <span>
        难度 <b>{m.hard}</b>
      </span>
      <ChevronRight />
    </button>
  )
}
function Numeric({ label, value, set, placeholder, min = 1, max = 1000000 }) {
  return (
    <label>
      {label}
      <input
        type="number"
        inputMode="numeric"
        value={value ?? ''}
        placeholder={placeholder}
        min={min}
        max={max}
        step="1"
        onChange={(e) => set(e.target.value)}
      />
    </label>
  )
}

export function Bench({ original, index, annotations, apply }) {
  const [which, select] = useState(index),
    [draft, edit] = useState(
      original.map((p, i) => annotations[i].pricing || {}),
    )
  const raw = original[which],
    opts = draft[which],
    p = adjust(raw, opts)
  const m = measure(p)
  const change = (field, text) =>
    edit((d) => d.map((c, i) => (i === which ? { ...c, [field]: text } : c)))
  const inputs = p.digital
    ? [['daily', '前端日价（元）', raw.budget[2][2], 1, 80000]]
    : [
        ['qty', '首批数量（件）', raw.qty, 1, 99999],
        ['price', '单件零售价（元）', raw.price, 1, 999999],
        ['capacity', '手作人数', 4, 1, 999],
      ]
  inputs.push(
    ['cap', '首期预算（元）', adjust(raw).cap || '不限', 0, 99999999],
    ['deadline', '目标交期（工作日）', 30, 1, 3650],
  )
  const invalid = inputs.some(
    ([k, , , min, max]) =>
      opts[k] !== undefined &&
      opts[k] !== '' &&
      (!Number.isInteger(+opts[k]) || +opts[k] < min || +opts[k] > max),
  )
  const margin = (1 - p.cost / p.price) * 100
  const minUnits = p.digital
    ? Math.ceil(p.cost / p.price)
    : p.price > p.cost
      ? Math.ceil(p.fee / (p.price - p.cost))
      : null
  return (
    <div className="bench">
      <div className="benchTabs">
        {original.map((r, i) => (
          <button
            key={r.i}
            onClick={() => select(i)}
            className={which === i ? 'on' : ''}
          >
            {r.name.split(' · ').at(-1)}
          </button>
        ))}
      </div>
      <div className="pair">
        <Pentagon
          labels={m.ma}
          values={m.market}
          accent="#206e6a"
          title="市场潜力"
          score={m.score}
        />
        <Pentagon
          labels={m.da}
          values={m.difficulty}
          accent="#b84a38"
          title="落地难度"
          score={m.hard}
        />
      </div>
      <div className="metricIntro">
        <b>
          优势在{m.strength}，重点关注{m.pain}。
        </b>{' '}
        {m.action}
      </div>
      <h3>
        <Calculator />
        改改数字，看看能不能做
      </h3>
      <div className="estFields">
        {inputs.map(([k, label, initial, min, max]) => (
          <Numeric
            key={k}
            label={label}
            min={min}
            max={max}
            value={opts[k] ?? (typeof initial === 'number' ? initial : '')}
            placeholder={String(initial)}
            set={(v) => change(k, v)}
          />
        ))}
      </div>
      {invalid ? (
        <p className="formError">
          请在允许范围内输入整数，件数、单价和交期必须大于零。
        </p>
      ) : (
        <div className="totals">
          <span>
            首期投入<b>{money(p.investment)}</b>
          </span>
          <span>
            预计交期<b>{p.days} 工作日</b>
          </span>
          <span>
            {p.digital ? '合计人天' : '零售毛利率'}
            <b>
              {p.digital
                ? p.budget.reduce((n, r) => n + r[1], 0)
                : margin.toFixed(1) + '%'}
            </b>
          </span>
          <span>
            {p.digital ? '回本解锁数' : '摊平工装费'}
            <b>
              {minUnits
                ? minUnits.toLocaleString() + (p.digital ? ' 次' : ' 件')
                : '单价过低'}
            </b>
          </span>
        </div>
      )}
      <details>
        <summary>评分与成本怎么算</summary>
        <p>
          两图均取五个维度的等权平均。潜力越高越值得试，难度越高越需要留出缓冲。评分来自关键词、产品类型、成本与工时假设，不能替代市场实测。
        </p>
        <p>
          {p.digital
            ? '按四类人天报价求和，回本量按主题包每次 ¥6 估算。'
            : '投入按单件成本乘数量再加工装费。按每人每天 7 小时安排手作，另预留 10 天对接与质检，不短于基础周期。毛利未扣工装、税运和平台费。'}{' '}
          资金压力按投入与预算之比计算，未填预算时采用参考投入 ¥24,000
          做相对比较。
        </p>
      </details>
      <div className="mediaFoot">
        <button
          onClick={() => edit((d) => d.map((v, i) => (i === which ? {} : v)))}
        >
          恢复本款默认值
        </button>
        <button
          className="primary"
          disabled={invalid}
          onClick={() => apply(which, opts)}
        >
          <Check />
          应用到本款全案
        </button>
      </div>
    </div>
  )
}
export function openBench(modal, original, index, books, apply) {
  modal([
    '双维造物测款仪 · 模拟估算',
    <Bench
      original={original}
      index={index}
      annotations={books}
      apply={apply}
    />,
    'benchDialog',
  ])
}
export function Review({ section, book, onSave, rows, title }) {
  const fields = rows.slice(1).flatMap((row, i) =>
    row.slice(1).map((text, j) => ({
      id: [section, i + 1, j + 1].join('-'),
      row: i + 1,
      col: j + 1,
      before: text,
      title: title + ' / ' + row[0] + ' / ' + rows[0][j + 1],
    })),
  )
  const [at, pick] = useState(0)
  const cell = fields[at],
    note = book.notes?.[cell.id]
  const [text, write] = useState(note?.text || '')
  const [state, status] = useState(note?.state || '需复核')
  function load(index) {
    pick(index)
    const n = book.notes?.[fields[index].id]
    write(n?.text || '')
    status(n?.state || '需复核')
  }
  return (
    <div className="review">
      <p>
        请记录工坊或审校人的修订原文。同一行可以逐项批注，保存时只更新当前选中的条目。
      </p>
      <label>
        对应条目
        <select value={at} onChange={(e) => load(Number(e.target.value))}>
          {fields.map((v, i) => (
            <option key={i} value={i}>
              {v.title.split(' / ').slice(1).join(' · ')}
              {book.notes?.[v.id]?.col === v.col ? '（有批注）' : ''}
            </option>
          ))}
        </select>
      </label>
      <div className="sourceText">原文　{cell.before}</div>
      <label>
        修订内容
        <textarea
          maxLength={480}
          value={text}
          onChange={(e) => write(e.target.value)}
          placeholder="写入核实后的具体材料、工序或验收要求…"
        />
      </label>
      <div className="tagStates">
        {['需复核', '暂停投产', '已采纳'].map((v) => (
          <button
            key={v}
            className={state === v ? 'active' : ''}
            onClick={() => status(v)}
          >
            {v}
          </button>
        ))}
      </div>
      <p>
        {state === '已采纳'
          ? '保存后替换本条文字，图稿、模型和价格需另外核对。'
          : state === '暂停投产'
            ? '全案与导出文件将标记为暂停投产，复核后再修改状态。'
            : '意见保存在工作室，原文暂时保留。'}
      </p>
      <div className="mediaFoot">
        {note && (
          <button onClick={() => onSave(cell.id, null)}>
            <Trash2 />
            移除此条
          </button>
        )}
        <button
          className="primary"
          disabled={!text.trim()}
          onClick={() => onSave(cell.id, { ...cell, text: text.trim(), state })}
        >
          <Check />
          保存批注
        </button>
      </div>
    </div>
  )
}
export function openReview(modal, book, patch, section, rows, title) {
  modal([
    '工艺审校 · ' + title,
    <Review
      section={section}
      book={book}
      rows={rows}
      title={title}
      onSave={(key, note) => {
        const notes = { ...book.notes }
        if (note) notes[key] = note
        else delete notes[key]
        patch({ notes })
        modal(null)
      }}
    />,
  ])
}
export function FieldTest({ p, book, patch, onIssue }) {
  const data = (book.example ? book.test : book.inputs) || []
  const m = metrics(p, data)
  const sample = p.digital ? [96, 220, 32, 70, 4, 32] : [86, 1800, 9, 95, 8, 42]

  const issue =
    m.find((s) => s.bad && s.issue === 3) ||
    m.find((s) => s.bad && s.issue === 0) ||
    m.find((s) => s.bad)
  return (
    <div className="fieldTest">
      <div className="fieldHead">
        <h3>
          <ChartNoAxesCombined />
          录入测款结果
        </h3>
        {book.example && <small>模拟样例</small>}
        <button
          onClick={() =>
            patch({ test: book.example ? [] : sample, example: !book.example })
          }
        >
          {book.example ? '返回我的数据' : '填入样例'}
        </button>
      </div>
      <div className="metricInputs">
        {m.map(({ title, n, d, invalid, bad, label, target }, i) => (
          <div key={title}>
            <div>
              <b>{title}</b>
              <strong
                style={{ color: bad || invalid ? 'var(--red)' : '#246c60' }}
              >
                {label}
              </strong>
            </div>
            <div>
              {[n, d].map((v, j) => (
                <Numeric
                  key={j}
                  label={v}
                  min={j}
                  max={100000000}
                  placeholder="—"
                  value={data[i * 2 + j]}
                  set={(value) => {
                    let inputs = data.slice()
                    inputs[i * 2 + j] = value
                    patch({ [book.example ? 'test' : 'inputs']: inputs })
                  }}
                />
              ))}
            </div>
            <small>
              {invalid
                ? '请检查分母是否大于零、分子是否超过分母。'
                : '试测目标 ' + target}
            </small>
          </div>
        ))}
      </div>
      {issue ? (
        <button className="recommend" onClick={() => onIssue(issue.issue)}>
          {issue.title}未达目标，查看
          {['价格', '工序', '传播', '降低难度'][issue.issue]}调整建议
          <ChevronRight />
        </button>
      ) : (
        <p>
          {m.every((s) => s.value !== null)
            ? '三项达到试测目标，建议增加样本，再核实下一批的承接能力。'
            : '录入对应人数或条数，即可计算转化率并匹配改进方向。'}
        </p>
      )}
    </div>
  )
}
