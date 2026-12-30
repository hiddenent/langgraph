import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Draw } from '../data/schema'
import { numberProbabilities } from '../engine/model'
import type { ModelConfig, SimConfig } from '../engine/types'
import { Panel, SERIES, Slider } from './common'

const PRESETS: [string, ModelConfig][] = [
  ['핫 넘버 추종', { window: 20, hotCold: 80, gapWeight: 0, randomRatio: 20, concentration: 3 }],
  ['콜드 반등', { window: 50, hotCold: -80, gapWeight: 20, randomRatio: 20, concentration: 3 }],
  ['장기 미출현 회귀', { window: 30, hotCold: 0, gapWeight: 90, randomRatio: 10, concentration: 4 }],
  ['완전 무작위', { window: 30, hotCold: 0, gapWeight: 0, randomRatio: 100, concentration: 1 }],
]

export function Builder({ config, draws, onChange }: { config: SimConfig; draws: Draw[]; onChange: (c: SimConfig) => void }) {
  const m = config.model
  const set = (patch: Partial<ModelConfig>) => onChange({ ...config, model: { ...m, ...patch } })
  const probs = useMemo(
    () => numberProbabilities(draws, draws.length, m).map((p, i) => ({ n: i + 1, p: p * 100 })),
    [draws, m],
  )
  const direction = m.hotCold > 0 ? '핫 추종' : m.hotCold < 0 ? '콜드 반등' : '미사용'

  return (
    <Panel title="1. 예측 모델 빌더" sub="슬라이더로 가설을 조합하세요.">
      <div className="mb-4 flex flex-wrap gap-1.5">
        {PRESETS.map(([name, model]) => (
          <button key={name} onClick={() => onChange({ ...config, model })} className="rounded-md border border-slate-700 px-2 py-1 text-xs hover:border-sky-500">
            {name}
          </button>
        ))}
      </div>
      <div className="space-y-3">
        <Slider label="빈도 관찰 구간 (최근 N회차)" value={m.window} min={5} max={100} onChange={(window) => set({ window })} />
        <Slider label="출현 빈도 가중치" value={m.hotCold} min={-100} max={100} step={5} display={`${direction} ${Math.abs(m.hotCold)}`} hint="← 콜드 반등 · 핫 추종 →" onChange={(hotCold) => set({ hotCold })} />
        <Slider label="미출현 기간 가중치 (회귀 가설)" value={m.gapWeight} min={0} max={100} step={5} onChange={(gapWeight) => set({ gapWeight })} />
        <Slider label="완전 무작위 비율" value={m.randomRatio} min={0} max={100} step={5} display={`${m.randomRatio}%`} onChange={(randomRatio) => set({ randomRatio })} />
        <Slider label="집중도" value={m.concentration} min={1} max={6} step={0.5} hint="높을수록 점수 상위 번호에 몰아줍니다." onChange={(concentration) => set({ concentration })} />
      </div>
      <h3 className="mt-4 text-xs text-slate-300">다음 회차 번호별 선택 비중 (%) · 점선 = 균등</h3>
      <div className="h-36">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={probs} margin={{ top: 6, right: 0, bottom: 0, left: -24 }} barCategoryGap={1}>
            <CartesianGrid stroke="#1e293b" vertical={false} />
            <XAxis dataKey="n" tick={{ fill: '#94a3b8', fontSize: 10 }} interval={4} />
            <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
            <Tooltip cursor={{ fill: '#1e293b' }} contentStyle={{ background: '#0f172a', border: '1px solid #334155', fontSize: 12 }} labelFormatter={(n) => `${n}번`} formatter={(v) => [`${Number(v).toFixed(2)}%`, '비중']} />
            <ReferenceLine y={100 / 45} stroke="#94a3b8" strokeDasharray="4 4" />
            <Bar dataKey="p" fill={SERIES.strategy} radius={[2, 2, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  )
}
