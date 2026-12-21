import React, { useMemo, useState, useRef, useEffect } from 'react'
import { Cloud, Check, ChevronDown, Monitor, BookOpenText } from 'lucide-react'
import { isPages } from './deployment.js'
import { callSite, sessionInfo } from './vault'
import { creativeRisk } from './gates'
import {
  ASTRA_LABEL,
  LUNA_LABEL,
  labels,
  modelFor,
  chapters,
  projectBrief,
  reviewSnippets,
  unsafeText,
  validAstraInput,
} from './astra'

function Excerpts({ items }) {
  return (
    <ol className="astraRefs">
      {items.map(({ text, label }, k) => (
        <li key={k}>
          <strong>
            [{k + 1}]　{label}
          </strong>
          <span>{text}</span>
        </li>
      ))}
    </ol>
  )
}
export function Answer({ item: t, modal }) {
  return (
    <p>
      {labels[t.model] && (
        <strong className="astraStamp">
          <Cloud size={14} />
          {labels[t.model]}
        </strong>
      )}
      {t.answer}
      {labels[t.model] && (
        <button
          className="astraMore"
          onClick={() =>
            modal([
              '本次引用与发送范围',
              <div className="astraPanel">
                <p>
                  {t.refs.length
                    ? '回答引用的片段编号为 ' +
                      t.refs.join('、') +
                      '。请核对原文，再决定是否采纳。'
                    : '本次回答没有标注依据，请补充原文后再核实。'}
                </p>
                <Excerpts items={t.sent} />
                {t.preference && <p>本次偏好　{t.preference}</p>}
                {t.previous && <p>前一个问题　{t.previous}</p>}
              </div>,
            ])
          }
        >
          <BookOpenText size={14} />
          核对本次引用 · {t.refs.length} 段
        </button>
      )}
    </p>
  )
}
function Review({
  task,
  locked = false,
  question,
  docs,
  preference,
  previous,
  onSend,
  close,
  previewOnly = false,
}) {
  const { choices, excluded } = useMemo(
    () => reviewSnippets(docs, question),
    [docs, question],
  )
  const [checked, tick] = useState(() => choices.map((_, i) => i < 3))
  const [pref, setPref] = useState(false),
    [history, setHistory] = useState(false)
  const selected = choices.filter((_, i) => checked[i])
  const content = {
    ...(task ? { task } : {}),
    question,
    snippets: selected.map((x) => x.text),
    ...(pref ? { preference } : {}),
    ...(history ? { previous } : {}),
  }
  return (
    <section className="astraPanel">
      <strong>
        <Cloud size={16} style={{ display: 'inline' }} />　
        {labels[modelFor(content)]} ·{' '}
        {task === 'ideas'
          ? '四款创意'
          : chapters[task]
            ? '六章落地推演'
            : '本轮对话'}
      </strong>
      <p>
        {previewOnly ? '当前只在设备上预览，未发送。' : '每次单独选择。'}
        文件名仅在本机标识出处。图片、文件和整库不会随对话发送。
      </p>
      <h3>本轮问题</h3>
      <blockquote>{question}</blockquote>
      <h3>可用原文　{selected.length} / 4</h3>
      {excluded > 0 && (
        <p>已排除 {excluded} 份未取得产品开发和对外交付授权的资料。</p>
      )}
      {choices.length === 0 && (
        <p role="status">
          没有找到可发送的片段。请核查知识库中的资料许可，移除敏感内容，或切换本机检索。
        </p>
      )}
      {choices.map((c, i) => (
        <label className="astraChoice" key={i}>
          <input
            type="checkbox"
            checked={checked[i]}
            disabled={locked || (!checked[i] && selected.length === 4)}
            onChange={() =>
              tick((old) => old.map((v, k) => (k === i ? !v : v)))
            }
          />
          <span>
            <strong>{c.label}</strong>
            {c.text}
          </span>
        </label>
      ))}
      {!!preference && !unsafeText(preference) && (
        <label className="astraChoice">
          <input
            type="checkbox"
            disabled={locked}
            checked={pref}
            onChange={(e) => setPref(e.target.checked)}
          />
          <span>
            <strong>附上我的偏好</strong>
            {preference}
          </span>
        </label>
      )}
      {!!previous && !unsafeText(previous) && (
        <label className="astraChoice">
          <input
            type="checkbox"
            disabled={locked}
            checked={history}
            onChange={(e) => setHistory(e.target.checked)}
          />
          <span>
            <strong>
              {chapters[task] ? '附上已采纳的本款创意' : '附上前一个问题'}
            </strong>
            {previous}
          </span>
        </label>
      )}
      <small>
        请确认有权将以上内容交给站点和 OpenAI 处理。可能跨境，API
        由站点按用量付费。请求关闭响应存储，安全监测日志仍可能保留。请勿发送秘方、个人信息或未公开的报告。
      </small>
      <footer>
        {close && (
          <button className="kdBtn" onClick={close}>
            返回对话
          </button>
        )}
        {!previewOnly && (
          <button
            className="kdBtn fill"
            disabled={locked || !validAstraInput(content)}
            onClick={() => onSend(content, selected)}
          >
            同意并发送本次
          </button>
        )}
      </footer>
    </section>
  )
}
export function useStudioModels(account, work) {
  const [session, sessionSet] = useState(account.session || null)
  const [choice, choose] = useState('auto')
  useEffect(() => {
    if (!work || !account.guest) return
    let valid = true
    sessionInfo().then((s) => {
      if (valid) sessionSet(s)
    })
    return () => {
      valid = false
    }
  }, [work, account.guest])
  const available =
    session?.signed === true &&
    session?.ai === true &&
    (account.guest || account.cloud)
  return {
    session,
    choice,
    choose,
    available,
    active: available && choice !== 'local',
  }
}

async function requestModel(session, content, signal) {
  const res = await callSite(session, 'ai/astra', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-astra-review': 'send-once',
    },
    body: JSON.stringify(content),
    signal,
  })
  const result = await res.json()
  if (result.model !== modelFor(content))
    throw Error('模型与本轮选择不一致，结果未采用。')
  return result
}

export function useAstra({
  models,
  account,
  source,
  work,
  form,
  draft,
  write,
  thread,
  last,
  modal,
  notify,
}) {
  const { session, choice, choose, available: canUse, active } = models
  const [busy, busySet] = useState(false),
    [error, report] = useState('')
  const ongoing = useRef(null)
  useEffect(() => {
    busySet(false)
    report('')
    return () => {
      ongoing.current?.abort()
      ongoing.current = null
    }
  }, [source.ref, work])
  function stop() {
    ongoing.current?.abort()
    ongoing.current = null
    busySet(false)
    report('已停止等待。已发出的请求仍可能计费。')
  }
  async function send(content, selected) {
    if (!active || ongoing.current || !validAstraInput(content)) return
    modal(null)
    const controller = new AbortController()
    ongoing.current = controller
    busySet(labels[modelFor(content)])
    report('')
    const timer = setTimeout(() => controller.abort(), 65000)
    try {
      const result = await requestModel(session, content, controller.signal)
      if (ongoing.current !== controller || controller.signal.aborted) return
      if (!result.answer || !Array.isArray(result.refs))
        throw Error('模型回复格式异常，未替换本轮内容。')
      thread((items) =>
        [
          ...items,
          {
            text: content.question,
            model: result.model,
            answer: result.answer,
            refs: result.refs,
            sent: selected,
            preference: content.preference,
            previous: content.previous,
          },
        ].slice(-12),
      )
      write((v) => (v.trim() === content.question ? '' : v))
    } catch (e) {
      if (ongoing.current === controller)
        report(
          controller.signal.aborted
            ? '等待超时，问题已保留。'
            : e.message?.match(/[\u3400-\u9fff]/)
              ? e.message
              : '网络连接失败，问题已保留。',
        )
    } finally {
      clearTimeout(timer)
      if (ongoing.current === controller) {
        ongoing.current = null
        busySet(false)
      }
    }
  }
  function review(question, previewOnly = false) {
    if (unsafeText(question)) {
      notify('请移除个人信息、密钥或保密信息')
      return
    }
    const prev = labels[last?.model] ? last.text : ''
    const preference = [form.memory, form.q]
      .filter(Boolean)
      .join('，')
      .slice(0, 300)
    modal([
      previewOnly ? '预览发送范围' : '确认本次发送内容',
      <Review
        key={question}
        task={choice === 'auto' ? 'auto' : undefined}
        question={question}
        docs={source.docs}
        preference={preference}
        previous={prev}
        previewOnly={previewOnly}
        onSend={send}
        close={() => modal(null)}
      />,
    ])
  }
  function options() {
    const availability = isPages
      ? 'GitHub Pages 提供本机检索。云端对话需要另行部署服务端并配置 API Key。'
      : canUse
        ? '仅用可外发的片段，发送前可逐段取舍。每日每人最多 6 次，全站 20 次。'
        : !account.cloud && !account.guest
          ? '仅本机工作室不向模型发送资料。请切换至已登录的云端工作室。'
          : session?.aiAvailable === false
            ? '站点尚未配置 Astra 服务，登录后也暂不可用。可在本机预览发送范围。'
            : !session?.signed
              ? '请先使用 ChatGPT 登录云端工作室。匿名体验仅支持本机检索。'
              : '站点尚未配置 Astra 服务。你仍可预览可用片段或使用本机检索。'
    const pick = (v) => {
      choose(v)
      report('')
      modal(null)
    }
    modal([
      '选择对话方式',
      <section className="astraPanel">
        <button className="astraOption" onClick={() => pick('local')}>
          <Monitor />
          <span>
            <strong>本机检索</strong>从当前项目资料中查找答案，对话留在此设备。
          </span>
          {!active && <Check />}
        </button>
        <button
          className="astraOption"
          disabled={!canUse}
          onClick={() => pick('auto')}
        >
          <Cloud />
          <span>
            <strong>智能选择</strong>日常问答与整理使用 {LUNA_LABEL}
            ，创意、预算和全案推演使用 {ASTRA_LABEL}。发送前显示所选模型。
          </span>
          {active && choice === 'auto' && <Check />}
        </button>
        <button
          className="astraOption"
          disabled={!canUse}
          onClick={() => pick('astra')}
        >
          <Cloud />
          <span>
            <strong>
              固定使用 {ASTRA_LABEL}
              {!canUse ? ' · 未连接' : ''}
            </strong>
            {availability}
          </span>
          {active && choice === 'astra' && <Check />}
        </button>
        <p>
          本机检索不外发资料。云端创意和全案建议需核对后采用，模型不能代替你确认授权、报价和投产。
        </p>
        <footer>
          <button
            className="kdBtn"
            onClick={() => review(draft.trim() || '工序和材料有哪些？', true)}
          >
            预览发送范围
          </button>
          {account.guest &&
            session?.aiAvailable === true &&
            !session?.signed &&
            location.hostname.endsWith('.chatgpt.site') && (
              <a
                className="kdBtn fill"
                href={
                  '/signin-with-chatgpt?return_to=' +
                  encodeURIComponent(account.quickDemo ? '/?demo=bamboo' : '/')
                }
                target="_top"
              >
                登录 ChatGPT
              </a>
            )}
        </footer>
      </section>,
    ])
  }
  const switcher = (
    <button
      type="button"
      className={'astraSelect' + (active ? ' enabled' : '')}
      disabled={busy}
      aria-label="选择对话方式"
      onClick={options}
    >
      {active ? <Cloud /> : <Monitor />}
      {active ? (choice === 'auto' ? '智能选择' : ASTRA_LABEL) : '本机检索'}
      <ChevronDown />
    </button>
  )
  const status = busy ? (
    <span role="status" className="astraState">
      {busy} 正在阅读所选片段… <button onClick={stop}>停止等待</button>
    </span>
  ) : error ? (
    <span role="alert" className="astraState fail">
      {error}
      <button
        onClick={() => {
          choose('local')
          report('')
        }}
      >
        改用本机
      </button>
      <button onClick={() => report('')}>关闭</button>
    </span>
  ) : null
  return { active, busy, review, status, switcher, reset: () => report('') }
}

// Only adopt a complete set. Preserve the original estimates and human decisions.
export function AstraProject({
  session,
  a,
  plans,
  audit,
  issue,
  onApply,
  localDraft,
}) {
  const brief = projectBrief(plans, audit, issue)
  const [busy, setBusy] = useState(false),
    [error, fail] = useState(''),
    [draft, show] = useState(null)
  const request = useRef(null)
  useEffect(
    () => () => {
      request.current?.abort()
      request.current = null
    },
    [],
  )
  function cancel() {
    request.current?.abort()
    request.current = null
    setBusy(false)
    fail('已停止等待，原方案保留。已发出的请求仍可能计费。')
  }
  async function generate(content, selected) {
    if (request.current || !validAstraInput(content)) return
    const controller = new AbortController()
    request.current = controller
    const timer = setTimeout(() => controller.abort(), 65000)
    setBusy(true)
    fail('')
    try {
      const data = await requestModel(session, content, controller.signal)
      controller.signal.throwIfAborted()
      if (request.current !== controller) return
      const rows = audit ? data.steps : data.ideas
      if (
        !Array.isArray(rows) ||
        rows.length !== (audit ? 6 : 4) ||
        rows.some((r) => !selected[r.ref - 1])
      )
        throw Error('请重新核对引用范围。')
      show({ rows, selected })
    } catch (e) {
      if (request.current === controller)
        fail(
          controller.signal.aborted
            ? '等待超时，原方案已保留。'
            : e.message?.match(/[\u3400-\u9fff]/)
              ? e.message
              : '请求失败，未自动重试。',
        )
    } finally {
      clearTimeout(timer)
      if (request.current === controller) {
        request.current = null
        setBusy(false)
      }
    }
  }
  const preference = [plans[0].q, a.memory]
    .filter(Boolean)
    .join('，')
    .slice(0, 300)
  if (!draft)
    return (
      <div className="kdStack">
        <p className="kdNote">
          {audit
            ? '结合选定产品的试算，逐章补充操作和验证建议。'
            : '先在本机匹配四种产品，再由 Astra 根据下方原文提出创意。'}{' '}
          不会自动采用结果。两款云端模型共用每日每人 6 次、全站 20 次的限额。
        </p>
        <Review
          {...brief}
          docs={a.docs}
          locked={busy}
          preference={preference}
          previous={
            audit && plans[0].aiModel === ASTRA_LABEL
              ? [plans[0].name, plans[0].sell, plans[0].link, plans[0].target]
                  .join(' · ')
                  .slice(0, 300)
              : ''
          }
          onSend={generate}
        />
        {busy && (
          <div className="kdRow between" role="status">
            Astra 正在推演，请稍候…
            <button className="kdBtn" onClick={cancel}>
              停止等待
            </button>
          </div>
        )}
        {error && (
          <div className="kdAlert" role="alert">
            {error}
          </div>
        )}
        {localDraft && !busy && (
          <button className="kdBtn" onClick={localDraft}>
            仅用本机规则生成四款
          </button>
        )}
      </div>
    )
  const { rows, selected } = draft
  const titles = chapters[brief.task]
  function adopt() {
    if (audit)
      onApply({
        model: ASTRA_LABEL,
        sections: rows.map(({ text }, i) => [titles[i], text]),
      })
    else
      onApply(
        Object.fromEntries(
          rows.map(({ name, sell, link, target, ref }, i) => [
            plans[i].i,
            {
              name,
              sell,
              link,
              target,
              aiModel: ASTRA_LABEL,
              ideaDocId: selected[ref - 1].docId,
            },
          ]),
        ),
      )
  }
  return (
    <div className="kdStack">
      <p className="kdNote">
        {ASTRA_LABEL} ·{' '}
        {audit
          ? '执行建议将附在六章和交接文件中。采用会建立新版本，之前的批准需重新核对。'
          : '仅更新创意、卖点和客群。本机试算与结构图仍需人工核对。'}
      </p>
      {rows.map((row, i) => (
        <section key={i} className="kdQuote">
          <b>
            {i + 1}　{audit ? titles[i] : row.name}
          </b>
          {audit ? (
            <p>{row.text}</p>
          ) : (
            <>
              <p>{row.sell}</p>
              <p>工艺转译　{row.link}</p>
              <p>目标客群　{row.target}</p>
              {creativeRisk(plans[i], row) && (
                <p role="alert" className="kdAlert">
                  {creativeRisk(plans[i], row)}
                </p>
              )}
            </>
          )}
          <details>
            <summary>
              核对原文 [{row.ref}]　{selected[row.ref - 1].label}
            </summary>
            <p>{selected[row.ref - 1].text}</p>
          </details>
        </section>
      ))}
      <button
        className="kdBtn fill"
        disabled={!audit && rows.some((row, i) => creativeRisk(plans[i], row))}
        onClick={adopt}
      >
        {audit ? '采用六章建议，建立新评审版本' : '采用四款创意并查看对比'}
      </button>
      <button className="kdBtn" onClick={() => show(null)}>
        重新选择参考资料
      </button>
    </div>
  )
}
