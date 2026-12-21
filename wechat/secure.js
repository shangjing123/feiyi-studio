import { gcm } from '@noble/ciphers/aes'
import { pbkdf2Async } from '@noble/hashes/pbkdf2'
import { sha256 } from '@noble/hashes/sha256'
import { strToU8, strFromU8 } from 'fflate'
import { bytesToHex } from '@noble/hashes/utils'
export const storage = 'fy7:'
const aad = strToU8('feiyi:wx:7')
export function randomness(n) {
  return new Promise((resolve, reject) => {
    const fail = () => reject(Error('设备不支持安全随机数，请更新微信。'))
    try {
      wx.getUserCryptoManager().getRandomValues({
        length: n,
        success: (r) => {
          const b = new Uint8Array(r.randomValues)
          if (b.length !== n) return fail()
          resolve(b)
        },
        fail,
      })
    } catch {
      fail()
    }
  })
}
export const idFor = (name) =>
  storage +
  bytesToHex(sha256(strToU8(name.trim().normalize('NFKC').toLowerCase())))
export const uid = async () => bytesToHex(await randomness(12))
export const keyFor = async (pass, salt) =>
  pbkdf2Async(sha256, strToU8(pass), salt, {
    c: 600000,
    dkLen: 32,
    asyncTick: 18,
  })
export const pack = (a) => wx.arrayBufferToBase64(a.slice().buffer)
export const unpack = (s) => new Uint8Array(wx.base64ToArrayBuffer(s))
export async function seal(key, salt, state) {
  const iv = await randomness(12),
    clear = strToU8(JSON.stringify(state))
  if (clear.length > 672000) throw Error('本机空间将满，请精简样本或资料。')
  const box = gcm(key, iv, aad).encrypt(clear)
  clear.fill(0)
  return { v: 7, salt: pack(salt), iv: pack(iv), data: pack(box) }
}
export function read(key, file) {
  if (file.v !== 7) throw Error('数据版本不匹配')
  const raw = gcm(key, unpack(file.iv), aad).decrypt(unpack(file.data))
  try {
    return JSON.parse(strFromU8(raw))
  } finally {
    raw.fill(0)
  }
}
