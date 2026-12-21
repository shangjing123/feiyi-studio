import { isPages } from './deployment.js'
import { gzipSync, gunzipSync } from 'fflate'
const utf = new TextEncoder(),
  decode = new TextDecoder()
const random = (n) => crypto.getRandomValues(new Uint8Array(n))
export const emptyStudio = () => ({
  version: 5,
  docs: [],
  selected: [],
  sources: [],
  history: [],
  records: {},
  profile: {},
  assets: {},
})
export async function derive(password, salt) {
  const seed = await crypto.subtle.importKey(
    'raw',
    utf.encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  )
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' },
    seed,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}
export async function encryptStudio(key, salt, raw) {
  const bytes = utf.encode(raw)
  if (bytes.length > 32000000)
    throw Error('工作室超过 32 MB，请减少图片或删除旧记录。')
  const iv = random(12),
    data = gzipSync(bytes, { level: 3 })
  const encoded = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: utf.encode('非遗造物局·v5') },
      key,
      data,
    ),
  )
  const envelope = new Uint8Array(32 + encoded.length)
  envelope.set(utf.encode('FY05'))
  envelope.set(salt, 4)
  envelope.set(iv, 20)
  envelope.set(encoded, 32)
  if (envelope.byteLength > 23500000)
    throw Error('加密文件超出容量，请删除部分旧资料。')
  return envelope
}
export async function unlock(bytes, password) {
  if (
    !bytes ||
    bytes.length < 50 ||
    decode.decode(bytes.slice(0, 4)) !== 'FY05'
  )
    throw Error('无法识别的工作室文件。')
  const salt = bytes.slice(4, 20),
    iv = bytes.slice(20, 32),
    key = await derive(password, salt)
  try {
    const raw = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv, additionalData: utf.encode('非遗造物局·v5') },
      key,
      bytes.slice(32),
    )
    const data = JSON.parse(decode.decode(gunzipSync(new Uint8Array(raw))))
    if (data.version !== 5 || !Array.isArray(data.docs)) throw Error()
    return { key, salt, data }
  } catch {
    throw Error('密码不符或文件已损坏，资料未解锁。')
  }
}
export async function sessionInfo() {
  if (isPages || location.protocol === 'file:') return { signed: false }
  try {
    const r = await fetch('/api/session', { cache: 'no-store' })
    if (!r.ok || !r.headers.get('content-type')?.includes('application/json'))
      return { signed: false }
    return await r.json()
  } catch {
    return { signed: false, offline: true }
  }
}
export async function callSite(session, path, options = {}) {
  if (!session?.user) throw Error('请先使用 ChatGPT 登录')
  const r = await fetch('/api/' + path, {
    ...options,
    cache: 'no-store',
    headers: { ...options.headers, 'x-studio-account': session.user },
  })
  if (!r.ok)
    throw Error((await r.json().catch(() => ({}))).error || '站点请求失败')
  return r
}
function localStore(id, next, revision, erase = false) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('feiyi-private-v5', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('vault')
    open.onerror = () => reject(Error('本机存储不可用，请检查浏览器隐私设置。'))
    open.onsuccess = () => {
      const db = open.result,
        tx = db.transaction('vault', next || erase ? 'readwrite' : 'readonly'),
        store = tx.objectStore('vault')
      let result
      tx.oncomplete = () => {
        db.close()
        resolve(result)
      }
      tx.onabort = () => {
        db.close()
        reject(Error('本机资料未写入，请检查剩余空间或其他窗口的修改。'))
      }
      const get = store.get(id)
      get.onsuccess = () => {
        if (erase) {
          if (!get.result || get.result.revision !== revision) {
            tx.abort()
            return
          }
          store.delete(id)
          result = true
          return
        }
        if (!next) {
          result = get.result
          return
        }
        if ((get.result?.revision || 'new') !== revision) {
          tx.abort()
          return
        }
        result = crypto.randomUUID()
        store.put({ bytes: next, revision: result }, id)
      }
    }
  })
}
export async function localId(name) {
  const hash = await crypto.subtle.digest(
    'SHA-256',
    utf.encode('local:5:' + name.normalize('NFKC').toLowerCase().trim()),
  )
  return Array.from(new Uint8Array(hash), (v) =>
    v.toString(16).padStart(2, '0'),
  ).join('')
}
export async function openVault({ session, name, password, create, backup }) {
  const cloud = !!session?.signed
  const id = cloud ? session.user : await localId(name)
  let existing
  if (cloud) {
    const r = await callSite(session, 'vault')
    if (!r.headers.has('X-Revision')) {
      const info = await r.json()
      if (info.erased)
        await callSite(session, 'vault', {
          method: 'DELETE',
          headers: {
            'X-Revision': info.marker,
            'X-Confirm-Delete': 'erase-encrypted-studio',
          },
        })
    }
    if (r.headers.has('X-Revision'))
      existing = {
        bytes: new Uint8Array(await r.arrayBuffer()),
        revision: r.headers.get('X-Revision'),
      }
  } else existing = await localStore(id)
  if (existing && (create || backup))
    throw Error('此工作室已经存在，请选择登录。恢复备份时请另取本机空间名。')
  if (!existing && !create && !backup) throw Error('还没有此工作室，请先创建。')
  const salt = random(16)
  const safe =
    existing || backup
      ? await unlock(existing?.bytes || backup, password)
      : { key: await derive(password, salt), salt, data: emptyStudio() }
  let revision = existing?.revision || 'new',
    lastOk = existing ? JSON.stringify(safe.data) : null
  const encode = (raw) => encryptStudio(safe.key, safe.salt, raw)
  async function save(raw) {
    if (raw === lastOk) return
    const bytes = await encode(raw)
    if (cloud) {
      const r = await callSite(session, 'vault', {
        method: 'PUT',
        body: bytes,
        headers: { 'X-Revision': revision },
      })
      revision = (await r.json()).revision
    } else revision = await localStore(id, bytes, revision)
    lastOk = raw
  }
  if (!existing) await save(JSON.stringify(safe.data))
  return {
    id,
    cloud,
    name: cloud ? '云端工作室' : name,
    erase: async () => {
      if (cloud)
        await callSite(session, 'vault', {
          method: 'DELETE',
          headers: {
            'X-Revision': revision,
            'X-Confirm-Delete': 'erase-encrypted-studio',
          },
        })
      else await localStore(id, null, revision, true)
    },
    save,
    encode,
    data: safe.data,
    session: cloud ? session : null,
  }
}
