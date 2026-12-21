import { enabled as models, respond } from './astra.js'
import { cleanArticle } from '../src/protect.js'
// Only the Sites gateway supplies visitor identity. No identity is accepted in URL or body.
const secure = {
  'Cache-Control': 'private, no-store, max-age=0',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Robots-Tag': 'noindex',
}
const json = (object, status = 200) =>
  Response.json(object, { status, headers: secure })
const bad = (message, status = 400) => json({ error: message }, status)
const hash = async (s) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)),
    ),
    (n) => n.toString(16).padStart(2, '0'),
  ).join('')
export function publicUrl(input) {
  const u = new URL(cleanArticle(input))
  if (
    u.protocol !== 'https:' ||
    u.username ||
    u.password ||
    u.port ||
    u.href.length > 2400 ||
    !/^(?:[a-z0-9][a-z0-9-]*\.)+[a-z]{2,24}$/.test(u.hostname) ||
    /\.(local|localhost|internal|lan|test|invalid|example|onion|arpa|home|intranet|localdomain|nip\.io|sslip\.io)$/.test(
      u.hostname,
    )
  )
    throw Error('仅支持公开 HTTPS 网页')
  u.hash = ''
  return u
}
async function readLimited(body, limit) {
  const reader = body?.getReader()
  if (!reader) throw Error('未读取到内容')
  const blocks = []
  let size = 0
  try {
    for (;;) {
      const part = await reader.read()
      if (part.done) break
      size += part.value.length
      if (size > limit) {
        await reader.cancel()
        throw Error('文件超出大小限制')
      }
      blocks.push(part.value)
    }
  } finally {
    reader.releaseLock()
  }
  const bytes = new Uint8Array(size)
  let pos = 0
  for (const b of blocks) {
    bytes.set(b, pos)
    pos += b.length
  }
  return bytes
}
async function publicFile(request) {
  let input
  try {
    input = publicUrl((await request.json()).url)
  } catch {
    return bad('请使用公开 HTTPS 文章或文件链接。')
  }
  for (let n = 0; n <= 3; n++) {
    const r = await fetch(input.href, {
      headers: {
        Accept:
          'text/html,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.*,image/png,image/jpeg,image/webp',
      },
      redirect: 'manual',
      signal: AbortSignal.timeout(14000),
    })
    if (r.status >= 300 && r.status < 400 && r.headers.get('Location')) {
      input = publicUrl(new URL(r.headers.get('Location'), input))
      continue
    }
    if (!r.ok) return bad('对方网站未开放正文，请改为上传或粘贴。', 422)
    const type = (r.headers.get('content-type') || '').toLowerCase()
    if (
      !/^(text\/(plain|html|markdown)|application\/(xhtml|pdf|vnd.openxmlformats|octet-stream)|image\/(jpeg|png|webp))/.test(
        type,
      )
    )
      return bad('不支持的资源类型，请上传文章文件。', 415)
    const bytes = await readLimited(
      r.body,
      type.startsWith('text/') ? 3500000 : 16000000,
    )
    return new Response(bytes, {
      headers: {
        ...secure,
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': 'attachment',
        'X-File-URL': encodeURIComponent(input.href),
        'X-File-Type': type.slice(0, 130),
      },
    })
  }
  return bad('跳转过多，请直接提供正文链接。')
}
export async function api(request, env) {
  const url = new URL(request.url),
    path = url.pathname
  const uid = request.headers.get('oai-authenticated-user-id'),
    email = request.headers.get('oai-authenticated-user-email')
  if (!uid || !email)
    return path === '/api/session'
      ? json({ signed: false, aiAvailable: models(env) })
      : bad('请先登录。', 401)
  const key = await hash('feiyi-v5:' + uid)
  if (path === '/api/session' && request.method === 'GET')
    return json({
      signed: true,
      user: key,
      display: '云端工作室',
      cloud: !!env.BUCKET,
      ai: models(env),
    })
  if (request.headers.get('x-studio-account') !== key || url.search)
    return bad('身份已变化，请重新登录。', 403)
  const origin = request.headers.get('origin')
  if (
    (origin && origin !== url.origin) ||
    (!origin && request.method !== 'GET') ||
    ['cross-site', 'same-site'].includes(request.headers.get('sec-fetch-site'))
  )
    return bad('请在工作台内操作。', 403)
  if (
    path === '/api/read' &&
    request.method === 'POST' &&
    Number(request.headers.get('content-length')) < 10000
  )
    return publicFile(request)
  if (path === '/api/ai/astra' && request.method === 'POST')
    return respond(request, env, key, { readLimited, json, bad })
  if (/^\/api\/ai\/(text|image|audio)$/.test(path) && request.method === 'POST')
    return bad('此接口未开放。请从工作台选择对话方式。', 403)
  if (path !== '/api/vault') return bad('没有对应的操作。', 404)
  const bucket = env.BUCKET
  if (!bucket) return bad('云端存储未连接，可使用本机空间。', 503)
  const object = 'vaults/v1/' + key
  if (request.method === 'GET') {
    const value = await bucket.get(object)
    if (!value) return json({ empty: true })
    if (value.customMetadata?.deleted === 'yes') {
      return json({ empty: true, erased: true, marker: value.etag })
    }
    return new Response(value.body, {
      headers: {
        ...secure,
        'Content-Type': 'application/octet-stream',
        'X-Revision': value.etag,
      },
    })
  }
  if (request.method === 'DELETE') {
    const rev = request.headers.get('x-revision')
    if (
      !rev ||
      rev === 'new' ||
      request.headers.get('x-confirm-delete') !== 'erase-encrypted-studio'
    )
      return bad('重新登录后再确认删除。', 428)
    const erased = await bucket.put(object, new Uint8Array(), {
      onlyIf: { etagMatches: rev },
      customMetadata: { deleted: 'yes' },
    })
    if (!erased) return bad('资料已变更，请重新解锁核对。', 409)
    // If physical cleanup fails, only a zero-byte marker remains. No writes may replace it until deletion finishes.
    await bucket.delete(object)
    return json({ deleted: true })
  }
  if (request.method === 'PUT') {
    const rev = request.headers.get('x-revision')
    if (!rev) return bad('缺少资料版本。', 428)
    if (
      rev !== 'new' &&
      bucket.head &&
      (await bucket.head(object))?.customMetadata?.deleted === 'yes'
    )
      return bad('工作室正在删除。', 409)
    const bytes = await readLimited(request.body, 24000000)
    if (
      bytes.length < 51 ||
      new TextDecoder().decode(bytes.slice(0, 4)) !== 'FY05'
    )
      return bad('只接收加密工作室文件。')
    const result = await bucket.put(object, bytes, {
      onlyIf:
        rev === 'new'
          ? new Headers({ 'If-None-Match': '*' })
          : { etagMatches: rev },
    })
    return result
      ? json({ revision: result.etag })
      : bad('另一窗口已更新，请备份本次修改并重新打开。', 409)
  }
  return bad('不支持的操作。', 405)
}
export default {
  async fetch(request, env) {
    const u = new URL(request.url)
    if (u.pathname.startsWith('/api/')) {
      try {
        return await api(request, env)
      } catch {
        return bad('请求未完成，请检查文件大小或网络后重试。', 422)
      }
    }
    if (u.pathname === '/' || u.pathname === '/index.html') {
      return new Response(__HOME_PAGE__, {
        headers: {
          'Content-Type': 'text/html;charset=UTF-8',
          'Cache-Control': 'no-cache',
          'Referrer-Policy': 'no-referrer',
          'X-Content-Type-Options': 'nosniff',
          'Content-Security-Policy':
            "base-uri 'self'; object-src 'none'; form-action 'self'; worker-src 'self' blob:; frame-ancestors 'self' https://chatgpt.com https://*.chatgpt.com; img-src 'self' data: blob:; media-src 'self' blob: data:; connect-src 'self' blob: data: https://huggingface.co https://*.huggingface.co https://*.hf.co https://hf.co",
          'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
        },
      })
    }
    return env.ASSETS
      ? env.ASSETS.fetch(request)
      : new Response('Not found', { status: 404 })
  },
}
