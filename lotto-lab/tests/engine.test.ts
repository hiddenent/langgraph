import { describe, expect, it } from 'vitest'
import { parseDataset } from '../src/data/schema'
import { generateDataset } from '../src/data/synthetic'
import { runBacktest } from '../src/engine/backtest'
import { evaluate } from '../src/engine/game'
import { numberProbabilities } from '../src/engine/model'
import { recommend } from '../src/engine/recommend'
import { theory } from '../src/engine/theory'
import { DEFAULT_PRIZES, type ModelConfig, type SimConfig } from '../src/engine/types'

const data = generateDataset()
const model: ModelConfig = { window: 20, hotCold: 60, gapWeight: 30, randomRatio: 20, concentration: 3 }
const config: SimConfig = { model, testDraws: 100, gamesPerDraw: 5, trials: 40, seed: 1, prizes: DEFAULT_PRIZES }

describe('data', () => {
  it('generates valid, reproducible draws', () => {
    expect(parseDataset(data).draws).toHaveLength(620)
    expect(generateDataset()).toEqual(data)
  })
  it('rejects a duplicated number', () => {
    const bad = { draws: [{ round: 1, date: '2026-01-03', numbers: [1, 1, 2, 3, 4, 5], bonus: 7 }] }
    expect(() => parseDataset(bad)).toThrow()
  })
})

describe('engine', () => {
  it('ranks every prize tier', () => {
    const draw = { round: 1, date: '2026-01-03', numbers: [1, 2, 3, 4, 5, 6], bonus: 7 }
    const rank = (g: number[]) => evaluate(g, draw).rank
    expect([
      rank([1, 2, 3, 4, 5, 6]),
      rank([1, 2, 3, 4, 5, 7]),
      rank([1, 2, 3, 4, 5, 8]),
      rank([1, 2, 3, 4, 8, 9]),
      rank([1, 2, 3, 8, 9, 10]),
      rank([1, 2, 8, 9, 10, 11]),
    ]).toEqual([1, 2, 3, 4, 5, 0])
  })
  it('never looks at the target draw or later', () => {
    const future = data.draws.map((d, i) => (i >= 300 ? { ...d, numbers: [1, 2, 3, 4, 5, 6] } : d))
    expect(numberProbabilities(future, 300, model)).toEqual(numberProbabilities(data.draws, 300, model))
  })
  it('returns a distribution, uniform at 100% random', () => {
    const p = numberProbabilities(data.draws, 300, model)
    expect(p.reduce((a, b) => a + b)).toBeCloseTo(1)
    for (const v of numberProbabilities(data.draws, 300, { ...model, randomRatio: 100 })) expect(v).toBeCloseTo(1 / 45)
  })
  it('computes the theoretical ROI', () => {
    expect(theory(DEFAULT_PRIZES, 1).roi).toBeCloseTo(-0.4915, 3)
  })
  it('is reproducible, consistent and near the theoretical match rate', () => {
    const a = runBacktest(data.draws, config)
    const b = runBacktest(data.draws, config)
    expect(a.curve).toEqual(b.curve)
    expect(a.strategy.single.spent).toBe(500_000)
    const w = a.strategy.single.wins
    const prize = w.reduce((s, n, i) => s + n * DEFAULT_PRIZES[(i + 1) as 1 | 2 | 3 | 4 | 5], 0)
    expect(a.strategy.single.prize).toBe(prize)
    expect(a.control.meanMatches).toBeCloseTo(0.8, 1)
  })
  it('recommends 5 games of 6 distinct numbers', () => {
    const games = recommend(data.draws, model, 42)
    expect(games).toHaveLength(5)
    for (const g of games) expect(new Set(g).size).toBe(6)
  })
})
