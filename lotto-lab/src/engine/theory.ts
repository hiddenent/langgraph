import type { Rank } from '../data/schema'
import { GAME_PRICE } from './types'

const TOTAL = 8_145_060 // C(45,6)
/** 1~5등 조합 수 */
const COMBOS = [1, 6, 228, 11_115, 182_780]

export function theory(prizes: Record<Rank, number>, games: number) {
  const expected = COMBOS.reduce((s, c, i) => s + (c / TOTAL) * prizes[(i + 1) as Rank], 0)
  return {
    roi: expected / GAME_PRICE - 1,
    meanMatches: (6 * 6) / 45,
    wins: COMBOS.map((c) => (c / TOTAL) * games),
  }
}
