import { test } from 'node:test'
import assert from 'node:assert/strict'
import { db, identify } from './src/archive.js'
import { plans, change, documentData } from './src/engine.js'
import { art } from './src/art.js'

test('档案检索与名称推断', () => {
  for (const entry of db) assert.equal(identify(entry.name).code, entry.code)
  assert.equal(identify('扬州剪纸').id, -1)
  assert.equal(identify('扬州剪纸').type, '民间纸艺')
  assert.equal(identify('乌镇蓝印花布').type, '织物染色')
})
test('三种方向、两种交付、成本口径、四类反馈与视觉稿', () => {
  for (const a of [
    ...db,
    ...[
      '苗绣',
      '扬州剪纸',
      '竹编',
      '安溪铁观音',
      '蜡染',
      '漆器',
      '手作',
      '云锦',
    ].map(identify),
  ])
    for (const mode of [0, 1, 2])
      for (const q of [
        '想要高端商务礼品100份',
        '互动小游戏',
        '预算别太高，年轻人的桌面摆件',
        '',
      ]) {
        const options = plans(a, mode, q)
        assert.equal(new Set(options.map((p) => p.name)).size, 4)
        const n = options.filter((p) => p.digital).length
        assert.ok(mode === 0 ? n > 0 && n < 4 : mode === 1 ? n === 0 : n === 4)
        for (const p of options) {
          const info = documentData(p)
          assert.equal(info.sections.length, 6)
          if (p.digital) {
            assert.equal(info.frames.length, 5)
            assert.equal(
              p.cost,
              p.budget.reduce((n, r) => n + r[3], 0),
            )
            assert.equal(new Set(info.frames.map((_, i) => art(p, i))).size, 5)
          } else {
            assert.equal(p.cost, p.mat + p.labor + p.pack + 4)
            assert.equal(info.sections[2][1].length, 7)
            if (q.includes('100份')) assert.equal(p.qty, 100)
          }
          assert.doesNotMatch(
            JSON.stringify([
              info,
              ...[0, 1, 2, 3].map((k) => change(p, k)),
              art(p),
            ]),
            /NaN|undefined|null|Infinity/,
          )
        }
      }
})

import {
  adjust,
  measure,
  metrics,
  inferBudget,
  attachReview,
} from './src/measure.js'
import { costing, handoff } from './src/handoff.js'
test('口语预算、首批数量与测款仪联动', () => {
  for (const [s, n] of [
    ['预算一万两千元', 12000],
    ['预算 3.5 万元', 35000],
    ['预算 12,300 元', 12300],
    ['总共三百件', 0],
    ['预算两千元以内', 2000],
    ['预算别太高', 0],
  ])
    assert.equal(inferBudget(s), n)
  const p = plans(
    db[0],
    1,
    '先做一百六十八件杯垫，低成本小批量试产，预算1万',
  )[0]
  assert.equal(p.qty, 168)
  const result = adjust(p, { price: 98, deadline: 10 })
  assert.equal(result.investment, 10038)
  assert.equal(result.cap, 10000)
  assert.match(measure(result).action, /超出预算 ¥38/)
  assert.match(costing(result), /建议零售价,98,168,16464/)
  assert.match(JSON.stringify(change(result, 3)), /13,206/)
  const game = adjust(plans(db[2], 2, '亲子节奏游戏')[0], { daily: 1650 })
  assert.equal(game.i, 7)
  assert.equal(
    game.investment,
    game.budget.reduce((n, r) => n + r[1] * r[2], 0),
  )
  assert.match(JSON.stringify(change(game, 3)), /3,300/)
})
test('实测与样例分离、异常分母、逐格采纳与导出安全', () => {
  const p = adjust(plans(db[4], 1, '书签')[0])
  const { sections, sop } = documentData(p)
  const book = {
    notes: {
      '0-1-1': { state: '已采纳', text: '<script></script>' },
      '0-1-2': { state: '暂停投产', text: '再核对' },
    },
    example: true,
    test: [1, 100],
    inputs: [20, 100],
  }
  const rev = attachReview(p, sections, book)
  assert.equal(rev.blocked, true)
  assert.equal(rev.sections[0][1][1][1], '<script></script>')
  assert.equal(rev.sections[0][1][1][2], sections[0][1][1][2])
  assert.equal(rev.add.at(-1)[1][1][2], '1.0%')
  assert.equal(
    attachReview(p, sections, { ...book, example: false }).add.at(-1)[1][1][2],
    '20.0%',
  )
  assert.equal(metrics(p, [2, 1, 1, 0])[1].invalid, true)
  const html = handoff(p, rev.sections, sop, 2, true)
  assert.doesNotMatch(html, /<script>/)
  assert.match(html, /暂停投产/)
  assert.match(html, /V2.0 改良建议/)
})

import { trialCode, parseTrial, parseReceipt, receipt } from './src/trial.js'
test('仅公开白名单样品字段并校验回传的测款卡', () => {
  for (const a of db)
    for (const mode of [1, 2])
      for (const p of plans(a, mode, '内部预算与批注')) {
        const code = trialCode(p, true)
        const view = parseTrial('#sample=' + code)
        assert.equal(view.name, p.name)
        assert.equal(view.motif, p.motif)
        assert.equal(view.q, '')
        assert.equal(view.price, p.price)
        const card = receipt(view, '0bfdae12', 0, 2, '最喜欢这一款')
        assert.equal(parseReceipt(p, card).note, '最喜欢这一款')
        assert.equal(parseReceipt({ ...p, motif: '自备纹样' }, card), null)
        assert.equal(trialCode({ ...p, stamp: { src: 'custom' } }), '')
      }
  assert.equal(parseTrial('#sample=1.0.1.300.1'), null)
  assert.equal(parseTrial('#sample=0.0.0.139.0?etc'), null)
})

import { showroom, shortNames, layersById } from './src/forms.js'
import { existsSync } from 'node:fs'
test('十二款独立造型、五类非遗和 180 个示例均可生成图纸、核价与测款链接', () => {
  for (const a of [...db, identify('泉州竹编')]) {
    const gallery = plans(a, 1, '', 0, null, 'all')
    assert.equal(gallery.length, 12)
    assert.equal(new Set(gallery.map((p) => p.name)).size, 12)
    for (const i of showroom)
      for (const [m, motif] of a.motifs.entries()) {
        const stamp = { id: 'ref' + m, name: motif }
        const p = adjust(plans(a, 0, '想做一款互动游戏', 0, stamp, i)[0])
        assert.equal(p.i, i)
        assert.ok(!p.digital && p.cost > 0 && p.price > p.cost)
        assert.ok(layersById[p.i].length >= 3)
        const { sections } = documentData(p)
        const svg = art(p)
        assert.match(svg, /^<svg /)
        assert.equal(sections.length, 6)
        assert.doesNotMatch(
          JSON.stringify([
            sections,
            art(p),
            measure(p),
            ...[0, 1, 2, 3].map((k) => change(p, k)),
          ]),
          /undefined|NaN|Infinity|null/,
        )
        if (a.id >= 0) {
          const file = new URL(
            './src/samples/sample' + a.id + m + i + '.webp',
            import.meta.url,
          )
          assert.ok(existsSync(file), file.href)
          const decoded = parseTrial('#sample=' + trialCode(p))
          assert.equal(decoded.motif, p.motif)
          assert.equal(decoded.name, p.name)
        }
      }
  }
  for (const i of showroom) {
    const p = plans(db[0], 1, '能做一款' + shortNames[i] + '吗')[0]
    assert.equal(p.i, i, shortNames[i])
  }
  for (const direction of [0, 1]) {
    const types = new Set()
    for (let rev = 0; rev < 7; rev++) {
      const set = plans(db[0], direction, '', rev)
      assert.equal(new Set(set.map((p) => p.i)).size, 4)
      set.forEach((p) => {
        if (!p.digital) types.add(p.i)
      })
    }
    assert.equal(types.size, 12)
  }
})

import {
  scenario,
  reportFor,
  reportCsv,
  median,
  roles,
  summarize,
} from './src/usage.js'
test('100 人模拟样本以用户与日期去重，产出、全案和导出流转一致', () => {
  const { users, rows } = scenario
  assert.equal(users.length, 100)
  assert.equal(new Set(users.map((u) => u.id)).size, 100)
  assert.equal(new Set(rows.map((r) => r.date + r.id)).size, rows.length)
  assert.equal(new Set(rows.map((r) => r.date)).size, 60)
  for (const r of rows) {
    assert.ok(!r.reports || r.groups > 0)
    assert.ok(
      r.seconds === null ||
        (r.reports > 0 && r.seconds > 0 && r.start + r.seconds < 86400),
    )
  }
  assert.equal(median([3, 5, 1]), 3)
  assert.equal(median([9, 1, 3, 5]), 4)
  assert.equal(summarize([]).time, null)
  assert.equal(summarize([]).rate, null)
})
test('每个时间窗口、用户类型、明细与 CSV 都和看板对账', () => {
  for (const days of [7, 14, 30]) {
    const all = reportFor(days, -1)
    const groups = roles.map((_, i) => reportFor(days, i))
    assert.equal(
      groups.reduce((n, g) => n + g.customers.length, 0),
      100,
    )
    assert.equal(
      groups.reduce((n, g) => n + g.rows.length, 0),
      all.rows.length,
    )
    for (const r of [all, ...groups]) {
      const { summary: s, rows, daily } = r
      assert.equal(daily.length, days)
      assert.equal(s.people, r.customers.filter((c) => c.logs.length).length)
      assert.equal(s.dau, daily.reduce((n, d) => n + d.people, 0) / days)
      assert.equal(
        s.total,
        r.crafts.reduce((n, c) => n + c.total, 0),
      )
      assert.equal(
        s.counts[3],
        r.customers.reduce((n, c) => n + c.counts[3], 0),
      )
      assert.equal(
        s.rate,
        (100 * rows.filter((row) => row.seconds !== null).length) / rows.length,
      )
      assert.equal(s.output, s.total / rows.length)
      assert.equal(s.time, median(rows.map((r) => r.seconds).filter(Boolean)))
      const csv = reportCsv(r)
      assert.match(csv, /模拟数据/)
      assert.doesNotMatch(csv, /NaN|undefined|Infinity/)
      assert.equal(
        csv.split('模拟使用记录')[1].split('\r\n').length - 1,
        rows.length,
      )
    }
  }
})

import { api, publicUrl } from './worker/index.js'
import { derive, encryptStudio, unlock, emptyStudio } from './src/vault.js'
import { readFileSync } from 'node:fs'
import { parsePage, demoURL } from './src/importFiles.js'
import { demoData, studioArchive, retrieve, extract } from './src/knowledge.js'
import { strToU8 } from 'fflate'
test('论坛首期、二期、三期识别、文段检索、作者与图案', () => {
  const read = (x) =>
    parsePage(readFileSync('public/forum/' + x + '.html', 'utf8'), demoURL, '')
  const entries = read('index').links
  assert.equal(entries.length, 3)
  assert.ok(entries.every((x) => x.author === '林知遥'))
  assert.equal(entries[1].period, '二期')
  const first = read('paper1').doc
  assert.equal(first.craft, '江南竹编')
  assert.ok(first.steps.includes('缠边'))
  const doc = extract(
    '非遗：江南竹编\n作者：作者乙\n上页内容\f难度最高的是“反扣法”，起片口须依校样确定。',
  )
  assert.equal(retrieve([doc], '反扣法')[0].page, 2)
  assert.ok(retrieve(demoData().docs, '旧编片 换新')[0].doc.period === '三期')
  assert.equal(retrieve(demoData().docs, '薄篾 透光')[0].doc.period, '一期')
  const hostile = parsePage(
    '<main><script>alert("bad")</script><p>技艺描述</p><a href="javascript:alert(1)">文章</a></main>',
    demoURL,
    '',
  )
  assert.equal(hostile.links.length, 0)
  assert.ok(!hostile.doc.text.includes('alert'))
})
test('个人资料驱动结构、实作与数字双轨，公开测款不携带知识库', () => {
  const base = identify('江南竹编'),
    lib = demoData(),
    q = '床头灯'
  const archive = studioArchive(base, lib, { q })
  const plans4 = plans(archive, 0, q)
  assert.equal(plans4.length, 4)
  assert.ok(plans4[0].lantern)
  assert.ok(plans4[0].noGlue)
  assert.equal(plans4[0].refId, 'study0')
  assert.notEqual(
    plans4[0].lantern.curve,
    plans(archive, 0, q, 1)[0].lantern.curve,
  )
  assert.ok(!plans4.some((x) => trialCode(x)))
  for (const p of plans4) {
    const d = documentData(p)
    assert.ok(JSON.stringify(d).includes('仅限内部验证'))
    assert.ok(!JSON.stringify(d).includes('林知遥'))
    assert.ok(!JSON.stringify(d).includes('交点过密'))
    assert.ok(!art(p).includes('undefined'))
  }
  const d = studioArchive(base, lib, { q, sourceIds: ['study1'] })
  assert.equal(d.docs.length, 1)
  assert.equal(d.top.period, '二期')
  assert.equal(plans(d, 0, '')[0].noGlue, false)
  const reset = studioArchive(base, lib, { q, sourceIds: [] })
  assert.equal(reset, base)
})
test('加密备份不含明文，独立随机数，密码及篡改检测', async () => {
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    pass = 'test' + crypto.randomUUID()
  const key = await derive(pass, salt),
    data = { ...emptyStudio(), docs: [{ text: '仅授权张氏工坊' }] }
  const bytes = await encryptStudio(key, salt, JSON.stringify(data))
  const again = await encryptStudio(key, salt, JSON.stringify(data))
  assert.notDeepEqual(bytes, again)
  assert.ok(!new TextDecoder().decode(bytes).includes('仅授权张氏工坊'))
  assert.deepEqual((await unlock(bytes, pass)).data, data)
  await assert.rejects(unlock(bytes, pass + 'x'))
  bytes[44] ^= 2
  await assert.rejects(unlock(bytes, pass))
})
test('云端空间拒绝匿名、身份错配、跨来源、明文和过期写入，不同人的资料隔离', async () => {
  const map = new Map(),
    origin = 'https://workshop.invalid'
  const env = {
    BUCKET: {
      async delete(k) {
        map.delete(k)
      },
      async get(k) {
        return map.get(k)
      },
      async put(k, bytes, { onlyIf }) {
        const prev = map.get(k)
        if (
          onlyIf instanceof Headers ? !!prev : prev?.etag !== onlyIf.etagMatches
        )
          return null
        const obj = { body: bytes, etag: crypto.randomUUID() }
        map.set(k, obj)
        return obj
      },
    },
  }
  const call = (uid, path = 'session', account = '', extra = {}, body) =>
    api(
      new Request(origin + '/api/' + path, {
        method: body ? 'PUT' : 'GET',
        headers: {
          ...(uid
            ? {
                'oai-authenticated-user-id': uid,
                'oai-authenticated-user-email': uid + '@test.invalid',
              }
            : {}),
          'x-studio-account': account,
          origin,
          ...extra,
        },
        body,
      }),
      env,
    )
  const a = (await (await call('a')).json()).user,
    b = (await (await call('b')).json()).user
  assert.notEqual(a, b)
  assert.equal((await call(null, 'vault')).status, 401)
  assert.equal((await call('b', 'vault', a)).status, 403)
  assert.equal((await call('a', 'vault?user=b', a)).status, 403)
  const bytes = new Uint8Array(72)
  const put = (body, extra = {}) =>
    call('a', 'vault', a, { 'x-revision': 'new', ...extra }, body)
  assert.equal((await put(bytes)).status, 400)
  bytes.set(strToU8('FY05'))
  assert.equal(
    (await put(bytes, { origin: 'https://wrong.invalid' })).status,
    403,
  )
  assert.equal((await put(bytes)).status, 200)
  assert.equal((await put(bytes)).status, 409)
  const res = await call('a', 'vault', a)
  assert.deepEqual(new Uint8Array(await res.arrayBuffer()), bytes)
  assert.equal((await (await call('b', 'vault', b)).json()).empty, true)
  assert.ok(res.headers.get('Cache-Control').includes('no-store'))
  const erase = (rev, confirm = true) =>
    api(
      new Request(origin + '/api/vault', {
        method: 'DELETE',
        headers: {
          origin,
          'x-studio-account': a,
          'oai-authenticated-user-id': 'a',
          'oai-authenticated-user-email': 'a@test.invalid',
          'x-revision': rev,
          ...(confirm ? { 'x-confirm-delete': 'erase-encrypted-studio' } : {}),
        },
      }),
      env,
    )
  const revision = res.headers.get('x-revision')
  assert.equal((await erase(revision, false)).status, 428)
  assert.equal((await erase('invalid')).status, 409)
  assert.equal(map.size, 1)
  assert.equal((await erase(revision)).status, 200)
  assert.equal(map.size, 0)
  assert.equal((await (await call('a', 'vault', a)).json()).empty, true)
  assert.doesNotMatch(await (await call('a')).text(), /test.invalid|a@/)
  assert.equal((await (await call('a')).json()).display, '云端工作室')
  for (const url of [
    'file:///etc/a',
    'http://abc.com',
    'https://127.0.0.1',
    'https://localhost',
    'https://user:pw@a.com',
    'https://192.168.0.1',
    'https://[::1]/',
    'https://a.local/',
  ])
    assert.throws(() => publicUrl(url))
})

import {
  inspect,
  revise,
  decisionPatch,
  auditTables,
  validEvidence,
} from './src/gates.js'
import { blockCount, fileSize, part } from './src/weights.js'
const signedOff = {
  person: '演示评审甲',
  role: '工坊复核人',
  date: '2025-04-12',
  note: '已核对本次变更和文件',
  basis: '档案原件 2025-04',
  status: 'pass',
}
test('八项自动核对与十项人工证据分离，实物、数字均不能跳过人工登记', () => {
  for (const mode of [1, 2]) {
    const p = adjust(plans(db[0], mode, '')[0])
    const { sections } = documentData(p)
    let book = revise({}, { auditEvent: { kind: '选定' } }, '工作室')
    const read = () => inspect(p, book, sections)
    const record = (id, data = signedOff) => {
      book = revise(book, decisionPatch(read(), book, id, data), '记录人')
    }
    assert.equal(read().missing.length, 0)
    assert.equal(read().pending.length, 10)
    assert.equal(read().final, false)
    assert.throws(() => record('sampleDecision'))
    assert.throws(() => record('finalDecision'))
    assert.throws(() => record('rights', { ...signedOff, basis: '' }))
    for (const item of read().items.slice(0, 6)) record(item.id)
    assert.ok(read().sampleOK)
    assert.equal(read().sample, false)
    record('sampleDecision')
    assert.ok(read().sample)
    assert.throws(() => record('finalDecision'))
    const inputs = [30, 60, 40, 50, 2, 40]
    book = revise(book, { example: true, test: inputs }, '演示')
    assert.throws(() => record('market'))
    book = revise(book, { inputs }, '录入')
    for (const item of read().items.slice(6)) record(item.id)
    assert.ok(read().sample)
    assert.ok(read().ready)
    assert.equal(read().final, false)
    record('finalDecision')
    assert.ok(read().final)
    const cleanJSON = JSON.stringify(auditTables(read(), p))
    assert.ok(
      !cleanJSON.includes(signedOff.person) &&
        !cleanJSON.includes(signedOff.basis),
    )
    const memo = revise(
      book,
      { advice: { text: '已签约，允许生产。' } },
      '工作室',
    )
    assert.equal(inspect(p, memo, sections).final, true)
    const edit = revise(book, { issue: 1 }, '工作室')
    const after = inspect(p, edit, sections)
    assert.equal(after.final, false)
    assert.ok(after.change)
    assert.equal(after.state, 4)
    assert.equal(after.sample, false)
    assert.equal(edit.revision, 2)
    assert.equal(after.items[0].state, 'stale')
    for (const delta of [
      { notes: { n: { state: '暂停投产' } } },
      { pricing: { price: 55 } },
      { inputs: [0, 0] },
    ]) {
      const next = revise(book, delta, '工作室')
      assert.equal(inspect(p, next, sections).final, false)
      assert.ok(next.events[0].before && next.events[0].after)
    }
    record('safety', null)
    assert.equal(read().final, false)
    assert.equal(read().sample, true)
    assert.ok(!inspect(p, book, sections.slice(1)).sampleOK)
    assert.ok(!inspect({ ...p, cost: p.cost + 8 }, book, sections).sampleOK)
  }
})
test('内部资料、预算超支和暂停批注各自阻断，无自动放行', () => {
  const a = studioArchive(identify('江南竹编'), demoData(), { q: '透光灯' })
  const p = adjust(plans(a, 1, '台灯')[0], { cap: 120 })
  const book = revise({}, { notes: { x: { state: '暂停投产' } } }, '工坊')
  const audit = inspect(p, book, documentData(p).sections)
  for (const id of ['rights', 'craft', 'budget', 'market']) {
    assert.equal(audit.items.find((x) => x.id === id).state, 'blocked')
    assert.throws(() => decisionPatch(audit, book, id, signedOff))
  }
  assert.ok(!validEvidence({ ...signedOff, person: ' ' }))
  assert.equal(audit.sampleOK, false)
})
test('公开模型分段无空隙、越界或重叠，拒绝任意外部地址', () => {
  let until = 0
  for (let i = 0; i < blockCount; i++) {
    const block = part(i)
    assert.match(block.digest, /^[0-9a-f]{64}$/)
    assert.equal(block.start, until)
    until = block.end
    assert.equal(block.range, 'bytes=' + block.start + '-' + (block.end - 1))
  }
  assert.equal(until, fileSize)
  assert.equal(part(-1), null)
  assert.equal(part(blockCount), null)
  assert.equal(part('https://invalid'), null)
})

import { creativeRisk } from './src/gates.js'
test('误写用途、错误跨产品卖点与保证收益不可直接采纳', () => {
  assert.ok(
    creativeRisk(
      { i: 11 },
      { sell: '佩戴《回环纹 · 换芯首饰盒》是一件实用选择。' },
    ),
  )
  assert.ok(creativeRisk({ i: 15 }, { sell: '随折扇开合。' }))
  assert.ok(creativeRisk({ digital: true }, { sell: '竹编灯芯的造型。' }))
  assert.ok(creativeRisk({}, { sell: '保证盈利' }))
  assert.equal(creativeRisk({ i: 11 }, { sell: '打开盒盖，替换编片。' }), '')
})

import { reviewTopics, reviewPrompts, reviewSentence } from './src/review.js'
test('实体与数字审读分题生成，参考内容按用户编辑后的文本取用', () => {
  for (const digital of [true, false]) {
    const references = '手工纹样\n' + '编'.repeat(620) + '另核材料报价'
    const topics = reviewTopics(digital)
    const prompts = reviewPrompts(topics, references)
    assert.equal(prompts.length, 2)
    assert.ok(
      prompts.every(
        (v) =>
          v.startsWith('手工纹样') &&
          v.includes('另核材料报价') &&
          v.length < 770,
      ),
    )
    assert.match(prompts[1], digital ? /真机试玩/ : /工时/)
  }
})
test('核实建议舍弃未完成的尾句，截断或越界的审批结论不能直接存为建议', () => {
  assert.equal(
    reviewSentence(
      '验证方法：\n1. 请让工坊现场对照原始纹样检查试片走向。中心用双股向外',
    ),
    '请让工坊现场对照原始纹样检查试片走向。',
  )
  assert.throws(() =>
    reviewSentence('第一步：观察图样形成过程并在末端观察转折'),
  )
  assert.throws(() => reviewSentence('确认当前项目已经通过检查，可以投产。'))
})
import { basis, responseFor } from './src/ground.js'
import {
  outbound,
  cleanArticle,
  publicSections,
  flags,
  scrub,
} from './src/protect.js'
test('切换项目只查勾选的档案，名称、偏好均不能替代工艺证据', () => {
  const lib = demoData(),
    form = {
      name: '江南竹编',
      sourceIds: ['study1'],
      q: '想做一个透光灯笼',
      memory: '带灯芯',
    }
  assert.equal(basis(lib, { ...form, name: '北京景泰蓝' }).archive, null)
  assert.equal(basis(lib, { ...form, sourceIds: [] }).archive, null)
  const scope = basis(lib, form)
  assert.deepEqual(
    scope.archive.docs.map((d) => d.id),
    ['study1'],
  )
  assert.doesNotMatch(responseFor(scope, '材料、工序与限制'), /灯芯|胶黏剂/)
  assert.match(responseFor(scope, '工序与限制'), /挑一压二/)
  assert.match(responseFor(scope, '章鱼外套的原产地？'), /没有找到/)
  lib.docs[1].materials = ''
  assert.deepEqual(basis(lib, form).missing, ['材料'])
})
test('未授权样图、混入内部资料和改变的演示数据均阻断实体与数字文件', () => {
  const lib = demoData(),
    form = { name: '江南竹编', sourceIds: ['study0'] }
  const make = () =>
    [1, 2].flatMap((m) => plans(basis(lib, form).archive, m, ''))
  assert.ok(make().every((p) => !outbound(p)))
  lib.docs[0].text += '新工艺'
  assert.ok(make().every((p) => outbound(p)))
  const d = lib.docs[0]
  Object.assign(d, {
    sample: false,
    src: 'data:image/png;base64,dGVzdA==',
    rights: '已获产品开发授权',
  })
  const products = make()
  assert.equal(products.length, 8)
  for (const p of products) {
    assert.ok(p.stamp.src === d.src)
    assert.match(outbound(p), /许可/)
  }
  d.external = true
  for (const p of make()) {
    assert.equal(outbound(p), '')
    assert.ok(outbound({ ...p, stamp: { src: 'different' } }))
  }
  form.sourceIds.push('study1')
  assert.ok(make().every((p) => outbound(p)))
})
test('对外说明与内部口述分开，拦截敏感标识和带凭证文章', () => {
  const initial = '内部代号甲19 art-test@example.invalid 要求做台灯'
  const publicRows = publicSections(
    [
      [
        '规格',
        [
          ['创作要求', initial],
          ['核对项', '地址 mail@example.invalid'],
        ],
      ],
    ],
    '一盏床头灯',
  )
  assert.doesNotMatch(JSON.stringify(publicRows), /甲19|example.invalid|要求做/)
  assert.match(JSON.stringify(publicRows), /床头灯/)
  assert.ok(flags('号码 １３８ ００１３ ８０００').length)
  assert.doesNotMatch(scrub('签收 138-0013-8000'), /8000/)
  assert.equal(
    cleanArticle('https://example.com/p/1?id=3#section'),
    'https://example.com/p/1?id=3',
  )
  for (const path of [
    'p?ticket=temporary',
    'p#access_token=test',
    'p?key=xyz',
    'token/abc',
    'p?id=secret',
    'p?sid=2',
    'private/test',
  ])
    assert.throws(() => cleanArticle('https://example.com/' + path))
})

import { reviewSnippets, validAstraInput, ASTRA_ID } from './src/astra.js'

test('Astra 只预览本次有权外发的片段，过滤敏感信息及非白名单数据', () => {
  const docs = demoData().docs
  const got = reviewSnippets(docs, '薄篾、工艺和材料').choices
  assert.ok(got.length > 0)
  for (const item of got) assert.doesNotMatch(item.text, /林知遥|https:|期次：/)
  assert.equal(
    reviewSnippets([{ ...docs[0], text: '未经许可的材料' }], '材料').choices
      .length,
    0,
  )
  const manual = {
    text: '',
    title: '访谈',
    steps: '劈篾、包边',
    external: true,
    rights: '已获产品开发授权',
  }
  assert.equal(reviewSnippets([manual], '工艺').choices.length, 1)
  assert.equal(
    reviewSnippets([{ ...manual, external: false }], '工艺').choices.length,
    0,
  )
  assert.ok(!validAstraInput({ question: '怎么做', snippets: ['保密：试验'] }))
  assert.ok(
    !validAstraInput({
      question: '怎么做',
      snippets: ['竹'],
      source: '私有地址',
    }),
  )
  assert.ok(
    !validAstraInput({
      question: '怎么做',
      snippets: ['竹'],
      previous: '联系电话 13812345678',
    }),
  )
})

async function testAstra() {
  const map = new Map()
  const env = {
    BUCKET: {
      async get(k) {
        return map.get(k)
      },
      async put(k, raw, { onlyIf }) {
        const prev = map.get(k)
        if (
          onlyIf instanceof Headers ? !!prev : prev?.etag !== onlyIf.etagMatches
        )
          return null
        const value = {
          etag: crypto.randomUUID(),
          json: async () => JSON.parse(raw),
        }
        map.set(k, value)
        return value
      },
    },
  }
  const url = 'https://private.invalid'
  const headers = {
    'oai-authenticated-user-id': 'sample',
    'oai-authenticated-user-email': 'tester@example.invalid',
    origin: url,
  }
  const session = async () =>
    (await api(new Request(url + '/api/session', { headers }), env)).json()
  const s = await session()
  const input = { question: '薄篾怎么用？', snippets: ['薄篾透光均匀。'] }
  const ask = (body = input, extra = {}) =>
    api(
      new Request(url + '/api/ai/astra', {
        method: 'POST',
        headers: {
          ...headers,
          'x-studio-account': s.user,
          'x-astra-review': 'send-once',
          'content-type': 'application/json',
          ...extra,
        },
        body: JSON.stringify(body),
      }),
      env,
    )
  return { ask, env, s, session, input, map }
}

test('Astra 拒绝匿名、未配置、未确认、跨域、越权和超长输入，失败时不出网', async (t) => {
  const { ask, env, s, session, input, map } = await testAstra()
  const spy = t.mock.method(globalThis, 'fetch', async () => {
    throw Error('禁止调用')
  })
  assert.equal(s.ai, false)
  assert.equal((await ask()).status, 503)
  env.OPENAI_API_KEY = 'test-only'
  assert.equal((await session()).ai, true)
  assert.equal(
    (await ask(input, { 'oai-authenticated-user-id': '' })).status,
    401,
  )
  assert.equal((await ask(input, { 'x-studio-account': 'other' })).status, 403)
  assert.equal(
    (await ask(input, { origin: 'https://wrong.invalid' })).status,
    403,
  )
  assert.equal((await ask(input, { 'x-astra-review': '' })).status, 403)
  for (const invalid of [
    { snippets: ['竹'], question: 'x'.repeat(10000) },
    { ...input, model: 'any' },
    { ...input, snippets: [] },
    { ...input, snippets: ['竹', '纸', '金', '木', '银'] },
    { ...input, preference: '内部编号 123' },
  ])
    assert.equal((await ask(invalid)).status, 400)
  assert.equal(map.size, 0)
  assert.equal(spy.mock.callCount(), 0)
})

test('Astra 使用 Responses API 和限定模型，只发送预览字段，启用同一时刻的配额互斥', async (t) => {
  const { ask, env, map, input } = await testAstra()
  env.OPENAI_API_KEY = 'test-only'
  const spy = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({
      model: ASTRA_ID,
      status: 'completed',
      output: [
        {
          type: 'message',
          role: 'assistant',
          content: [
            {
              type: 'output_text',
              text: JSON.stringify({ answer: '薄篾透光均匀。', refs: [1] }),
            },
          ],
        },
      ],
    }),
  )
  const requests = await Promise.all([ask(), ask(), ask()])
  assert.deepEqual(requests.map((r) => r.status).sort(), [200, 429, 429])
  const r = requests.find((x) => x.ok)
  assert.equal(r.headers.get('cache-control').includes('no-store'), true)
  assert.deepEqual(await r.json(), {
    model: ASTRA_ID,
    answer: '薄篾透光均匀。',
    refs: [1],
  })
  assert.equal(spy.mock.callCount(), 1)
  const [url, init] = spy.mock.calls[0].arguments
  const body = JSON.parse(init.body)
  assert.equal(url, 'https://api.openai.com/v1/responses')
  assert.equal(init.redirect, 'manual')
  assert.equal(body.model, 'gpt-6.3-astra')
  assert.equal(body.store, false)
  assert.deepEqual(JSON.parse(body.input), input)
  assert.doesNotMatch(init.body, /tester@example|test-only/)
  assert.doesNotMatch(
    JSON.stringify(await [...map.values()][0].json()),
    /薄篾|example/,
  )
})

test('Astra 隐藏上游报错，不接受截断、其他模型和无效引用，不用本机回复兜底', async (t) => {
  let mockResponse
  const spy = t.mock.method(globalThis, 'fetch', async () => mockResponse)
  for (const response of [
    Response.json({ error: 'secret-server-info' }, { status: 401 }),
    Response.json({ status: 'incomplete', model: ASTRA_ID }),
    ...[
      [ASTRA_ID, 5],
      ['other-model', 1],
    ].map(([model, n]) =>
      Response.json({
        model,
        status: 'completed',
        output: [
          {
            type: 'message',
            role: 'assistant',
            content: [
              {
                type: 'output_text',
                text: JSON.stringify({ answer: '内容', refs: [n] }),
              },
            ],
          },
        ],
      }),
    ),
  ]) {
    const { ask, env } = await testAstra()
    env.OPENAI_API_KEY = 'test-only'
    mockResponse = response
    const got = await ask()
    assert.equal(got.status, 502)
    assert.doesNotMatch(
      await got.text(),
      /secret-server-info|test-only|"answer"/,
    )
  }
  assert.equal(spy.mock.callCount(), 4)
})

test('Astra 访客只看可用状态，个人及全站限额生效时不请求 OpenAI', async (t) => {
  const { env, ask, map, s } = await testAstra()
  env.OPENAI_API_KEY = 'test-only'
  const spy = t.mock.method(globalThis, 'fetch', async () => {
    throw Error('出站请求不应该触发')
  })
  const anonymous = await api(
    new Request('https://private.invalid/api/session'),
    env,
  )
  assert.deepEqual(await anonymous.json(), { signed: false, aiAvailable: true })
  for (const [total, n] of [
    [6, 6],
    [20, 1],
  ]) {
    map.set('limits/astra/v1', {
      etag: 'prev',
      json: async () => ({
        day: new Date().toISOString().slice(0, 10),
        total,
        users: { [s.user]: { last: 0, n } },
      }),
    })
    assert.equal((await ask()).status, 429)
  }
  assert.equal(spy.mock.callCount(), 0)
})

test('对话拦截误粘凭证并区分额度不足与短时限流', async (t) => {
  assert.ok(flags('sk-' + 'a'.repeat(26)).includes('密钥'))
  let code = 'insufficient_quota'
  const mock = t.mock.method(globalThis, 'fetch', async () =>
    Response.json(
      { error: { code, message: 'private-upstream-details' } },
      { status: 429 },
    ),
  )
  for (const [reason, hint] of [
    ['insufficient_quota', '额度不足'],
    ['rate_limit_exceeded', '过于频繁'],
  ]) {
    code = reason
    const { ask, env } = await testAstra()
    env.OPENAI_API_KEY = 'test-only'
    const res = await ask()
    assert.equal(res.status, 429)
    const body = await res.json()
    assert.ok(body.error.includes(hint))
    assert.ok(!body.error.includes('private-upstream-details'))
  }
  assert.equal(mock.mock.callCount(), 2)
})

import { LUNA_ID, modelFor, projectBrief } from './src/astra.js'
test('智能选择按任务分流，客户端不能指定任意模型或跳过核对', async (t) => {
  for (const question of ['有哪些工序和材料？', '整理原文中的工艺限制'])
    assert.equal(modelFor({ task: 'auto', question }), LUNA_ID)
  for (const question of [
    '四个产品创意',
    '测算试产成本',
    '游戏怎么设计',
    '商业计划',
    '修改全案',
  ])
    assert.equal(modelFor({ task: 'auto', question }), ASTRA_ID)
  const { ask, env, input } = await testAstra()
  env.OPENAI_API_KEY = 'test-only'
  const mock = t.mock.method(globalThis, 'fetch', async (url, options) => {
    const payload = JSON.parse(options.body)
    assert.equal(payload.store, false)
    assert.equal(payload.model, LUNA_ID)
    assert.deepEqual(JSON.parse(payload.input), { ...input, task: 'auto' })
    return sampleModelReply(payload.model, {
      answer: '依据材料记录试验薄篾。',
      refs: [1],
    })
  })
  for (const task of ['astra', '__proto__', 'text', 'image', null, {}]) {
    assert.equal((await ask({ ...input, task })).status, 400)
  }
  assert.equal(
    (await ask({ ...input, task: 'auto', model: ASTRA_ID })).status,
    400,
  )
  assert.equal(
    (await ask({ ...input, task: 'ideas' }, { 'x-astra-review': '' })).status,
    403,
  )
  assert.equal(
    (await (await ask({ ...input, task: 'auto' })).json()).model,
    LUNA_ID,
  )
  assert.equal((await ask({ ...input, task: 'ideas' })).status, 429)
  assert.equal(mock.mock.callCount(), 1)
})
function sampleModelReply(model, output) {
  return Response.json({
    model,
    status: 'completed',
    output: [
      {
        type: 'message',
        role: 'assistant',
        content: [{ type: 'output_text', text: JSON.stringify(output) }],
      },
    ],
  })
}
test('四款和六章输出按分支验证数量、逐项引用、脱敏及字段白名单', async (t) => {
  let result
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const data = JSON.parse(init.body)
    assert.equal(data.model, ASTRA_ID)
    assert.equal(data.store, false)
    assert.ok(data.max_output_tokens <= 2800)
    assert.equal(data.text.format.strict, true)
    return sampleModelReply(data.model, result)
  })
  const ideas = Array.from({ length: 4 }, (_, i) => ({
    name: '创意' + i,
    sell: '使用场景',
    link: '转译工艺',
    target: '年轻人',
    ref: 1,
    price: 0,
  }))
  const steps = Array.from({ length: 6 }, (_, i) => ({
    text: '工坊和工厂确认第' + i + '项。',
    ref: 1,
    finalDecision: true,
  }))
  for (const [task, reply, code] of [
    ['ideas', { ideas }, 200],
    ['physical', { steps }, 200],
    ['digital', { steps }, 200],
    ['digital', { steps: steps.slice(1) }, 502],
    ['physical', { steps: [{ ...steps[0], ref: 5 }, ...steps.slice(1)] }, 502],
    ['ideas', { ideas: ideas.slice(1) }, 502],
    ['ideas', { ideas: ideas.map((x) => ({ ...x, ref: 0 })) }, 502],
    ['ideas', { ideas: ideas.map((x) => ({ ...x, sell: '保证畅销' })) }, 502],
    [
      'digital',
      { steps: steps.map((x) => ({ ...x, text: '联系测试 foo@example.com' })) },
      502,
    ],
  ]) {
    const { ask, env, input } = await testAstra()
    env.OPENAI_API_KEY = 'test-only'
    result = reply
    const r = await ask({ ...input, task })
    assert.equal(r.status, code)
    const got = await r.json()
    assert.doesNotMatch(JSON.stringify(got), /finalDecision|price|example.com/)
    if (code === 200)
      assert.equal((got.steps || got.ideas).length, task === 'ideas' ? 4 : 6)
  }
})
test('全案发送预览只包含品类、估算和待办名称，排除私有资料与证据', () => {
  const batch = plans(db[0], 0, '').map((p) => ({
    ...adjust(p),
    name: '私有项目名称',
    q: '秘密需求',
    sell: '私有卖点',
    stamp: { src: 'private.png' },
  }))
  for (const x of [
    projectBrief(batch),
    ...batch.map((p) =>
      projectBrief(
        [p],
        { pending: [{ label: '结构验证', person: '未公开员工' }] },
        1,
      ),
    ),
  ]) {
    assert.ok(validAstraInput({ ...x, snippets: ['已获许可的竹编记录'] }))
    assert.doesNotMatch(JSON.stringify(x), /私有|秘密|private.png|未公开/)
    assert.equal(modelFor(x), ASTRA_ID)
  }
  assert.match(projectBrief([batch[3]], { pending: [] }).question, /单局/)
  assert.match(projectBrief([batch[0]], { pending: [] }).question, /首批/)
})
test('逐章建议采纳新建复核版本，参数变化后清理旧建议和过期批准', () => {
  const execution = { model: 'GPT-6.3 Astra', sections: [['核实', '建议']] }
  const prior = {
    revision: 2,
    sampleDecision: { ref: 'v2' },
    finalDecision: { ref: 'v2' },
  }
  const next = revise(prior, { execution }, '测试')
  assert.equal(next.revision, 3)
  assert.equal(next.finalDecision, null)
  assert.equal(next.sampleDecision, null)
  assert.equal(next.execution.model, execution.model)
  for (const x of [
    { issue: 0 },
    { pricing: { qty: 120 } },
    { notes: { x: { title: '修改', text: '工艺' } } },
  ]) {
    assert.equal(revise(next, x, '测试').execution, null)
  }
})

test('云端模型请求拒绝全部跳转，不跟随地址、不回显地址或服务端凭证', async (t) => {
  const spy = t.mock.method(globalThis, 'fetch', async (url, args) => {
    assert.equal(url, 'https://api.openai.com/v1/responses')
    assert.equal(args.redirect, 'manual')
    return Response.redirect('https://redirect.invalid/test-private', 307)
  })
  const { env, ask } = await testAstra()
  env.OPENAI_API_KEY = 'test-only'
  const res = await ask()
  assert.equal(res.status, 502)
  const data = await res.text()
  assert.match(data, /跳转/)
  assert.doesNotMatch(data, /redirect.invalid|test-private|test-only/)
  assert.equal(spy.mock.callCount(), 1)
})
