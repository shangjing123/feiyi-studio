import { hash, splitList, palette } from './knowledge.js'
const memo = new Map()
export const forgetArt = () => memo.clear()
export function textile(a, motif, i = 0, rev = 0) {
  if (typeof document === 'undefined' || a.id >= 0) return null
  const seed = hash([a.seed || a.name, motif, a.colors, i % 3, rev].join('/'))
  const id = 'tile-' + seed
  if (memo.has(id)) return memo.get(id)
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d'),
    [ink, middle, metal, paper, pop] = a.colors,
    TAU = Math.PI * 2
  const weave = /编|织|竹|篾|经纬|席/.test(a.name + motif)
  const waves = /水|波|染|蓝|海|流/.test(a.name + motif)
  const cut = /剪纸|皮影|刻|版画/.test(a.name)
  const petals = 5 + (seed % 6),
    mode = (i + rev + seed) % 3
  const base = g.createLinearGradient(0, 0, 512, 512)
  base.addColorStop(0, ink)
  base.addColorStop(1, middle)
  g.fillStyle = base
  g.fillRect(0, 0, 512, 512)
  g.translate(256, 256)
  const line = (x, y, v, w, col, width) => {
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(v, w)
    g.strokeStyle = col
    g.lineWidth = width
    g.stroke()
  }
  const ring = (r, col, width, fill) => {
    g.beginPath()
    g.arc(0, 0, r, 0, TAU)
    if (fill) {
      g.fillStyle = fill
      g.fill()
    }
    g.strokeStyle = col
    g.lineWidth = width
    g.stroke()
  }
  g.save()
  g.rotate(((seed % 6) * Math.PI) / 12)
  if (weave) {
    const n = 24 + (seed % 17)
    for (let j = -17; j <= 17; j++)
      for (let k = -17; k <= 17; k++) {
        const x = n * j,
          y = n * k
        const h = (j + k) % 2 === 0
        const col = Math.abs(j * k) % 4 === 1 ? paper : metal
        const l = h ? n * 0.54 : 0,
          r = h ? 0 : n * 0.54
        line(x - l, y - r, x + l, y + r, col, n * 0.36)
        line(x - l + 2, y - r + 2, x + l + 2, y + r + 2, ink, 1)
      }
  } else if (waves) {
    for (let j = -19; j < 19; j++) {
      g.beginPath()
      for (let x = -390; x < 392; x += 2)
        g.lineTo(
          x,
          j * 24 +
            20 * Math.cos(x / (20 + petals) + j / 5) +
            9 * Math.sin(x / 15 - j / 3),
        )
      g.lineWidth = j % 3 === 0 ? 6 : 2
      g.strokeStyle = j % 3 ? metal : paper
      g.stroke()
    }
  } else {
    for (let j = -7; j < 8; j++)
      for (let k = -7; k < 8; k++) {
        g.save()
        g.translate(j * 62, k * 62)
        g.rotate(Math.PI / 4)
        g.strokeStyle = metal
        g.lineWidth = 1.5
        g.strokeRect(-21, -21, 42, 42)
        ring(4, paper, 1, metal)
        g.restore()
      }
  }
  g.restore()
  const radius = [151, 180, 128][mode]
  if (weave || waves || /留白|山水/.test(a.style || '')) {
    g.save()
    ring(radius, metal, 4, ink)
    ring(radius - 8, metal, 1)
    g.clip()
    if (/六角|蜂巢/.test(motif)) {
      for (let k = -6; k < 7; k++)
        for (let j = -7; j < 8; j++) {
          const r = 19 + mode * 3
          g.save()
          g.translate(k * 1.5 * r, (j + 0.5 * (k % 2)) * r * Math.sqrt(3))
          g.beginPath()
          for (let z = 0; z < 7; z++)
            g.lineTo(
              Math.cos((TAU * z) / 6) * (r - 2),
              Math.sin((TAU * z) / 6) * (r - 2),
            )
          g.strokeStyle = (j + k) % 3 ? metal : paper
          g.lineWidth = 2.4
          g.stroke()
          g.restore()
        }
    } else if (/回|方胜|斜席/.test(motif)) {
      g.rotate(Math.PI / 4)
      for (let k = 0; k < 20; k++) {
        const sz = k * 10 + 9
        g.rotate(Math.PI / (30 + mode * 7))
        g.strokeStyle = k % 3 === 0 ? paper : metal
        g.lineWidth = k % 3 === 0 ? 3 : 1.6
        g.strokeRect(-sz, -sz, sz * 2, sz * 2)
      }
    } else {
      g.save()
      g.translate(39, -51)
      ring(29, metal, 2, pop)
      g.restore()
      for (let k = -2; k < 14; k++) {
        g.beginPath()
        for (let x = -200; x <= 200; x += 2)
          g.lineTo(
            x,
            20 +
              11 * k +
              Math.sin(x / (40 + mode * 8) + k / 6) * 20 +
              Math.sin(x / 27) * 12,
          )
        g.strokeStyle = k % 4 ? metal : paper
        g.lineWidth = k % 4 ? 2 : 4
        g.stroke()
      }
    }
    g.restore()
  } else {
    ring(radius, metal, 6, cut ? pop : ink)
    ring(radius - 10, paper, 1.6)
    g.scale(radius / 160, radius / 160)
    for (let k = 0; k < petals; k++) {
      g.rotate(TAU / petals)
      g.save()
      g.translate(0, -89)
      g.beginPath()
      g.moveTo(0, -49)
      g.bezierCurveTo(16 + mode * 7, -17, 40, 3, 0, 60)
      g.bezierCurveTo(-40, 3, -16 - mode * 7, -17, 0, -49)
      g.closePath()
      g.fillStyle = cut ? paper : k % 2 ? middle : metal
      g.fill()
      g.strokeStyle = paper
      g.lineWidth = 2
      g.stroke()
      line(0, -30, 0, 37, ink, 2)
      g.restore()
    }
    ring(37, metal, 4, pop)
    ring(24, paper, 2, ink)
    ring(12, metal, 3, metal)
  }
  const stamp = {
    src: c.toDataURL('image/webp', 0.9),
    id,
    name: motif,
    generated: true,
  }
  if (memo.size >= 42) memo.delete(memo.keys().next().value)
  memo.set(id, stamp)
  return stamp
}
export function tailored(p, rev) {
  const { a, i, motif } = p
  if (!a.personal) return p
  const use = [
    '杯茶 透水',
    '桌屏 影',
    '磁贴 礼',
    '书签 纸',
    '描摹 工艺',
    '拼图 结构 拆换',
    '配色 染色',
    '节奏 音乐',
    '灯 透光',
    '茶 釉',
    '佩戴 饰品',
    '盒 修复 压圈',
    '折扇 折叠',
    '花瓶 器',
    '节拍 时间',
    '包 布',
  ][i]
  const score = (d) =>
    splitList(use).reduce(
      (s, t) => s + (d.title.includes(t) ? 5 : d.text.includes(t) ? 2 : 0),
      0,
    )
  const ref = [...a.docs].sort((x, y) => score(y) - score(x))[0]
  const topic = splitList(ref.motifs)[0] || motif
  const materials = splitList(ref.materials),
    op =
      splitList(ref.steps).find((x) =>
        /挑|编|染|绣|扣|刻|镂|髹|磨|切|针|绘|印/.test(x),
      ) || a.op
  const demo = ref.text.match(
    /(?:工时|手工)(?:约|为|约为)?\s*(\d+)\s*分钟/,
  )?.[1]
  const methods = [
    '把中心图案留给取杯时刻，外圈改成两道防滑环',
    '把背景和主纹分成前后两片，侧光下叠合',
    '将三种密度做成可拼接的城市纪念套组',
    '将主纹沿书脊纵向展开，翻到书页时露出半个图案',
    '跟随手势逐笔揭开纹样',
    '从拆散的原型找回纹样次序',
    '对照工坊色卡完成一轮配色',
    '把工艺动作拆成一组可跟奏的节拍',
    '通过可换的透光层，让疏密变化投到桌面',
    '把留白设在壶嘴与把手之间，倒茶时主纹转向客人',
    '用正反两种密度，翻动吊坠即可换面',
    '开两个起片口，让旧饰芯可以独立更换',
    '沿折线分配纹样，合拢看线，展开看面',
    '让主纹沿瓶肩绕行，在正面留出一段空白',
    '用十二个刻度串起纹样的渐变',
    '把主纹和提带连成一条线，背起来才完整',
  ][i]
  const title = [
    '拾纹杯托',
    '双景桌屏',
    '拼合磁贴',
    '半页书签',
    '一笔成形',
    '拆纹复原',
    '寻色小铺',
    '工坊节拍',
    '四季透影灯',
    '回望茶壶',
    '两面包挂',
    '换芯首饰盒',
    '开合折扇',
    '绕肩花瓶',
    '十二时座钟',
    '行旅布袋',
  ][i]
  const artSource = ref.src ? ref : null
  const picked = p.stamp?.src || p.stamp?.id?.startsWith('ref')
  const name = picked ? motif : topic
  const scoped = splitList(ref.steps)
  const theme = {
    ...a,
    colors: palette(ref.style || '', ref.colors || a.colors),
    steps: scoped.length ? scoped : a.steps,
    hand: scoped.length ? scoped.join(' → ') : a.hand,
    bom: materials.length ? materials.join('、') : a.bom,
    process: scoped.length
      ? '本轮体验参考 ' + scoped.join('、') + '。'
      : a.process,
    spec:
      ref.text
        .match(/\d+(?:\.\d+)?\s*(?:毫米|mm|cm|厘米|股|层|目|针|道|克|g|寸)/gi)
        ?.slice(0, 4) || [],
  }
  const stamp =
    picked && !p.stamp?.generated
      ? p.stamp
      : artSource
        ? { id: 'pic-' + hash(artSource.src), src: artSource.src, name }
        : textile(theme, name, i, rev)
  const base = {
    ...p,
    stamp,
    motif: name,
    a: theme,
    refId: ref.id,
    name: name.slice(0, 7) + ' · ' + title,
    sell: methods + '。',
    link: `提取「${op}」的节奏，以${name}为主纹${p.digital ? '，完成后解锁工艺步骤卡。' : '，先用' + (materials[0] || a.mats[0]) + '做母样，再按实物转译。'}`,
  }
  if (p.digital)
    return {
      ...base,
      sec: p.sec + (/更简单|延长时限/.test(a.memory) ? 20 : 0),
      action: [
        '沿亮起的' + name + '轮廓滑动，依次点按交点完成「' + op + '」',
        '点击转动拼片，对齐' + name + '的轮廓与接缝',
        '把色签拖入' + name + '的空白区域',
        '跟随「' + theme.steps.join('、') + '」的节拍点击',
      ][i - 4],
    }
  const ribCount = 8 + 2 * ((a.seed + rev) % 4),
    curve = 9 + ((a.seed + rev * 13) % 20)
  const lantern = i === 8
  const noGlue = /禁.*胶|不得.*胶|无胶|不用胶|不使用胶/.test(
    a.limits + ' ' + a.memory,
  )
  const extra = (lantern ? ribCount * 2 : 0) + (noGlue ? 4 : 0)
  const labor = Math.ceil(
    (demo
      ? Math.round(p.labor * 0.6 + Math.min(480, Number(demo)) * 1.1)
      : p.labor) * (/减少手工/.test(a.memory) ? 0.82 : 1),
  )
  const mat = p.mat + extra,
    cost = p.cost + extra + labor - p.labor
  const price =
    Math.ceil((cost * (p.cheap ? 1.85 : p.gift ? 2.8 : 2.35)) / 10) * 10 - 1
  const result = {
    ...base,
    mat,
    labor,
    cost,
    price,
    noGlue,
    refMinutes: demo,
    days: p.days + (noGlue ? 2 : 0),
  }
  if (lantern)
    return {
      ...result,
      lantern: { ribCount, curve },
      size: [150, 150, 198],
      g: 520,
      d: 136,
      part: `榉木底座 Ø120 × 20 mm、${ribCount} 根弧肋、可拆式透光罩、独立 5 V 低压灯芯，最宽处 Ø150 mm，端部比中部内收 ${curve} mm`,
    }
  return result
}
