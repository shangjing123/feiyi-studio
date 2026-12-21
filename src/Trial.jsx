import { outbound, checkArtifact, flags } from './protect.js'
import React, { useState, useRef, useEffect } from 'react'
import qr from 'qrcode-generator'
import {
  Box,
  Gamepad2,
  ChevronRight,
  Send,
  Copy,
  Download,
  X,
  QrCode,
  MessageSquareText,
  Trash2,
  ExternalLink,
} from 'lucide-react'
import { sample, Sample, openGame } from './Experience'
import { openViewer } from './Media'
import { canvas, texture, png, save } from './material'
import { money } from './engine.js'
import {
  trialCode,
  receipt,
  parseReceipt,
  likes,
  improvements,
  siteURL,
} from './trial.js'

async function copy(text, ref, status) {
  try {
    await navigator.clipboard.writeText(text)
    status('已复制，请粘贴到对话中发送')
  } catch {
    ref.current.select()
    status(document.execCommand('copy') ? '已复制' : '请长按选中的文字复制')
  }
}
function codeCanvas(url) {
  const data = qr(0, 'M')
  data.addData(url)
  data.make()
  const n = data.getModuleCount(),
    c = canvas((n + 8) * 10),
    g = c.getContext('2d')
  g.fillStyle = '#fff'
  g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = '#142336'
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      if (data.isDark(y, x)) g.fillRect((x + 4) * 10, (y + 4) * 10, 10, 10)
  return c
}
async function poster(p, code) {
  const c = canvas(1080, 1440),
    g = c.getContext('2d')
  const [ink, mid] = p.a.colors
  g.fillStyle = '#faf7ef'
  g.fillRect(0, 0, 1080, 1440)
  const type = (s, x, y, px, clr = '#202f40', max = 920, song = false) => {
    g.fillStyle = clr
    g.font =
      (song ? 'bold ' : '') +
      px +
      'px ' +
      (song ? '"Songti SC", serif' : '"PingFang SC", sans-serif')
    g.fillText(s, x, y, max)
  }
  const rule = (y) => {
    g.fillStyle = '#d0c8b8'
    g.fillRect(78, y, 924, 2)
  }
  type('非遗造物局     ×     ' + p.a.name, 78, 110, 35, ink, 760, true)
  type('测 款', 878, 109, 32, '#ac3529', 150)
  rule(150)
  type(p.name, 73, 278, 83, ink, 922, true)
  type(p.motif + '   /   ' + p.pos, 80, 350, 37, '#735a42')
  const grad = g.createLinearGradient(40, 350, 1050, 1050)
  grad.addColorStop(0, ink)
  grad.addColorStop(1, mid)
  g.fillStyle = p.digital ? grad : '#ede6d7'
  g.fillRect(78, 410, 924, 570)
  g.save()
  g.translate(540, 695)
  for (let r = 115; r <= 284; r += 41) {
    g.strokeStyle = p.digital ? '#ffe4a951' : '#9f76542b'
    g.beginPath()
    g.arc(0, 0, r, 0, 2 * Math.PI)
    g.stroke()
  }
  g.shadowColor = '#21120454'
  g.shadowBlur = 42
  g.shadowOffsetY = 26
  if (p.digital) {
    const tex = await texture(p)
    g.beginPath()
    g.arc(0, 0, 221, 0, Math.PI * 2)
    g.fillStyle = '#fce5b5'
    g.fill()
    g.beginPath()
    g.arc(0, 0, 214, 0, Math.PI * 2)
    g.clip()
    g.drawImage(tex, -214, -214, 428, 428)
  } else {
    const img = new Image()
    img.src = sample(p)
    await img.decode()
    const factor = Math.min(795 / img.width, 558 / img.height)
    g.scale(factor, factor)
    g.drawImage(img, -img.width / 2, -img.height / 2)
  }
  g.restore()
  const parts = p.sell.match(/.{1,21}/gu) || []
  parts.forEach((line, j) => type(line, 79, 1066 + j * 52, 38))
  rule(1163)
  if (code) {
    g.imageSmoothingEnabled = false
    g.drawImage(code, 803, 1180, 201, 201)
  }
  type(
    p.digital ? p.sec + ' 秒互动试玩' : '意向价 ' + money(p.price),
    76,
    1260,
    53,
    '#b3352f',
    685,
    true,
  )
  type(
    code
      ? p.digital
        ? '扫码直接试玩，留下你的建议'
        : '扫码旋转看样，留下你的建议'
      : '概念样品 · 欢迎反馈使用建议',
    78,
    1337,
    32,
    '#596171',
    685,
  )
  save(p.name + '-测款海报.png', await png(c), 'image/png')
}
function Invite({ p, help }) {
  const code = trialCode(p, help)
  const url = code ? siteURL + '#sample=' + code : ''
  const graphic = React.useMemo(() => (url ? codeCanvas(url) : null), [url])
  const [msg, status] = useState(''),
    link = useRef()
  return (
    <div className="invite">
      {url ? (
        <>
          <img src={graphic.toDataURL()} alt="测款二维码" />
          <h3>
            {p.name} · {help ? '辅助版' : '初版'}
          </h3>
          <p>
            扫码{p.digital ? '试玩' : '看样'}
            后，体验者可以复制反馈卡发给你。只展示内置产品、纹样及意向价，链接里不含需求原文、成本或批注。
          </p>
          <input
            readOnly
            aria-label="测款链接"
            ref={link}
            value={url}
            onClick={(e) => e.target.select()}
          />
        </>
      ) : (
        <>
          <h3>
            {outbound(p)
              ? '这款样品暂限工作室内查看'
              : '这款样品可以分享为图片'}
          </h3>
          <p>
            {outbound(p) ||
              '自备纹样和推演档案仅在当前设备处理。下载不含二维码的海报，发送前请确认图片授权。收到回复后，可在测款结果区录入统计数字。'}
          </p>
        </>
      )}
      <div className="mediaFoot">
        {url && (
          <>
            <a href={url} target="_blank" rel="noopener noreferrer">
              <ExternalLink />
              打开测款页
            </a>
            <button onClick={() => copy(url, link, status)}>
              <Copy />
              复制链接
            </button>
          </>
        )}
        <button
          className="primary"
          onClick={() =>
            checkArtifact(p) &&
            (!(p.a.personal || p.stamp?.src) ||
              confirm(
                '海报将包含图样和产品文案。请确认已核对授权与发布范围。',
              )) &&
            poster(p, graphic)
              .then(() => status('已导出 1080 × 1440 海报'))
              .catch(() => status('导出图片失败，请检查图片是否载入完成。'))
          }
        >
          <Download />
          下载测款海报
        </button>
      </div>
      <span role="status">{msg}</span>
    </div>
  )
}
export function TestDrive({ p, book, patch, modal }) {
  const [raw, write] = useState(''),
    [error, say] = useState('')
  const list = book.receipts || []
  const saveEntry = () => {
    const result = parseReceipt(p, raw)
    if (!result) {
      say('请粘贴本款、同一纹样和意向价的完整反馈卡，含开头的编号。')
      return
    }
    if (list.some((x) => x.id === result.id)) {
      say('这张反馈卡已经收录。')
      return
    }
    if (list.length >= 100) {
      say('本次试测已存满 100 条，请先导出记录。')
      return
    }
    patch({ receipts: [result, ...list] })
    write('')
    say('已添加至全案的试用反馈记录')
  }
  return (
    <div className="testDrive">
      <div>
        <h3>
          <QrCode />
          邀请顾客测款
        </h3>
        <button
          className="primary"
          onClick={() =>
            modal([
              '分享测款样品',
              <Invite p={p} help={!!p.digital && book.issue === 3} />,
            ])
          }
        >
          {trialCode(p) ? '生成测款链接与海报' : '制作测款海报'}
          <ChevronRight />
        </button>
      </div>
      {trialCode(p) ? (
        <details>
          <summary>
            收录反馈卡 · 已收 {list.length} 份
            {list.length
              ? '，其中 ' +
                list.filter((r) => r.like === likes[0]).length +
                ' 份很感兴趣'
              : ''}
          </summary>
          <p>
            请把对方发来的整张反馈卡粘贴到这里。数据随工作室记录保存，并会随全案一起导出。请勿录入个人信息。
          </p>
          <div>
            <input
              aria-label="顾客反馈卡"
              placeholder="粘贴含「非遗试样」编号的反馈卡"
              value={raw}
              maxLength={360}
              onChange={(e) => {
                write(e.target.value)
                say('')
              }}
            />
            <button onClick={saveEntry} disabled={!raw.trim()}>
              <MessageSquareText />
              收录
            </button>
          </div>
          <small role="status">{error}</small>
          {list.map((r, i) => (
            <div className="receipt" key={r.id}>
              <span>
                <b>
                  {r.like} · {improvements[r.issue]}
                </b>
                　{r.version}
                <br />
                {r.note}
              </span>
              {r.issue !== 4 && (
                <button
                  onClick={() => {
                    patch({ issue: r.issue })
                    setTimeout(
                      () =>
                        document
                          .getElementById('v2')
                          ?.scrollIntoView({ block: 'nearest' }),
                      75,
                    )
                  }}
                >
                  推演 V2.0
                </button>
              )}
              <button
                aria-label={'撤下第 ' + (i + 1) + ' 张反馈卡'}
                onClick={() => {
                  patch({ receipts: list.filter((x) => x.id !== r.id) })
                  write(
                    receipt(
                      { ...p, assisted: r.version === '辅助版' },
                      r.id,
                      likes.indexOf(r.like),
                      r.issue,
                      r.note,
                    ),
                  )
                  say('已撤下，点击收录可恢复。')
                }}
              >
                <Trash2 />
              </button>
            </div>
          ))}
        </details>
      ) : (
        <p>自备纹样和推演档案可导出图片，供线下测款。</p>
      )}
    </div>
  )
}
export function TryPage({ p }) {
  const [pop, modal] = useState(null),
    [like, rate] = useState(-1),
    [issue, set] = useState(4),
    [note, write] = useState(''),
    [msg, status] = useState('')
  const dialog = useRef(),
    answer = useRef()
  const [id] = useState(() =>
    Array.from(crypto.getRandomValues(new Uint8Array(4)), (n) =>
      n.toString(16).padStart(2, '0'),
    ).join(''),
  )
  const card = like < 0 ? '' : receipt(p, id, like, issue, note)
  useEffect(() => {
    if (pop) dialog.current.showModal()
    else dialog.current.close()
  }, [pop])
  useEffect(() => {
    status('')
  }, [card])
  useEffect(() => {
    document.title = p.name + ' · 非遗试样'
  }, [p.name])
  const view = () =>
    p.digital ? openGame(modal, p, null, p.assisted) : openViewer(modal, p)
  return (
    <div className="publicTrial">
      <div className="trialName">
        <strong>非遗造物局</strong>
        <span>新品试样　/　{p.a.name}</span>
      </div>
      <div className="trialContent">
        <div>
          <button className="trialView" onClick={view} aria-label="查看试样">
            <Sample p={p} />
          </button>
          <div className="trialInfo">
            <small>
              {p.motif}　/　{p.pos}
              {p.assisted ? '　/　辅助版' : ''}
            </small>
            <h1>{p.name}</h1>
            <p>{p.sell}</p>
            <button className="primary" onClick={view}>
              {p.digital ? (
                <>
                  <Gamepad2 />
                  开始试玩 · {p.sec} 秒
                </>
              ) : (
                <>
                  <Box />
                  旋转查看 3D 样品
                </>
              )}
            </button>
            <p>
              {p.digital ? '高清主题包' : '意向价'} <b>{money(p.price)}</b>
              　·　概念测款，不收取费用
            </p>
          </div>
        </div>
        <div className="trialForm">
          <h2>你会{p.digital ? '向朋友推荐它' : '想带它回家'}吗？</h2>
          <div>
            {likes.map((l, i) => (
              <button key={i} aria-pressed={i === like} onClick={() => rate(i)}>
                {l}
              </button>
            ))}
          </div>
          <h3>你最想改进哪一点？</h3>
          <div>
            {improvements.map((l, i) =>
              !p.digital && i === 3 ? null : (
                <button
                  key={i}
                  aria-pressed={i === issue}
                  onClick={() => set(i)}
                >
                  {l}
                </button>
              ),
            )}
          </div>
          <textarea
            value={note}
            maxLength={120}
            placeholder="还有什么建议？请勿填写联系方式等个人信息。"
            aria-label="补充建议"
            onChange={(e) => write(e.target.value)}
          />
          <p>请复制反馈卡，发给邀请你的人。此页不会自动上传或发送你的回答。</p>
          {card && (
            <input
              aria-label="我的反馈卡"
              readOnly
              ref={answer}
              value={card}
              onClick={(e) => e.currentTarget.select()}
            />
          )}
          <button
            className="primary"
            disabled={!card}
            onClick={() => copy(card, answer, status)}
          >
            <Send />
            复制我的反馈卡
          </button>
          <small role="status">
            {msg || (!card ? '先选一个感兴趣程度' : '')}
          </small>
        </div>
      </div>
      <dialog
        className={pop?.[2] || ''}
        ref={dialog}
        onCancel={() => modal(null)}
        onClick={(e) => e.target === dialog.current && modal(null)}
      >
        {pop && (
          <div>
            <div className="sectionTitle">
              <h2>{pop[0]}</h2>
              <button aria-label="关闭" onClick={() => modal(null)}>
                <X />
              </button>
            </div>
            {pop[1]}
          </div>
        )}
      </dialog>
    </div>
  )
}
