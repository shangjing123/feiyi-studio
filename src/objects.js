import * as T from 'three'
import { canvas } from './material'
import { layersById } from './forms.js'
const PI = Math.PI
const v = (...p) => new T.Vector3(...p)
export const angles = {
  8: [0.12, -0.31, 0.015],
  9: [0.28, -0.21, -0.01],
  10: [-0.09, 0.28, -0.19],
  11: [0.75, -0.27, 0.03],
  12: [-0.09, 0.18, -0.04],
  13: [0.15, -0.17, 0],
  14: [0.15, -0.34, 0],
  15: [0.22, -0.36, 0.02],
}
export const spanOf = {
  8: 214,
  9: 178,
  10: 149,
  11: 158,
  12: 358,
  13: 230,
  14: 176,
  15: 465,
}
export function buildForm(p, kit) {
  const {
    mesh,
    box,
    coin,
    hoop,
    layer,
    coat,
    wood,
    brass,
    bronze,
    edge,
    enamel,
    print,
    face,
  } = kit
  const { i, a } = p
  const clay = coat('#fff2d9', 0.02, 0.22),
    ink = coat('#33261e', 0.16, 0.39),
    deep = coat(a.colors[0], 0.05, 0.65)
  const accent = coat(a.colors[1], 0.08, 0.47),
    silk = coat('#c64532', 0.08, 0.45)
  let index = 0
  function part(...split) {
    return layer(layersById[i][index++], ...split)
  }
  function round(g, r, h, mat, y = 0, x = 0, z = 0, sides = 80) {
    return mesh(g, new T.CylinderGeometry(r, r, h, sides), mat, x, y, z)
  }
  function orb(g, x, y, z, rx, ry, rz, m) {
    const o = mesh(g, new T.SphereGeometry(1, 32, 20), m, x, y, z)
    o.scale.set(rx, ry, rz)
    return o
  }
  function rim(g, rad, wire, y, mat, x = 0, z = 0) {
    const t = hoop(g, rad, wire, z, mat, x, y)
    t.rotation.x = PI / 2
    return t
  }
  function tube(g, arr, r, m) {
    const curve = new T.CatmullRomCurve3(arr.map((row) => v(...row)))
    return mesh(g, new T.TubeGeometry(curve, 36, r, 10, false), m, 0, 0, 0)
  }
  function lathe(g, profile, m, start = 0, arc = 2 * PI) {
    const body = mesh(
      g,
      new T.LatheGeometry(
        profile.map((pt) => new T.Vector2(...pt)),
        96,
        start,
        arc,
      ),
      m,
      0,
      0,
      0,
    )
    m.side = T.DoubleSide
    return body
  }
  function band(g, profile, angle, back = false) {
    const start = -angle / 2 + (back ? PI : 0)
    const outer = profile.map(([x, y]) => [x + 0.36, y])
    lathe(g, outer, print, start, angle)
    for (const theta of [start, start + angle]) {
      tube(
        g,
        outer.map(([r, y]) => [r * Math.sin(theta), y, r * Math.cos(theta)]),
        0.62,
        brass,
      )
    }
  }
  function badge(g, rad, z, y = 0, mat = print) {
    coin(g, rad + 1.5, 1.5, brass, z - 1, 0, y)
    mesh(g, new T.CircleGeometry(rad, 96), mat, 0, y, z)
    hoop(g, rad, 0.62, z + 0.02, brass, 0, y)
  }
  function tassel(g, x, y, z, len, m) {
    const u = len / 51
    orb(g, x, y, z, 4 * u, 5 * u, 4 * u, brass)
    round(g, 4 * u, 6 * u, edge, y - 3 * u, x, z)
    for (let j = 0; j < 22; j++) {
      const s = Math.cos((j * 2 * PI) / 22),
        c = Math.sin((j * 2 * PI) / 22),
        end = y - len + (j % 4) * u
      tube(
        g,
        [
          [x + 2 * s * u, y - 5 * u, z + 2 * c * u],
          [x + 4 * s * u, y - 16 * u, z + 4 * c * u],
          [x + 5 * s * u + u, y - 36 * u, z + 5 * c * u],
          [x + 6 * s * u + 3 * u, end, z + 6 * c * u],
        ],
        0.85 * u,
        j % 7 === 0 ? brass : m,
      )
    }
  }
  if (p.lantern) {
    const { ribCount, curve } = p.lantern
    const stand = layer('榉木底座', 0, -35, 0),
      cage = layer('弧肋与压环', 0, 36, 0),
      light = layer('独立灯芯', 0, 0, -48),
      shade = layer('可拆透光罩', 0, 0, 53)
    round(stand, 60, 20, wood, -89)
    round(stand, 56, 2, brass, -80)
    const radius = (t) => 73 - curve * Math.pow(Math.abs(t * 2 - 1), 1.7)
    const profile = Array.from({ length: 33 }, (_, j) => [
      radius(j / 32) - 2,
      -76 + (172 * j) / 32,
    ])
    for (const y of [-76, 96]) rim(cage, radius(0) - 1, 3, y, brass)
    for (let k = 0; k < ribCount; k++) {
      const theta = (k * PI * 2) / ribCount
      tube(
        cage,
        profile.map(([r, y]) => [
          (r + 2) * Math.cos(theta),
          y,
          (r + 2) * Math.sin(theta),
        ]),
        2,
        k % 2 ? wood : brass,
      )
    }
    const milk = coat('#ffedbf', 0, 0.44)
    milk.emissive.set('#ffc066')
    round(light, 19, 140, milk, -8)
    lathe(shade, profile, print)
    print.emissiveMap = print.map
    print.emissive.set('#fff4db')
    const change = (t) => {
      milk.emissiveIntensity = 0.85 * t
      print.emissiveIntensity = 0.65 * t
    }
    change(1)
    return change
  }
  if (i === 8) {
    const stand = part(0, -32, 0)
    box(stand, 130, 20, 72, 5, wood, -89)
    box(stand, 126, 1.5, 71, 1, brass, -93)
    box(stand, 89, 6, 43, 3, edge, -78)
    coin(stand, 4.8, 2.5, brass, 36, 41, -86)
    const frame = part(0, 0, -39)
    hoop(frame, 87, 3, 0, brass, 0, 9)
    hoop(frame, 81, 1.05, 0, edge, 0, 9)
    for (let j = 0; j < 12; j++) {
      const t = (j * PI) / 6
      orb(
        frame,
        84 * Math.sin(t),
        9 + 84 * Math.cos(t),
        0,
        2,
        3.3,
        2,
        brass,
      ).rotation.z = -t
    }
    for (const s of [-1, 1]) {
      const knob = round(frame, 3, 17, brass, 9, s * 76, 0)
      knob.rotation.z = PI / 2
    }
    const light = part(0, 0, 0)
    const milk = coat('#ffdb97', 0, 0.46)
    milk.emissive.set('#ffbf5f')
    milk.emissiveIntensity = 0.52
    print.emissiveMap = print.map
    print.emissive.set('#fff0cf')
    print.emissiveIntensity = 0.27
    coin(light, 69, 22, milk, 0, 0, 9)
    for (const z of [-11, 11]) {
      hoop(light, 69, 1.2, z, brass, 0, 9)
      hoop(light, 65.5, 0.7, z, brass, 0, 9)
    }
    for (let j = 0; j < 56; j++) {
      const t = (PI * j) / 28
      const b = box(
        light,
        1,
        1.4,
        20,
        0.5,
        brass,
        9 + 69 * Math.cos(t),
        0,
        69 * Math.sin(t),
      )
      b.rotation.z = -t
    }
    const pattern = part(0, 0, 47)
    badge(pattern, 62, 12.3, 9)
    const glow = new T.PointLight(0xffb23b, 12000, 155, 2)
    glow.position.set(0, -56, 23)
    light.add(glow)
    return (t) => {
      milk.emissiveIntensity = 0.52 * t
      print.emissiveIntensity = 0.27 * t
      glow.intensity = 12000 * t
    }
  }
  if (i === 9) {
    const body = part(0, 0, -18)
    const profile = [
      [39, -43],
      [45, -38],
      [50, -31],
      [52.5, -23],
      [53, -15],
      [52, -7],
      [49, 1],
      [44, 9],
      [38, 15],
    ]
    lathe(
      body,
      [
        [0, -60],
        [31, -60],
        [33, -58],
        [33, -53],
        [30, -52],
        [32, -48],
        ...profile,
        [35, 19],
        [35, 23],
        [30, 23],
        [30, 18],
        [42, 2],
        [47, -20],
        [38, -36],
        [26, -43],
        [0, -43],
      ],
      clay,
    )
    for (const [y, r] of [
      [-56, 33],
      [-43, 39],
      [15, 38],
      [22, 35],
    ])
      rim(body, r, 0.84, y, brass)
    tube(
      body,
      [
        [-37, 5, 0],
        [-64, 20, 0],
        [-81, 14, 0],
        [-83, -5, 0],
        [-72, -24, 0],
        [-45, -33, 0],
      ],
      6,
      clay,
    )
    for (const sign of [-1, 1])
      orb(body, -41, sign === -1 ? -32 : 4, 0, 7, 9, 9, brass)
    const path = new T.CatmullRomCurve3(
      [
        [42, -18, 0],
        [61, -9, 0],
        [72, 7, 0],
        [80, 22, 0],
        [87, 26, 0],
      ].map((r) => v(...r)),
    )
    const geo = new T.TubeGeometry(path, 40, 1, 28, false),
      attr = geo.attributes.position
    for (let k = 0; k < attr.count; k++) {
      const t = Math.floor(k / 29) / 40
      const point = path.getPointAt(t)
      const xyz = v()
        .fromBufferAttribute(attr, k)
        .sub(point)
        .multiplyScalar(7 + 11 * (1 - t) ** 3)
        .add(point)
      attr.setXYZ(k, ...xyz.toArray())
    }
    geo.computeVertexNormals()
    mesh(body, geo, clay, 0, 0, 0)
    const end = path.getPoint(1),
      dir = path.getTangent(1)
    const lip = mesh(
      body,
      new T.TorusGeometry(6.25, 1, 10, 48),
      brass,
      ...end.toArray(),
    )
    lip.quaternion.setFromUnitVectors(v(0, 0, 1), dir)
    const hole = mesh(
      body,
      new T.CircleGeometry(5.5, 40),
      ink,
      ...end.toArray(),
    )
    hole.quaternion.copy(lip.quaternion)
    const picture = part(0, 0, 46)
    band(picture, profile, 1.48)
    const lid = part(0, 35, 0)
    lathe(
      lid,
      [
        [0, 18],
        [29, 18],
        [29, 23],
        [37, 23],
        [37, 26],
        [34, 29],
        [30, 32],
        [22, 35],
        [15, 36],
        [0, 38],
      ],
      enamel,
    )
    rim(lid, 37, 1, 25, brass)
    rim(lid, 18, 0.65, 35.6, brass)
    round(lid, 6, 9, brass, 40)
    orb(lid, 0, 50, 0, 11, 10, 11, enamel)
    rim(lid, 10.6, 0.55, 51, brass)
    orb(lid, 21, 35, 4, 1.3, 1.3, 1.3, ink)
  }
  if (i === 10) {
    const clasp = part(0, 18, 0)
    hoop(clasp, 14, 2.35, 0, brass, 0, 56)
    hoop(clasp, 11.8, 0.65, 0, edge, 0, 56)
    hoop(clasp, 5, 1.5, 0.2, brass, 0, 39)
    orb(clasp, 0, 31, 0, 4.2, 5.8, 4.2, enamel)
    const piece = part(0, 0, 13)
    hoop(piece, 19, 1.9, 0, brass, 0, 6)
    coin(piece, 18, 5, edge, 0, 0, 6)
    badge(piece, 17, 3, 6)
    mesh(piece, new T.CircleGeometry(17, 64), print, 0, 6, -2.58).rotation.y =
      PI
    for (let k = 0; k < 22; k++) {
      const t = (k * PI) / 11
      orb(
        piece,
        18.95 * Math.sin(t),
        6 + 18.95 * Math.cos(t),
        1.84,
        0.88,
        0.88,
        0.88,
        clay,
      )
    }
    const threads = part(0, -19, -8)
    hoop(threads, 3.5, 1.3, 0, brass, 0, -15)
    orb(threads, 0, -20, 0, 5.2, 4.1, 5.2, accent)
    tassel(threads, 0, -23, 0, 50, deep)
  }
  if (i === 11) {
    const boxbase = part(0, -33, 0)
    function oct(g, r, t, y, m) {
      const octagon = round(g, r / Math.cos(PI / 8), t, m, y, 0, 0, 8)
      octagon.rotation.y = PI / 8
    }
    oct(boxbase, 54, 5, -30, edge)
    oct(boxbase, 56, 5, -26, wood)
    for (let k = 0; k < 8; k++) {
      const theta = (PI * k) / 4
      const wall = box(
        boxbase,
        46.6,
        36,
        5,
        1,
        wood,
        -6,
        53.5 * Math.cos(theta),
        53.5 * Math.sin(theta),
      )
      wall.rotation.y = theta
    }
    const lining = part(0, -4, 0)
    oct(lining, 50, 5, -19, deep)
    for (let j = -2; j <= 2; j++) box(lining, 69, 8, 13, 4, deep, -15, j * 14)
    const lid = part(0, 29, 0)
    oct(lid, 56, 2, 13, brass)
    oct(lid, 56, 13, 20.5, wood)
    oct(lid, 53, 1.6, 27, brass)
    oct(lid, 51, 1.5, 28, enamel)
    rim(lid, 42, 0.8, 29, brass)
    const top = part(0, 56, 0)
    const emblem = new T.Group()
    top.add(emblem)
    emblem.rotation.x = -PI / 2
    badge(emblem, 38.5, 31)
    return (t) => {
      lid.position.y += t * 43
      top.position.y += t * 43
    }
  }
  if (i === 12) {
    const ribs = part(0, 1, -43)
    const leaf = part(0, 10, 0),
      fittings = part(0, -6, 46)
    const theta = (j) => ((j - 8) * 1.19) / 8
    const pt = (j, r) => [
      r * Math.sin(theta(j)),
      r * Math.cos(theta(j)) - 91,
      (j % 2) * 6,
    ]
    for (let j = 0; j <= 16; j++) {
      const [x, y, z] = pt(j, 95)
      const rib = box(
        ribs,
        j === 0 || j === 16 ? 7.5 : 3,
        189,
        2.5,
        1,
        j === 16 || j === 0 ? ink : wood,
        y,
        z - 3,
        x,
      )
      rib.rotation.z = -theta(j)
      const [a, b, c] = pt(j, 66)
      const pin = box(ribs, 3.3, 6, 2, 0.25, brass, b, c - 2, a)
      pin.rotation.z = -theta(j)
    }
    const positions = [],
      uv = [],
      tri = []
    for (let j = 0; j <= 16; j++) {
      for (const r of [76, 187]) {
        const [x, y, z] = pt(j, r)
        positions.push(x, y, z)
        uv.push(0.5 + x / 360, (y + 67) / 166)
      }
      const k = j * 2
      if (j) tri.push(k - 2, k, k + 1, k - 2, k + 1, k - 1)
    }
    const fold = new T.BufferGeometry()
    fold.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    fold.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    fold.setIndex(tri)
    fold.computeVertexNormals()
    const panorama = canvas(960, 480),
      ctx = panorama.getContext('2d')
    const grad = ctx.createLinearGradient(0, 0, 0, 480)
    grad.addColorStop(0, a.colors[1])
    grad.addColorStop(0.9, a.colors[0])
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 960, 480)
    for (const side of [0, 1]) {
      ctx.save()
      if (side) {
        ctx.translate(960, 0)
        ctx.scale(-1, 1)
      }
      for (let k = 0; k < 6; k++) {
        ctx.strokeStyle = '#fbe3a3'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(0, 210 + k * 15)
        ctx.bezierCurveTo(138, 5 + 14 * k, 166, 346 + 28 * k, 396, 115 + k * 26)
        ctx.stroke()
      }
      for (let j = 0; j < 9; j++) {
        const x = 120 + 108 * (j % 3),
          y = 162 + 51 * Math.floor(j / 3) + 25 * Math.cos((j % 3) * 2)
        if (j === 5 || j === 8) continue
        for (let k = 0; k < 5; k++) {
          ctx.save()
          ctx.translate(x, y)
          ctx.rotate(k * PI * 0.4)
          ctx.fillStyle = j % 2 ? '#fff2c0' : '#e4b763'
          ctx.beginPath()
          ctx.ellipse(0, 9, 4.5, 8, 0, 0, 2 * PI)
          ctx.fill()
          ctx.restore()
        }
      }
      ctx.restore()
    }
    ctx.fillStyle = '#deb672'
    ctx.beginPath()
    ctx.arc(480, 170, 118, 0, PI * 2)
    ctx.fill()
    ctx.save()
    ctx.beginPath()
    ctx.arc(480, 170, 112, 0, PI * 2)
    ctx.clip()
    ctx.drawImage(face, 368, 58, 224, 224)
    ctx.restore()
    const painted = coat('#fff7e8', 0.04, 0.68, panorama)
    painted.side = T.DoubleSide
    mesh(
      leaf,
      fold.toNonIndexed(),
      painted,
      0,
      0,
      0,
    ).geometry.computeVertexNormals()
    for (const r of [76, 81, 180, 186]) {
      for (let j = 0; j < 16; j++)
        tube(leaf, [pt(j, r), pt(j + 1, r)], r === 186 ? 1.65 : 0.78, brass)
    }
    coin(fittings, 7, 13, brass, 0, 0, -91)
    coin(fittings, 4, 1.2, enamel, 7, 0, -91)
    tube(
      fittings,
      [
        [0, -91, 6],
        [10, -104, 7],
        [27, -96, 8],
        [29, -78, 8],
      ],
      2,
      silk,
    )
    orb(fittings, 29, -76, 7, 4, 5, 4, brass)
  }
  if (i === 13) {
    const body = part(0, -8, -20)
    const belly = [
      [38, -77],
      [43, -70],
      [47, -60],
      [49.6, -47],
      [50, -33],
      [49, -20],
      [46, -8],
      [41, 4],
      [35, 13],
      [29, 23],
      [23, 35],
    ]
    lathe(
      body,
      [
        [0, -101],
        [32, -101],
        [32, -95],
        [31, -89],
        [33, -84],
        ...belly,
        [19, 45],
        [17, 58],
        [16, 76],
        [17, 91],
        [20, 103],
        [17, 103],
        [13, 88],
        [12, 63],
        [15, 46],
        [18, 35],
        [28, 12],
        [42, -20],
        [42, -55],
        [27, -88],
        [0, -88],
      ],
      clay,
    )
    const trims = part(0, 26, 0)
    round(trims, 33, 6, enamel, -102)
    rim(trims, 33, 1, -99, brass)
    for (const [r, y] of [
      [20, 103],
      [17, 90],
      [18, 52],
      [19.8, 43],
    ])
      rim(trims, r, 1, y, brass)
    lathe(
      trims,
      [
        [16.45, 71],
        [17.5, 91],
        [20.6, 103],
      ],
      enamel,
    )
    rim(trims, 20, 1.9, 103, brass)
    const wrap = part(0, 0, 47)
    lathe(
      wrap,
      belly.map(([x, y]) => [x + 0.15, y]),
      enamel,
    )
    band(wrap, belly, 2.05)
    for (const [r, y] of [
      [38, -77],
      [23, 35],
    ])
      rim(wrap, r, 1.2, y, brass)
  }
  if (i === 14) {
    const frame = part(0, -8, -23)
    box(frame, 132, 17, 51, 4, wood, -70)
    box(frame, 129, 2, 51, 1, brass, -73)
    box(frame, 125, 82, 37, 3, wood, -24)
    coin(frame, 62.5, 37, wood, 0, 0, 16)
    hoop(frame, 57, 1.5, 19, brass, 0, 16)
    const dial = part(0, 2, 8)
    coin(dial, 55.8, 3, clay, 20, 0, 16)
    badge(dial, 46, 22, 16)
    const pointers = part(0, 4, 39)
    for (let k = 0; k < 60; k++) {
      const t = (k * PI) / 30
      const marker = box(
        pointers,
        k % 5 ? 0.55 : 1.95,
        k % 5 ? 2.8 : 6,
        0.8,
        0.2,
        k % 5 ? edge : ink,
        16 + 51.2 * Math.cos(t),
        22.2,
        51.2 * Math.sin(t),
      )
      marker.rotation.z = -t
    }
    const hands = []
    for (const [length, angle, z] of [
      [29, -PI / 3, 23.6],
      [40, PI / 3, 24.8],
    ]) {
      const hand = new T.Group()
      pointers.add(hand)
      hand.position.set(0, 16, z)
      box(hand, 4, length + 9, 0.85, 0.25, ink, (length - 9) / 2)
      box(hand, 2.5, length + 8, 0.65, 0.28, brass, (length - 9) / 2, 0.57)
      hand.rotation.z = angle
      hands.push(hand)
    }
    coin(pointers, 4, 4, brass, 25, 0, 16)
    return (t) => {
      const now = new Date()
      hands[0].rotation.z =
        (-PI / 3) * (1 - t) -
        (t * PI * ((now.getHours() % 12) + now.getMinutes() / 60)) / 6
      hands[1].rotation.z =
        (PI / 3) * (1 - t) - (t * now.getMinutes() * PI) / 30
    }
  }
  if (i === 15) {
    const base = part(0, -28, -32)
    const cloth = canvas(256),
      ctx = cloth.getContext('2d')
    ctx.fillStyle = '#eddcbd'
    ctx.fillRect(0, 0, 256, 256)
    for (let k = 0; k < 256; k += 3) {
      ctx.fillStyle = '#ad846634'
      ctx.fillRect(k, 0, 1, 256)
      ctx.fillStyle = '#fffaee6b'
      ctx.fillRect(0, k, 256, 1)
    }
    const fabric = coat('#fffaf3', 0, 0.96, cloth)
    fabric.map.wrapS = fabric.map.wrapT = T.RepeatWrapping
    fabric.map.repeat.set(6, 5)
    box(base, 322, 44, 106, 11, deep, -190)
    for (const s of [-1, 1]) {
      box(base, 10, 248, 102, 5, deep, -59, 0, 159 * s)
      box(base, 318, 241, 5, 2, fabric, -56, s * 51)
      box(base, 322, 12, 8, 3, deep, 62, s * 51)
      for (const line of [-168, 54])
        box(base, 308, 1.5, 1, 0.45, edge, line, s * 53.7)
    }
    const handles = part(0, 68, 0)
    for (const s of [-1, 1]) {
      const path = new T.CatmullRomCurve3(
        [
          [-79, 16, 51 * s],
          [-79, 81, 51 * s],
          [-70, 160, 44 * s],
          [-44, 192, 41 * s],
          [0, 202, 40 * s],
          [44, 192, 41 * s],
          [70, 160, 44 * s],
          [79, 81, 51 * s],
          [79, 16, 51 * s],
        ].map((p) => v(...p)),
      )
      const form = new T.TubeGeometry(path, 72, 9, 16, false)
      const positions = form.attributes.position
      for (let k = 0; k < positions.count; k++) {
        const c = path.getPointAt(Math.floor(k / 17) / 72)
        const z = positions.getZ(k)
        positions.setZ(k, c.z + (z - c.z) * 0.29 + 5 * s)
      }
      form.computeVertexNormals()
      mesh(handles, form, deep, 0, 0, 0)
      for (const x of [-79, 79]) {
        box(handles, 20, 44, 6, 3, deep, 36, s * 57, x)
        coin(handles, 3.5, 3, brass, s * 60, x, 31)
      }
    }
    const patch = part(0, 0, 85)
    box(patch, 194, 179, 1, 1, edge, -64, 54.2)
    box(patch, 190, 175, 1, 1, clay, -64, 54.9)
    mesh(patch, new T.PlaneGeometry(184, 169), print, 0, -64, 55.6)
  }
}
