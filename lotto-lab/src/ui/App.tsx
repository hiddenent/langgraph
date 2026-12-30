import { useEffect, useState } from 'react'
import type { DrawDataset } from '../data/schema'
import { generateDataset } from '../data/synthetic'
import { DEFAULT_PRIZES, type SimConfig } from '../engine/types'
import { Builder } from './Builder'
import { Panel, Slider, won } from './common'
import { DataPanel } from './DataPanel'
import { Picks } from './Picks'
import { Results } from './Results'
import { load, save } from './storage'
import { useBacktest } from './useBacktest'

const KEY = 'lotto-lab:config:v1'
const DEFAULT_CONFIG: SimConfig = {
  model: { window: 20, hotCold: 60, gapWeight: 30, randomRatio: 20, concentration: 3 },
  testDraws: 300,
  gamesPerDraw: 5,
  trials: 300,
  seed: 1,
  prizes: DEFAULT_PRIZES,
}

const isConfig = (v: unknown) => {
  const c = v as SimConfig | null
  return !!c && typeof c.model?.window === 'number' && typeof c.trials === 'number' && !!c.prizes
}

export default function App() {
  const [data, setData] = useState<DrawDataset>(() => generateDataset())
  const [config, setConfig] = useState<SimConfig>(() => load(KEY, DEFAULT_CONFIG, isConfig))
  const { run, cancel, reset, progress, result, error } = useBacktest()

  useEffect(() => {
    save(KEY, config)
  }, [config])

  const running = progress !== null
  const maxTest = Math.min(500, data.draws.length - 100)
  const testDraws = Math.min(config.testDraws, maxTest)
  const effective = { ...config, testDraws: testDraws }
  const verified = result !== null && JSON.stringify(result.config.model) === JSON.stringify(config.model)
  const stale = result !== null && JSON.stringify(result.config) !== JSON.stringify(effective)

  const change = (next: SimConfig) => {
    if (running) cancel()
    setConfig(next)
  }

  return (
    <div className="mx-auto max-w-[1400px] p-4">
      <header className="mb-4">
        <h1 className="text-xl font-bold text-slate-50">로또 전략 백테스팅 실험실</h1>
        <p className="text-xs text-slate-400">
          {data.source === 'synthetic' ? '내장 데이터는 가상의 추첨 결과입니다. ' : ''}
          로또는 매회 독립 추첨이라 과거 번호로 다음 번호를 예측할 수 없습니다. 이 도구는 가설을 검증하는 실험용입니다.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
        <aside className="min-w-0 space-y-4">
          <Builder config={config} draws={data.draws} onChange={change} />
          <Panel title="2. 백테스팅 시뮬레이터">
            <div className="space-y-3">
              <Slider label="백테스트 회차" value={testDraws} min={100} max={maxTest} step={10} onChange={(v) => change({ ...config, testDraws: v })} />
              <Slider label="회차당 게임 수" value={config.gamesPerDraw} min={1} max={10} onChange={(v) => change({ ...config, gamesPerDraw: v })} />
              <Slider label="몬테카를로 시행 수" value={config.trials} min={50} max={1000} step={50} onChange={(v) => change({ ...config, trials: v })} />
              <details>
                <summary className="cursor-pointer text-xs text-slate-400">당첨금 가정 (1게임당)</summary>
                <div className="mt-2 space-y-1">
                  {([1, 2, 3, 4, 5] as const).map((r) => (
                    <label key={r} className="flex items-center gap-2 text-xs">
                      <span className="w-6">{r}등</span>
                      <input type="number" min={0} value={config.prizes[r]} onChange={(e) => change({ ...config, prizes: { ...config.prizes, [r]: Math.max(0, Number(e.target.value)) } })} className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono" />
                      <span className="w-28 text-right text-slate-500">{won(config.prizes[r])}</span>
                    </label>
                  ))}
                </div>
              </details>
              {running ? (
                <div>
                  <div className="h-2 overflow-hidden rounded bg-slate-800" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
                    <div className="h-full bg-sky-500" style={{ width: `${progress * 100}%` }} />
                  </div>
                  <button onClick={cancel} className="mt-2 w-full rounded-lg border border-slate-600 py-2 text-sm">취소 ({Math.round(progress * 100)}%)</button>
                </div>
              ) : (
                <button onClick={() => run(data.draws, effective)} className="w-full rounded-lg bg-emerald-600 py-2 text-sm font-semibold text-white hover:bg-emerald-500">
                  ▶ 원클릭 백테스트
                </button>
              )}
              {error && <p className="text-xs text-rose-300">{error}</p>}
            </div>
          </Panel>
          <DataPanel data={data} onLoad={(d) => { reset(); setData(d) }} />
        </aside>

        <main className="min-w-0 space-y-4">
          {stale && <p className="rounded-lg border border-amber-700 px-3 py-2 text-xs text-amber-300">설정이 바뀌었습니다. 아래는 이전 설정의 결과입니다.</p>}
          {result ? (
            <Results result={result} />
          ) : (
            <Panel title="결과">
              <p className="py-16 text-center text-sm text-slate-400">왼쪽에서 모델을 설정하고 “원클릭 백테스트”를 누르세요.</p>
            </Panel>
          )}
          <Picks key={JSON.stringify(config.model) + data.draws.length} draws={data.draws} model={config.model} verified={verified} />
        </main>
      </div>
    </div>
  )
}
