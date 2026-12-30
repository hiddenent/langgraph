import type { Draw } from '../data/schema'
import type { ModelConfig } from './types'

const minMax = (v: number[]) => {
  const lo = Math.min(...v)
  const hi = Math.max(...v)
  return v.map((x) => (hi === lo ? 0.5 : (x - lo) / (hi - lo)))
}

/**
 * draws[0..end-1]만 보고 번호 1~45의 선택 확률(합 1)을 만든다.
 * end 이후의 회차는 절대 읽지 않는다(look-ahead bias 방지).
 */
export function numberProbabilities(draws: Draw[], end: number, m: ModelConfig): number[] {
  const freq = new Array<number>(45).fill(0)
  for (let i = Math.max(0, end - m.window); i < end; i++) for (const n of draws[i].numbers) freq[n - 1]++

  const gap = new Array<number>(45).fill(end) // 한 번도 안 나온 번호 = 전체 이력 길이
  let remaining = 45
  for (let i = end - 1; i >= 0 && remaining > 0; i--)
    for (const n of draws[i].numbers)
      if (gap[n - 1] === end) {
        gap[n - 1] = end - 1 - i
        remaining--
      }

  const f = minMax(freq)
  const g = minMax(gap)
  const hw = Math.abs(m.hotCold) / 100
  const gw = m.gapWeight / 100
  const total = hw + gw
  const uniform = 1 / 45
  if (total === 0) return new Array<number>(45).fill(uniform)

  // 0.05의 바닥값: 어떤 번호도 확률 0이 되지 않게 한다.
  const score = f.map((fi, i) => {
    const signal = (hw * (m.hotCold >= 0 ? fi : 1 - fi) + gw * g[i]) / total
    return Math.pow(signal + 0.05, m.concentration)
  })
  const sum = score.reduce((a, b) => a + b, 0)
  // 가중치 총량이 작으면 모델의 영향도 작아진다.
  const strength = Math.min(1, total) * (1 - m.randomRatio / 100)
  return score.map((s) => (1 - strength) * uniform + (strength * s) / sum)
}
