import { mulberry32 } from '../engine/rng'
import type { DrawDataset } from './schema'

/** 시드 고정 가상 데이터. 실제 당첨 번호가 아니며, 모든 번호가 균등 확률이다. */
export function generateDataset(count = 620, seed = 20261226): DrawDataset {
  const rand = mulberry32(seed)
  const last = Date.UTC(2026, 11, 26)
  const draws = Array.from({ length: count }, (_, i) => {
    const pool = Array.from({ length: 45 }, (_, n) => n + 1)
    for (let k = 0; k < 7; k++) {
      const j = k + Math.floor(rand() * (45 - k))
      ;[pool[k], pool[j]] = [pool[j], pool[k]]
    }
    return {
      round: i + 1,
      date: new Date(last - (count - 1 - i) * 7 * 86_400_000).toISOString().slice(0, 10),
      numbers: pool.slice(0, 6).sort((a, b) => a - b),
      bonus: pool[6],
    }
  })
  return { schemaVersion: 1, source: 'synthetic', draws }
}
