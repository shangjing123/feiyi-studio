export function reviewTopics(digital) {
  return digital
    ? [
        ['工艺转译', '请说明如何请工坊核查游戏中的手势和传统工艺是否相符'],
        [
          '操作难度',
          '设计一次真机试玩，观察新手在哪一步卡住，并说明要记录什么',
        ],
      ]
    : [
        ['工艺保留', '说明如何请工坊对照纹样和样品核查关键工艺是否被保留'],
        ['工时与报价', '说明如何通过现场试做记录工时，再向工坊核对成本'],
      ]
}
export function reviewPrompts(topics, content) {
  const ref =
    content.length > 530
      ? content.slice(0, 300) + '\n' + content.slice(-230)
      : content
  return topics.map(
    ([, action]) =>
      ref +
      '\n任务：' +
      action +
      '。只写一句建议，40至65字，写清具体操作与记录。不要标题、编号或代人下结论，不得编造数字。',
  )
}
export function reviewSentence(raw) {
  const sentences = raw.split('\n').map((s) =>
    s
      .trim()
      .replace(/^[-•\d.、)\s]+/, '')
      .replace(/^(?:验证方法|核实建议|建议|操作步骤|方法)[：:]\s*/, ''),
  )
  const sentence = sentences
    .map((s) => s.match(/^(.{10,}?[。！？])/u)?.[1])
    .filter(Boolean)
    .find(
      (s) =>
        !/(?:批准|同意量产|保证盈利|检测合格|已获授权|已经通过|可以投产)/.test(
          s,
        ),
    )
  if (!sentence)
    throw Error('审读结果缺少完整的核实建议，请精简参考内容后重试。')
  return sentence
}
