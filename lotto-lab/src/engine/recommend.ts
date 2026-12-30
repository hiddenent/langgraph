import type { Draw } from '../data/schema'
import { cumulative, sampleGame } from './game'
import { numberProbabilities } from './model'
import { mulberry32 } from './rng'
import type { ModelConfig } from './types'

export function recommend(draws: Draw[], model: ModelConfig, seed: number, games = 5): number[][] {
  const cdf = cumulative(numberProbabilities(draws, draws.length, model))
  const rand = mulberry32(seed)
  return Array.from({ length: games }, () => sampleGame(cdf, rand, new Array<number>(6)).sort((a, b) => a - b))
}
