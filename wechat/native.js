import { plans, documentData, issues, change } from '../src/engine.js'
import { db } from '../src/archive.js'
import { art } from '../src/art.js'
import { demoData, extract } from '../src/knowledge.js'
import { emptyStudio } from '../src/vault.js'
import { basis, responseFor } from '../src/ground.js'
import { outbound, flags, publicSections } from '../src/protect.js'
import { adjust, metrics, measure, attachReview } from '../src/measure.js'
import {
  inspect,
  decisionPatch,
  revise,
  evidenceLabel,
  auditTables,
} from '../src/gates.js'
import { showroom, shortNames } from '../src/forms.js'
import { strToU8 } from 'fflate'
import {
  idFor,
  uid,
  keyFor,
  read,
  seal,
  pack,
  unpack,
  randomness,
} from './secure.js'
const release = { provider: '', contact: '', registration: '' }
const clean = {
  release,
  phase: 0,
  counts: [],
  cost: 0,
  days: 0,
  heading: '',
  tipText: '',
  identity: '',
  titles: db.map((a) => a.name),
  preview: showroom.map((i) => ({
    name: shortNames[i],
    path: '/images/sample00' + i + '.webp',
  })),
  guest: false,
  auth: '',
  error: '',
  busy: false,
  folder: '',
  pass: '',
  again: '',
  project: '',
  input: '',
  dir: 0,
  materials: '',
  steps: '',
  motifs: '',
  limits: '',
  docText: '',
  pref: '',
  docTitle: '',
  photo: '',
  sourceList: [],
  missing: '',
  summary: '',
  info: '',
  chat: [],
  cards: [],
  selected: -1,
  audit: null,
  version: '',
  items: [],
  frames: [],
  sections: [],
  idea: '',
  deciding: '',
  contact: '',
  basis: '',
  comment: '',
  feedback: [],
  issues: [],
  changes: [],
  shareText: '',
  ok: false,
  allowed: false,
  tip: '',
  quote: '',
  rights: false,
  newDoc: true,
  editor: false,
  body: '',
  evidence: [],
  history: [],
  decisions: [],
  privacy: false,
  metrics: [],
  which: -1,
  modeNames: ['实体与数字', '实体周边', '虚拟游戏'],
  publicBrief: '',
  copyReady: false,
  code: 0,
}
const now = () => new Date(Date.now() + 28800000).toISOString().slice(0, 10)
const ask = (title, content) =>
  new Promise((resolve) =>
    wx.showModal({
      title,
      content,
      success: (r) => resolve(r.confirm),
      fail: () => resolve(false),
    }),
  )
const by = (e) => e.currentTarget.dataset
const svg = (p, i = 0) =>
  'data:image/svg+xml;base64,' + pack(strToU8(art(p, i)))
const buttonInfo = (title) =>
  wx.showToast({ title, icon: 'none', duration: 2400 })
const editable = new Set(
  'folder pass again project input materials steps motifs limits docText pref docTitle idea contact basis comment publicBrief'.split(
    ' ',
  ),
)
const combined = (sections) =>
  sections.map(([name, rows], i) => ({
    name: i + 1 + '　' + name,
    rows: rows.map((r) => r.join('　·　')),
  }))
const start = () => ({
  lib: emptyStudio(),
  form: { name: '', q: '', mode: 0, sourceIds: [], memory: '', rev: 0 },
  books: {},
  chats: [],
})
const imageData = async (p) =>
  new Promise((resolve, reject) => {
    wx.getImageInfo({
      src: p,
      success: ({ width, height, path }) => {
        const side = Math.min(width, height)
        const canvas = wx.createOffscreenCanvas({
            type: '2d',
            width: 360,
            height: 360,
          }),
          ctx = canvas.getContext('2d'),
          im = canvas.createImage()
        im.onload = () => {
          try {
            ctx.fillStyle = '#fff'
            ctx.fillRect(0, 0, 360, 360)
            ctx.drawImage(
              im,
              (width - side) / 2,
              (height - side) / 2,
              side,
              side,
              0,
              0,
              360,
              360,
            )
            const src = canvas.toDataURL('image/jpeg', 0.72)
            if (!src.startsWith('data:image/') || src.length > 92000)
              throw Error()
            resolve(src)
          } catch {
            reject(Error('请换用较小的实物图片。'))
          }
        }
        im.onerror = () => reject(Error('无法读取这张照片。'))
        im.src = path
      },
      fail: () => reject(Error('无法导入该照片。')),
    })
  })
const screen = {
  data: { ...clean },
  onLoad() {
    this._serial = 0
    this._q = Promise.resolve()
    this.touch()
    this._timer = setInterval(() => {
      if (this.state && !this.data.guest && Date.now() - this._last >= 900000)
        this.lock()
    }, 15000)
  },
  onUnload() {
    clearInterval(this._timer)
    this.closeKeys()
  },
  onShareAppMessage() {
    return {
      title: '非遗造物局 · 手艺人的产品工作台',
      path: '/pages/studio/index',
      imageUrl: '/images/share.png',
    }
  },
  touch() {
    this._last = Date.now()
  },
  go(phase) {
    this.touch()
    this.setData({
      phase,
      error: '',
      tip: '',
      shareText: '',
      publicBrief: '',
      copyReady: false,
      deciding: '',
      ok: false,
    })
    wx.pageScrollTo({ scrollTop: 0, duration: 0 })
  },
  closeKeys() {
    this._serial++
    this._key?.fill(0)
    this._key = null
    this.state = null
    this.products = []
    this.current = null
    this.book = null
    this.rev = null
    this._basis = null
    this._code = null
    this.id = null
    this.salt = null
    this.check = null
    this._editId = null
    this._session = null
  },
  async lock() {
    if (this._lock) return
    this._lock = true
    this.picking = false
    this._serial++
    this.setData({ ...clean, busy: true })
    await this._q
    this.closeKeys()
    this.setData({ ...clean })
    this._lock = false
  },
  background() {
    if (this.picking) {
      this._away = Date.now()
      return
    }
    if (this.state || this.data.phase === 1) this.lock()
  },
  onShow() {
    if (this._away && Date.now() - this._away >= 900000) this.lock()
    this._away = 0
  },
  setField(e) {
    this.touch()
    const k = by(e).field
    if (!editable.has(k)) return
    this.setData({
      [k]: e.detail.value,
      ...([
        'docTitle',
        'docText',
        'steps',
        'limits',
        'materials',
        'motifs',
        'project',
      ].includes(k)
        ? { rights: false }
        : {}),
      ...(k === 'publicBrief' ? { copyReady: false, shareText: '' } : {}),
    })
  },
  async save() {
    if (this.data.guest || !this._key || !this.state) return true
    const key = this._key,
      id = this.id,
      salt = this.salt,
      obj = JSON.parse(JSON.stringify(this.state))
    const job = this._q
      .then(async () => {
        if (key !== this._key) return false
        const record = await seal(key, salt, obj)
        if (key !== this._key || wx.getStorageSync(id)?.iv !== this.rev)
          throw Error('工作室已变更，请重新解锁。')
        wx.setStorageSync(id, record)
        this.rev = record.iv
        return true
      })
      .catch((e) => {
        this.setData({ error: e.message || '未能保存，请检查剩余空间。' })
        return false
      })
    this._q = job
    return job
  },
  auth(e) {
    this.go(1)
    this.setData({ auth: by(e).auth, pass: '', again: '' })
  },
  privacy() {
    this.setData({ privacy: !this.data.privacy })
  },
  platformPrivacy() {
    const fail = () =>
      wx.showModal({
        title: '工作室隐私说明',
        content:
          '暂时无法打开平台指引。资料仅在本机处理。可以拒绝文件和照片选择，使用手动录入。删除资料或撤回本机保存授权请前往项目设置。完整说明见首页「隐私与使用范围」。',
        showCancel: false,
      })
    if (typeof wx.openPrivacyContract !== 'function') return fail()
    wx.openPrivacyContract({ fail })
  },
  copyRegistry() {
    if (!release.registration) return
    wx.setClipboardData({
      data: 'https://beian.miit.gov.cn/',
      fail: () => buttonInfo('请在工信部备案系统查询'),
    })
  },
  async unlock() {
    if (this.data.busy || this._lock) return
    const { folder, pass, again, auth } = this.data
    if (
      !folder.trim() ||
      pass.length < 10 ||
      (auth === 'create' && pass !== again)
    )
      return this.setData({
        error: '请填写名称和至少 10 位独立密码，创建时再确认一次。',
      })
    const id = idFor(folder),
      file = wx.getStorageSync(id),
      serial = this._serial
    this.setData({ busy: true, error: '', pass: '', again: '' })
    try {
      if (auth === 'create' && file) throw Error('空间已存在，请使用解锁入口。')
      if (auth !== 'create' && !file)
        throw Error('本机没有此工作室，请先创建。')
      const salt = file ? unpack(file.salt) : await randomness(16),
        key = await keyFor(pass, salt)
      if (this._lock || serial !== this._serial) {
        key.fill(0)
        return
      }
      let state
      try {
        state = file ? read(key, file) : start()
      } catch {
        key.fill(0)
        throw Error('密码错误或文件损坏，未解锁。')
      }
      this.id = id
      this.rev = file?.iv
      this._key = key
      this.salt = salt
      this.state = state
      if (!file && !(await this.save())) {
        this.closeKeys()
        return
      }
      if (!this._lock && this._serial === serial && this.state) {
        this.setData({ folder: '', identity: '本机加密工作室' })
        this.setup()
      }
    } catch (e) {
      this.setData({ error: e.message || '无法打开工作室。' })
    } finally {
      this.setData({ busy: false })
    }
  },
  demo() {
    this.state = start()
    this.state.lib = demoData()
    Object.assign(this.state.form, {
      name: '江南竹编',
      sourceIds: this.state.lib.selected,
    })
    this.setData({ guest: true, identity: '虚构案例 · 不保存' })
    this.setup()
  },
  async erase() {
    if (
      !this._key ||
      !(await ask(
        '删除当前工作室',
        '将撤回保存授权并永久删除本机当前工作室。已复制内容无法收回。',
      ))
    )
      return
    await this._q
    if (this._lock || !this._key || wx.getStorageSync(this.id)?.iv !== this.rev)
      return buttonInfo('资料已更新，请重新解锁')
    wx.removeStorageSync(this.id)
    await this.lock()
    buttonInfo('本机工作室已删除')
  },
  setup() {
    const { lib, form: f } = this.state
    this.go(2)
    this.setData({
      project: f.name,
      input: f.q,
      dir: f.mode,
      pref: f.memory || '',
      newDoc: !lib.docs.length,
      editor: false,
    })
    this.refresh()
  },
  refresh() {
    const { lib, form: f } = this.state
    const data = basis(lib, f)
    this._basis = data
    const a = data.archive
    this.setData({
      sourceList: lib.docs.map((d) => ({
        title: d.title,
        craft: d.craft,
        id: d.id,
        checked: data.docs.some((x) => x.id === d.id),
        access: d.external
          ? '已核对外发许可'
          : d.sample
            ? '虚构案例'
            : '仅限内部',
        src: d.src || '',
      })),
      project: f.name,
      missing: data.missing.join('、'),
      summary: a ? a.mats.join('、') + '　/　' + a.steps.join(' → ') : '',
      chat: this.state.chats || [],
      evidence: data.docs.map((d) => ({
        name: d.title,
        notes: d.text.slice(0, 580),
        id: d.id,
      })),
      tip: '',
    })
  },
  chooseName(e) {
    const name = e.detail.value.trim()
    const { lib, form: f } = this.state
    if (f.name !== name) {
      if (f.name) this.closeNote()
      f.name = name
      f.sourceIds = lib.docs.filter((x) => x.craft === name).map((x) => x.id)
      f.memory = lib.profile['craft:' + name] || ''
      this.state.chats = []
      this.setData({ pref: f.memory })
      this.refresh()
    }
  },
  pickName(e) {
    this.chooseName({ detail: { value: this.data.titles[e.detail.value] } })
  },
  toggle(e) {
    const { form: f, lib } = this.state,
      id = by(e).id,
      d = lib.docs.find((x) => x.id === id)
    if (!d) return
    if (f.name !== d.craft) {
      this.chooseName({ detail: { value: d.craft } })
      f.sourceIds = [id]
    } else
      f.sourceIds = f.sourceIds.includes(id)
        ? f.sourceIds.filter((i) => i !== id)
        : [...f.sourceIds, id]
    this.state.chats = []
    this.refresh()
  },
  mode(e) {
    this.setData({ dir: Number(by(e).i) })
  },
  openNote(e) {
    const d = this.state.lib.docs.find((x) => x.id === by(e).id)
    if (d && d.craft !== this.state.form.name)
      this.chooseName({ detail: { value: d.craft } })
    this._editId = d?.id || null
    this.setData({
      newDoc: true,
      docTitle: d?.title || '',
      docText: d?.text || '',
      materials: d?.materials || '',
      steps: d?.steps || '',
      motifs: d?.motifs || '',
      limits: d?.limits || '',
      photo: d?.src || '',
      rights: !!d?.external,
      editor: true,
    })
  },
  closeNote() {
    this._editId = null
    this.setData({
      newDoc: false,
      editor: false,
      photo: '',
      docText: '',
      docTitle: '',
      materials: '',
      steps: '',
      motifs: '',
      limits: '',
      rights: false,
    })
  },
  grant(e) {
    this.setData({ rights: e.detail.value })
  },
  async attachText() {
    if (this.data.guest) return buttonInfo('请先创建个人工作室')
    const serial = this._serial
    if (
      !(await ask(
        '导入文字资料',
        '仅在本机读取你选择的一份 TXT 或 Markdown 文档，最多 12,000 字。文件中的网址不会打开。',
      ))
    )
      return
    if (this._lock || serial !== this._serial || !this.state) return
    this.picking = true
    try {
      const file = await new Promise((resolve, reject) =>
        wx.chooseMessageFile({
          count: 1,
          type: 'file',
          extension: ['txt', 'md'],
          success: (r) => resolve(r.tempFiles[0]),
          fail: reject,
        }),
      )
      if (this._lock || serial !== this._serial || !this.state) return
      if (!file || file.size > 48000 || !/[.](md|txt)$/i.test(file.name))
        return buttonInfo('仅接受 48 KB 以内的 UTF-8 文本')
      const body = await new Promise((resolve, reject) =>
        wx.getFileSystemManager().readFile({
          filePath: file.path,
          encoding: 'utf8',
          success: (r) => resolve(r.data),
          fail: reject,
        }),
      )
      if (!body?.trim() || body.length > 12000 || /[\u0000\ufffd]/.test(body))
        return buttonInfo('请换用 12000 字以内的 UTF-8 文本')
      if (serial !== this._serial || !this.state) return
      const info = extract(body, { id: 'draft' })
      this.setData({
        docText: body,
        docTitle: info.title,
        steps: info.steps,
        materials: info.materials,
        motifs: info.motifs,
        limits: info.limits,
        rights: false,
        photo: '',
      })
    } catch {
      buttonInfo('未导入文件，可继续粘贴正文。')
    } finally {
      this.picking = false
    }
  },
  removeImage() {
    this.setData({ photo: '', rights: false })
  },
  parse() {
    const d = extract(this.data.docText, { id: 'draft' })
    this.setData({
      rights: false,
      docTitle: this.data.docTitle || d.title,
      materials: d.materials || this.data.materials,
      steps: d.steps || this.data.steps,
      motifs: d.motifs || this.data.motifs,
      limits: d.limits || this.data.limits,
    })
  },
  async addImage() {
    if (this.data.guest) return buttonInfo('请先创建个人工作室')
    const serial = this._serial
    if (
      !(await ask(
        '导入作品',
        '只读取你选择的图片，裁切为方形样本并保存在本机加密空间。不会上传。',
      ))
    )
      return
    if (this._lock || serial !== this._serial || !this.state) return
    this.picking = true
    try {
      const p = await new Promise((resolve, reject) =>
        wx.chooseMedia({
          count: 1,
          mediaType: ['image'],
          sourceType: ['album'],
          success: (r) => resolve(r.tempFiles[0].tempFilePath),
          fail: reject,
        }),
      )
      if (this._lock || serial !== this._serial || !this.state) return
      const photo = await imageData(p)
      if (!this._lock && serial === this._serial)
        this.setData({ photo, rights: false })
    } catch (e) {
      buttonInfo(e.message || '未取用照片，可继续录入文字。')
    } finally {
      this.picking = false
    }
  },
  async storeDoc() {
    if (!this.state || this._lock) return
    const {
        project,
        materials,
        steps,
        motifs,
        limits,
        docTitle,
        docText,
        photo,
        rights,
      } = this.data,
      name = project.trim()
    if (!name || ![materials, steps, motifs].every((s) => s.trim()))
      return buttonInfo('请补齐项目、材料、工序和特征')
    const { lib, form: f } = this.state,
      serial = this._serial,
      id = this._editId || (await uid().catch(() => null))
    if (this._lock || this._serial !== serial || !id)
      return buttonInfo('未保存，请确认微信版本与工作室状态')
    const body =
      docText.trim() ||
      '材料：' +
        materials +
        '\n工艺：' +
        steps +
        '\n纹样：' +
        motifs +
        '\n限制：' +
        limits
    const d = extract(body, {
      id,
      craft: name,
      title: docTitle || name + ' · 手作记录',
      materials,
      steps,
      motifs,
      limits,
      src: photo,
      rights: rights ? '已获产品开发授权' : '仅供内部研究',
      external: rights,
    })
    const next = [d, ...lib.docs.filter((x) => x.id !== id)]
    if (JSON.stringify(next).length > 470000)
      return buttonInfo('请减少图片或内容后再试')
    lib.docs = next
    f.name = name
    f.sourceIds = [...new Set([...f.sourceIds, id])]
    this.state.chats = []
    this.state.books = {}
    this.closeNote()
    this.refresh()
    await this.save()
  },
  async drop(e) {
    if (
      !(await ask('删除资料', '删除本份资料并清除本机相关计划记录，无法恢复。'))
    )
      return
    const id = by(e).id
    const { lib, form: f } = this.state
    lib.docs = lib.docs.filter((d) => d.id !== id)
    f.sourceIds = f.sourceIds.filter((x) => x !== id)
    this.state.chats = []
    this.state.books = {}
    if (this._editId === id) this.closeNote()
    this.refresh()
    await this.save()
  },
  async workspace() {
    if (!this.state) return
    if (
      this.data.newDoc &&
      (this.data.docText || this.data.steps || this.data.photo)
    )
      return buttonInfo('请先保存或取消编辑资料')
    this.chooseName({ detail: { value: this.data.project } })
    const { form: f, lib } = this.state
    Object.assign(f, {
      q: this.data.input.trim(),
      mode: this.data.dir,
      memory: this.data.pref,
    })
    lib.selected = f.sourceIds
    lib.profile['craft:' + f.name] = f.memory
    this.refresh()
    if (!this._basis.archive) return buttonInfo('请补充' + this.data.missing)
    if (!(await this.save()) || this._lock || !this.state) return
    this.go(3)
    this.setData({ editor: false, newDoc: false, idea: '' })
  },
  materialsView() {
    this.setup()
  },
  prefs() {
    this.setData({ editor: !this.data.editor })
  },
  async updatePref() {
    this.state.form.memory = this.data.pref
    this.state.lib.profile['craft:' + this.state.form.name] = this.data.pref
    this.refresh()
    this.setData({ editor: false })
    await this.save()
  },
  citations() {
    this.setData({ newDoc: !this.data.newDoc })
  },
  async ask(e) {
    const text = (by(e).question || this.data.idea).trim()
    if (!text) return
    if (flags(text).length) return buttonInfo('请移除敏感内容')
    const wants =
      by(e).force ||
      (/生成|换成|方案|做一|试产|我想|改为/.test(text) && !/[?？]/.test(text))
    const answer = wants
      ? '已根据本次选择生成四款建议。'
      : responseFor(this._basis, text)
    this.state.chats = [...this.state.chats, { text, answer }].slice(-10)
    this.setData({ idea: '', chat: this.state.chats })
    if (wants) {
      const f = this.state.form
      f.mode = /只.*(游戏|互动|数字)/.test(text)
        ? 2
        : /只.*(实体|周边)/.test(text)
          ? 1
          : f.mode
      this.setData({ dir: f.mode })
      f.q = [f.q, text].filter(Boolean).join('，').slice(-300)
      this.setData({ input: f.q })
      this.generate()
    }
    await this.save()
  },
  fromPrompt() {
    if (!this.data.idea.trim()) return this.generate()
    return this.ask({ currentTarget: { dataset: { force: true } } })
  },
  generate() {
    if (!this._basis?.archive) return buttonInfo('请先补齐资料')
    const { form: f, lib } = this.state
    const data = basis(lib, f)
    if (!data.archive) return this.setup()
    this._basis = data
    this.products = plans(
      data.archive,
      f.mode,
      [f.q, f.memory].filter(Boolean).join('，'),
      f.rev,
    ).map((p) => adjust({ ...p, q: f.q }))
    const cards = this.products.map((p, i) => ({
      i,
      name: p.name,
      kind: p.digital ? '数字互动' : '实体周边',
      sell: p.sell,
      link: p.link,
      target: p.target,
      cost: (p.digital ? '开发 ¥' : '单件 ¥') + p.cost,
      image: svg(p),
      ref: p.a.docs.find((x) => x.id === p.refId)?.title || p.a.docs[0].title,
    }))
    this.go(4)
    this.setData({ cards, frames: [], sections: [], sourceList: [] })
  },
  again() {
    this.state.form.rev++
    this.generate()
  },
  desk() {
    this.go(3)
    this.refresh()
    this.setData({ editor: false, newDoc: false })
  },
  async select(e) {
    const i = Number(by(e).i),
      p = this.products[i]
    this.current = p
    this._code = [
      this._basis.ref,
      p.i,
      this.state.form.rev,
      this.state.form.q,
    ].join('-')
    const serial = this._serial
    this.book = this.state.books[this._code] || {
      caseId: await uid().catch(() => null),
    }
    if (this._lock || serial !== this._serial || !this.book.caseId)
      return buttonInfo('请更新微信后再试')
    this.go(5)
    this.setData({
      selected: i,
      frames: Array.from({ length: p.digital ? 5 : 1 }, (_, n) => svg(p, n)),
      which: -1,
    })
    this.renderBook()
  },
  renderBook() {
    const p = this.current,
      b = this.book,
      def = documentData(p),
      { sections } = attachReview(p, def.sections, b)
    const a = (this.check = inspect(p, b, sections))
    this.setData({
      sections: combined(sections),
      items: a.items.map((row) => ({
        id: row.id,
        title: row.label,
        hint: row.hint,
        role: row.role,
        state: evidenceLabel(row),
        lock: row.lock,
      })),
      audit: {
        sampleOK: a.sampleOK,
        sample: a.sample,
        ready: a.ready,
        final: a.final,
        count: a.items.length - a.pending.length,
        label: a.label,
        version: a.version,
        checks: a.checks.filter((x) => x[1]).length,
      },
      info: outbound(p),
      feedback: def.sop,
      issues: issues.slice(0, p.digital ? 4 : 3),
      metrics: metrics(p, b.inputs),
      changes:
        b.issue >= 0 ? change(p, b.issue).map((x) => x.join('　·　')) : [],
      decisions: (b.events || [])
        .slice(0, 8)
        .map((x) => x.kind + ' · 第' + x.revision + '版'),
      tip: measure(p).action,
      cost: p.investment,
      days: p.days,
      counts: b.inputs || [],
      which: b.issue ?? -1,
    })
  },
  async patch(rec) {
    this.book = revise(this.book, rec, '项目负责人')
    const entries = Object.entries(this.state.books).filter(
      ([k]) => k !== this._code,
    )
    this.state.books = Object.fromEntries([
      ...entries.slice(-9),
      [this._code, this.book],
    ])
    this.setData({ shareText: '', copyReady: false, ok: false })
    this.renderBook()
    await this.save()
  },
  editDecision(e) {
    const id = by(e).id
    const item = this.check.items.find((x) => x.id === id)
    if (item?.lock)
      return wx.showModal({
        title: '先处理这项限制',
        content: item.lock,
        showCancel: false,
      })
    this.setData({
      deciding: id,
      heading:
        item?.label ||
        (id === 'sampleDecision' ? '登记试制决定' : '登记投产或上线决定'),
      tipText: item?.hint || '仅登记已由责任人独立作出的决定。',
      basis: '',
      contact: '',
      comment: '',
    })
  },
  dismiss() {
    this.setData({ deciding: '' })
  },
  async commitDecision(e) {
    const id = this.data.deciding,
      role = this.check.items.find((r) => r.id === id)?.role || '项目负责人'
    const record =
      by(e).action === 'clear'
        ? null
        : {
            status: by(e).action,
            role,
            person: this.data.contact.trim(),
            basis: this.data.basis.trim(),
            note: this.data.comment.trim(),
            date: now(),
          }
    if (!id) return
    if (this.data.guest && id.endsWith('Decision'))
      return buttonInfo('案例不能登记实际批准')
    try {
      await this.patch(decisionPatch(this.check, this.book, id, record))
      this.dismiss()
    } catch (e) {
      buttonInfo(e.message)
    }
  },
  metric(e) {
    const counts = this.data.counts.slice()
    counts[Number(by(e).i)] = e.detail.value
    this.setData({
      counts,
      metrics: metrics(this.current, counts),
      shareText: '',
      copyReady: false,
    })
  },
  async submitMetrics() {
    if (this.data.guest) return buttonInfo('虚构案例不计入实测')
    if (this.data.metrics.some((x) => x.invalid || x.value === null))
      return buttonInfo('核对三组实测人数')
    await this.patch({ inputs: this.data.counts.slice() })
    buttonInfo('已录入本次实测')
  },
  issue(e) {
    return this.patch({ issue: Number(by(e).i) })
  },
  preview() {
    const p = this.current
    if (outbound(p)) return buttonInfo('缺少对外许可')
    if (flags(this.data.publicBrief).length) return buttonInfo('请移除敏感信息')
    const def = documentData(p),
      blocks = publicSections(
        [...def.sections, ...auditTables(this.check, p)],
        this.data.publicBrief,
      )
    const body = combined(blocks)
      .map((s) => '## ' + s.name + '\n' + s.rows.join('\n'))
      .join('\n\n')
    const text = [
      '# ' + p.name + ' · ' + this.check.version,
      '仅供评审。策划估算，禁止据此直接投产或上线。',
      body,
      def.sop.join('\n'),
      this.data.changes.join('\n'),
    ].join('\n\n')
    if (flags(text).length) return buttonInfo('请核对资料中的敏感字段')
    this.setData({ shareText: text, copyReady: true })
  },
  async copy() {
    if (!this.data.copyReady || !this.data.shareText || outbound(this.current))
      return
    const text = this.data.shareText,
      serial = this._serial
    if (
      !(await ask(
        '复制未加密评审稿',
        '包含工艺说明与预算。确认已逐项核对文字和授权范围，并允许将内容写入系统剪贴板？',
      ))
    )
      return
    if (
      this._lock ||
      this._serial !== serial ||
      !this.data.copyReady ||
      this.data.shareText !== text ||
      outbound(this.current)
    )
      return
    wx.setClipboardData({
      data: text,
      fail: () => buttonInfo('无法复制，请检查授权'),
    })
  },
}
Page(screen)
