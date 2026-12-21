import { buildForm, angles, spanOf } from './objects.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { texture, canvas, png } from './material'

// Geometry is in millimetres. The display is independent of the exported metre scale.
function surface(wood) {
  const c = canvas(512, 512),
    cx = c.getContext('2d'),
    pixels = cx.createImageData(512, 512)
  let seed = 97
  const noise = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const line = Array.from({ length: 1024 }, () => noise())
  for (let y = 0; y < 512; y++)
    for (let x = 0; x < 512; x++) {
      const f =
        Math.sin(x / 61 + y / 56) * 4 +
        Math.sin(x / 101) * 9 +
        Math.sin(y / 12) * 2
      const u = y + f + 100
      const b = wood
        ? 104 +
          Math.sin(u * 0.17) * 9 +
          Math.sin(u * 0.05) * 11 +
          line[Math.floor(u)] * 15 +
          noise() * 14 +
          Math.sin(u * 1.25) * 6
        : 85 +
          30 * noise() +
          70 * line[(Math.floor(y / 3) * 171 + Math.floor(x / 3)) % 1024]
      pixels.data.set(
        [b, b * (wood ? 0.625 : 0.75), b * (wood ? 0.405 : 0.54), 255],
        4 * (x + y * 512),
      )
    }
  cx.putImageData(pixels, 0, 0)
  return c
}
let walnut, cork
export async function model(p) {
  const face = await texture(p)
  const root = new T.Group()
  root.name = p.name
  function tex(c) {
    const t = new T.CanvasTexture(c)
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 4
    return t
  }
  const coat = (color, metalness, roughness, map) =>
    new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      ...(map ? { map: tex(map) } : {}),
    })
  const brass = coat('#edbb65', 0.78, 0.25),
    edge = coat('#b47c39', 0.75, 0.32)
  const wood = coat('#f7ece1', 0.04, 0.48, (walnut ??= surface(true))),
    bronze = coat('#795631', 0.6, 0.5)
  const shadow = coat('#2d2824', 0.12, 0.65),
    enamel = coat(p.a.colors[0], 0.2, 0.31)
  const print = coat('#ffffff', 0.05, p.a.id === 1 ? 0.7 : 0.3, face)
  const { i, d } = p,
    r = d / 2
  const layers = []
  function layer(name, x, y, z) {
    const g = new T.Group()
    g.name = name
    root.add(g)
    layers.push({ g, x, y, z })
    return g
  }
  function mesh(parent, shape, material, x, y, z, flat = false) {
    const m = new T.Mesh(shape, material)
    m.position.set(x, y, z)
    if (flat) m.rotation.x = Math.PI / 2
    parent.add(m)
    return m
  }
  function box(g, w, h, t, rad, mat, y = 0, z = 0, x = 0) {
    return mesh(g, new RoundedBoxGeometry(w, h, t, 3, rad), mat, x, y, z)
  }
  function coin(g, r, t, mat, z = 0, x = 0, y = 0) {
    return mesh(g, new T.CylinderGeometry(r, r, t, 96), mat, x, y, z, true)
  }
  function hoop(g, r, w, z, mat = brass, x = 0, y = 0) {
    return mesh(g, new T.TorusGeometry(r, w, 12, 100), mat, x, y, z)
  }
  function deco(g, x, y, z, t) {
    coin(g, r, t, edge, z - t / 2, x, y)
    mesh(g, new T.CircleGeometry(r - 0.45, 96), print, x, y, z + 0.025)
    hoop(g, r - 0.29, 0.29, z - 0.12, brass, x, y)
  }
  if (i >= 8) {
    const action = buildForm(p, {
      layer,
      mesh,
      coin,
      hoop,
      box,
      coat,
      enamel,
      wood,
      bronze,
      edge,
      brass,
      print,
      face,
    })
    return { root, layers, action }
  }
  if (i === 0) {
    const back = layer('防滑软木', 0, 0, -19)
    coin(
      back,
      43.5,
      1,
      coat('#fff4eb', 0, 0.9, (cork ??= surface(false))),
      -3.5,
    )
    const base = layer('胡桃木托', 0, 0, 0)
    coin(base, 45, 5.9, wood, -0.05)
    const outer = new T.Shape()
    outer.absarc(0, 0, 45, 0, Math.PI * 2, false)
    const hole = new T.Path()
    hole.absarc(0, 0, r + 0.35, 0, Math.PI * 2, true)
    outer.holes.push(hole)
    const wall = mesh(
      base,
      new T.ExtrudeGeometry(outer, {
        depth: 1.1,
        bevelEnabled: false,
        curveSegments: 48,
      }),
      wood,
      0,
      0,
      2.9,
    )
    const uv = wall.geometry.attributes.uv
    for (let j = 0; j < uv.count; j++)
      uv.setXY(j, (uv.getX(j) + 45) / 90, (uv.getY(j) + 45) / 90)
    hoop(base, 43.1, 0.32, 3.77)
    hoop(base, 41.9, 0.13, 3.92)
    hoop(base, r + 1.2, 0.28, 3.74)
    const piece = layer('工艺饰片', 0, 0, 21)
    deco(piece, 0, 0, 3.15, 1.45)
  } else if (i === 1) {
    const base = layer('开槽底座', 0, -31, 0)
    box(base, 125, 15, 52, 2, wood, -62.5)
    box(base, 121, 1.1, 52.2, 0.4, brass, -66)
    const frame = layer('木框与卡槽', 0, 4, -17)
    box(frame, 119, 128, 11, 4, wood, 6)
    box(frame, 94, 56, 2, 1, shadow, 5, -6)
    box(frame, 92, 53, 1.9, 0.8, wood, 3.5, -7.7)
    const board = layer('衬板与压圈', 0, 4, 10)
    box(board, 107, 116, 1, 1, brass, 7, 5.7)
    box(board, 105, 114, 1, 1, enamel, 7, 6.1)
    hoop(board, r + 3, 0.95, 6.9, brass, 0, 7)
    const piece = layer('工艺饰片', 0, 4, 46)
    deco(piece, 0, 7, 8.3, 1.7)
  } else if (i === 2) {
    const back = layer('软磁背片', 0, 0, -13)
    coin(back, 21, 1, shadow, -3)
    const base = layer('阳极铝壳', 0, 0, 0)
    coin(base, 24, 4.7, brass, -0.15)
    coin(base, 23.35, 0.35, enamel, 2.28)
    hoop(base, 23.61, 0.38, 2.24)
    hoop(base, r + 0.8, 0.4, 2.48)
    for (let j = 0; j < 30; j++) {
      const b = (j * Math.PI) / 15
      const pin = box(
        base,
        2.1,
        2.1,
        0.36,
        0.15,
        brass,
        20.6 * Math.cos(b),
        2.56,
        20.6 * Math.sin(b),
      )
      pin.rotation.z = Math.PI / 4 - b
    }
    const piece = layer('工艺饰片', 0, 0, 13)
    deco(piece, 0, 0, 3.32, 1)
  } else {
    const base = layer('书页定位薄片', 0, 0, -12)
    box(base, 106, 26, 0.5, 0.24, brass, 0, 0, -12)
    box(base, 98, 21, 0.1, 0.05, enamel, 0, 0.28, -12)
    for (let j = 0; j < 4; j++)
      hoop(base, 3 + j * 1.7, 0.17, 0.35, brass, -46, 0)
    for (let j = 0; j < 3; j++)
      box(base, 52, 0.4, 0.13, 0.04, brass, (j - 1) * 3, 0.37, -7)
    const thread = layer('流苏连接绳', 0, 0, 6)
    hoop(thread, 3.6, 0.85, 0.25, bronze, 41)
    const piece = layer('圆形挂坠', 0, 0, 24)
    coin(piece, 11, 4.8, brass, -0.6, 54)
    deco(piece, 54, 0, 2.81, 1.1)
  }
  return { root, layers }
}
function dispose(root) {
  const things = new Set()
  root.traverse((m) => {
    if (m.geometry) things.add(m.geometry)
    if (m.material) {
      things.add(m.material)
      if (m.material.map) things.add(m.material.map)
    }
  })
  things.forEach((obj) => obj.dispose())
}
export async function glb(p) {
  const { root } = await model(p)
  root.scale.setScalar(0.001)
  try {
    return await new GLTFExporter().parseAsync(root, {
      binary: true,
      maxTextureSize: 512,
    })
  } finally {
    dispose(root)
  }
}

export async function renderProduct(node, p) {
  const ctx = node.getContext('webgl2', {
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  })
  if (!ctx) throw Error('no WebGL2')
  const renderer = new T.WebGLRenderer({
    canvas: node,
    context: ctx,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  })
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-100, 100, 100, -100, 1, 1200)
  const env = new RoomEnvironment()
  const pmrem = new T.PMREMGenerator(renderer),
    target = pmrem.fromScene(env, 0.04)
  scene.environment = target.texture
  scene.environmentIntensity = 0.72
  pmrem.dispose()
  env.dispose()
  scene.add(new T.HemisphereLight(0xfff4de, 0x9d8773, 0.85))
  const light = new T.DirectionalLight(0xfff3df, 1.24)
  light.position.set(-130, 175, 190)
  scene.add(light)
  const rim = new T.DirectionalLight(0xffecd3, 1.27)
  rim.position.set(140, 40, -140)
  scene.add(rim)
  const { root, layers, action } = await model(p)
  scene.add(root)
  camera.position.z = 550
  let width = 0,
    height = 0
  const pose =
    angles[p.i] ||
    [
      [-0.65, -0.2, -0.14],
      [-0.18, -0.41, 0.005],
      [-0.31, -0.42, -0.16],
      [-0.31, -0.12, 0.56],
    ][p.i]
  function draw({
    x = pose[0],
    y = pose[1],
    z = pose[2],
    split = 0,
    zoom = 1,
    toggle = 0,
  } = {}) {
    const w = node.clientWidth,
      h = node.clientHeight
    if (!w || !h) return
    if (width !== w || height !== h) {
      width = w
      height = h
      renderer.setPixelRatio(
        Math.max(1.5, Math.min(window.devicePixelRatio || 1, 2)),
      )
      renderer.setSize(w, h, false)
    }
    const extent = spanOf[p.i] || [90, 155, 48, 130][p.i]
    const span =
      (extent *
        (p.i >= 8
          ? 1.08 + 0.28 * split + (p.i === 11 ? 0.15 * toggle : 0)
          : 1.24 + 0.2 * split)) /
      zoom
    const hh = Math.max(
      span / (w / h),
      p.i === 3 || p.i === 12 ? span * 0.72 : p.i === 9 ? span * 0.84 : span,
    )
    camera.left = ((-hh / 2) * w) / h
    camera.right = -camera.left
    camera.top = hh / 2
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    root.rotation.set(x, y, z, 'YXZ')
    for (const { g, x, y, z } of layers)
      g.position.set(x * split, y * split, z * split)
    action?.(p.i === 8 ? 1 - toggle : toggle * (1 - split))
    renderer.render(scene, camera)
  }
  async function snapshot() {
    const c = canvas(node.width, node.height),
      g = c.getContext('2d')
    g.fillStyle = '#f4f0e8'
    g.fillRect(0, 0, c.width, c.height)
    g.shadowBlur = 28
    g.shadowColor = '#33190032'
    g.shadowOffsetY = 24
    g.drawImage(node, 0, 0)
    return png(c)
  }
  draw()
  return {
    draw,
    pose,
    snapshot,
    names: layers.map((l) => l.g.name),
    close: () => {
      target.dispose()
      dispose(root)
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
