import { useState } from 'react'
import { parseDataset, type DrawDataset } from '../data/schema'
import { Panel } from './common'

export function DataPanel({ data, onLoad }: { data: DrawDataset; onLoad: (d: DrawDataset) => void }) {
  const [error, setError] = useState('')
  const sample = { schemaVersion: data.schemaVersion, source: data.source, draws: data.draws.slice(-2) }

  const read = async (file?: File) => {
    if (!file) return
    try {
      const next = parseDataset(JSON.parse(await file.text()))
      if (next.draws.length < 200) throw new Error('백테스트에는 최소 200회차가 필요합니다.')
      onLoad(next)
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : '파일을 읽지 못했습니다.')
    }
  }

  return (
    <Panel title="데이터" sub={`${data.source === 'synthetic' ? '가상(합성) 데이터' : '가져온 데이터'} · ${data.draws.length}회차`}>
      <label className="block text-xs text-slate-300">
        같은 형식의 JSON 가져오기
        <input type="file" accept=".json,application/json" onChange={(e) => read(e.target.files?.[0])} className="mt-1 block w-full text-xs" />
      </label>
      {error && <p className="mt-2 text-xs text-rose-300">{error}</p>}
      <details className="mt-3">
        <summary className="cursor-pointer text-xs text-slate-400">JSON 구조 보기 (최근 2회차)</summary>
        <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-950 p-2 text-[11px] text-slate-300">{JSON.stringify(sample, null, 2)}</pre>
      </details>
    </Panel>
  )
}
