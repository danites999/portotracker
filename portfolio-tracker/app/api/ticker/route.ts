import { NextRequest, NextResponse } from 'next/server'
import { fetchYahooChart, mapLimit } from '@/lib/yahoo'

const DEFAULT_SIMBOL = ['^JKSE', '^JKLQ45', '^GSPC', '^IXIC', 'USDIDR=X', 'GC=F', 'BTC-USD']

const LABEL: Record<string, string> = {
  '^JKSE': 'IHSG',
  '^JKLQ45': 'LQ45',
  '^GSPC': 'S&P 500',
  '^IXIC': 'Nasdaq',
  'USDIDR=X': 'USD/IDR',
  'GC=F': 'Emas (USD/oz)',
  'BTC-USD': 'Bitcoin',
}

export type TickerItem = {
  simbol: string
  nama: string
  harga: number
  chg: number
}

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get('simbol') || ''
  const parsed = raw
    .split(',')
    .map(s => s.trim().toUpperCase())
    .filter(s => /^[\^A-Z0-9.=\-]{1,18}$/.test(s))

  const list = Array.from(new Set(parsed.length ? parsed : DEFAULT_SIMBOL)).slice(0, 25)
  const harga: Record<string, number> = {}
  const chg: Record<string, number> = {}

  const hasil = await mapLimit(list, 4, async (simbol): Promise<TickerItem | null> => {
    const res = await fetchYahooChart(simbol, 'interval=1d&range=5d', 120)
    if (!res) return null
    const meta = res.meta || {}
    const closes: number[] = (res.indicators?.quote?.[0]?.close || []).filter(
      (n: unknown): n is number => typeof n === 'number' && isFinite(n) && n > 0,
    )
    const last =
      typeof meta.regularMarketPrice === 'number' && meta.regularMarketPrice > 0
        ? meta.regularMarketPrice
        : closes[closes.length - 1]
    if (!last || !isFinite(last)) return null

    const prev =
      typeof meta.chartPreviousClose === 'number' && meta.chartPreviousClose > 0
        ? meta.chartPreviousClose
        : closes.length >= 2
          ? closes[closes.length - 2]
          : 0
    const pct = prev > 0 ? ((last - prev) / prev) * 100 : 0

    harga[simbol] = last
    chg[simbol] = pct

    return {
      simbol,
      nama: LABEL[simbol] || simbol.replace(/\.JK$/i, ''),
      harga: last,
      chg: pct,
    }
  })

  const items = hasil.filter((x): x is TickerItem => x !== null)
  return NextResponse.json({ items, harga, chg, waktu: new Date().toISOString() })
}
