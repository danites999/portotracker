export interface TitikYahoo {
  t: string
  v: number
}

const HOSTS = ['https://query1.finance.yahoo.com', 'https://query2.finance.yahoo.com']
const UA = 'Mozilla/5.0 (compatible; PortfolioTracker/1.0)'

let aktif = 0
const antrean: (() => void)[] = []
const MAKS_KONKUREN = 4

async function denganBatas<T>(fn: () => Promise<T>): Promise<T> {
  if (aktif >= MAKS_KONKUREN) {
    await new Promise<void>(resolve => antrean.push(resolve))
  }
  aktif++
  try {
    return await fn()
  } finally {
    aktif--
    const lanjut = antrean.shift()
    if (lanjut) lanjut()
  }
}

export async function fetchYahooChart(
  symbol: string,
  range = '5d',
  interval = '1d',
): Promise<any | null> {
  return denganBatas(async () => {
    const path = `/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}`

    for (const host of HOSTS) {
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 8000)
      try {
        const res = await fetch(`${host}${path}`, {
          headers: { 'User-Agent': UA, Accept: 'application/json' },
          cache: 'no-store',
          signal: ctrl.signal,
        })
        if (res.status === 429 || !res.ok) continue
        const json = await res.json()
        const result = json?.chart?.result?.[0]
        if (result) return result
      } catch {
        // Coba host cadangan berikutnya
      } finally {
        clearTimeout(timer)
      }
    }

    return null
  })
}

export async function yahooQuote(symbol: string): Promise<number> {
  const result = await fetchYahooChart(symbol, '5d', '1d')
  if (!result) return 0

  const metaPrice = Number(result.meta?.regularMarketPrice)
  if (Number.isFinite(metaPrice) && metaPrice > 0) return metaPrice

  const closes: any[] = result.indicators?.quote?.[0]?.close || []
  for (let i = closes.length - 1; i >= 0; i--) {
    const v = Number(closes[i])
    if (Number.isFinite(v) && v > 0) return v
  }
  return 0
}

export async function yahooSeries(symbol: string, range = '2y'): Promise<TitikYahoo[]> {
  const result = await fetchYahooChart(symbol, range, '1d')
  if (!result) return []

  const timestamps: number[] = result.timestamp || []
  const closes: any[] = result.indicators?.quote?.[0]?.close || []
  const map = new Map<string, number>()

  for (let i = 0; i < timestamps.length; i++) {
    const ts = Number(timestamps[i])
    const val = Number(closes[i])
    if (!Number.isFinite(ts) || !Number.isFinite(val) || val <= 0) continue
    const t = new Date(ts * 1000).toISOString().slice(0, 10)
    map.set(t, val)
  }

  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([t, v]) => ({ t, v }))
}

export const quote = yahooQuote
export const series = yahooSeries
