import { siteURL } from './deployment.js'
import { emptyStudio } from './vault.js'
export const samplePapers = [
  [
    '一期',
    '薄篾与透光｜从灯笼骨架到阅读角',
    '毛竹、棉线、黄铜环',
    '选竹、去青、劈篾、定宽、疏编、缠边',
    '六角眼、竹叶影',
    '青黛、竹黄、米白',
    '灯芯与篾面须分离，禁用明火',
    '在夜读样灯中，0.35 mm 厚的薄篾比 0.6 mm 样片透光均匀。交点过密容易形成暗斑。取 2 mm 宽竹篾，留出 6 mm 透光孔，独立装配低压灯芯。面芯手工约 28 分钟。',
  ],
  [
    '二期',
    '疏密的节奏｜可折叠的小型竹织物',
    '淡竹、真丝、棉布',
    '分篾、刮薄、挑一压二、疏密变换、锁边',
    '水波纹、斜席纹',
    '茶褐、月白、墨绿',
    '转折处不得截断水波主纹',
    '为了让折扇展开时像水面起伏，边缘留出 8 mm 空白。中心用双股，向外过渡到单股，三组一循环。先做窄幅试片，手工约 18 分钟。轻薄包面也可使用这一节奏。',
  ],
  [
    '三期',
    '可修复的器物｜无胶卡合与拆换',
    '陈竹、榉木、蜡线',
    '备篾、起底、交织、反扣、包边、校形',
    '回环纹、方胜纹',
    '松绿、赭石、燕麦',
    '禁止使用胶黏剂，不得使用家族私印',
    '首饰盒盖的旧编片损坏后，用户可以退下压圈自行换新。对角设置两个起片口，压边预留 1.5 mm。随盒附换片教程与修复卡。装配工时 12 分钟。',
  ],
].map(([period, title, materials, steps, motifs, style, limits, body], i) => ({
  id: 'study' + i,
  title,
  period,
  author: '林知遥',
  craft: '江南竹编',
  materials,
  steps,
  motifs,
  style,
  limits,
  rights: '虚构示例 · 仅供试样',
  sample: true,
  source: siteURL + 'forum/paper' + (i + 1) + '.html',
  text: `作者：林知遥\n期次：${period}\n非遗：江南竹编\n材料：${materials}\n工艺：${steps}\n纹样：${motifs}\n风格：${style}\n禁忌：${limits}\n${body}`,
}))
export function demoData() {
  return {
    ...emptyStudio(),
    docs: samplePapers.map((d) => ({ ...d })),
    selected: samplePapers.map((d) => d.id),
  }
}
export const splitList = (t) =>
  String(t || '')
    .split(/[,，·→、\s;；/|]+/)
    .map((x) => x.trim())
    .filter(Boolean)
const unique = (xs) => [...new Set(xs)]
const field = (t, ks) =>
  t
    .replaceAll('\f', '\n')
    .match(
      new RegExp('(?:^|[\\n。；， ])(?:' + ks + ')[：: ]+([^。；\\n]{1,90})'),
    )?.[1]
    ?.trim() || ''
const take = (t, re, n = 7) =>
  unique(t.match(re) || [])
    .slice(0, n)
    .join('、')
export function extract(t, meta = {}) {
  const text = t.replace(/\r/g, '').trim().slice(0, 360000)
  const title = (meta.title || text.split('\n')[0] || '口述记录').slice(0, 80)
  const joined = title + '\n' + text
  return {
    id: meta.id || crypto.randomUUID(),
    text,
    title,
    author: field(text, '作者|撰文|讲述人|传承人') || meta.author || '',
    period:
      field(text, '期次|刊期') ||
      joined.match(/第?[一二三四五六七八九十\d]+期/)?.[0] ||
      meta.period ||
      '',
    craft:
      field(text, '非遗|项目名称|技艺名称|非遗项目|项目') ||
      joined.match(
        /[\u4e00-\u9fa5]{0,4}(?:竹编|草编|漆艺|漆器|刺绣|苏绣|剪纸|蓝印花布|织锦|皮影戏|制茶技艺|木雕|木版年画|花丝镶嵌|缂丝|蜡染|扎染|景泰蓝|陶瓷|泥塑|银饰|糖画|绒花|刺梨糕|风筝|木偶戏|雕版印刷|昆曲|古琴)/,
      )?.[0] ||
      '',
    materials:
      field(text, '材料|材质|原料|用材|主材') ||
      take(
        text,
        /紫铜|黄铜|银丝|银片|金箔|螺钿|琉璃|朱砂|矿物颜料|毛竹|竹篾|藤条|稻草|棉线|蚕丝|丝线|真丝|桑皮纸|宣纸|红纸|皮革|牛皮|驴皮|棉布|亚麻|羊毛|蓝靛|靛蓝|蜂蜡|生漆|大漆|榉木|樟木|楠木|竹骨|瓷土|陶土|高岭土|釉料|木胎|铜胎|绢布|绸缎|棉纱/g,
      ),
    steps:
      field(text, '过程|流程|核心工艺|工艺流程|工序|工艺|技法') ||
      take(
        text,
        /打磨|髹漆|镶嵌|抛光|阴干|缠花|扎制|晕染|染色|扎结|浸染|点蜡|脱蜡|捶打|錾刻|锤揲|掐丝|烧蓝|点蓝|沥粉|起稿|拓印|套印|染织|挑花|刺绣|套针|乱针|劈丝|配色|挑一压二|劈篾|起底|编织|收边|刻纸|剪刻|镂空|刻版|上色|缝合|施釉|烧制|拉坯|修坯|雕刻|描金|熬糖|吹塑|调弦|吟唱|唱腔/g,
      ),
    motifs:
      field(text, '图案|母题|纹样|纹饰|图腾') ||
      take(
        text,
        /[\u4e00-\u9fa5]{1,3}纹|缠枝莲|宝相花|凤穿牡丹|石榴|莲花|牡丹|山水|飞鸟|锦鲤|仙鹤|蝴蝶|燕子|芙蓉|瑞兽/g,
        4,
      ),
    style:
      field(text, '风格|配色|色彩|色调') ||
      take(
        text,
        /极简|素雅|留白|繁复|疏密|朱红|朱砂|石青|天青|靛蓝|松绿|米白|月白|赭石|青黛|竹黄|金色|湛蓝|明黄|黑白|粉色|胭脂|深红|墨绿/g,
      ),
    limits:
      field(text, '工艺红线|禁忌|限制|红线|注意事项') ||
      text
        .match(
          /(?:严禁|切勿|不可|不得|禁止|避免|不能|不宜|不许)[^\n。；]{2,80}/g,
        )
        ?.slice(0, 4)
        .join('。') ||
      '',
    rights: '仅供内部研究',
    ...Object.fromEntries(
      Object.entries(meta).filter(
        ([k, v]) => v && k !== 'author' && k !== 'period',
      ),
    ),
  }
}
export const hash = (s) =>
  [...s].reduce(
    (n, c) => Math.imul(n ^ c.codePointAt(0), 16777619) >>> 0,
    2166136261,
  )
function words(t) {
  const a = t.toLowerCase().match(/[a-z0-9.]+|[\u3400-\u9fff]/g) || []
  return a.concat(a.slice(1).map((c, i) => a[i] + c))
}
export function retrieve(docs, q, limit = 6) {
  const query = new Set(words(q.slice(0, 420)))
  const chunks = [],
    df = new Map()
  let total = 0
  docs.forEach((doc) => {
    const pages = doc.text.split('\f')
    pages.forEach((page, p) => {
      const sentences =
        page.match(/[^。；！？\n]*[。；！？\n]|[^。；！？\n]+$/g) || []
      let block = '',
        n = 0
      function push() {
        const raw = block.trim()
        block = ''
        if (!raw) return
        const bag = new Map(),
          tokens = words(raw)
        for (const t of tokens)
          if (query.has(t)) bag.set(t, (bag.get(t) || 0) + 1)
        for (const k of bag.keys()) df.set(k, (df.get(k) || 0) + 1)
        total += tokens.length
        chunks.push({
          doc,
          page: p + 1,
          n: ++n,
          raw,
          bag,
          length: tokens.length,
        })
      }
      for (const s of sentences) {
        if ((block + s).length > 166) push()
        for (let k = 0; k < s.length; k += 195) {
          block += s.slice(k, k + 195)
          if (block.length >= 158) push()
        }
      }
      push()
    })
  })
  const N = chunks.length,
    avg = total / N || 1
  return chunks
    .map(({ bag, length, ...c }) => {
      let score = 0
      bag.forEach((tf, k) => {
        score +=
          ((Math.log(1 + (N - df.get(k) + 0.5) / (df.get(k) + 0.5)) *
            tf *
            2.35) /
            (tf + 1.35 * (0.25 + (0.75 * length) / avg))) *
          (k.length > 1 ? 3 : 0.45)
      })
      return { ...c, score }
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}
export function palette(style, initial) {
  const table = {
    竹黄: '#daa55a',
    松绿: '#19594f',
    青黛: '#1b4050',
    靛蓝: '#234482',
    天青: '#76acb4',
    月白: '#e0efe8',
    米白: '#fff0d7',
    墨绿: '#153e38',
    赭石: '#a85832',
    胭脂: '#ab2952',
    朱红: '#bc3828',
    朱砂: '#bf4328',
    红: '#b53934',
    金: '#c69950',
    绿: '#448576',
    蓝: '#27608d',
    黄: '#e0b657',
    紫: '#673c75',
    粉: '#df909d',
    茶褐: '#73442c',
    黑: '#15202a',
    白: '#fff7e7',
  }
  const found = unique(
    splitList(style)
      .map((x) =>
        /^#[a-f0-9]{6}$/i.test(x)
          ? x
          : table[Object.keys(table).find((key) => x.includes(key))],
      )
      .filter(Boolean),
  )
  const bright = (x) =>
    parseInt(x.slice(1, 3), 16) * 0.3 +
    parseInt(x.slice(3, 5), 16) * 0.6 +
    parseInt(x.slice(5), 16) * 0.1
  const dark = found.filter((c) => bright(c) < 140),
    light = found.filter((c) => bright(c) >= 140)
  return [
    dark[0] || initial[0],
    dark[1] || initial[1],
    light.find((c) => bright(c) < 213) || initial[2],
    light.find((c) => bright(c) >= 213) || initial[3],
    dark[2] || initial[4],
  ]
}
export function studioArchive(base, lib, form) {
  const ids = form.sourceIds || lib.selected
  const docs = lib.docs.filter(
    (d) => ids.includes(d.id) && d.craft.trim() === base.name.trim(),
  )
  if (!docs.length) return base
  const memory = lib.profile['craft:' + base.name] || ''
  const q = [form.q, memory].join(' ').trim()
  const evidence = retrieve(
    docs,
    q || '手工 工时 材料 结构 试片 设计 装配 疏密 配色',
    6,
  )
  const ordered = unique([...evidence.map((e) => e.doc), ...docs])
  const top = ordered[0]
  const collect = (k) =>
    unique(ordered.flatMap((d) => splitList(d[k]))).filter(Boolean)
  const group = (k, defaults, n) =>
    unique([...collect(k), ...defaults]).slice(0, n)
  const steps = group('steps', [], 8),
    motifs = group('motifs', base.motifs, 3),
    mats = group('materials', base.mats, 4)
  const limits = unique(ordered.map((x) => x.limits).filter(Boolean)).join('。')
  const style = collect('style').join('、')
  const paletteInput = top.colors || base.colors
  const colors = palette(style, paletteInput)
  const ref =
    evidence.find((x) => x.doc === top && /\d|结构|构图|留白/.test(x.raw)) ||
    evidence[0]
  const spec =
    ref?.raw
      .match(/(?:\d+(?:\.\d+)?\s*(?:毫米|mm|cm|厘米|股|层|目|针|道|克|g|寸))/gi)
      ?.slice(0, 3) || []
  const context = [q, top.title, top.motifs, ref?.raw, style].join(' ')
  const candidates = [
    [8, /灯|透光|灯芯|光影|照明|镂空/],
    [11, /首饰|盒|可修复|收纳|拆换/],
    [12, /扇|折叠|风|凉/],
    [15, /包面|布袋|通勤|织物/],
    [13, /花器|插花|瓶|釉/],
    [9, /茶具|沏茶|茶壶|壶|瓷/],
    [14, /座钟|时间|节拍|音乐/],
    [10, /随身|佩戴|银|挂|饰品/],
    [1, /桌面|陈设|屏风/],
    [2, /磁贴|冰箱|低价/],
    [3, /书签|书店|文具/],
    [0, /杯垫|杯托/],
  ]
  const seed = hash(
    [
      base.name,
      ...ordered.map((d) => [d.title, d.text, d.style, d.motifs].join()),
      q,
    ].join(),
  )
  const score = ([i, re]) =>
    (re.test(q) ? 16 : 0) +
    (re.test(top.title) ? 5 : 0) +
    (ordered.some((d) => re.test(d.title + ' ' + d.text.slice(-120))) ? 5 : 0) +
    (re.test(context) ? 3 : 0) +
    (hash(seed + '-' + i) % 200) / 100
  const featured = candidates
    .sort((a, b) => score(b) - score(a))
    .map((c) => c[0])
  const hand = steps.length ? steps.join(' → ') : base.hand
  const op =
    steps.find((x) => /挑|刻|染|织|绣|编|填|描|奏|折|拓|压|穿/.test(x)) ||
    steps[1] ||
    steps[0] ||
    '描摹'
  const author = unique(ordered.map((d) => d.author).filter(Boolean)).join('、')
  return {
    ...base,
    id: -1,
    url: null,
    code: null,
    personal: true,
    docs: ordered,
    evidence,
    style,
    top,
    seed,
    featured,
    memory,
    title: base.name,
    type: '个人研究档案',
    alias: (author || '个人采集') + ' · ' + ordered.length + ' 份已核资料',
    place:
      docs
        .map((x) => x.period)
        .filter(Boolean)
        .join(' / ') || '我的工作室',
    steps: steps.length ? steps : base.steps,
    process: steps.length
      ? '按资料整理的操作顺序为 ' + hand + '。'
      : base.process,
    hand,
    mats,
    material: collect('materials').length
      ? '已记录 ' + collect('materials').join('、') + '。先根据原作留样校色。'
      : base.material,
    bom: collect('materials').join('、') || base.bom,
    pattern:
      '取「' +
      motifs[0] +
      '」为主纹。' +
      (style || '依照样本配色') +
      '，转译时保留原作节奏。',
    motifs,
    colors,
    warning: limits || base.warning,
    limits,
    internal: docs.some((d) => d.rights !== '已获产品开发授权'),
    op,
    spec,
    gesture: '沿亮起的' + motifs[0] + '轮廓滑动，再点按交点模拟「' + op + '」',
    brand: motifs[0].slice(0, 4),
    minutes: Number(
      context.match(/(?:工时|手工)(?:约|为|约为)?\s*(\d+)\s*分钟/)?.[1] || 0,
    ),
  }
}
