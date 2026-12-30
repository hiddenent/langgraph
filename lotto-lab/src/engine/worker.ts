import type { Draw } from '../data/schema'
import { runBacktest } from './backtest'
import type { SimConfig, SimResult } from './types'

export type WorkerMessage =
  | { type: 'progress'; value: number }
  | { type: 'done'; result: SimResult }
  | { type: 'error'; message: string }

const post = (m: WorkerMessage) => self.postMessage(m)

self.onmessage = (e: MessageEvent<{ draws: Draw[]; config: SimConfig }>) => {
  try {
    const result = runBacktest(e.data.draws, e.data.config, (value) => post({ type: 'progress', value }))
    post({ type: 'done', result })
  } catch (err) {
    post({ type: 'error', message: err instanceof Error ? err.message : String(err) })
  }
}
