import { NextRequest, NextResponse } from 'next/server'
import { yahooQuote, yahooSeries } from '@/lib/yahoo'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams
  const raw = sp.get('kode') || sp.get('symbols') || ''
  const denganSeri = sp.get('seri') === '1'

  const daftar = Array.from(
    new Set(
      raw
        .split(',')
        .map(s => s.trim().toUpperCase().replace(/\.JK$/i, ''))
        .filter(Boolean),
    ),
  )

  const harga: Record<string, number> = {}
  const seri: Record<string, { points: { t: string; v: number }[] }> = {}

  await Promise.all(
    daftar.map(async kd => {
      const symbol = `${kd}.JK`
      const p = await yahooQuote(symbol)
      if (p > 0) harga[kd] = p

      if (denganSeri) {
        const pts = await yahooSeries(symbol, '2y')
        if (pts.length > 0) seri[kd] = { points: pts }
      }
    }),
  )

  return NextResponse.json({ harga, seri })
}
