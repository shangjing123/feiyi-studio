// Normalize spoken quantities without changing the user's original brief.
const digits = Object.fromEntries(
  Array.from('零一二三四五六七八九', (c, n) => [c, n]),
)
const units = { 十: 10, 百: 100, 千: 1000, 万: 10000 }
export function quantities(brief) {
  return brief
    .normalize('NFKC')
    .replace(/(\d),(?=\d{3}\b)/g, '$1')
    .replace(
      /([两零〇一二三四五六七八九十百千万]+)(?=\s*(?:件|套|张|份|枚|只|个|款成品|元|块|以内)|[，。,.！!、\s]|$)/g,
      (raw, chars, index, s) => {
        if (
          /[\d.]/.test(s[index - 1] || '') ||
          !/[零〇一二三四五六七八九两十]/.test(chars)
        )
          return raw
        let total = 0,
          block = 0,
          num = 0
        for (const ch of chars.replaceAll('两', '二').replaceAll('〇', '零')) {
          if (ch in digits) num = num * 10 + digits[ch]
          else if (ch === '万') {
            total += (block + num || 1) * 10000
            block = 0
            num = 0
          } else {
            block += (num || 1) * units[ch]
            num = 0
          }
        }
        return String(total + block + num)
      },
    )
}
