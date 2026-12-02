import { NextRequest, NextResponse } from 'next/server'
import { fetchYahooChart, mapLimit } from '@/lib/yahoo'

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get('kode') || ''
  const list = Array.from(
    new Set(
      raw
        .split(',')
        .map(s => s.trim().toUpperCase().replace(/\.JK$/i, ''))
        .filter(s => /^[A-Z0-9]{1,10}$/.test(s)),
    ),
  ).slice(0, 40)

  const harga: Record<string, number> = {}
  const chg: Record<string, number> = {}

  await mapLimit(list, 4, async kode => {
    const res = await fetchYahooChart(`${kode}.JK`, 'interval=1d&range=5d', 60)
    if (!res) return
    const meta = res.meta || {}
    const closes: number[] = (res.indicators?.quote?.[0]?.close || []).filter(
      (n: unknown): n is number => typeof n === 'number' && isFinite(n) && n > 0,
    )
    const last =
      typeof meta.regularMarketPrice === 'number' && meta.regularMarketPrice > 0
        ? meta.regularMarketPrice
        : closes[closes.length - 1]
    if (!last || !isFinite(last)) return

    harga[kode] = last
    const prev =
      typeof meta.chartPreviousClose === 'number' && meta.chartPreviousClose > 0
        ? meta.chartPreviousClose
        : closes.length >= 2
          ? closes[closes.length - 2]
          : 0
    if (prev > 0) {
      chg[kode] = ((last - prev) / prev) * 100
    }
  })

  return NextResponse.json({ harga, chg, waktu: new Date().toISOString() })
}
