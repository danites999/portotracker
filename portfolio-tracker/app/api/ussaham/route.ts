import { NextResponse } from 'next/server'
import { fetchYahoo, batasi } from '@/lib/yahoo'

export async function GET(req: Request) {
  const kode = Array.from(
    new Set(
      (new URL(req.url).searchParams.get('kode') || '')
        .split(',')
        .map(s => s.trim().toUpperCase())
        .filter(k => /^[A-Z0-9.-]{1,10}$/.test(k)),
    ),
  ).slice(0, 30)

  const harga: Record<string, number> = {}
  const gagal: string[] = []

  await batasi(kode, async k => {
    try {
      const j = await fetchYahoo(`/v8/finance/chart/${encodeURIComponent(k.replace('.', '-'))}?interval=1d&range=1d`, 120)
      const p = j?.chart?.result?.[0]?.meta?.regularMarketPrice
      if (typeof p !== 'number') throw 0
      harga[k] = p
    } catch {
      gagal.push(k)
    }
  })

  return NextResponse.json(
    { harga, gagal, waktu: new Date().toISOString() },
    { headers: { 'Cache-Control': 's-maxage=60, stale-while-revalidate=120' } },
  )
}
