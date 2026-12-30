import type { Draw, Rank } from '../data/schema'

export function cumulative(probs: number[]): Float64Array {
  const cdf = new Float64Array(probs.length)
  let acc = 0
  for (let i = 0; i < probs.length; i++) cdf[i] = acc += probs[i]
  return cdf
}

/** 가중 비복원 추출 6개(중복이 나오면 다시 뽑는다). out에 1~45를 채운다. */
export function sampleGame(cdf: Float64Array, rand: () => number, out: number[]): number[] {
  const total = cdf[cdf.length - 1]
  let lo32 = 0 // 번호 1~32 사용 여부 비트
  let hi13 = 0 // 번호 33~45
  for (let k = 0; k < 6; ) {
    const x = rand() * total
    let lo = 0
    let hi = cdf.length - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (cdf[mid] > x) hi = mid
      else lo = mid + 1
    }
    const bit = 1 << (lo & 31)
    if (lo < 32 ? lo32 & bit : hi13 & bit) continue
    if (lo < 32) lo32 |= bit
    else hi13 |= bit
    out[k++] = lo + 1
  }
  return out
}

export function rankOf(matches: number, hasBonus: boolean): Rank | 0 {
  if (matches === 6) return 1
  if (matches === 5) return hasBonus ? 2 : 3
  if (matches === 4) return 4
  if (matches === 3) return 5
  return 0
}

export function evaluate(game: number[], draw: Draw) {
  let matches = 0
  let hasBonus = false
  for (const n of game) {
    if (draw.numbers.includes(n)) matches++
    else if (n === draw.bonus) hasBonus = true
  }
  return { matches, rank: rankOf(matches, hasBonus) }
}
