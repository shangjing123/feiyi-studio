import { cleanArticle } from './protect.js'
import { parseDocument, DomUtils as dom } from 'htmlparser2'
import { unzipSync, strFromU8 } from 'fflate'
import { extract, samplePapers } from './knowledge.js'
import { callSite } from './vault.js'
import { siteURL } from './deployment.js'
export const demoURL = siteURL + 'forum/index.html'
export const demoLinks = samplePapers.map((d, i) => ({ ...d, href: d.source }))
const waitFor = (el, event) =>
  new Promise((resolve, reject) => {
    const clear = () => {
      clearTimeout(timer)
      el.removeEventListener(event, good)
      el.removeEventListener('error', bad)
    }
    const good = () => {
      clear()
      resolve()
    }
    const bad = () => {
      clear()
      reject(Error('未能解码媒体，请使用常见的 JPG、PNG 或 MP4 格式。'))
    }
    const timer = setTimeout(bad, 15000)
    el.addEventListener(event, good)
    el.addEventListener('error', bad)
  })
export function picture(
  el,
  w = el.videoWidth || el.width,
  h = el.videoHeight || el.height,
) {
  const c = document.createElement('canvas')
  const side = Math.min(w, h)
  c.width = c.height = Math.min(720, side)
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.fillStyle = '#f7f3df'
  ctx.fillRect(0, 0, c.width, c.width)
  ctx.drawImage(
    el,
    (w - side) / 2,
    (h - side) / 2,
    side,
    side,
    0,
    0,
    c.width,
    c.width,
  )
  const src = c.toDataURL('image/webp', 0.84)
  const buckets = new Map()
  for (let y = 0; y < c.width; y += 11)
    for (let x = 0; x < c.width; x += 11) {
      const rgb = Array.from(ctx.getImageData(x, y, 1, 1).data.slice(0, 3))
      const k = rgb.map((v) => v >> 5).join('')
      const found = buckets.get(k) || { count: 0, rgb }
      found.count++
      buckets.set(k, found)
    }
  const sorted = [...buckets.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 12)
    .map((x) => x.rgb)
    .sort((a, b) => a.reduce((s, x) => s + x, 0) - b.reduce((s, x) => s + x, 0))
  const colors = [0, 0.34, 0.7, 1, 0.54].map(
    (j) =>
      '#' +
      sorted[Math.round(j * (sorted.length - 1))]
        .map((v) => v.toString(16).padStart(2, '0'))
        .join(''),
  )
  return { src, colors }
}
export async function still(file, at = 0) {
  const video = file.type.startsWith('video/')
  const el = document.createElement(video ? 'video' : 'img'),
    src = URL.createObjectURL(file)
  try {
    if (video) {
      el.muted = true
      el.preload = 'auto'
    }
    const ready = waitFor(el, video ? 'loadeddata' : 'load')
    el.src = src
    await ready
    if (video && at > 0) {
      const ok = waitFor(el, 'seeked')
      el.currentTime = Math.min(Math.max(0, el.duration - 0.08), at)
      await ok
    }
    return picture(el)
  } finally {
    URL.revokeObjectURL(src)
    el.removeAttribute('src')
  }
}
async function pdfText(bytes) {
  const pdf = await import('pdfjs-dist/build/pdf.mjs')
  const { default: worker } = await import(
    'pdfjs-dist/build/pdf.worker.min.mjs?url'
  )
  pdf.GlobalWorkerOptions.workerSrc = worker
  const doc = await pdf.getDocument({
    data: bytes,
    isEvalSupported: false,
    useSystemFonts: true,
    ...(location.protocol !== 'file:'
      ? { cMapUrl: new URL('./cmaps/', location.href).href, cMapPacked: true }
      : {}),
  }).promise
  const pages = []
  let preview = {}
  try {
    if (doc.numPages > 180) throw Error('请将文档拆分为每份 180 页以内。')
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i)
      const content = await page.getTextContent()
      pages.push(
        content.items
          .map((x) => (x.str || '') + (x.hasEOL ? '\n' : ''))
          .join('')
          .normalize('NFKC')
          .replace(/([\u3400-\u9fff]) +(?=[\u3400-\u9fff])/g, '$1'),
      )
      if (i === 1) {
        try {
          const c = document.createElement('canvas')
          const scale = 820 / Math.max(...page.view.map(Math.abs), 1)
          const viewport = page.getViewport({ scale })
          c.width = viewport.width
          c.height = viewport.height
          await page.render({ canvasContext: c.getContext('2d'), viewport })
            .promise
          preview = picture(c)
        } catch {}
      }
      page.cleanup()
    }
  } finally {
    await doc.destroy()
  }
  return { text: pages.join('\f'), preview }
}
async function office(bytes) {
  let size = 0
  const files = unzipSync(bytes, {
    filter(f) {
      if (
        !/^(word\/document\.xml|ppt\/slides\/slide\d+\.xml|(?:word|ppt)\/media\/[a-zA-Z0-9_.-]+\.(?:jpeg|jpg|png|webp))$/i.test(
          f.name,
        )
      )
        return false
      size += f.originalSize
      if (size > 38000000) throw Error('文件解压后太大，请缩减附件。')
      return true
    },
  })
  const pages = Object.keys(files)
    .filter((k) => k.endsWith('.xml'))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
  if (!pages.length) throw Error('无法识别文件，请导出为 DOCX 或 PPTX。')
  const text = pages
    .map((k) => {
      const xml = new DOMParser().parseFromString(
        strFromU8(files[k]),
        'application/xml',
      )
      return [...xml.getElementsByTagNameNS('*', 'p')]
        .map((p) =>
          [...p.getElementsByTagNameNS('*', 't')]
            .map((e) => e.textContent)
            .join(''),
        )
        .join('\n')
    })
    .join('\f')
  const cover = Object.keys(files).find((k) => k.includes('/media/'))
  const preview = cover
    ? await still(
        new Blob([files[cover]], { type: 'image/' + cover.split('.').pop() }),
      ).catch(() => ({}))
    : {}
  return { text, preview }
}
const safeLink = (path, base) => {
  try {
    if (!path || path.startsWith('#')) return ''
    const u = new URL(path, base)
    if (u.protocol !== 'https:' || u.username || u.password) return ''
    u.hash = ''
    return u.href === base ? '' : u.href
  } catch {
    return ''
  }
}
export function parsePage(html, source, title) {
  const doc = parseDocument(html),
    all = (node, t) => dom.getElementsByTagName(t, node, true)
  for (const k of [
    'script',
    'noscript',
    'iframe',
    'form',
    'style',
    'nav',
    'footer',
    'svg',
    'object',
  ])
    for (const el of all(doc, k)) dom.removeElement(el)
  const lines = (node) => dom.innerText(node).replace(/\s+/g, ' ').trim()
  const article = all(doc, 'article'),
    main =
      article.length === 1
        ? article[0]
        : all(doc, 'main')[0] || all(doc, 'body')[0] || doc
  const author =
    all(doc, 'meta').find((e) => e.attribs.name === 'author')?.attribs
      .content || ''
  const head = all(main, 'h1')[0] || all(doc, 'title')[0]
  title = head ? lines(head).slice(0, 80) : title
  const links = [],
    seen = new Set()
  for (const el of all(main, 'a')) {
    const href = safeLink(el.attribs.href, source),
      name = lines(el) || el.attribs.title || ''
    if (
      !href ||
      seen.has(href) ||
      name.length < 3 ||
      /注册|登录|下一页|首页|隐私|注销|\.jpg$/.test(name)
    )
      continue
    seen.add(href)
    const row = lines(el.parent).slice(0, 200)
    links.push({
      href,
      title: name.slice(0, 130),
      author: row.match(/(?:作者|撰文)[：:\s]*([^\s|，。；]{2,16})/)?.[1] || '',
      period: row.match(/第?[一二三四五六七八九十\d]+期/)?.[0] || '',
      row,
    })
    if (links.length === 80) break
  }
  const images = all(main, 'img')
    .map((x) => safeLink(x.attribs['data-src'] || x.attribs.src, source))
    .filter(Boolean)
    .slice(0, 12)
  for (const k of ['p', 'li', 'div', 'br', 'h1', 'h2', 'h3', 'tr', 'section'])
    for (const el of all(main, k))
      if (el.children) el.children.push({ type: 'text', data: '\n' })
  const text = dom
    .innerText(main)
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n/g, '\n')
    .trim()
  return { doc: extract(text, { title, source, author }), links, images }
}
export async function readFile(file, source = '') {
  if (!file || file.size > 60000000) throw Error('单个文件上限 60 MB。')
  const title = decodeURIComponent(
    file.name.replace(/\.[^.]+$/, '').replace(/%(?![\da-f]{2})/gi, '%25'),
  ).slice(0, 78)
  const type = file.type
  if (/^(image|video|audio)\//.test(type)) {
    if (type.includes('svg')) throw Error('请使用 JPG、PNG 或 WebP 位图。')
    const preview = type.startsWith('audio') ? {} : await still(file)
    return {
      doc: extract('', { title, source, ...preview }),
      media: /^(audio|video)/.test(type) ? file : null,
    }
  }
  const bytes = new Uint8Array(await file.arrayBuffer())
  let obj
  if (type.includes('pdf') || strFromU8(bytes.slice(0, 4)) === '%PDF')
    obj = await pdfText(bytes)
  else if (bytes[0] === 80 && bytes[1] === 75) obj = await office(bytes)
  else {
    const charset = type.match(/charset=([\w-]+)/)?.[1] || 'utf-8'
    const text = new TextDecoder(charset).decode(bytes)
    if (type.includes('html') || /<(html|body|article)[\s>]/i.test(text))
      return parsePage(text, source, title)
    if (/\u0000/.test(text))
      throw Error('文件无法识别。请上传 PDF、DOCX、PPTX 或纯文本。')
    obj = { text }
  }
  if (obj.text.length > 360000) throw Error('正文超过 36 万字，请分篇导入。')
  return {
    doc: extract(obj.text, { title, source }),
    preview: obj.preview?.src ? obj.preview : null,
  }
}
export async function readLink(url, account) {
  url = cleanArticle(url.trim())
  const example = demoLinks.find((x) => x.href === url)
  if (url === demoURL || example) {
    const fallback =
      url === demoURL
        ? { links: demoLinks }
        : { doc: samplePapers.find((d) => d.id === example.id) }
    if (location.protocol === 'file:') return fallback
    try {
      const r = await fetch('./' + url.slice(siteURL.length), {
        credentials: 'omit',
      })
      if (!r.ok) return fallback
      const parsed = parsePage(await r.text(), url, '竹作研究论坛')
      if (example && parsed.doc.text.includes('林知遥'))
        return {
          doc: {
            ...parsed.doc,
            id: example.id,
            sample: true,
            rights: example.rights,
          },
        }
      return parsed.links?.length === 3 ? parsed : fallback
    } catch {
      return fallback
    }
  }
  if (account.guest) throw Error('个人资料请先登录后再导入。')
  if (!/^https:\/\//i.test(url)) throw Error('请输入 HTTPS 公开链接。')
  const target = new URL(url)
  if (
    target.username ||
    target.password ||
    target.port ||
    !/^([a-z0-9-]+\.)+[a-z]{2,24}$/.test(target.hostname) ||
    /\.(local|test|localhost|internal|lan|arpa|invalid)$/.test(target.hostname)
  )
    throw Error('请使用公开域名。')
  let r, source, type
  if (account.cloud && target.origin !== location.origin) {
    r = await callSite(account.session, 'read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    })
    type = r.headers.get('X-File-Type') || ''
    source = decodeURIComponent(r.headers.get('X-File-URL') || url)
  } else {
    try {
      r = await fetch(url, {
        mode: 'cors',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        redirect: 'error',
        signal: AbortSignal.timeout(15500),
      })
    } catch {}
    if (!r?.ok) throw Error('对方未允许本机跨站读取。请上传文件或粘贴正文。')
    type = r.headers.get('Content-Type') || ''
    source = r.url
  }
  const blob = await r.blob()
  if (blob.size > 17000000) throw Error('远程文件过大，请下载后分篇上传。')
  const result = await readFile(
    new File([blob], new URL(source).pathname.split('/').pop() || '论坛文章', {
      type,
    }),
    source,
  )
  if (result.doc) result.doc.source = url
  return result
}
export async function askModel(account, kind, prompt) {
  const audio = kind === 'audio'
  const r = await callSite(account.session, 'ai/' + kind, {
    method: 'POST',
    headers: {
      'X-Allow-Transfer': 'yes',
      'Content-Type': audio ? 'audio/wav' : 'application/json',
    },
    body: audio ? prompt : JSON.stringify({ prompt }),
  })
  return (await r.json()).result
}
export async function transcribe(file, account, start) {
  const ctx = new AudioContext({ sampleRate: 16000 })
  try {
    const sound = await ctx.decodeAudioData(await file.arrayBuffer())
    const value = sound
      .getChannelData(0)
      .subarray(Math.round(start * 16000), Math.round((start + 180) * 16000))
    if (!value.length) throw Error('起始时间超过了录音长度。')
    const data = new DataView(new ArrayBuffer(44 + value.length * 2))
    const put = (i, s) =>
      [...s].forEach((x, j) => data.setUint8(i + j, x.charCodeAt(0)))
    put(0, 'RIFF')
    put(8, 'WAVEfmt ')
    put(36, 'data')
    for (const [i, n] of [
      [4, data.byteLength - 8],
      [16, 16],
      [24, 16000],
      [28, 32000],
      [40, value.length * 2],
    ])
      data.setUint32(i, n, true)
    for (const [i, n] of [
      [20, 1],
      [22, 1],
      [32, 2],
      [34, 16],
    ])
      data.setUint16(i, n, true)
    value.forEach((x, i) =>
      data.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true),
    )
    return askModel(account, 'audio', data.buffer)
  } finally {
    await ctx.close()
  }
}
