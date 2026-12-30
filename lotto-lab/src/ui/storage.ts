import type { ModelConfig } from '../engine/types'

export interface SavedPick {
  id: string
  savedAt: string
  targetRound: number
  games: number[][]
  model: ModelConfig
}

export function load<T>(key: string, fallback: T, valid: (v: unknown) => boolean): T {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
    return valid(v) ? (v as T) : fallback
  } catch {
    return fallback
  }
}

export function save(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
