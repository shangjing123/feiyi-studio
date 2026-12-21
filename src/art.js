const esc = (t) =>
  String(t)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
const repeat = (length, draw) =>
  Array.from({ length }, (_, i) => draw(i)).join('')
const radial = (n, fn) =>
  repeat(n, (j) => `<g transform="rotate(${(360 * j) / n})">${fn(j)}</g>`)
const txt = (x, y, t, s = 13, c = '#374151') =>
  `<text x="${x}" y="${y}" font-size="${s}" fill="${c}" text-anchor="middle">${esc(t)}</text>`
const rect = (x, y, w, h, r, fill, stroke = 'none') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`
const group = (x, y, t) => `<g transform="translate(${x} ${y})">${t}</g>`
const start = (w, h) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="PingFang SC, Microsoft YaHei, sans-serif">`
export function art(p, frame = 0, mini = false) {
  const { a, digital: v, i, size, d } = p,
    [bg, mid, gold, light, pop] = a.colors
  const variant = a.motifs.indexOf(p.motif)
  const ring = (x, y, r, c, s = gold, sw = 1) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${s}" stroke-width="${sw}"/>`
  const path = (dt, fill = 'none', stroke = gold, sw = 0.7) =>
    `<path d="${dt}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round"/>`
  const defs = `<defs><linearGradient id="metal" x2=".75" y2="1"><stop stop-color="#af762e"/><stop offset=".25" stop-color="#ffe0a0"/><stop offset=".6" stop-color="#ac7130"/><stop offset=".83" stop-color="#ffdd88"/><stop offset="1" stop-color="#b77934"/></linearGradient><linearGradient id="wood" x2="1" y2=".6"><stop stop-color="#4f2617"/><stop offset=".55" stop-color="#97603e"/><stop offset="1" stop-color="#4c2719"/></linearGradient><linearGradient id="fade" x2=".3" y2="1"><stop stop-color="${mid}"/><stop offset="1" stop-color="${bg}"/></linearGradient><pattern id="grain" width="61" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(-22)">${repeat(6, (j) => path(`M0 ${j * 3}q17 -3 30 0t31 0`, 'none', '#f9ca882d', 0.65))}</pattern></defs>`
  const petal = (count, len, width, color) =>
    radial(
      count,
      (k) =>
        `<g transform="scale(${width} ${len})">` +
        path(
          'M0 0 C-5 -10 -16 -21 -9 -31 Q-6 -36 0 -42 Q6 -36 9 -31 C16 -21 5 -10 0 0',
          v && frame === 1 ? 'none' : color,
          '#F1C77D',
          1.25,
        ) +
        path(
          'M0 -7 Q-6 -18 -4 -29 M0 -9 Q6 -20 4 -30 M0 -15 V-37',
          'none',
          gold,
          0.9,
        ) +
        '</g>',
    )
  const lotus =
    petal(8, 0.97, 0.9, mid) +
    '<g transform="rotate(22.5)">' +
    petal(8, 0.74, 0.69, variant === 1 ? pop : light) +
    '</g>' +
    petal(8, 0.5, 0.46, variant === 1 ? light : mid) +
    ring(0, 0, 10, pop) +
    radial(8, () => ring(0, -6, 1.5, light, gold, 0.3)) +
    ring(0, 0, 3, gold)
  const cloud =
    radial(3, () =>
      path(
        'M-18 -28C-39 -19 -28 -3 -16 -8C-10 -13 -20 -20 -22 -13C-35 -29 -7 -43 -5 -19Q-3 -8 10 -12C36 -17 16 -41 9 -31C6 -24 12 -23 14 -27C22 -16 1 -13 1 -27C1 -47 -28 -44 -32 -19',
        mid,
        gold,
        1.4,
      ),
    ) + ring(0, 0, 6, pop)
  const landscape =
    path('M-41 5l14 -18 10 7 12 -20 18 24 13 -12 15 17Q4 27 -41 5', mid) +
    path('M-39 17 Q-21 23 -5 4T40 13 Q3 61 -39 17', bg) +
    path(
      'M-14 10V-5H11V7M-18 -5Q-7 -6 -2 -13Q4 -6 17 -5M-10 -6V-16H6V-6M-14 -16Q-4 -20 -2 -26Q3 -16 12 -16',
      gold,
    ) +
    path('M-23 23h35m-24 5h34m-24 6h12')
  const dots = repeat(98, (j) => {
    const t = j * 2.4,
      r = 4 + Math.sqrt(j) * 4
    return ring(
      Math.sin(t) * r,
      Math.cos(t) * r,
      1.1 + (j % 4) * 0.38,
      mid,
      light,
      0.45,
    )
  })
  const opera =
    path(
      'M-6 -34l8 6 12 -6 -1 10 12 -4 -10 14 -4 1 -3 10 7 5 -8 3 -3 8 -8 -2 -4 6 26 7 -4 9 -25 -6 -12 6 -7 -10 14 -14 7 -15 -11 -4 -6 -18 14 6Z',
      pop,
    ) +
    path(
      'M-12 -12 Q-16 -29 -4 -20T14 -22 M-3 -1l7 -1 -5 3M-3 8l5 -1M-14 14l15 9',
      light,
    ) +
    ring(-8, -15, 4, gold)
  const mark =
    a.id === 3
      ? variant === 0
        ? petal(24, 1, 0.16, mid)
        : dots
      : a.id === 2
        ? opera
        : a.id === 4
          ? landscape
          : variant === 2
            ? cloud
            : lotus
  const motif = (x, y, r) =>
    `<g transform="translate(${x} ${y}) scale(${r / 50})">${ring(0, 0, 50, bg, 'url(#metal)', 2)}${ring(0, 0, 45, 'none', gold, 0.6)}${radial(40, () => ring(0, -47, 1, gold, 'none'))}${p.stamp?.src ? `<svg x="-45" y="-45" width="90" height="90" viewBox="0 0 90 90"><clipPath id="stampclip${x}"><circle cx="45" cy="45" r="45"/></clipPath><image clip-path="url(#stampclip${x})" href="${esc(p.stamp.src)}" width="90" height="90"/></svg>` : mark}</g>`
  if (v) {
    const n = mini ? 0 : frame
    const title = [p.name, '跟随手势', p.kind, p.motif, '我的作品签'][n]
    const step = [
      a.name,
      p.action.split('，')[0],
      p.action.split('，').pop(),
      '点亮一件非遗作品',
      a.name,
    ][n]
    const top =
      txt(
        105,
        38,
        ['序　章', '01 / 示范', '02 / ' + p.sec + ' s', '创作完成', '作品结算'][
          n
        ],
        11,
        gold,
      ) + txt(105, 72, title, Math.min(19, 166 / title.length), light)
    const accent = group(
      105,
      173,
      radial(32, (k) =>
        path('M0 -70V-' + (k % 2 ? 76 : 83), 'none', gold, 0.7),
      ),
    )
    const hints =
      ring(131, 185, 13, '#ffffff33', light) +
      ring(131, 185, 5, light) +
      path('M131 185Q159 154 126 131l8 1m-8 -1 1 7', 'none', light, 1.8)
    const play =
      i === 5
        ? path('M43 168H167M105 104V230', 'none', light, 3)
        : i === 7
          ? radial(4, () => ring(0, -58, 9, pop, light))
          : hints
    const content = [
      motif(105, 159, 57) +
        rect(42, 231, 126, 3, 1, mid) +
        rect(42, 231, 108, 3, 1, gold),
      motif(105, 164, 62) + hints + txt(175, 35, '跳过', 9, light),
      motif(105, 160, 62) +
        (i === 7 ? group(105, 160, play) : play) +
        repeat(5, (j) => ring(65 + 20 * j, 237, 6, a.colors[j], light, 0.6)),
      accent + motif(105, 173, 63) + txt(179, 36, '静音', 9, light),
      rect(44, 86, 122, 162, 3, light, gold) +
        motif(105, 149, 48) +
        txt(105, 216, p.motif, 14, bg) +
        txt(105, 235, a.steps.slice(0, 3).join(' · '), 9, bg),
    ][n]
    const cta = (x, w, l) =>
      rect(x, 290, w, 37, 18, light) + txt(x + w / 2, 314, l, 13, bg)
    const button =
      n === 2
        ? cta(22, 74, '撤销') + cta(114, 74, '提示')
        : cta(31, 148, ['开始体验', '试一试', '', '查看作品', '保存海报'][n])
    return (
      start(210, 366) +
      defs +
      rect(0, 0, 210, 366, 14, 'url(#fade)') +
      rect(8, 8, 194, 350, 9, 'none', gold) +
      top +
      content +
      txt(105, 269, step, Math.min(12, 174 / step.length), light) +
      button +
      (n === 4 ? txt(105, 346, '再玩一次', 10, light) : '') +
      '</svg>'
    )
  }
  if (i >= 8) {
    const [view, profile] = elevation(p, {
      path,
      rect,
      ring,
      brass: 'url(#metal)',
      wood: 'url(#wood)',
      motif,
      mid,
      bg,
      gold,
      repeat,
      radial,
    })
    const top = i === 11
    const [L, W, H] = size,
      face = top ? W : H
    const scale = Math.min(154 / L, 153 / face)
    const align = (x, drawing) =>
      group(x, 107, '<g transform="scale(' + scale + ')">' + drawing + '</g>')
    const w = L * scale,
      h = face * scale
    return (
      start(mini ? 230 : 610, 230) +
      defs +
      align(115, view) +
      (mini
        ? ''
        : path(
            `M${115 - w / 2} 190v10m0 -5h${w}m0 -5v10 M22 ${107 - h / 2}h10m-5 0v${h}m-5 0h10`,
            'none',
            '#64748b',
            1,
          ) +
          txt(115, 217, (top ? '俯视' : '正视') + ' · ' + L + ' mm') +
          txt(13, 110, face, 10) +
          align(300, profile) +
          txt(300, 217, '侧视 · ' + (top ? '高 ' + H : '深 ' + W) + ' mm') +
          motif(493, 106, 72) +
          txt(
            493,
            217,
            p.motif + ' · 主纹宽 ' + d + ' mm',
            Math.min(13, 190 / (p.motif.length + 14)),
          )) +
      '</svg>'
    )
  }
  const face = i === 1 ? size[2] : size[1],
    scale = 150 / Math.max(size[0], face),
    w = size[0] * scale,
    h = face * scale,
    r = d * scale * 0.5
  const wood = 'url(#wood)',
    grain = 'url(#grain)',
    brass = 'url(#metal)'
  const body = [
    ring(0, 4, 75, '#422519', '#492610') +
      ring(0, 0, 75, wood, brass, 2) +
      ring(0, 0, 74, grain) +
      ring(0, 0, 70, 'none') +
      ring(0, 0, 66, 'none', gold, 0.45) +
      ring(0, 0, r + 4, 'none'),
    rect(-w / 2, -75, w, 144, 7, wood) +
      rect(-w / 2, -75, w, 144, 7, grain) +
      rect(-w / 2 + 7, -68, w - 14, 127, 3, bg, gold) +
      rect(-w / 2 + 10, -65, w - 20, 121, 3, 'none', gold) +
      rect(-w / 2, 60, w, 15, 2, wood) +
      rect(-w / 2, 62, w, 2, 0, brass),
    ring(0, 5, 75, '#795535') +
      ring(0, 0, 75, brass) +
      ring(0, 0, 70, bg) +
      radial(30, () => path('M-5 -61L0 -68L5 -61L0 -56Z', mid)),
    rect(-75, -h / 2, 150, h, 5, brass) +
      rect(-71, -h / 2 + 4, 141, h - 8, 3, bg, gold) +
      path('M-69 5 Q-52 5 -41 -5T-10 0T28 -4'),
  ][i]
  const front = group(
    115,
    110,
    body + motif(i === 3 ? 57 : 0, i === 1 ? -4 : 0, r),
  )
  const lines = path(
    `M${115 - w / 2} 193v10m0 -5h${w}m0 -5v10 M22 ${110 - h / 2}h10m-5 0v${h}m-5 0h10`,
    'none',
    '#64748b',
    1,
  )
  const side =
    i === 1
      ? rect(296, 35, 10, 138, 1, wood) + rect(270, 172, 62, 13, 1, wood)
      : rect(235, 110 - size[2], 130, 2 * size[2], 3, wood) +
        rect(260, 110 - size[2], 80, 3, 1, brass)
  return (
    start(mini ? 230 : 610, 230) +
    defs +
    front +
    (mini
      ? ''
      : lines +
        txt(115, 217, size[0] + ' mm') +
        txt(14, 111, face, 10) +
        side +
        txt(300, 215, i === 1 ? '底座深 52 mm' : '厚度 ' + size[2] + ' mm') +
        motif(493, 110, 74) +
        txt(493, 215, p.motif + ' · 饰片 Ø' + d + ' mm')) +
    '</svg>'
  )
}
export function img(svg) {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}
// Front elevation and simplified side profile share the same mm scale.
function elevation(
  p,
  { path, rect, ring, brass, wood, motif, mid, bg, gold, repeat, radial },
) {
  const porcelain = '#fff6dc',
    dark = '#433328'
  const stem = (s, c = gold, w = 2) => path(s, 'none', c, w)
  const decal = (x, y, w, h) =>
    p.stamp?.src
      ? `<image x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" href="${esc(p.stamp.src)}" preserveAspectRatio="xMidYMid slice"/>`
      : motif(x, y, Math.min(w, h) / 2)
  switch (p.i) {
    case 8:
      if (p.lantern) {
        const { ribCount, curve } = p.lantern,
          r = 73 - curve
        const view = (k) => {
          const outline =
            'M-' +
            r +
            ' -96 Q-' +
            (73 + curve) +
            ' -10 -' +
            r +
            ' 76 H' +
            r +
            ' Q' +
            (73 + curve) +
            ' -10 ' +
            r +
            ' -96 Z'
          return (
            rect(-60, 79, 120, 20, 4, wood) +
            '<clipPath id="shade' +
            k +
            '"><path d="' +
            outline +
            '"/></clipPath>' +
            path(outline, porcelain, gold, 2) +
            '<g clip-path="url(#shade' +
            k +
            ')">' +
            decal(0, -10, 150, 172) +
            repeat(ribCount / 2 + 1, (j) => {
              const f = Math.cos((j * 2 * Math.PI) / ribCount)
              return stem(
                'M' +
                  r * f +
                  ' -96 Q' +
                  (73 + curve) * f +
                  ' -10 ' +
                  r * f +
                  ' 76',
                gold,
                2.5,
              )
            }) +
            '</g>' +
            rect(-r - 2, -99, 2 * r + 4, 6, 2, brass) +
            rect(-r - 2, 73, 2 * r + 4, 6, 2, brass)
          )
        }
        return [view(0), view(1)]
      }
      return [
        rect(-65, 79, 130, 20, 4, wood) +
          rect(-50, 73, 100, 7, 2, brass) +
          ring(0, -9, 87, 'none', brass, 6) +
          ring(0, -9, 81, 'none', gold, 2) +
          ring(0, -9, 70, porcelain, brass, 2) +
          motif(0, -9, 62),
        rect(-36, 79, 72, 20, 4, wood) +
          rect(-3, -99, 6, 178, 2, brass) +
          rect(-12, -79, 24, 140, 3, porcelain, brass),
      ]
    case 9: {
      const center =
        path(
          'M-33 58Q-30 48-39 43C-64 22-51-6-35-22H35C51-6 64 22 39 43Q30 48 33 58Z',
          porcelain,
          '#b38744',
          1,
        ) +
        rect(-32, 55, 64, 5, 2, brass) +
        path('M-37-24Q-32-34 0-39Q32-34 37-24Z', bg, gold, 2) +
        ring(0, -49, 10, bg, brass, 2)
      return [
        stem('M-36-5C-99-50-101 38-39 34', gold, 14) +
          stem('M-36-5C-99-50-101 38-39 34', porcelain, 12) +
          path('M39-2Q59 2 83-34L90-23Q68 19 40 27Z', porcelain, brass, 1) +
          center +
          decal(0, 14, 58, 58),
        center + ring(0, 14, 13, porcelain, brass, 1) + ring(0, 14, 8, dark),
      ]
    }
    case 10: {
      const charm =
        ring(0, -56, 14, 'none', brass, 5) +
        ring(0, -38, 5, 'none', gold, 3) +
        ring(0, -31, 4.2, bg) +
        ring(0, -6, 21, brass) +
        ring(0, 18, 5, mid) +
        repeat(15, (j) => stem(`M0 20 L${j - 7} 72`, j % 3 ? bg : gold, 1.25))
      return [
        charm + motif(0, -6, 17),
        rect(-2, -72, 4, 95, 2, brass) +
          rect(-4, -26, 8, 40, 2, bg) +
          path('M-3 19L-6 72H6L3 19Z', mid),
      ]
    }
    case 11: {
      const shape =
        rect(-56, -32, 112, 64, 3, wood) +
        rect(-56, -16, 112, 3, 1, brass) +
        rect(-50, -33, 100, 5, 1, bg) +
        rect(-55, 28, 110, 4, 1, brass)
      return [
        path('M-24-56H24L56-24V24L24 56H-24L-56 24V-24Z', wood, brass, 2) +
          ring(0, 0, 46, bg, brass, 2) +
          motif(0, 0, 38.5),
        shape,
      ]
    }
    case 12:
      return [
        repeat(
          17,
          (j) =>
            `<g transform="rotate(${j * 8.5 - 68} 0 86)">${rect(-1.6, -102, 3.2, 188, 1, wood)}</g>`,
        ) +
          path(
            'M-174 15A188 188 0 0 1 174 15L71 58A76 76 0 0 0-71 58Z',
            bg,
            gold,
            3,
          ) +
          repeat(
            13,
            (j) =>
              `<g transform="rotate(${j * 8.5 - 51} 0 86)">${rect(-1, -101, 2, 110, 1, mid)}</g>`,
          ) +
          motif(0, -45, 39) +
          ring(0, 86, 7, brass) +
          stem('M0 86Q18 119 31 87', gold, 3),
        rect(-7, -102, 14, 195, 4, wood) +
          rect(-9, -102, 18, 106, 2, bg) +
          ring(0, 86, 6, brass),
      ]
    case 13: {
      const bottle =
        path(
          'M-20-104C-12-65-17-40-38-13Q-62 25-33 85V104H33V85Q62 25 38-13C17-40 12-65 20-104Z',
          porcelain,
          brass,
          2,
        ) +
        rect(-33, 96, 66, 8, 2, bg) +
        rect(-19, -105, 38, 9, 2, bg) +
        path('M-23-35H23Q64 16 38 77H-38Q-64 16-23-35Z', bg, gold, 1)
      return [bottle + decal(0, 22, 76, 94), bottle]
    }
    case 14:
      return [
        path('M-62 62V-16A62 62 0 0 1 62-16V62Z', wood, brass, 2) +
          rect(-66, 62, 132, 17, 3, wood) +
          ring(0, -16, 56, porcelain, brass, 2) +
          motif(0, -16, 46) +
          group(
            0,
            -16,
            radial(12, () => rect(-1, -54, 2, 6, 0.4, dark)),
          ) +
          stem('M-27-31L0-16L35-36', dark, 4) +
          ring(0, -16, 4, brass),
        rect(-19, -79, 38, 141, 2, wood) +
          rect(19, -72, 6, 112, 2, brass) +
          rect(-25.5, 62, 51, 17, 4, wood),
      ]
    case 15:
      return [
        rect(-165, -67, 330, 279, 10, bg) +
          rect(-153, -55, 306, 222, 3, '#e5ceb0') +
          stem('M-80-17V-110C-80-236 80-236 80-110V-17', bg, 20) +
          decal(0, 64, 184, 169) +
          rect(-93, -22, 186, 172, 3, 'none', gold),
        rect(-55, -67, 110, 279, 10, bg) +
          stem('M-46-66Q-40-210-34-205M46-66Q40-210 34-205', bg, 12),
      ]
  }
}
