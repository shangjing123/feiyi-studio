import React, { useState, useEffect, useRef } from 'react'
import {
  LockKeyhole,
  Sparkles,
  Cpu,
  Cloud,
  Square,
  Download,
} from 'lucide-react'
import { reviewPrompts, reviewTopics } from './review.js'
import { creativeRisk } from './gates'
import { AstraProject } from './AstraChat'
import { ASTRA_LABEL } from './astra'
export const deviceName = 'Qwen2.5 · 0.5B'
const runnerLabel = {
  qwen: deviceName,
  cloud: ASTRA_LABEL,
  chrome: '浏览器模型',
}
const safe = (s, n = 170) =>
  String(s || '')
    .replace(/[<>\[\]{}#\n]/g, ' ')
    .trim()
    .slice(0, n)
const cloudShape = `请返回严格 JSON {"ideas":[{"name":"12字内的产品名","sell":"使用场景和体验","link":"怎样转译工艺","target":"目标人群"}]}，按给定方向顺序恰好4项。保持类型、规格和机制不变。禁止作出承诺、审批、认证结论或引用未提供的数据。`
function parse(result) {
  const parsed = JSON.parse(
    result.slice(result.indexOf('{'), result.lastIndexOf('}') + 1),
  )
  if (!parsed || typeof parsed !== 'object')
    throw Error('没有收到结构化建议，请重试。')
  return parsed
}
export function CreativeReview({
  account,
  a,
  plans,
  onApply,
  audit,
  issue,
  localDraft,
  localFirst = false,
}) {
  const cloud =
    !!account.session?.ai &&
    !!account.session?.signed &&
    (account.cloud || account.guest)
  const [channel, pick] = useState(cloud && !localFirst ? 'cloud' : 'qwen')
  const [pending, wait] = useState(false),
    [err, warn] = useState('')
  const [ideas, set] = useState(null),
    [progress, report] = useState(''),
    [file, upload] = useState()
  const [review, comment] = useState('')
  const ctrl = useRef(null)
  const [content, edit] = useState(
    [
      '项目　' + a.name,
      '需求　' + (plans[0].q || '保留传统工序，适合日常使用'),
      '材料　' + a.mats.join('、'),
      '纹样　' + a.motifs.join('、'),
      '限制　' + a.warning,
      ...(a.evidence || []).slice(0, 3).map(
        (e, j) =>
          '摘录 ' +
          (j + 1) +
          '　' +
          e.raw
            .split('\n')
            .filter((x) => !/作者|电话|讲述人|地址|传承人[：:]/.test(x))
            .join(' ')
            .slice(-150),
      ),
      ...plans.map(
        (p, i) =>
          '方向 ' +
          (i + 1) +
          '　' +
          p.name +
          ' / ' +
          p.pos +
          ' / ' +
          (p.action || p.part),
      ),
      ...(audit
        ? [
            '尚缺依据　' + audit.pending.map((i) => i.label).join('、'),
            '估算投入 ' +
              plans[0].investment +
              ' 元，周期 ' +
              plans[0].days +
              ' 个工作日。',
          ]
        : []),
    ].join('\n'),
  )
  useEffect(() => () => ctrl.current?.abort(), [])
  function reset() {
    warn('')
    comment('')
    set(null)
    report('')
  }
  async function run() {
    const controller = new AbortController()
    ctrl.current = controller
    wait(true)
    warn('')
    report('准备模型')
    set(null)
    comment('')
    try {
      const focus = audit
        ? '根据以下审查摘要，指出两项仍需人工核实的具体风险，分别给出可操作的验证方法。不评价能否投产。'
        : '围绕以下四款方向，写具体可行的文创产品建议。'
      if (channel === 'qwen') {
        const local = await import('./localModel')
        const topics = reviewTopics(!!plans[0].digital)
        const tasks = audit
          ? reviewPrompts(topics, content)
          : plans.map((p) => {
              const keyword = content
                .split('\n')
                .filter(
                  (x) =>
                    !x.startsWith('方向') &&
                    !x.startsWith('摘录') &&
                    !/^(材料|纹样)/.test(x),
                )
                .join('\n')
                .slice(0, 110)
              const sentence = (
                p.a.docs?.find((d) => d.id === p.refId)?.text || ''
              )
                .split(/[。\n]/)
                .filter(
                  (t) => t.length > 5 && t.length < 62 && !/[：:]/.test(t),
                )
                .find(
                  (t) =>
                    content.includes(t) && !/(灯|扇|首饰盒|包面|游戏)/.test(t),
                )
              return (
                keyword +
                '\n仅为' +
                (p.digital ? '手机互动游戏' : '日用实物') +
                '《' +
                p.name +
                '》写一句具体使用场景，限35字，不要标题。' +
                (p.digital
                  ? '玩法：' + p.action
                  : '特点：' +
                    p.sell +
                    (p.i === 11
                      ? '仅描述在桌面打开盒盖和放入首饰的动作。'
                      : '')) +
                '。主纹：' +
                p.motif +
                '，工序：' +
                p.a.steps.slice(0, 3).join('、') +
                '。' +
                (sentence ? '参考：' + sentence : '')
              )
            })
        const results = await local.runDevice({
          file,
          signal: controller.signal,
          tasks,
          notify: report,
        })
        if (audit)
          comment(
            results
              .map((result, i) => topics[i][0] + '　' + result)
              .join('\n\n'),
          )
        else
          set(
            plans.map((p, i) => ({
              name: p.name,
              sell: safe(results[i]),
              link: p.link,
              target: p.target,
            })),
          )
      } else {
        const prompt =
          focus +
          '\n' +
          (audit
            ? '请返回 JSON {"advice":"两项风险及验证方法"}，限三百字。'
            : cloudShape) +
          '\n' +
          content
        let output
        {
          const engine = await window.LanguageModel.create({
            signal: controller.signal,
          })
          try {
            output = await engine.prompt(prompt, { signal: controller.signal })
          } finally {
            engine.destroy()
          }
        }
        controller.signal.throwIfAborted()
        const v = parse(output)
        if (audit && safe(v.advice, 600)) comment(safe(v.advice, 600))
        else {
          if (
            !Array.isArray(v.ideas) ||
            v.ideas.length !== 4 ||
            v.ideas.some((item) => !safe(item.sell))
          )
            throw Error('本次没有返回完整的四款提案，请重试。')
          set(
            v.ideas.map((item, i) =>
              Object.fromEntries(
                ['name', 'sell', 'link', 'target'].map((k) => [
                  k,
                  safe(item[k], k === 'name' ? 26 : 160) || plans[i][k],
                ]),
              ),
            ),
          )
        }
      }
      report('已完成 · ' + runnerLabel[channel])
    } catch (e) {
      warn(
        controller.signal.aborted
          ? '本轮已停止，原方案已保留。'
          : '创作未完成，保留原方案。' + e.message,
      )
      report('')
    } finally {
      wait(false)
    }
  }
  return (
    <div className="kdStack mdl">
      <div className="kdTabs">
        {[
          'qwen',
          ...(cloud ? ['cloud'] : []),
          ...(window.LanguageModel ? ['chrome'] : []),
        ].map((k) => (
          <button
            key={k}
            disabled={pending}
            className={channel === k ? 'chosen' : ''}
            onClick={() => {
              reset()
              pick(k)
            }}
          >
            {k === 'cloud' ? <Cloud /> : <Cpu />}
            {runnerLabel[k]}
            {k === 'qwen' ? ' · 本机运行' : ''}
          </button>
        ))}
      </div>
      {channel === 'cloud' ? (
        <AstraProject
          session={account.session}
          {...{ a, plans, onApply, audit, issue, localDraft }}
        />
      ) : (
        <>
          <p className="kdNote">
            <LockKeyhole />{' '}
            {channel === 'qwen'
              ? '首次运行从 Hugging Face 下载约 491 MB 模型并尝试缓存，推荐桌面浏览器。资料与推理在本机处理，关闭窗口即停止。'
              : '调用浏览器提供的语言模型，首次使用可能需要下载。'}
          </p>
          {channel === 'qwen' && (
            <details>
              <summary>已有模型文件或无法联网？</summary>
              <p className="kdNote">
                可选择已下载的 Qwen2.5-0.5B-Instruct Q4_K_M
                文件。系统会先核验文件指纹。
              </p>
              <a
                href="https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/blob/9217f5db79a29953eb74d5343926648285ec7e67/qwen2.5-0.5b-instruct-q4_k_m.gguf"
                target="_blank"
                rel="noreferrer"
              >
                <Download />
                查看官方文件
              </a>
              <input
                type="file"
                accept=".gguf"
                disabled={pending}
                onChange={(e) => upload(e.target.files?.[0])}
              />
            </details>
          )}
          <label className="kdLabel">
            本轮参考内容
            <textarea
              rows={7}
              maxLength={7800}
              disabled={pending}
              value={content}
              onChange={(e) => {
                edit(e.target.value)
                reset()
              }}
            />
          </label>
          <p className="kdNote">
            {audit
              ? '模型只提供核实建议，不会写入复核意见、批准状态或证据。'
              : channel === 'qwen'
                ? '按需求和每款对应的纹样、工序与使用动作分别生成卖点。保留原规格、定价和工艺约束。'
                : '核对四款提案后才会更新创意。材料、成本和批准状态由工作台单独处理。'}
          </p>
          <button
            className="kdBtn fill"
            disabled={pending || !content.trim()}
            onClick={run}
          >
            <Sparkles />
            {pending ? '模型运行中…' : audit ? '生成核实建议' : '生成四款创意'}
          </button>
          {progress && (
            <div className="kdRow between" role="status">
              {progress}
              {pending && (
                <button onClick={() => ctrl.current?.abort()}>
                  <Square />
                  停止
                </button>
              )}
            </div>
          )}
          {err && (
            <div role="alert" className="kdAlert">
              {err}
            </div>
          )}
          {review && (
            <>
              <div className="kdQuote">
                <b>模型建议 · 待人工核对</b>
                <p>{review}</p>
              </div>
              <button
                className="kdBtn"
                onClick={() =>
                  onApply({ text: review, model: runnerLabel[channel] })
                }
              >
                存为本版审查备忘
              </button>
            </>
          )}
          {ideas?.map((idea, j) => (
            <div className="kdQuote" key={j}>
              <b>
                {idea.name} · {idea.target}
              </b>
              {creativeRisk(plans[j], idea) && (
                <div className="kdAlert" role="alert">
                  {creativeRisk(plans[j], idea)}
                </div>
              )}
              <button
                onClick={() =>
                  set(
                    ideas.map((v, id) =>
                      id === j
                        ? {
                            sell: plans[j].sell,
                            name: plans[j].name,
                            link: plans[j].link,
                            target: plans[j].target,
                            restored: true,
                          }
                        : v,
                    ),
                  )
                }
              >
                恢复本款原建议
              </button>
              <label className="kdLabel">
                卖点可修改
                <textarea
                  rows={2}
                  value={idea.sell}
                  maxLength={220}
                  onChange={(e) =>
                    set(
                      ideas.map((v, id) =>
                        id === j
                          ? { ...v, sell: e.target.value, restored: false }
                          : v,
                      ),
                    )
                  }
                />
              </label>
              <p>{idea.link}</p>
            </div>
          ))}
          {ideas && (
            <button
              className="kdBtn fill"
              disabled={
                pending ||
                ideas.some(
                  (i, j) => !i.sell.trim() || creativeRisk(plans[j], i),
                )
              }
              onClick={() =>
                onApply(
                  Object.fromEntries(
                    plans.map((p, i) => [
                      p.i,
                      {
                        ...ideas[i],
                        sell: safe(ideas[i].sell, 220),
                        aiModel: ideas[i].restored
                          ? plans[i].aiModel
                          : runnerLabel[channel],
                      },
                    ]),
                  ),
                )
              }
            >
              采用这四款创意并建立新版本
            </button>
          )}
        </>
      )}
    </div>
  )
}
