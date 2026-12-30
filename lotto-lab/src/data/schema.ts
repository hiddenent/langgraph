export type Rank = 1 | 2 | 3 | 4 | 5

/** 한 회차. numbers는 1~45의 서로 다른 6개(오름차순), bonus는 나머지 중 1개. */
export interface Draw {
  round: number
  date: string // YYYY-MM-DD
  numbers: number[]
  bonus: number
  /** 회차별 1게임당 당첨금(원). 없으면 설정의 가정 당첨금을 쓴다. */
  prizes?: Partial<Record<Rank, number>>
}

export interface DrawDataset {
  schemaVersion: 1
  source: 'synthetic' | 'imported'
  draws: Draw[] // round 오름차순
}

const isBall = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 45

/** 사용자가 올린 JSON을 검증한다. 잘못되면 이유를 담아 throw. */
export function parseDataset(json: unknown): DrawDataset {
  const draws = (json as { draws?: unknown })?.draws
  if (!Array.isArray(draws) || draws.length === 0) throw new Error('draws 배열이 필요합니다.')
  const parsed = draws.map((raw, i): Draw => {
    const d = raw as Draw
    const where = `draws[${i}]`
    if (!Number.isInteger(d?.round)) throw new Error(`${where}.round는 정수여야 합니다.`)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date)) throw new Error(`${where}.date는 YYYY-MM-DD 형식이어야 합니다.`)
    if (!Array.isArray(d.numbers) || d.numbers.length !== 6 || !d.numbers.every(isBall) || new Set(d.numbers).size !== 6)
      throw new Error(`${where}.numbers는 1~45의 서로 다른 6개여야 합니다.`)
    if (!isBall(d.bonus) || d.numbers.includes(d.bonus)) throw new Error(`${where}.bonus가 올바르지 않습니다.`)
    const prizes = d.prizes
    if (prizes && !Object.values(prizes).every((v) => Number.isFinite(v) && v >= 0))
      throw new Error(`${where}.prizes는 0 이상의 숫자여야 합니다.`)
    return { round: d.round, date: d.date, numbers: [...d.numbers].sort((a, b) => a - b), bonus: d.bonus, prizes }
  })
  parsed.sort((a, b) => a.round - b.round)
  if (parsed.some((d, i) => i > 0 && d.round === parsed[i - 1].round)) throw new Error('round가 중복됩니다.')
  return { schemaVersion: 1, source: 'imported', draws: parsed }
}
