import { money, change } from './engine.js'
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const table = (r) =>
  '<table>' +
  r
    .map(
      (row, i) =>
        '<tr>' +
        row
          .map((cell) =>
            i ? '<td>' + esc(cell) + '</td>' : '<th>' + esc(cell) + '</th>',
          )
          .join('') +
        '</tr>',
    )
    .join('') +
  '</table>'
export function costing(p) {
  const lines = p.digital
    ? [
        ['工种', '人天', '每日单价（元）', '小计（元）'],
        ...p.budget,
        ['合计', p.budget.reduce((n, r) => n + r[1], 0), '', p.cost],
      ]
    : [
        ['项目', '单件金额（元）', '数量', '首批总额（元）'],
        ['打样工装', p.fee, 1, p.fee],
        ...[
          ['材料', p.mat],
          ['手工', p.labor],
          ['包装', p.pack],
          ['装配质检', 4],
        ].map(([title, v]) => [title, v, p.qty, v * p.qty]),
        ['合计', p.cost, p.qty, p.investment],
        ['建议零售价', p.price, p.qty, p.price * p.qty],
      ]
  return '\ufeff' + lines.map((r) => r.join(',')).join('\r\n')
}
export function handoff(p, sections, sop, k, blocked) {
  const media = p.digital ? 'demo.html' : 'sample.glb'
  const filelist = p.digital
    ? '五帧分镜与试玩原型用于确认交互。可在浏览器单独打开 demo.html，源代码与美术交付范围见第六节。'
    : '外观模型以米为单位，标注尺寸以毫米为单位。请核对模型与标注的差异后再出加工图。'
  const images = Array.from(
    { length: p.digital ? 5 : 1 },
    (_, i) =>
      '<img src="design-' + (i + 1) + '.svg" alt="设计稿 ' + (i + 1) + '">',
  ).join('')
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>${esc(p.name)} · 第三方交接单</title>
 <style>
 *{box-sizing:border-box}body{font:15px/1.75 "PingFang SC","Microsoft Yahei",sans-serif;color:#243041;background:#f8f7f4;margin:0}
 main{max-width:990px;padding:42px;margin:auto;background:white}header{border-top:4px solid #b63b32;border-bottom:1px solid #ddd;padding:28px 0}header img{float:right;border-radius:50%;width:120px;height:120px}
 h1{font:700 34px "Songti SC",serif;margin:12px 0}h2{font-size:20px;margin:30px 0 12px;break-after:avoid}strong{color:#b63b32}
 table{width:100%;border-collapse:collapse}tr{break-inside:avoid}th,td{padding:8px 11px;border:1px solid #dfdfdf;text-align:left;vertical-align:top;overflow-wrap:anywhere}td{white-space:pre-wrap}th{background:#f4f2ee}td:first-child{min-width:93px}
 .images{display:flex;justify-content:center;gap:10px;padding:18px;background:#f6f4ef;margin-bottom:14px;break-inside:avoid}
 .images img{max-width:${p.digital ? '18%' : '85%'}}a,button{font:inherit;display:inline-block;color:#1e3345;text-decoration:none;cursor:pointer;border-radius:5px;padding:6px 12px;border:1px solid #ccc;background:#fff;margin:4px}
 button{background:#203348;color:white}aside{margin:22px 0;padding:15px;background:#f8f4eb}
 @page{size:A4;margin:15mm}@media print{body{background:white;font-size:10pt}main{padding:0}nav{display:none}header img{width:24mm;height:24mm}}
 @media(max-width:620px){main{padding:16px}header img{width:76px;height:76px}h1{font-size:24px}table{font-size:13px}td,th{padding:6px}td:first-child{min-width:60px}}
 </style></head><body><main>
 <header><img src="motif.png" alt="选用纹样"><strong>非遗造物局　 /　${esc(p.a.name)}</strong>
 <h1>${esc(p.name)}</h1>${p.aiModel ? '<strong>含 AI 生成创意，需人工复核。</strong><br>' : ''}${p.digital ? '数字产品外包' : '工坊与工厂'}交接单　·　${k < 0 ? 'V1.0' : 'V1.0 附 V2.0 修订'}　·　${blocked ? '<strong>暂停投产，仅供评审</strong>' : '已登记外部决定，仍须核对原件'}</header>
 <aside>预计首期投入 <b>${money(p.investment)}</b>　 /　周期 <b>${p.days} 个工作日</b>　 /　${p.digital ? '单局 ' + p.sec + ' 秒' : '首批 ' + p.qty + ' 件'}<br>以上为初版测算，需经合作方报价和工坊审校。${k >= 0 ? '本次调整内容与差额见文末建议。' : ''}${filelist}</aside>
 <nav><a href="${media}">${p.digital ? '打开试玩版' : '打开三维模型'}</a><a href="budget.csv">预算估算</a><a href="brief.md">Markdown 原文</a><button onclick="window.print()">打印或存为 PDF</button></nav>
 ${sections.map(([title, rows], i) => `<h2>${i + 1}　${esc(title)}</h2>${i === Number(!!p.digital) ? '<div class="images">' + images + '</div>' : ''}${table(rows)}`).join('')}
 <h2>七天测款</h2>${sop.map((t) => '<p>' + esc(t) + '</p>').join('')}
 ${k >= 0 ? '<h2>V2.0 改良建议</h2>' + table(change(p, k)) : ''}
 <h2>交接确认</h2>
 <p>请逐项确认样稿、材料或平台兼容范围、报价与节点。若方案有修订，以双方最终确认的样件或交互原型为准。</p>
 <p>委托方签字　　　　　　　　　承接方签字　　　　　　　　　复核日期</p></main></body></html>`
}
