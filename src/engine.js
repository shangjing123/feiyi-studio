import { newForms, details, showroom, hasPhysical } from './forms.js'
import { textile, tailored } from './design.js'
import { quantities } from './intent.js'
export const money = (x) =>
  '¥' + x.toLocaleString('zh-CN', { maximumFractionDigits: 2 })
const goods = [
  [
    '随行杯垫',
    '日常实用',
    '杯底防滑，取杯时露出中心花纹，居家和办公都能用。',
    '通勤白领、茶饮爱好者',
    [90, 90, 8],
    78,
    '胡桃木圆托，背贴 1 mm 软木，中心饰面低于杯托面约 1 mm',
    48,
    18,
    26,
    6,
    900,
  ],
  [
    '云窗桌屏',
    '商务礼赠',
    '桌面摆件配可拆底座，翻面可插入姓名卡。',
    '商务礼赠、文化机构',
    [125, 52, 140],
    295,
    '胡桃木框、开槽底座、背部 90 × 54 mm 卡槽与 2 mm 黄铜压圈',
    82,
    42,
    65,
    16,
    1800,
  ],
  [
    '拾光冰箱贴',
    '轻量引流',
    '把地方纹样变成旅行纪念章，多枚可拼成连续图案。',
    '游客、年轻收藏者',
    [48, 48, 7],
    32,
    '阳极铝圆壳、封装软磁背片与防刮底膜',
    34,
    6,
    12,
    3,
    600,
  ],
  [
    '藏书签',
    '阅读文具',
    '以挂坠露出书脊，薄片定位页码，合书后仍可看到图案。',
    '学生、读书会成员',
    [130, 26, 6],
    18,
    '0.5 mm 圆角黄铜书片，尾端通过连接环悬挂圆坠',
    20,
    9,
    15,
    4,
    720,
  ],
]
const games = [
  [
    '指尖造物',
    '工艺体验',
    '工艺模拟',
    '亲子家庭、手作爱好者',
    90,
    '完成三处细节，点亮自己的第一件作品。',
    4,
    8,
    10,
    2,
  ],
  [
    '寻纹记',
    '图案解谜',
    '旋转拼图',
    '学生、解谜玩家',
    60,
    '旋转四块纹样，对齐断开的线条，解锁纹样来历。',
    3,
    5,
    8,
    2,
  ],
  [
    '百色集',
    '创意分享',
    '自由配色',
    '年轻社交用户',
    120,
    '拖动三种颜色到不同分区，生成专属配色海报。',
    3,
    6,
    7,
    1,
  ],
  [
    '匠心节拍',
    '节奏挑战',
    '节奏点击',
    '轻游戏玩家',
    45,
    '跟随工序节奏敲击光圈，连击八次解锁收尾动画。',
    5,
    7,
    12,
    4,
  ],
]
export function plans(
  a,
  mode,
  q,
  rev = 0,
  stamp = null,
  focus = null,
  legacy = false,
) {
  const cheap =
      /低|便宜|不贵|别太高|成本|小批|平价|预算有限|实惠|省钱|经济/.test(q),
    gift = /高端|礼|商务|摆件|桌面|桌屏/.test(q)
  const art = /年轻|学生|日常/.test(q),
    game = /游戏|互动|数字/.test(q)
  const matched = legacy
    ? []
    : showroom.filter((i) => details[i]?.pattern.test(q))
  const pick = hasPhysical(focus)
    ? focus
    : (matched[0] ??
      (/杯垫|茶托/.test(q)
        ? 0
        : /书签|读书/.test(q)
          ? 3
          : /冰箱贴|磁贴/.test(q)
            ? 2
            : gift
              ? 1
              : /书|读/.test(q)
                ? 3
                : cheap || /冰箱/.test(q)
                  ? 2
                  : 0))
  const gamePick = /音乐|节拍|节奏/.test(q)
    ? 7
    : /拼图|解谜/.test(q)
      ? 5
      : /调色|配色/.test(q)
        ? 6
        : 4
  const gameOrder = [gamePick, ...[4, 5, 6, 7].filter((i) => i !== gamePick)]
  const featured = a.featured ||
    [
      [8, 9, 10, 12],
      [12, 15, 11, 10],
      [8, 12, 2, 14],
      [9, 13, 0, 8],
      [11, 14, 1, 3],
    ][a.id] || [8, 15, 3, 11]
  const lineup = [...new Set([...featured, ...showroom])]
  const offset = (rev * (mode === 1 ? 4 : 3)) % lineup.length
  const batch = [...lineup.slice(offset), ...lineup.slice(0, offset)]
  const pinned =
    hasPhysical(focus) || matched.length || /杯垫|书签|冰箱贴|桌屏|磁贴/.test(q)
  const order = [
    ...new Set([
      ...(pinned || (!rev && (gift || cheap || /书|读|冰箱|茶托/.test(q)))
        ? [pick]
        : []),
      ...matched,
      ...batch,
    ]),
  ]
  // Saved projects from the four-product range retain their original comparison.
  const oldOrder = [pick, ...[0, 1, 2, 3].filter((i) => i !== pick)]
  const set =
    legacy && mode !== 2
      ? mode === 1
        ? oldOrder
        : game
          ? [gamePick, pick, gameOrder[1 + (rev % 3)], oldOrder[1]]
          : [pick, oldOrder[1], oldOrder[2 + (rev % 2)], 4 + (rev % 4)]
      : focus === 'all'
        ? showroom
        : mode === 1
          ? order.slice(0, 4)
          : mode === 2
            ? gameOrder
            : game && !hasPhysical(focus)
              ? [gamePick, order[0], gameOrder[1 + (rev % 3)], order[1]]
              : [...order.slice(0, 3), 4 + (rev % 4)]
  if ((mode === 2 || (legacy && mode === 1)) && stamp && rev % 4)
    set.push(...set.splice(0, rev % 4))
  const small = cheap ? 100 : 300
  const generated = set.map((i) => {
    const pre = a.brand + ' · ',
      motif = stamp?.name || a.motifs[(i + rev) % a.motifs.length],
      base = {
        i,
        stamp: stamp || (!a.personal ? textile(a, motif, i, rev) : null),
        a,
        motif,
        q,
        cheap,
        art,
        gift,
        qty:
          Number(
            quantities(q).match(
              /(?:^|[^.0-9])(\d{1,5})\s*(?:份|个|件|套|只|枚|张|款成品)/,
            )?.[1],
          ) || small,
      }
    if (hasPhysical(i)) {
      const [title, pos, sell, target, size, g, part, d, m, h, b, fee] =
        goods[i] || newForms[i - 8]
      const mat = m + ([4, 2, 1, 5, 3][a.id] ?? 0)
      const labor = h + (a.id === 3 ? 8 : a.id === 1 ? 6 : 0)
      const pack = cheap ? Math.ceil(b * 0.65) : gift ? b + 5 : b
      const cost = mat + labor + pack + 4
      const price =
        Math.ceil((cost * (cheap ? 1.85 : gift ? 2.8 : 2.35)) / 10) * 10 - 1
      return {
        ...base,
        name: pre + title,
        pos,
        sell,
        target: art ? '年轻消费群体、' + target.split('、')[1] : target,
        size,
        g,
        part,
        d,
        mat,
        labor,
        pack,
        cost,
        price,
        fee: cheap ? Math.round(fee * 0.7) : fee,
        days: cheap ? 18 : 24,
        link: details[i]
          ? `以${motif}为母稿，在${details[i].zone}呈现宽 ${d} mm 的主纹。`
          : `将${motif}手作样片嵌入直径 ${d} mm 的正面饰区。`,
      }
    }
    const [title, pos, kind, target, sec, sell, ...effort] = games[i - 4]
    if (cheap) effort[1] -= 1
    const budget = effort.map((d, j) => [
      ['玩法策划', 'UI 与原画', 'H5 前端', '音乐音效'][j],
      d,
      [1000, 1200, 1500, 900][j],
      d * [1000, 1200, 1500, 900][j],
    ])
    const action = [
      a.gesture,
      '点击旋转图块，拼出' + motif,
      '把色签拖入' + motif + '的空白区域',
      '跟随「' + a.steps.join('、') + '」的节拍点击',
    ][i - 4]
    return {
      ...base,
      name: pre + title,
      digital: true,
      pos,
      target,
      kind,
      sec,
      sell,
      budget,
      action,
      link: action + '。',
      days: effort[2] + 8,
      cost: budget.reduce((s, r) => s + r[3], 0),
      price: 6,
    }
  })
  return generated.map((p) => tailored(p, rev))
}
export const issues = [
  '定价太高，超出日常消费预算',
  '工序太耗时，良品率低、交期紧',
  '外观偏传统，缺少晒图传播点',
  '第 3 帧操作太难，玩家容易流失',
]
function shapeFor(p, d, price) {
  return (
    details[p.i] &&
    details[p.i].zone + '主纹宽 ' + d + ' mm，定价 ' + money(price)
  )
}
export function change(p, k) {
  const { a, digital: v, cost, days, price, d, pack, labor } = p
  const devRate = v ? p.budget[2][2] : 0
  const list = v
    ? [
        [
          '高清主题 ¥6',
          '高清主题包降至 ¥3。加入试玩入口和付费确认页。',
          devRate,
          1,
          '100 人试玩，主题包转化率 ≥ 8%',
        ],
        [
          '工坊逐帧审校教学动画',
          '工坊只审首尾关键帧，复用矢量路径补间，减少 2 个原画人天。',
          -2400,
          -2,
          '工坊签核全部关键帧，抽测 20 局无错位',
        ],
        [
          '单张固定结算图',
          '增加两款双色海报和自定义题签，新增 2 个设计人天。',
          2400,
          2,
          '100 次结算中至少 20 次保存海报',
        ],
        [
          [
            '第 3 帧需连续描线，超时重来',
            '第 3 帧每次只旋转 90°，超时重来',
            '第 3 帧需瞄准分区，超时重来',
            '第 3 帧按拍误差限 220 ms，超时重来',
          ][p.i - 4],
          [
            '点亮起点即可自动描完一笔',
            '点按图块即可自动转正，正确时亮金框',
            '点击画面按顺序补齐空白分区，填满后可局部改色',
            '按拍容差增至 430 ms，每个拍点最多计一次',
          ][p.i - 4] + '。停顿 3 秒提示，超时保留进度并可加时 30 秒。',
          devRate * 2,
          2,
          '50 名新玩家首轮通过率 ≥ 80%，中途退出率 ≤ 15%',
        ],
      ]
    : [
        [
          shapeFor(p, d, price) || `${d} mm 全幅工艺片，定价 ${money(price)}`,
          `主纹缩至 ${Math.round(d * 0.75)} mm，外圈留白，改牛皮纸套。手工费减 ${money(Math.floor(labor * 0.25))}，包装减 ${money(Math.ceil(pack * 0.32))}。`,
          -Math.floor(labor * 0.25) - Math.ceil(pack * 0.32),
          -2,
          '30 份预订，目标价接受率 ≥ 70%',
        ],
        [
          a.hand,
          '工厂预制定位治具，工坊保留核心手作。先做单一主纹，去除外围辅纹，逐件套规复检。',
          -Math.ceil(labor * 0.2),
          -4,
          '连续两批各 20 件，一次合格率 ≥ 95%',
        ],
        [
          p.motif + '单色外盒',
          '保留主纹，新增撞色可替换背卡与可折叠拍照纸景，包装增加 ¥3。',
          3,
          2,
          '50 位试用者中至少 10 位主动晒图',
        ],
        [
          '溯源卡只讲工序',
          '增加扫码互动样片，第 3 帧改为点按体验并增加自动演示。每件增印费 ¥1，另计演示制作 ¥3,000。',
          1,
          3,
          '20 人扫码试用，第三步独立完成率 ≥ 85%',
        ],
      ]
  const [old, next, delta, time, gate] = list[k]
  const totalChange = v ? delta : delta * p.qty + (k === 3 ? 3000 : 0)
  const previous = v ? cost : cost * p.qty + p.fee
  const revised = previous + totalChange
  return [
    ['修改项', 'V1.0', 'V2.0', '变化'],
    ['执行方式', old, next, issues[k]],
    [
      v ? '开发费' : '单件成本',
      money(cost),
      money(cost + delta),
      (delta > 0 ? '+' : '−') +
        money(Math.abs(delta)) +
        ' / ' +
        ((delta / cost) * 100).toFixed(1) +
        '%',
    ],
    [
      '首期投入',
      money(previous),
      money(revised),
      (totalChange > 0 ? '+' : '−') +
        money(Math.abs(totalChange)) +
        (p.cap && revised > p.cap
          ? '，超出预算 ' + money(revised - p.cap)
          : ''),
    ],
    [
      '周期',
      days + ' 工作日',
      days + time + ' 工作日',
      (time > 0 ? '+' : '') + time + ' 天',
    ],
    [
      '启动条件',
      '保留原版封样',
      gate,
      v ? '先灰度 10%，达标后全量发布' : '先试做 30 件，达标后按原批量复产',
    ],
    ...(!v && k === 0
      ? [
          [
            '零售价',
            money(price),
            money(Math.max(1, Math.floor(price * 0.8))),
            '调整后毛利率 ' +
              (
                (1 - (cost + delta) / Math.max(1, Math.floor(price * 0.8))) *
                100
              ).toFixed(1) +
              '%',
          ],
        ]
      : []),
  ]
}
export function documentData(p) {
  const {
    a,
    name,
    size,
    d,
    part,
    g,
    qty,
    fee,
    mat,
    labor,
    pack,
    cost,
    price,
    days,
    sec,
    budget,
    motif,
    action,
    digital: v,
  } = p
  const shape = p.lantern
    ? {
        ...details[8],
        zone: '透光罩',
        assembly:
          '先固定隔热灯芯，按等分槽就位弧肋，套入可换罩，再旋合顶部压圈。',
        fixture: '0.5 mm 雾面扩散片，外层采用可拆图案套，两端压圈机械锁紧。',
        pad: '灯罩两端各设 20 mm 泡棉护圈，灯芯独立纸仓。',
      }
    : details[p.i]
  const audit = `文化审校由工坊签字。${a.warning}`
  const frames = v
    ? [
        [
          '意境开场',
          `${motif}由暗至明，顶部居中标题，底部进度条与开始键。`,
          '点击开始，首次加载失败可重试。',
          '800 ms 淡入，轻响一声。',
        ],
        [
          '手势教学',
          '上方显示工序名，中央虚线指引，右上角可跳过。',
          action + '，先跟随示范完成一次。',
          '轨迹发光，正确时响木音。',
        ],
        [
          '工艺挑战',
          `顶部 ${sec} 秒倒计时，中央 300 px 操作区，底部撤销与提示。`,
          action +
            (p.i === 7
              ? '。节拍间隔 850 ms，容差 220 ms，超时可重来。'
              : '。命中区外扩 12 px，超时可重来。'),
          '命中泛金光，误触轻震并提示方向。',
        ],
        [
          '成品绽放',
          '中央展示成品，右上角静音，下方查看作品。',
          '按住对比原样，松开恢复，点击查看作品。',
          '600 ms 金粉扩散，和弦上行。',
        ],
        [
          '分享结算',
          `上方个人成绩，中间 3∶4 海报，下方科普「${a.process}」`,
          '长按保存海报，点击再玩清空本局。',
          '印章落下，播放短促盖印声。',
        ],
      ]
    : []
  const intro = [
    ['项目', '执行要求'],
    ['定位', p.pos + ' / ' + p.target + '。' + p.sell],
    ['创作要求', p.q || '从日常应用、礼赠与文化传播探索产品。'],
    [
      '非遗转译',
      a.name +
        ' · ' +
        p.link +
        (p.stamp?.src
          ? (p.stamp.generated
              ? ' 采用参数化创作图样「'
              : ' 采用委托方自备图样「') +
            motif +
            '」，交付前确认图稿出处和使用范围。'
          : ''),
    ],
    ...(a.personal
      ? [
          [
            '使用范围',
            a.internal
              ? '仅限内部验证。暂停商用，先补齐授权。'
              : '按已核准的产品开发范围出样。',
          ],
          [
            '样本核对',
            (a.spec.length
              ? '原资料中涉及 ' +
                a.spec.join('、') +
                '，仅作试样对照，需核实适用工序。'
              : '对照工坊签样核准比例与用色。') +
              (p.refMinutes
                ? ' 原工序约 ' + p.refMinutes + ' 分钟，首批测时后再核价。'
                : ''),
          ],
        ]
      : []),
    ['审核', audit],
  ]
  const sections = v
    ? [
        [
          '产品定位与核心玩法',
          [
            ...intro,
            [
              '玩法',
              `竖屏 H5 · ${p.kind} · 每局 ${sec} 秒。${action}。进度满 100% 解锁${motif}海报。`,
            ],
          ],
        ],
        [
          '核心界面与五帧交互分镜',
          [
            ['帧', '画面与控件', '交互手势', '动效与音效'],
            ...frames.map((r, i) => [i + 1 + ' ' + r[0], ...r.slice(1)]),
          ],
        ],
        [
          '数字资产与美术规范',
          [
            ['资产', '制作标准'],
            [
              '色彩',
              a.colors.join(' / ') +
                '，依次用于底色、层次、描边、高光和强调。按实样校色。',
            ],
            [
              '界面',
              '375 × 812 px 基准，横向留白 20 px，按钮高 48 px，正文字号 16 px。',
            ],
            [
              '动画',
              motif +
                '分底板、轮廓、填色和高光四层。中心设锚点，Spine 分层或 SVG 路径补间，粒子上限 32 个，低性能设备用静态高光。',
            ],
          ],
        ],
        [
          '外包人天与预算',
          [
            ['分工', '人天', '日单价', '小计'],
            ...budget.map((r) => [r[0], r[1], money(r[2]), money(r[3])]),
            [
              '合计',
              budget.reduce((n, r) => n + r[1], 0),
              '并行 ' + days + ' 工作日',
              money(cost),
            ],
          ],
        ],
        [
          '开发排期与异常处理',
          [
            ['节点', '交付内容'],
            ['D3', '策划提交玩法状态图，工坊逐帧核对教学动作。'],
            ['D7', '提交可点原型、主视觉及分层动效样片。'],
            [
              'D' + (days - 3),
              '交付测试包。切后台暂停计时，恢复后倒计时 3 秒继续。',
            ],
            ['D' + days, '修复阻断问题，交付源文件、上线包及回滚说明。'],
          ],
        ],
        [
          '外包团队 PRD 与验收',
          [
            ['验收项', '通过要求'],
            [
              '核心路径',
              '教学、挑战、结算、保存、再玩连续走通 20 局，无进度残留。单局完成后提供 ¥6 高清主题解锁，取消后保留基础海报。',
            ],
            [
              '兼容',
              'iOS Safari 与安卓微信各测 3 台，宽度 320–430 px，首包 ≤ 3 MB，10 Mbps 下 3 秒内可操作，挑战 ≥ 30 fps。',
            ],
            [
              '交付',
              'Figma 组件与五帧原型、SVG / WebP 分层图、动画源文件、WAV 与压缩音频、H5 源码与构建包、埋点字典、授权清单、测试报告。',
            ],
          ],
        ],
      ]
    : [
        [
          '产品视觉与尺寸结构',
          [
            ...intro,
            [
              '净尺寸',
              size.join(' × ') + ' mm（长 × 宽 × 高），净重 ' + g + ' g ± 5%',
            ],
            [
              '装配',
              shape
                ? `${shape.zone}主纹宽 ${d} mm，占产品总宽约 ${Math.round((d * 100) / size[0])}%。${shape.assembly}`
                : `主纹直径 ${d} mm，占正面短边 ${Math.round((100 * d) / Math.min(size[0], p.i === 1 ? size[2] : size[1]))}%。四周留 0.3 mm 装配间隙。`,
            ],
          ],
        ],
        [
          '材料清单与选材规范（BOM）',
          [
            ['部件', '规格', '用量'],
            ['主体', part, '1 套'],
            shape
              ? [
                  '工艺母样',
                  a.bom + '。工坊保留原样，量产以授权图案转译。',
                  '1 份留样',
                ]
              : ['非遗饰片', a.bom, '1 片'],
            [
              '固定辅料',
              shape?.fixture ||
                '0.2 mm 双面胶膜，边缘内缩 0.5 mm，先做贴合测试',
              shape ? '1 组' : '1 片',
            ],
            [
              '表面',
              '主色 ' + a.colors[0] + '，以工坊签字的实物色板为准',
              '1 套色样',
            ],
          ],
        ],
        [
          '六道生产工序',
          [
            ['工序', '责任方', '操作及检查'],
            ['01 图稿', '非遗工坊', `按 ${motif} 提取母稿，确认线条与留白。`],
            ['02 成形', '工厂', part + '，按净尺寸出首样，倒圆去毛刺。'],
            ['03 备料', '非遗工坊', a.bom + '，先做三片色样，编号留存。'],
            ['04 手作', '非遗工坊', a.hand + '，对照母稿全检。'],
            [
              '05 装配',
              '工厂',
              shape?.assembly ||
                '定位夹具对中，压合固定。静置 24 小时后检查翘边。',
            ],
            [
              '06 终检',
              '双方',
              '核对封样、净重与外观，逐件套袋入盒，记录工坊批号。',
            ],
          ],
        ],
        [
          '包装与防损结构',
          [
            ['项目', '设计要求'],
            [
              '外盒',
              (p.i === 12
                ? [254, 60, 45]
                : p.i === 15
                  ? [360, 310, 42]
                  : size.map((x) => x + (p.i === 9 || p.i === 13 ? 60 : 42))
              ).join(' × ') +
                ' mm，' +
                (p.cheap ? '350 g 牛皮卡折盒' : '1.5 mm 灰板裱纸抽屉盒') +
                '。',
            ],
            [
              '内衬',
              shape?.pad ||
                '10 mm 高密度 EVA 定位，正面覆无酸薄纸，四周留出缓冲。装箱后摇动无碰撞。',
            ],
            [
              '溯源卡',
              `「${name}」取意于${a.name}的${motif}。${a.process}愿这件小物，让手艺留在你的日常里。`,
            ],
          ],
        ],
        [
          '成本预算与定价模型',
          [
            ['项目', '金额', '说明'],
            ['打样与工装', money(fee), '首期一次性费用'],
            ['材料', money(mat), '含主体与辅料'],
            ['手工工时', money(labor), '按每小时 ¥60，约 ' + labor + ' 分钟'],
            ['包装', money(pack), '含内衬与卡片'],
            ['装配与质检', '¥4', '含损耗预留'],
            ['单件成本 COGS', money(cost), '不含首期费用'],
            [
              '建议零售价',
              money(price),
              '零售毛利率 ' + (((price - cost) / price) * 100).toFixed(1) + '%',
            ],
            [
              '首批投入',
              money(cost * qty + fee),
              qty + ' 件，含工装，不含税运与渠道费',
            ],
          ],
        ],
        [
          '工厂与工坊对接清单',
          [
            ['节点', '请按以下要求回签'],
            ['D3', '提交分项报价、材料样板和尺寸图，确认批量 ' + qty + ' 件。'],
            ['D7', '交 3 件打样及工序照片，双方各留封样，签字后方可排产。'],
            [
              'D' + (days - 3),
              shape
                ? shape.qc +
                  '抽检 20 件，不足 20 件全检。按签样核对色差和装配，异常批次全筛。'
                : '全检无裂纹、脱落和锐边。抽检 20 件，不足 20 件全检，外形 ±0.5 mm，饰片偏心 ≤0.3 mm，超差整批复筛。',
            ],
            [
              'D' + days,
              '交货并附检验记录、材料批次和追溯编号，异常件 5 个工作日内补齐。',
            ],
          ],
        ],
      ]
  const sop = v
    ? [
        '第 1–2 天用教学动图和结算海报在小红书招募 50 人。第 3–6 天记录开局、第三帧完成和保存事件，第 7 天回访流失玩家。',
        '开局率 ≥ 30%（开局 / 访问）、第三帧通过率 ≥ 80%（完成 / 进入）、海报保存率 ≥ 20%（保存 / 结算）。',
      ]
    : [
        '第 1–2 天将正面图和细节图发布到小红书，标注概念试样。第 3–6 天用两档价格收集意向，第 7 天归类评论并访谈 5 位犹豫者。',
        '点击率 ≥ 5%（点击 / 曝光）、加购意愿 ≥ 15%（愿意购买 / 受访人数）、同一负面反馈占有效评论 ≥ 20% 即优先改款。',
      ]
  if (p.noGlue && !v) {
    sections[1][1][3][1] = '采用可拆压圈、卡槽或缝线机械固定，禁止用胶。'
    sections[2][1][5][2] = p.lantern
      ? shape.assembly
      : p.i === 12
        ? '扇面预留穿线孔，沿扇骨缝合固定，穿钉校正开度。'
        : '预装相配卡槽或缝线，试卸、重装各 3 次，检查松脱与擦伤。'
    sections[0][1][sections[0][1].length - 1][1] = sections[2][1][5][2]
  }
  return { sections, sop, frames }
}
