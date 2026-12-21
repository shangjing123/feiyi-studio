import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import fs from 'node:fs'
import { randomFillSync } from 'node:crypto'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const src = fs.readFileSync('miniprogram/pages/studio/index.js', 'utf8')
const wxml = fs.readFileSync('miniprogram/pages/studio/index.wxml', 'utf8')
const act = (dataset = {}, value = '') => ({
  currentTarget: { dataset },
  detail: { value },
})
const db = new Map()
function page(options = {}) {
  let p
  const wx = {
    getStorageSync: (k) => db.get(k) || '',
    setStorageSync: (k, v) => db.set(k, structuredClone(v)),
    removeStorageSync: (k) => db.delete(k),
    pageScrollTo() {},
    showToast({ title }) {
      p.msg = title
    },
    showModal({ success }) {
      success?.({ confirm: true })
    },
    setClipboardData({ data }) {
      p.clip = data
    },
    arrayBufferToBase64: (a) => Buffer.from(a).toString('base64'),
    base64ToArrayBuffer: (t) => new Uint8Array(Buffer.from(t, 'base64')).buffer,
    getUserCryptoManager: () => ({
      getRandomValues: ({ length, success }) =>
        success({
          randomValues: randomFillSync(new Uint8Array(length)).buffer,
        }),
    }),
    ...options,
  }
  const platform = {
    wx,
    Page: (x) => {
      p = x
    },
    clearInterval: () => {},
    setInterval: () => 1,
    TextEncoder: undefined,
    TextDecoder: undefined,
    document: undefined,
    crypto: undefined,
  }
  vm.compileFunction(src, Object.keys(platform), { filename: 'wx.js' })(
    ...Object.values(platform),
  )
  p.setData = function (d) {
    const str = JSON.stringify(d)
    assert.ok(Buffer.byteLength(str) < 1024 * 1024, 'setData limit')
    Object.assign(this.data, JSON.parse(str))
  }
  p.onLoad()
  return p
}
test('本地包、原生模板、所有按钮事件、无远端调用', () => {
  const p = page()
  for (const [, fn] of wxml.matchAll(
    /bind(?:tap|touchstart|change|blur|input)="(\w+)"/g,
  ))
    assert.equal(typeof p[fn], 'function', fn)
  for (const i of p.data.preview)
    assert.ok(fs.existsSync('miniprogram' + i.path))
  assert.equal(p.data.preview.length, 12)
  assert.doesNotMatch(wxml, /<web-view|<ad\s/)
  assert.doesNotMatch(
    src,
    /\bnew Function\(|\beval\(|wx\.(?:request|uploadFile|downloadFile|connectSocket|cloud)\b/,
  )
})
test('三类方向、逐款选定、5 帧、V2 和决策锁', async () => {
  for (const mode of [0, 1, 2]) {
    const p = page()
    p.demo()
    p.mode(act({ i: mode }))
    await p.workspace()
    assert.equal(p.data.phase, 3)
    await p.ask(act({ question: '工艺限制' }))
    assert.match(p.data.chat[0].answer, /禁用明火/)
    p.generate()
    assert.equal(p.data.cards.length, 4)
    assert.equal(
      p.data.cards.filter((x) => x.kind === '数字互动').length,
      mode === 2 ? 4 : mode === 1 ? 0 : 1,
    )
    for (let i = 0; i < 4; i++) {
      await p.select(act({ i }))
      assert.ok(p.data.cost > 0)
      assert.equal(p.data.phase, 5)
      assert.equal(p.data.frames.length, p.current.digital ? 5 : 1)
      assert.ok(p.data.sections.length >= 6)
      assert.equal(p.data.audit.ready, false)
      assert.equal(p.data.info, '')
      await p.issue(act({ i: p.current.digital ? 3 : 0 }))
      assert.ok(p.data.changes.length >= 3)
      assert.match(p.data.audit.version, /V2/)
      p.preview()
      assert.ok(p.data.copyReady, p.msg)
      await p.copy()
      assert.match(p.clip, /仅供评审/)
      p.generate()
    }
    p.again()
    p.desk()
    p.background()
    await p._q
    assert.equal(p.data.phase, 0)
  }
  assert.equal(db.size, 0)
})
test('仅限自有记录，跨项目隔离，未授权无剪贴板，授权后对外需求单独生成', async () => {
  const p = page()
  p.demo()
  const name = '霁蓝纸艺'
  p.chooseName(act({}, name))
  await p.workspace()
  assert.equal(p.data.phase, 2)
  p.setData({
    input: '内部代号内部甲42 box@example.invalid',
    steps: '折叠、镂刻、揭纸',
    materials: '霁蓝纸',
    motifs: '金鱼',
    limits: '不可裁断鱼尾',
    docTitle: '霁蓝纸作实录',
  })
  await p.storeDoc()
  await p.workspace()
  assert.equal(p.data.phase, 3)
  assert.equal(p.data.evidence.length, 1)
  assert.doesNotMatch(p.data.summary, /竹/)
  p.generate()
  await p.select(act({ i: 0 }))
  p.preview()
  await p.copy()
  assert.ok(p.data.info)
  assert.equal(p.clip, undefined)
  p.desk()
  p.setup()
  p.openNote(act({ id: p.data.evidence[0].id }))
  p.grant(act({}, true))
  await p.storeDoc()
  await p.workspace()
  p.generate()
  await p.select(act({ i: 0 }))
  p.preview()
  await p.copy()
  assert.match(p.clip, /霁蓝纸/)
  assert.doesNotMatch(p.clip, /example.invalid|内部甲42|竹篾/)
  p.setField(act({ field: 'publicBrief' }, 'abc@example.invalid'))
  p.preview()
  assert.equal(p.data.copyReady, false)
})
test('密码错误、后台锁定、篡改、加密保存与删除', async () => {
  const p = page(),
    folder = '临时测试空间',
    pass = 'temporary-random-3456'
  const enter = async (auth, key = pass) => {
    p.auth(act({ auth }))
    p.setData({ folder, pass: key, again: key })
    await p.unlock()
  }
  await enter('create')
  assert.equal(p.data.phase, 2, p.data.error)
  p.chooseName(act({}, '记录小样'))
  p.setData({
    materials: '绒布',
    steps: '拉丝、织造',
    motifs: '八宝',
    docTitle: '隐私牌号',
  })
  await p.storeDoc()
  await p.workspace()
  const key = p.id,
    stored = structuredClone(db.get(key))
  assert.doesNotMatch(
    JSON.stringify([...db]),
    /隐私牌号|临时测试|八宝|temporary-random/,
  )
  p.background()
  await p._q
  assert.equal(p.data.phase, 0)
  assert.ok(!p.state && !p._key)
  assert.doesNotMatch(JSON.stringify(p.data), /隐私牌号/)
  await enter('login', 'wrong-password-990')
  assert.equal(p.data.phase, 1)
  db.set(key, {
    ...stored,
    data: (stored.data[0] === 'C' ? 'D' : 'C') + stored.data.slice(1),
  })
  await enter('login')
  assert.equal(p.data.phase, 1)
  db.set(key, stored)
  await enter('login')
  assert.equal(p.data.phase, 2)
  assert.equal(p.data.sourceList[0].title, '隐私牌号')
  await p.erase()
  assert.equal(db.size, 0)
})
test('原生文本导入需要主动选取，照片和授权重置，对话可直接带入数字方向', async () => {
  let reads = 0
  const p = page({
    chooseMessageFile({ success }) {
      success({ tempFiles: [{ name: '试片.md', size: 256, path: 'inMemory' }] })
    },
    getFileSystemManager() {
      return {
        readFile({ success }) {
          reads++
          success({
            data: '试片记录\n材料：宣纸\n工序：折叠、镂刻\n纹样：兰花\n禁忌：保持轮廓',
          })
        },
      }
    },
  })
  p.demo()
  await p.attachText()
  assert.equal(reads, 0)
  p.setData({ guest: false, photo: 'old', rights: true })
  p.chooseName(act({}, '兰花纸艺'))
  await p.attachText()
  assert.equal(reads, 1)
  assert.equal(p.data.rights, false)
  assert.equal(p.data.photo, '')
  assert.equal(p.data.materials, '宣纸')
  await p.storeDoc()
  await p.workspace()
  p.setData({ idea: '只做虚拟游戏' })
  await p.fromPrompt()
  assert.equal(p.data.cards.length, 4)
  assert.ok(p.data.cards.every((x) => x.kind === '数字互动'))
  assert.ok(p.data.cards.every((x) => x.ref === '试片记录'))
  assert.doesNotMatch(JSON.stringify(p.onShareAppMessage()), /兰花|试片/)
  await p.select(act({ i: 0 }))
  p.preview()
  assert.equal(p.data.copyReady, false)
  await p.lock()
})

test('分享使用固定封面，工作室内容和输入不进入卡片', () => {
  const p = page()
  p.demo()
  p.setData({
    project: '内部研究',
    idea: '只限本人阅读',
    photo: 'private-image',
  })
  const card = p.onShareAppMessage()
  assert.deepEqual(JSON.parse(JSON.stringify(card)), {
    title: '非遗造物局 · 手艺人的产品工作台',
    path: '/pages/studio/index',
    imageUrl: '/images/share.png',
  })
  assert.ok(fs.existsSync('miniprogram' + card.imageUrl))
  assert.doesNotMatch(JSON.stringify(card), /内部研究|本人阅读|private-image/)
})
test('平台隐私指引可调用，未开通时展示本机说明，未备案时不展示虚假编号', () => {
  let reads = 0,
    fallback = 0
  const p = page({
    openPrivacyContract({ fail }) {
      reads++
      fail()
    },
    showModal({ content }) {
      assert.match(content, /本机/)
      fallback++
    },
  })
  p.platformPrivacy()
  assert.equal(reads, 1)
  assert.equal(fallback, 1)
  if (!p.data.release.registration) {
    p.copyRegistry()
    assert.equal(p.clip, undefined)
  }
})
test('确认取图和选文件期间如已锁定，不再拉起资料选择器', async () => {
  for (const pick of ['addImage', 'attachText']) {
    let answer,
      calls = 0
    const p = page({
      showModal({ success }) {
        answer = success
      },
      chooseMedia({ fail }) {
        calls++
        fail({})
      },
      chooseMessageFile({ fail }) {
        calls++
        fail({})
      },
    })
    p.demo()
    p.setData({ guest: false })
    const job = p[pick]()
    await p.lock()
    answer({ confirm: true })
    await job
    assert.equal(calls, 0)
    assert.equal(p.data.phase, 0)
  }
})
