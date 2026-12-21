import { db } from './archive.js'
import { hasPhysical } from './forms.js'
import { plans } from './engine.js'
// A trial link contains only the public sample parameters. Never serialize the brief.
export { siteURL } from './deployment.js'
export function trialCode(p, assisted = false) {
  const motif = p.a.motifs.indexOf(p.motif)
  if (p.a.id < 0 || p.stamp?.src || motif < 0) return ''
  return [p.a.id, p.i, motif, p.price, +(!!p.digital && assisted)].join('.')
}
export function parseTrial(hash) {
  const bits = hash.match(
    /^#sample=([0-4])\.([0-9]|1[0-5])\.([0-2])\.([1-9]\d{0,5})\.([01])$/,
  )
  if (!bits) return null
  const [, id, i, m, price, help] = bits.map(Number)
  const a = db[id]
  if (
    !a ||
    !a.motifs[m] ||
    (hasPhysical(i) && help) ||
    (!hasPhysical(i) && price !== 6)
  )
    return null
  const p = plans(
    a,
    hasPhysical(i) ? 1 : 2,
    '',
    0,
    {
      id: 'ref' + m,
      name: a.motifs[m],
    },
    i,
  ).find((x) => x.i === i)
  return { ...p, price, assisted: !!help }
}
export const likes = ['很感兴趣', '再想想', '不太需要']
export const improvements = [
  '希望更实惠',
  '优化工艺细节',
  '想要更好晒图',
  '操作有点难',
  '暂时没有建议',
]
export function receipt(p, id, like, issue, text) {
  return (
    '【非遗试样 ' +
    trialCode(p, p.assisted) +
    '/' +
    id +
    '】' +
    p.name +
    '｜' +
    likes[like] +
    '｜' +
    improvements[issue] +
    (text.trim()
      ? '｜' + text.trim().replaceAll('｜', ' ').replaceAll('\n', ' ')
      : '')
  )
}
export function parseReceipt(p, raw) {
  const text = raw.trim()
  const m = text.match(/^【非遗试样 ([\d.]+)\/([a-f0-9]{8})】(.+)$/u)
  if (!m || text.length > 360) return null
  const [, code, id, line] = m
  const [name, like, issue, note = '', ...extra] = line.split('｜')
  if (
    extra.length ||
    name !== p.name ||
    ![trialCode(p), trialCode(p, true)].includes(code) ||
    !likes.includes(like) ||
    !improvements.includes(issue) ||
    (!p.digital && issue === improvements[3])
  )
    return null
  return {
    id,
    like,
    issue: improvements.indexOf(issue),
    note,
    version: code.endsWith('.1') ? '辅助版' : '初版',
  }
}
