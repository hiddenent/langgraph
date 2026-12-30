import type { Draw, Rank } from '../data/schema'
import { cumulative, evaluate, sampleGame } from './game'
import { numberProbabilities } from './model'
import { mulberry32 } from './rng'
import { theory } from './theory'
import { GAME_PRICE, type ArmResult, type SimConfig, type SimResult } from './types'

export function quantile(sorted: ArrayLike<number>, q: number): number {
  const pos = (sorted.length - 1) * q
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}

export function runBacktest(draws: Draw[], config: SimConfig, onProgress?: (p: number) => void): SimResult {
  const started = Date.now()
  const { testDraws, gamesPerDraw, trials, prizes, seed } = config
  const first = draws.length - testDraws
  if (first < config.model.window)
    throw new Error(`데이터가 부족합니다. 최소 ${testDraws + config.model.window}회차가 필요합니다.`)

  // 회차별 확률은 시행과 무관하므로 한 번만 계산한다.
  const strategyCdf = Array.from({ length: testDraws }, (_, d) =>
    cumulative(numberProbabilities(draws, first + d, config.model)),
  )
  const uniformCdf = cumulative(new Array<number>(45).fill(1 / 45))

  const arms = [0, 1].map((a) => ({
    rand: mulberry32(seed + a * 7919),
    cum: new Float64Array(trials * testDraws), // [d * trials + t] = 누적 당첨금
    wins: [0, 0, 0, 0, 0],
    singleWins: [0, 0, 0, 0, 0],
    matches: 0,
    perDraw: new Float64Array(testDraws), // 회차별 일치 개수 합
  }))

  const game = new Array<number>(6)
  for (let t = 0; t < trials; t++) {
    arms.forEach((arm, a) => {
      let total = 0
      for (let d = 0; d < testDraws; d++) {
        const draw = draws[first + d]
        const cdf = a === 0 ? strategyCdf[d] : uniformCdf
        for (let g = 0; g < gamesPerDraw; g++) {
          const { matches, rank } = evaluate(sampleGame(cdf, arm.rand, game), draw)
          arm.matches += matches
          arm.perDraw[d] += matches
          if (rank) {
            total += draw.prizes?.[rank] ?? prizes[rank as Rank]
            arm.wins[rank - 1]++
            if (t === 0) arm.singleWins[rank - 1]++
          }
        }
        arm.cum[d * trials + t] = total
      }
    })
    if (onProgress && (t % 5 === 4 || t === trials - 1)) onProgress((t + 1) / trials)
  }

  const spent = testDraws * gamesPerDraw * GAME_PRICE
  const roiAt = (prize: number, d: number) => prize / ((d + 1) * gamesPerDraw * GAME_PRICE) - 1

  const summarize = (arm: (typeof arms)[number]): ArmResult => {
    const offset = (testDraws - 1) * trials
    const finalRois = Array.from({ length: trials }, (_, t) => arm.cum[offset + t] / spent - 1)
    const sorted = [...finalRois].sort((a, b) => a - b)
    return {
      single: { wins: arm.singleWins, spent, prize: arm.cum[offset], roi: finalRois[0] },
      avgWins: arm.wins.map((w) => w / trials),
      medianRoi: quantile(sorted, 0.5),
      meanRoi: sorted.reduce((a, b) => a + b, 0) / trials,
      p10Roi: quantile(sorted, 0.1),
      p90Roi: quantile(sorted, 0.9),
      meanMatches: arm.matches / (trials * testDraws * gamesPerDraw),
      finalRois,
    }
  }

  const [s, c] = arms
  const curve = Array.from({ length: testDraws }, (_, d) => {
    const med = (arm: typeof s) => quantile(arm.cum.slice(d * trials, (d + 1) * trials).sort(), 0.5)
    return {
      round: draws[first + d].round,
      strategy: roiAt(med(s), d) * 100,
      control: roiAt(med(c), d) * 100,
      strategySingle: roiAt(s.cum[d * trials], d) * 100,
      controlSingle: roiAt(c.cum[d * trials], d) * 100,
    }
  })

  const strategy = summarize(s)
  const control = summarize(c)
  const beatRate =
    strategy.finalRois.reduce((n, r, t) => n + (r > control.finalRois[t] ? 1 : r === control.finalRois[t] ? 0.5 : 0), 0) /
    trials

  // 불확실성의 원천은 "어떤 회차가 나왔는가"이므로 회차 단위로 표준오차를 낸다.
  const diff = Array.from({ length: testDraws }, (_, d) => (s.perDraw[d] - c.perDraw[d]) / (trials * gamesPerDraw))
  const mean = diff.reduce((a, b) => a + b, 0) / testDraws
  const variance = diff.reduce((a, b) => a + (b - mean) ** 2, 0) / (testDraws - 1)

  return {
    config,
    strategy,
    control,
    curve,
    beatRate,
    matchDiff: { mean, ci95: 1.96 * Math.sqrt(variance / testDraws) },
    theory: theory(prizes, testDraws * gamesPerDraw),
    elapsedMs: Date.now() - started,
  }
}
