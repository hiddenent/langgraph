import type { Rank } from '../data/schema'

export interface ModelConfig {
  window: number // 빈도를 세는 최근 N회차
  hotCold: number // -100(콜드 반등) ~ +100(핫 추종)
  gapWeight: number // 0~100, 미출현 기간(회귀 가설)
  randomRatio: number // 0~100, 완전 무작위 비율
  concentration: number // 1~6, 점수 상위 번호에 몰아주는 정도
}

export interface SimConfig {
  model: ModelConfig
  testDraws: number // 100~500
  gamesPerDraw: number
  trials: number // 몬테카를로 반복 수
  seed: number
  prizes: Record<Rank, number>
}

export const GAME_PRICE = 1000

export const DEFAULT_PRIZES: Record<Rank, number> = {
  1: 2_000_000_000,
  2: 55_000_000,
  3: 1_500_000,
  4: 50_000,
  5: 5_000,
}

export interface RunSummary {
  wins: number[] // index 0 = 1등
  spent: number
  prize: number
  roi: number // (당첨금 - 구매액) / 구매액
}

export interface ArmResult {
  single: RunSummary // 1회 실행(첫 번째 시행)
  avgWins: number[]
  medianRoi: number
  meanRoi: number
  p10Roi: number
  p90Roi: number
  meanMatches: number // 게임당 평균 일치 개수
  finalRois: number[]
}

export interface CurvePoint {
  round: number
  strategy: number // 누적 ROI 중앙값(%)
  control: number
  strategySingle: number
  controlSingle: number
}

export interface SimResult {
  config: SimConfig
  strategy: ArmResult
  control: ArmResult
  curve: CurvePoint[]
  beatRate: number // 같은 시행 번호끼리 비교해 전략이 이긴 비율
  matchDiff: { mean: number; ci95: number } // 게임당 일치 개수 차이(전략-대조군)
  theory: { roi: number; meanMatches: number; wins: number[] }
  elapsedMs: number
}
