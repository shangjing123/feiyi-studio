// Used by the web studio and the native mini program. Private input never becomes a public brief implicitly.
import { samplePapers } from './knowledge.js'
const examples = new Map(samplePapers.map((d) => [d.id, JSON.stringify(d)]))
export const rules = [
  ['密钥', /(?:sk-[a-z0-9_-]{15,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)/gi],
  ['邮箱', /[\w.!#$%&'*+/=?^_{|}~-]+@[\w.-]+\.[a-z]{2,}/gi],
  ['证件号', /\b[1-9]\d{16}[\dxX]\b/g],
  ['电话号码', /(?:\+?86[ -]?)?1[3-9](?:[ -]?\d){9}|0\d{2,3}[- ]?\d{7,8}/g],
  ['网址', /https?:\/\/[^\s，。；]+/gi],
  ['长号码', /\d{10,}/g],
  [
    '内部信息',
    /(?:保密|仅供内部|内部代号|内部编号|底价|秘方|秘密|私印编号|身份证|微信号|联系电话|联系人|住址|收件地址|验证码|密码|access_token|api[_ -]?key|secret|bearer\s+)[^，。；\n]{0,90}/gi,
  ],
]
export function flags(s = '') {
  const v = String(s)
    .normalize('NFKC')
    .replace(/[\u200b-\u200f\ufeff]/g, '')
  return rules.filter(([, re]) => v.match(re)).map(([name]) => name)
}
export function scrub(s) {
  return rules.reduce(
    (t, [key, re]) => t.replace(re, '〔' + key + '已隐藏〕'),
    String(s)
      .normalize('NFKC')
      .replace(/[\u200b-\u200f\ufeff]/g, ''),
  )
}
export function outbound(p) {
  const docs = p.a?.docs || []
  const fictitious =
    docs.length > 0 &&
    docs.every(
      (d) => d.sample === true && examples.get(d.id) === JSON.stringify(d),
    )
  if (
    p.a?.personal &&
    !fictitious &&
    (p.a.internal ||
      !docs.length ||
      docs.some((d) => d.rights !== '已获产品开发授权' || !d.external))
  )
    return '引用了仅供内部使用或尚未允许外发的资料。请在知识库中核对每份资料的开发授权和对外交付许可，或移除相关资料后重新生成。'
  if (
    p.stamp?.src &&
    !p.stamp.generated &&
    !p.stamp.external &&
    !docs.some(
      (d) =>
        d.src === p.stamp.src && d.external && d.rights === '已获产品开发授权',
    )
  )
    return '这枚手作图样尚未允许外发。请在手作样本里核对授权后重新生成。'
  if (
    flags(
      [
        p.name,
        p.motif,
        p.sell,
        p.link,
        p.target,
        p.a.name,
        p.a.process,
        p.a.limits,
        p.a.bom,
        p.a.warning,
        p.a.style,
        p.stamp?.name,
        p.action,
        ...(p.a.steps || []),
      ].join('\n'),
    ).length
  )
    return '名称、工艺或设计描述包含敏感信息，请先移除后再导出。'
  return ''
}
export function checkArtifact(p) {
  const why = outbound(p)
  if (why) {
    globalThis.alert?.(why)
    return false
  }
  return true
}
export function publicSections(sections, brief = '') {
  return sections.map(([name, rows]) => [
    scrub(name),
    rows.map((r) =>
      r.map((cell, i) =>
        i === 1 && r[0] === '创作要求'
          ? scrub(brief.trim()) || '以本稿已核对的产品定位为准。'
          : typeof cell === 'string'
            ? scrub(cell)
            : cell,
      ),
    ),
  ])
}
export function cleanArticle(input) {
  const u = new URL(input)
  if (
    u.protocol !== 'https:' ||
    u.username ||
    u.password ||
    u.port ||
    u.href.length > 1800
  )
    throw Error('仅支持公开 HTTPS 文章。')
  if (
    u.hash &&
    /(access_token|token|code|secret|auth|password|ticket|key)=/i.test(u.hash)
  )
    throw Error('链接含访问凭证，请直接导入有权使用的脱敏文件。')
  u.hash = ''
  for (const [key, value] of u.searchParams) {
    if (
      !/^(?:id|p|page|post|article|paper|article_id|paper_id|issue|period|year|vol|volume|lang|category)$/i.test(
        key,
      ) ||
      !/^(?:\d{1,12}|zh-CN|zh|en|zh_CN)$/i.test(value) ||
      flags(value).length
    )
      throw Error(
        '链接含未确认的参数。请使用无访问凭证的公开文章地址或导入脱敏副本。',
      )
  }
  if (
    /(?:\/(?:invite|access|auth|private|share|token|download-key)\/|(?:password|passcode|ticket|token|auth|key)=|[a-f0-9]{32,})/i.test(
      decodeURIComponent(u.pathname),
    ) ||
    flags(decodeURIComponent(u.pathname)).length
  )
    throw Error('请勿导入私密链接或带凭证的网址。')
  return u.href
}
