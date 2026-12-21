import { shortNames } from './forms.js'
import { useState } from 'react'
import { ChevronRight, Trash2, BookMarked } from 'lucide-react'
import { db } from './archive'
import { motifStyle } from './material'
const presets = [
  [
    0,
    0,
    '我想给年轻人做 150 件杯垫，首批预算一万元。技术细节要留得住，平时放在桌面也耐看。',
    '通勤茶席',
    '一杯茶的时间，看清掐丝与点蓝。',
  ],
  [
    1,
    1,
    '为商务活动制作 60 件高端桌屏伴手礼，使用苏绣的玉兰花，预算 12000 元。',
    '丝绣桌屏',
    '用一片小绣面做礼赠，先看针向和反光。',
  ],
  [
    2,
    2,
    '设计一个给亲子家庭玩的节奏小游戏，突出华县皮影的动作与节拍，开发预算 3 万元。',
    '灯影小剧场',
    '将锣鼓点变成可以按下的节奏。',
  ],
  [
    3,
    2,
    '做一款互动配色小游戏，表现建盏的窑变纹理。适合展厅扫码体验和分享。',
    '一盏千色',
    '给油滴纹选一组颜色，带走自己的海报。',
  ],
  [
    4,
    1,
    '给书店做 200 枚木雕书签，突出山水楼阁纹，控制成本，方便小批量试产。',
    '藏在书脊的山水',
    '把远山和楼阁缩进一枚挂坠。',
  ],
]
export function Library({ load }) {
  return (
    <div className="library">
      <p>
        五个模拟项目，选一个带入工作台。可以修改需求、换纹样，或按自己的预算重新试算。
      </p>
      <div className="recipeList">
        {presets.map(([id, mode, q, title, summary]) => {
          const a = db[id],
            index = [0, 0, 0, 1, 1][id]
          return (
            <button
              key={id}
              onClick={() =>
                load({
                  name: a.name,
                  q,
                  mode,
                  rev: 0,
                  catalog: 3,
                  stamp: { id: 'ref' + index, name: a.motifs[index] },
                })
              }
            >
              <div style={motifStyle({ a, i: 0, motif: a.motifs[index] })} />
              <span>
                <small>
                  {a.name} · {['混合', '实体', '数字'][mode]}
                </small>
                <b>{title}</b>
                {summary}
              </span>
              <ChevronRight />
            </button>
          )
        })}
      </div>
    </div>
  )
}
export function Log({ items, load, forget }) {
  const [toDelete, request] = useState(-1)
  return (
    <div>
      <p>
        生成记录随工作室保存，访客仅当次有效，最多 15
        组。重新打开方案可继续查看批注、预算和反馈。
      </p>
      {!items.length && (
        <div className="emptyLog">
          <BookMarked />
          生成第一组方案后会保存在这里。
        </div>
      )}
      {items.map((x, j) => (
        <div className="logItem" key={j}>
          <button className="record" onClick={() => load(x)}>
            <span>
              {x.name} · {['混合', '实体', '数字'][x.mode]}
              {x.focus != null ? ' · ' + shortNames[x.focus] : ''}
              {x.rev ? ' · 第 ' + (x.rev + 1) + ' 组' : ''}
              <small>
                {x.stamp?.name && x.stamp.name + ' · '}
                {x.q || '自由探索'}
              </small>
            </span>
            <ChevronRight />
          </button>
          {toDelete === j ? (
            <div className="confirmLog">
              删除这组需求及其审校和反馈记录？
              <button onClick={() => request(-1)}>取消</button>
              <button onClick={() => forget(x)}>确认删除</button>
            </div>
          ) : (
            <button
              aria-label={'删除第 ' + (j + 1) + ' 组记录'}
              onClick={() => request(j)}
            >
              <Trash2 />
            </button>
          )}
        </div>
      ))}
    </div>
  )
}
