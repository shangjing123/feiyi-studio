import { studioArchive, retrieve, splitList, hash } from './knowledge.js'
import { flags } from './protect.js'
export function basis(lib, form) {
  const name = form.name?.trim() || ''
  const ids = form.sourceIds || lib.selected || []
  const docs = lib.docs.filter(
    (d) => ids.includes(d.id) && d.craft.trim() === name,
  )
  const has = (k) => docs.some((d) => splitList(d[k] || '').length)
  const missing = !name
    ? ['非遗名称']
    : !docs.length
      ? ['该项目的个人资料']
      : ['steps', 'materials', 'motifs']
          .filter((k) => !has(k))
          .map(
            (k) =>
              ({
                steps: '工艺步骤',
                materials: '材料',
                motifs: '纹样或作品特征',
              })[k],
          )
  const ref = hash(
    JSON.stringify([
      docs.map((d) => [
        d.id,
        d.text,
        d.title,
        d.steps,
        d.materials,
        d.motifs,
        d.limits,
        d.rights,
        d.external,
        d.style,
        d.src && hash(d.src),
      ]),
      form.memory || '',
      form.stamp?.id,
      form.mode,
    ]),
  )
  const base = {
    id: -1,
    type: '个人项目',
    name,
    title: name,
    alias: '个人项目',
    colors: ['#1e3445', '#314f58', '#b38b52', '#fcf6e8', '#913932'],
    mats: [],
    motifs: [],
    steps: [],
    warning: '资料未列明禁忌，交付前请询问资料持有人。',
    hand: '资料未列明',
    place: '个人工作室',
    material: '待核对',
    bom: '待核对',
    brand: '手作',
    code: null,
  }
  const archive = !missing.length
    ? studioArchive(
        base,
        { ...lib, docs, profile: { ['craft:' + name]: form.memory || '' } },
        { ...form, sourceIds: docs.map((d) => d.id) },
      )
    : null
  return { docs, missing, ref, archive }
}
export function responseFor(data, input) {
  if (data.missing.length)
    return '还需要补充' + data.missing.join('、') + '。我只会引用你勾选的资料。'
  const grouped = [
    [/限制|禁忌|不能|注意|红线/, 'limits', '工艺限制'],
    [/工序|步骤|流程/, 'steps', '工艺'],
    [/材料|用料/, 'materials', '材料'],
    [/纹样|图样/, 'motifs', '作品特征'],
  ].filter(([re]) => re.test(input))
  if (grouped.length) {
    const items = data.docs
      .map((d) => [
        d,
        grouped
          .map(([, k, title]) => (d[k] ? title + '　' + d[k] : ''))
          .filter(Boolean),
      ])
      .filter(([, vs]) => vs.length)
    return (
      items
        .map(([d, vs]) => '《' + d.title + '》\n' + vs.join('\n'))
        .join('\n\n') || '本次勾选资料没有记录这项内容。'
    )
  }
  const evidence = retrieve(data.docs, input, 4)
  const answer = evidence
    .filter(
      (e) =>
        e.score > 0 &&
        Array.from(String(input).replace(/[？?了的有么什吗呢]/g, '')).some(
          (_, i, arr) => i > 0 && e.raw.includes(arr[i - 1] + arr[i]),
        ),
    )
    .slice(0, 2)
  if (!answer.length) return '所选资料里没有找到对应内容，请补充相关记录。'
  return answer
    .map(
      (e) =>
        '《' +
        e.doc.title +
        '》' +
        (e.doc.period || '') +
        ' · 第 ' +
        e.n +
        ' 段\n' +
        e.raw.slice(0, 202),
    )
    .join('\n\n')
}
export function stampInfo(img, name, external = false) {
  return {
    src: img,
    id: 'local-' + hash(img + name + external),
    name,
    external,
  }
}
export function allowedInput(value) {
  return !flags(value).length
}
