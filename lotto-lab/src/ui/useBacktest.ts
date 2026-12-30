import { useCallback, useEffect, useRef, useState } from 'react'
import type { Draw } from '../data/schema'
import type { SimConfig, SimResult } from '../engine/types'
import BacktestWorker from '../engine/worker?worker&inline'
import type { WorkerMessage } from '../engine/worker'

/** 계산은 Web Worker에서 돌려 UI 스레드를 막지 않는다. */
export function useBacktest() {
  const worker = useRef<Worker | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [result, setResult] = useState<SimResult | null>(null)
  const [error, setError] = useState('')

  const cancel = useCallback(() => {
    worker.current?.terminate()
    worker.current = null
    setProgress(null)
  }, [])

  const reset = useCallback(() => {
    cancel()
    setResult(null)
    setError('')
  }, [cancel])

  const run = useCallback(
    (draws: Draw[], config: SimConfig) => {
      cancel()
      setError('')
      setProgress(0)
      const fail = (message: string) => {
        setError(message)
        cancel()
      }
      try {
        const w = new BacktestWorker()
        worker.current = w
        w.onmessage = (e: MessageEvent<WorkerMessage>) => {
          if (e.data.type === 'progress') setProgress(e.data.value)
          else if (e.data.type === 'error') fail(e.data.message)
          else {
            setResult(e.data.result)
            cancel()
          }
        }
        w.onerror = (e) => fail(e.message || '시뮬레이션 워커를 실행하지 못했습니다.')
        w.postMessage({ draws, config })
      } catch {
        fail('시뮬레이션 워커를 실행하지 못했습니다.')
      }
    },
    [cancel],
  )

  useEffect(() => cancel, [cancel])

  return { run, cancel, reset, progress, result, error }
}
