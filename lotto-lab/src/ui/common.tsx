import type { ReactNode } from 'react'

export const SERIES = { strategy: '#3987e5', control: '#d95926', theory: '#94a3b8' }

export const pct = (v: number, digits = 1) => `${v > 0 ? '+' : ''}${(v * 100).toFixed(digits)}%`
export const won = (v: number) => `${Math.round(v).toLocaleString('ko-KR')}원`

export function Panel({ title, sub, children, className = '' }: { title: string; sub?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-xl border border-slate-800 bg-[#111826] p-4 ${className}`}>
      <h2 className="text-sm font-semibold text-slate-100">{title}</h2>
      {sub && <p className="mt-0.5 text-xs text-slate-400">{sub}</p>}
      <div className="mt-3">{children}</div>
    </section>
  )
}

export function Slider(props: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  display?: string
  hint?: string
  onChange: (v: number) => void
}) {
  const { label, value, min, max, step = 1, display, hint, onChange } = props
  return (
    <label className="block">
      <span className="flex justify-between text-xs">
        <span className="text-slate-300">{label}</span>
        <span className="font-mono text-sky-300">{display ?? value}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      {hint && <span className="block text-[11px] text-slate-500">{hint}</span>}
    </label>
  )
}

export function Ball({ n }: { n: number }) {
  const color = n <= 10 ? 'bg-amber-400' : n <= 20 ? 'bg-sky-400' : n <= 30 ? 'bg-rose-400' : n <= 40 ? 'bg-slate-400' : 'bg-lime-400'
  return (
    <span className={`inline-flex h-8 w-8 items-center justify-center rounded-full font-mono text-sm font-bold text-slate-950 ${color}`}>
      {n}
    </span>
  )
}
