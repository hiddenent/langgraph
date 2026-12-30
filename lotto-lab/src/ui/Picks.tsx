import { useState } from 'react'
import type { Draw } from '../data/schema'
import { recommend } from '../engine/recommend'
import type { ModelConfig } from '../engine/types'
import { Ball, Panel } from './common'
import { load, save, type SavedPick } from './storage'

const KEY = 'lotto-lab:picks:v1'
const LABELS = ['A', 'B', 'C', 'D', 'E']

function Games({ games }: { games: number[][] }) {
  return (
    <ul className="space-y-1.5">
      {games.map((g, i) => (
        <li key={i} className="flex flex-wrap items-center gap-1.5">
          <span className="w-4 font-mono text-xs text-slate-500">{LABELS[i]}</span>
          {g.map((n) => <Ball key={n} n={n} />)}
        </li>
      ))}
    </ul>
  )
}

export function Picks({ draws, model, verified }: { draws: Draw[]; model: ModelConfig; verified: boolean }) {
  const [current, setCurrent] = useState<SavedPick | null>(null)
  const [saved, setSaved] = useState<SavedPick[]>(() => load(KEY, [], Array.isArray))
  const [notice, setNotice] = useState('')
  const nextRound = draws[draws.length - 1].round + 1

  const generate = () => {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0]
    setCurrent({ id: `${Date.now()}-${seed}`, savedAt: new Date().toISOString(), targetRound: nextRound, games: recommend(draws, model, seed), model })
    setNotice('')
  }
  const persist = (next: SavedPick[]) => {
    setSaved(next)
    if (!save(KEY, next)) setNotice('이 브라우저에서는 저장할 수 없어 새로고침하면 사라집니다.')
  }
  const isSaved = current !== null && saved.some((p) => p.id === current.id)

  return (
    <Panel title="3. 이번 주 추천 번호" sub={`검증한 가중치를 그대로 적용해 ${nextRound}회용 5게임을 만듭니다.`}>
      <button onClick={generate} disabled={!verified} className="w-full rounded-lg bg-sky-600 py-2 text-sm font-semibold text-white hover:bg-sky-500 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400">
        5게임 생성
      </button>
      {!verified && <p className="mt-2 text-xs text-amber-300">현재 설정으로 백테스트를 먼저 실행하세요.</p>}
      {current && verified && (
        <div className="mt-3 space-y-2">
          <Games games={current.games} />
          <button onClick={() => persist([current, ...saved].slice(0, 30))} disabled={isSaved} className="rounded-md border border-slate-600 px-3 py-1 text-xs disabled:text-slate-500">
            {isSaved ? '저장됨' : '저장하기'}
          </button>
        </div>
      )}
      {notice && <p className="mt-2 text-xs text-amber-300">{notice}</p>}
      {saved.length > 0 && (
        <div className="mt-4 space-y-3 border-t border-slate-800 pt-3">
          <h3 className="text-xs font-semibold text-slate-300">저장한 번호 ({saved.length})</h3>
          {saved.map((p) => (
            <details key={p.id} className="rounded-lg border border-slate-800 p-2">
              <summary className="cursor-pointer text-xs">{p.targetRound}회 · {new Date(p.savedAt).toLocaleString('ko-KR')}</summary>
              <div className="mt-2 space-y-2">
                <Games games={p.games} />
                <p className="text-[11px] text-slate-500">
                  N={p.model.window} · 빈도 {p.model.hotCold} · 미출현 {p.model.gapWeight} · 무작위 {p.model.randomRatio}% · 집중도 {p.model.concentration}
                </p>
                <button onClick={() => persist(saved.filter((x) => x.id !== p.id))} className="text-xs text-rose-300 underline">삭제</button>
              </div>
            </details>
          ))}
        </div>
      )}
    </Panel>
  )
}
