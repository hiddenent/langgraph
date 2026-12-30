import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { SimResult } from '../engine/types'
import { Panel, SERIES, pct, won } from './common'

const axis = { fill: '#94a3b8', fontSize: 11 }
const tooltip = { contentStyle: { background: '#0f172a', border: '1px solid #334155', fontSize: 12 }, itemStyle: { color: '#e2e8f0' } }

function histogram(a: number[], b: number[]) {
  // 1등 같은 극단값은 마지막 칸(≥ +100%)에 모은다.
  const lo = -100
  const width = 10
  const bins = Array.from({ length: 21 }, (_, i) => ({ label: i === 20 ? '≥100' : `${lo + i * width}`, strategy: 0, control: 0 }))
  const at = (r: number) => Math.min(20, Math.max(0, Math.floor((r * 100 - lo) / width)))
  for (const r of a) bins[at(r)].strategy += 100 / a.length
  for (const r of b) bins[at(r)].control += 100 / b.length
  return bins
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-[#111826] p-3">
      <div className="text-xs text-slate-400">{label}</div>
      <div className="mt-1 text-2xl font-semibold text-slate-50">{value}</div>
      <div className="mt-1 text-[11px] text-slate-500">{note}</div>
    </div>
  )
}

export function Results({ result }: { result: SimResult }) {
  const [mode, setMode] = useState<'median' | 'single'>('median')
  const { strategy: s, control: c, theory: t, matchDiff, config } = result
  const bins = useMemo(() => histogram(s.finalRois, c.finalRois), [s, c])
  const distinct = Math.abs(matchDiff.mean) > matchDiff.ci95
  const keys = mode === 'median' ? ['strategy', 'control'] : ['strategySingle', 'controlSingle']

  const rows: [string, string, string, string, string, string][] = [
    ...[0, 1, 2, 3, 4].map((i): [string, string, string, string, string, string] => [
      `${i + 1}등 당첨 횟수`,
      String(s.single.wins[i]),
      String(c.single.wins[i]),
      s.avgWins[i].toFixed(i < 2 ? 4 : 2),
      c.avgWins[i].toFixed(i < 2 ? 4 : 2),
      t.wins[i].toFixed(i < 2 ? 4 : 2),
    ]),
    ['총 구매액', won(s.single.spent), won(c.single.spent), won(s.single.spent), won(c.single.spent), won(s.single.spent)],
    ['총 당첨금', won(s.single.prize), won(c.single.prize), won((s.meanRoi + 1) * s.single.spent), won((c.meanRoi + 1) * c.single.spent), won((t.roi + 1) * s.single.spent)],
    ['ROI', pct(s.single.roi), pct(c.single.roi), pct(s.meanRoi), pct(c.meanRoi), pct(t.roi)],
  ]

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="전략 ROI (중앙값)" value={pct(s.medianRoi)} note={`80% 구간 ${pct(s.p10Roi, 0)} ~ ${pct(s.p90Roi, 0)}`} />
        <Stat label="무작위 ROI (중앙값)" value={pct(c.medianRoi)} note={`80% 구간 ${pct(c.p10Roi, 0)} ~ ${pct(c.p90Roi, 0)}`} />
        <Stat label="전략이 무작위를 이긴 비율" value={`${(result.beatRate * 100).toFixed(1)}%`} note={`${config.trials}회 시행 · 50%면 동전 던지기`} />
        <Stat label="게임당 일치 개수 차이" value={`${matchDiff.mean >= 0 ? '+' : ''}${matchDiff.mean.toFixed(4)}`} note={`95% CI ±${matchDiff.ci95.toFixed(4)} · 이론 평균 ${t.meanMatches.toFixed(2)}개`} />
      </div>

      <p className={`rounded-lg border px-3 py-2 text-sm ${distinct ? 'border-amber-700 bg-amber-950/40' : 'border-slate-700 bg-slate-900'}`}>
        {distinct
          ? '⚠ 이 구간에서는 무작위와 차이가 보입니다. 다만 추첨은 매회 독립이라 우연일 가능성이 높습니다. 백테스트 회차 수를 바꿔 다시 확인해 보세요.'
          : 'ℹ 판정: 이 전략은 무작위와 통계적으로 구분되지 않습니다.'}{' '}
        이론상 어떤 번호 선택 방식이든 당첨 확률은 같습니다.
      </p>

      <Panel title="누적 수익률 비교" sub={mode === 'median' ? '회차별 누적 ROI의 시행 중앙값' : '1회 실행의 누적 ROI (당첨 한 번에 크게 튑니다)'}>
        <div className="mb-2 flex gap-1.5">
          {(['median', 'single'] as const).map((v) => (
            <button key={v} onClick={() => setMode(v)} className={`rounded-md border px-2 py-1 text-xs ${mode === v ? 'border-sky-500 text-sky-300' : 'border-slate-700'}`}>
              {v === 'median' ? '중앙값' : '1회 실행'}
            </button>
          ))}
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={result.curve} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="#1e293b" vertical={false} />
              <XAxis dataKey="round" tick={axis} minTickGap={40} />
              <YAxis tick={axis} unit="%" width={56} domain={['auto', 'auto']} />
              <Tooltip {...tooltip} labelFormatter={(r) => `${r}회`} formatter={(v) => `${Number(v).toFixed(1)}%`} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <ReferenceLine y={t.roi * 100} stroke={SERIES.theory} strokeDasharray="6 4" label={{ value: '이론 기댓값', fill: '#94a3b8', fontSize: 11, position: 'insideTopRight' }} />
              <Line dataKey={keys[0]} name="내 전략" stroke={SERIES.strategy} strokeWidth={2} dot={false} isAnimationActive={false} />
              <Line dataKey={keys[1]} name="완전 자동(무작위)" stroke={SERIES.control} strokeWidth={2} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      <Panel title="최종 ROI 분포 (몬테카를로)" sub="가로축: ROI 구간 시작값(%) · 세로축: 시행 비율(%)">
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={bins} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={2}>
              <CartesianGrid stroke="#1e293b" vertical={false} />
              <XAxis dataKey="label" tick={axis} />
              <YAxis tick={axis} unit="%" width={48} />
              <Tooltip {...tooltip} cursor={{ fill: '#1e293b' }} labelFormatter={(l) => `ROI ${l}% 구간`} formatter={(v) => `${Number(v).toFixed(1)}%`} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="strategy" name="내 전략" fill={SERIES.strategy} radius={[3, 3, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="control" name="완전 자동(무작위)" fill={SERIES.control} radius={[3, 3, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      <Panel title="상세 성적표" sub={`최근 ${config.testDraws}회차 × ${config.gamesPerDraw}게임 · 게임당 1,000원 · ${(result.elapsedMs / 1000).toFixed(1)}초 소요`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-right text-xs tabular-nums">
            <thead className="text-slate-400">
              <tr>
                {['항목', '전략 1회', '무작위 1회', '전략 평균', '무작위 평균', '이론값'].map((h, i) => (
                  <th key={h} className={`border-b border-slate-700 px-2 py-1.5 font-medium ${i === 0 ? 'text-left' : ''}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r[0]} className="border-b border-slate-800">
                  {r.map((cell, i) => (
                    <td key={i} className={`px-2 py-1.5 ${i === 0 ? 'text-left text-slate-400' : ''}`}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-slate-500">평균 ROI는 드문 1·2등 당첨에 크게 흔들리므로 중앙값과 함께 보세요.</p>
      </Panel>
    </div>
  )
}
