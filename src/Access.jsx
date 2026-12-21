import React, { useState, useEffect, useRef } from 'react'
import {
  ArrowRight,
  LockKeyhole,
  ShieldCheck,
  KeyRound,
  HardDrive,
  Cloud,
  Download,
  BookOpenText,
  Box,
  ChevronRight,
  LogOut,
  Fingerprint,
} from 'lucide-react'
import { Landing, Privacy } from './Portal'
import { sessionInfo, openVault, emptyStudio } from './vault'
import { forgetArt } from './design'
import { demoData } from './knowledge'
import { save, clearTextures } from './material'

const guest = (demo = true) => ({
  guest: true,
  demo,
  name: '访客',
  data: demo ? demoData() : emptyStudio(),
})
const hosted = location.hostname.endsWith('.chatgpt.site')
export function StudioShell({ App, Brand, dashboard }) {
  const [account, enter] = useState(() => {
    if (dashboard) return guest(false)
    if (new URLSearchParams(location.search).get('demo') === 'bamboo')
      return { ...guest(true), quickDemo: true }
    return null
  })
  const [message, setMessage] = useState(''),
    [screen, view] = useState('home'),
    [wish, intent] = useState('')
  function auth(pref = '') {
    intent(pref)
    view('login')
  }
  function start(a) {
    enter({ ...a, initialWish: wish })
    intent('')
  }
  function exit(note = '') {
    clearTextures()
    forgetArt()
    enter(null)
    setMessage(note)
    view(note || account?.guest ? 'login' : 'home')
    if (account?.quickDemo) history.replaceState(null, '', location.pathname)
    else if (location.hash)
      history.replaceState(null, '', location.href.split('#')[0])
  }
  if (account)
    return (
      <App
        key={account.id || 'guest'}
        account={account}
        exit={exit}
        dashboard={dashboard}
      />
    )
  if (screen === 'home')
    return <Landing Brand={Brand} start={auth} demo={() => enter(guest())} />
  return (
    <Access
      Brand={Brand}
      enter={start}
      message={message}
      home={() => {
        history.replaceState(null, '', location.pathname)
        view('home')
      }}
    />
  )
}
function Access({ Brand, enter, message, home }) {
  const [session, set] = useState(null),
    [mode, setMode] = useState('login'),
    [cloud, setCloud] = useState(false)
  const [error, warn] = useState(message),
    [busy, wait] = useState(false)
  const [old, oldData] = useState(() => {
    try {
      return ['feiyiLog', 'feiyiBooks'].some(
        (k) => localStorage.getItem(k)?.length > 2,
      )
    } catch {
      return false
    }
  })
  useEffect(() => {
    let alive = true
    sessionInfo().then((s) => {
      if (alive) {
        set(s)
        setCloud(false)
      }
    })
    return () => {
      alive = false
    }
  }, [])
  function tab(m) {
    setMode(m)
    warn('')
  }
  async function submit(e) {
    e.preventDefault()
    const form = e.currentTarget,
      fd = new FormData(form)
    const name = (fd.get('studio') || '').trim(),
      password = fd.get('pass')
    if (!cloud && !name) return warn('请输入本机工作室名称。')
    if (password.length < 8) return warn('请设置至少 8 位的独立密码。')
    if (mode === 'new' && password !== fd.get('confirm'))
      return warn('两次输入的密码不一致。')
    wait(true)
    warn('')
    try {
      const file = fd.get('file')
      if (file && file.size > 24000000) throw Error('备份文件超出大小限制。')
      const a = await openVault({
        session: cloud ? session : null,
        name,
        password,
        create: mode === 'new',
        backup: file ? new Uint8Array(await file.arrayBuffer()) : null,
      })
      form.reset()
      enter(a)
    } catch (err) {
      warn(err.message || '解锁失败，请重试。')
    } finally {
      wait(false)
    }
  }
  return (
    <div className="accessPage inkAccess">
      <div className="accessScene">
        <Brand />
        <div className="accessStory" aria-label="一滴墨，万物生">
          <span>一滴墨</span>
          <span>万物生</span>
        </div>
        <div className="accessCaption">
          <a
            href="#gallery"
            onClick={() => {
              home()
              location.hash = 'gallery'
            }}
            aria-label="逛 3D 展厅"
          >
            <Box />逛 3D 展厅 <ChevronRight />
          </a>
        </div>
      </div>
      <div className="accessRight">
        <div className="accessCard">
          <button onClick={home} className="s7back">
            ← 返回展厅
          </button>
          <div className="accessTag">
            <Fingerprint /> 私人知识库
          </div>
          <h1>
            {mode === 'new'
              ? '创建加密工作室'
              : mode === 'restore'
                ? '恢复加密备份'
                : '登录我的工作室'}
          </h1>
          <p>
            {cloud
              ? '已通过站点验证。仅在本机解密。云端同步加密文件，保存位置由托管服务决定，可能在境外。'
              : '本机空间仅在当前浏览器可用，请定期下载加密备份。'}
          </p>
          {hosted && !session?.signed && (
            <a
              className="kdBtn cloudLogin"
              target="_top"
              href="/signin-with-chatgpt?return_to=%2F"
            >
              <Cloud />
              使用 ChatGPT 登录云端空间 <ArrowRight />
            </a>
          )}
          {session?.signed && (
            <div className="kdTabs">
              <button
                className={cloud ? 'chosen' : ''}
                onClick={() => {
                  setCloud(true)
                  tab('login')
                }}
                disabled={!session.cloud}
              >
                <Cloud />
                云端工作室
              </button>
              <button
                className={!cloud ? 'chosen' : ''}
                onClick={() => {
                  setCloud(false)
                  tab('login')
                }}
              >
                <HardDrive />
                仅本机
              </button>
              <a target="_top" href="/signout-with-chatgpt?return_to=%2F">
                退出登录
              </a>
            </div>
          )}
          {hosted && !session?.signed && (
            <div className="accessLine">或使用本机空间</div>
          )}
          <form key={mode + String(cloud)} onSubmit={submit} autoComplete="off">
            {!cloud && (
              <label>
                工作室名称
                <input
                  required
                  name="studio"
                  autoComplete="username"
                  maxLength={42}
                  placeholder={
                    mode === 'restore' ? '请取一个新名称' : '例如　青篾工作室'
                  }
                />
              </label>
            )}
            {mode === 'restore' && (
              <label>
                工作室备份
                <input required type="file" name="file" accept=".fyvault" />
              </label>
            )}
            <label>
              {mode === 'restore' ? '备份原密码' : '工作室密码'}
              <input
                required
                name="pass"
                type="password"
                maxLength={160}
                minLength={8}
                autoComplete="off"
                placeholder="至少 8 位，请使用独立密码"
              />
            </label>
            {mode === 'new' && (
              <label>
                确认密码
                <input
                  required
                  name="confirm"
                  type="password"
                  autoComplete="new-password"
                  placeholder="再次输入工作室密码"
                />
              </label>
            )}
            {mode !== 'login' && (
              <p className="note">
                请妥善保存密码，遗忘后无法解密。
                {mode === 'restore' ? '恢复只会写入空白空间。' : ''}
              </p>
            )}
            {cloud && (
              <label className="seven-consent">
                <input type="checkbox" required />
                我了解站点会使用账号标识并可能跨境存储加密文件，同意此次云端处理。也可选仅本机。
              </label>
            )}
            {error && (
              <div className="kdAlert" role="alert">
                {error}
              </div>
            )}
            <button type="submit" className="kdBtn fill" disabled={busy}>
              {busy
                ? '正在处理…'
                : mode === 'login'
                  ? '登录并解锁'
                  : mode === 'new'
                    ? '创建并进入工作室'
                    : '恢复并打开'}{' '}
              <ArrowRight />
            </button>
          </form>
          <div className="kdRow between">
            <button onClick={() => tab(mode === 'login' ? 'new' : 'login')}>
              {mode === 'login' ? '首次使用，创建工作室' : '返回登录'}
            </button>
            <button onClick={() => tab('restore')}>恢复备份</button>
          </div>
          <button className="accessDemo" onClick={() => enter(guest())}>
            <BookOpenText />
            <span>
              <strong>免登录体验 · 三期论坛案例</strong>
              <small>使用虚构资料，不保存操作</small>
            </span>
            <ArrowRight />
          </button>
          <div className="accessInfo">
            <LockKeyhole /> 离开 15 分钟自动锁定　·　设备端加密
          </div>
          <details className="s7legal">
            <summary>资料与隐私保护说明</summary>
            <Privacy />
          </details>
          {old && (
            <button
              className="kdAlert"
              onClick={() => {
                if (
                  confirm(
                    '将删除此浏览器中旧版未加密的方案及反馈记录，无法恢复。确定清除？',
                  )
                ) {
                  localStorage.removeItem('feiyiBooks')
                  localStorage.removeItem('feiyiLog')
                  oldData(false)
                }
              }}
            >
              检测到旧版明文记录，点此清除
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
export function useSafe(account, lib, history, records, exit) {
  const [status, mark] = useState('已加密'),
    [error, fail] = useState('')
  const queue = useRef(Promise.resolve()),
    raw = useRef(''),
    dirty = useRef(false),
    last = useRef(Date.now())
  const saving = useRef(0),
    mounted = useRef(true)
  function persist() {
    if (account.guest) return
    const content = raw.current,
      revision = ++saving.current
    dirty.current = true
    mark('保存中')
    queue.current = queue.current
      .catch(() => {})
      .then(() => account.save(content))
    queue.current.then(
      () => {
        if (revision === saving.current && mounted.current) {
          dirty.current = false
          mark('加密已保存')
          fail('')
        }
      },
      (e) => {
        if (mounted.current) {
          mark('保存失败')
          fail(e.message)
        }
      },
    )
  }
  useEffect(() => {
    if (account.guest) return
    raw.current = JSON.stringify({ ...lib, history, records })
    persist()
  }, [lib, history, records])
  useEffect(() => {
    if (account.guest) return
    mounted.current = true
    const activity = () => {
      if (Date.now() - last.current >= 900000)
        exit('长时间未操作，工作室已锁定。')
      else last.current = Date.now()
    }
    const before = (e) => {
      if (dirty.current) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    const hide = (e) => {
      if (e.persisted) exit('工作室已锁定。')
    }
    const interval = setInterval(() => {
      if (Date.now() - last.current >= 900000)
        exit('长时间未操作，工作室已锁定。')
    }, 15000)
    const events = ['keydown', 'pointerdown', 'wheel', 'touchstart']
    events.forEach((k) => addEventListener(k, activity, true))
    addEventListener('beforeunload', before)
    addEventListener('pagehide', hide)
    addEventListener('pageshow', hide)
    return () => {
      mounted.current = false
      clearInterval(interval)
      events.forEach((k) => removeEventListener(k, activity, true))
      removeEventListener('beforeunload', before)
      removeEventListener('pagehide', hide)
      removeEventListener('pageshow', hide)
    }
  }, [])
  async function lock() {
    try {
      await queue.current
    } catch {
      if (!confirm('有改动未保存。建议先下载加密备份，确定直接锁定吗？')) return
    }
    exit()
  }
  async function backup() {
    try {
      save(
        '非遗造物局-' + new Date().toISOString().slice(0, 10) + '.fyvault',
        await account.encode(raw.current),
      )
    } catch (e) {
      alert(e.message)
    }
  }
  async function erase() {
    if (
      !confirm(
        '永久删除当前' +
          (account.cloud ? '云端' : '本机') +
          '工作室的资料、方案及记录并退出？已下载的副本不受影响。此操作无法撤销。',
      )
    )
      return
    try {
      await queue.current
      await account.erase()
      exit('当前工作室已删除。')
    } catch (e) {
      alert(e.message || '删除失败，请重新登录核对。')
    }
  }
  return { status, error, lock, backup, persist, erase }
}
export function AccountMenu({ account, safe }) {
  return (
    <div className="kdStack kdPriv">
      <div className="kdRow">
        <ShieldCheck />
        {account.name} ·{' '}
        {account.guest
          ? '访客体验'
          : account.cloud
            ? '云端加密空间'
            : '本机加密空间'}
      </div>
      <p>
        {account.guest
          ? '仅可试用公开样例。请登录后再填写个人资料。访客操作在离开后消失。'
          : '密码只在设备上用于解锁。资料、方案和反馈保存在同一加密文件中。15 分钟无操作后自动锁定。请勿在共享设备上让浏览器记住密码。'}
      </p>
      {!account.guest && (
        <>
          <p>
            导出全案、试玩文件、纹样和模型会生成普通文件，请先核查授权。备份文件单独加密，恢复时需要原密码。
          </p>
          <button className="kdBtn" onClick={safe.backup}>
            <Download />
            下载加密备份
          </button>
          <button className="kdBtn" onClick={safe.erase}>
            撤回保存授权并删除当前工作室
          </button>
        </>
      )}
      <button className="kdBtn fill" onClick={safe.lock}>
        <KeyRound />
        {account.guest ? '登录个人工作室' : '锁定并切换工作室'}
      </button>
      {account.cloud && (
        <a target="_top" href="/signout-with-chatgpt?return_to=%2F">
          <LogOut />
          同时退出 ChatGPT 站点登录
        </a>
      )}
    </div>
  )
}
