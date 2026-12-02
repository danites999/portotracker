import { NextRequest, NextResponse } from 'next/server'
import { fetchYahooChart } from '@/lib/yahoo'

type TitikMentah = [string, number]

function ekstrakSeriYahoo(res: any): TitikMentah[] {
  const ts: unknown[] = res?.timestamp || []
  const closes: unknown[] = res?.indicators?.quote?.[0]?.close || []
  const peta = new Map<string, number>()

  for (let i = 0; i < ts.length; i++) {
    const t = ts[i]
    const c = closes[i]
    if (typeof t !== 'number' || typeof c !== 'number' || !isFinite(c) || c <= 0) continue
    const tgl = new Date(t * 1000).toISOString().slice(0, 10)
    peta.set(tgl, c)
  }

  return Array.from(peta.entries()).sort((a, b) => (a[0] < b[0] ? -1 : 1))
}

function periodParams(dari: string) {
  const awalMs = Date.parse(dari + 'T00:00:00Z')
  const period1 = isFinite(awalMs) ? Math.max(0, Math.floor(awalMs / 1000) - 86400 * 7) : Math.floor(Date.now() / 1000) - 86400 * 365
  const period2 = Math.floor(Date.now() / 1000) + 86400
  return `period1=${period1}&period2=${period2}&interval=1d`
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams
  const kelas = (sp.get('kelas') || '').trim()
  const simbol = (sp.get('simbol') || '').trim()
  const dari = (sp.get('dari') || '').trim()

  if (!kelas || !/^\d{4}-\d{2}-\d{2}$/.test(dari)) {
    return NextResponse.json({ m: [] }, { status: 400 })
  }

  // 1. Cryptocurrency via CoinGecko (maksimal 364 hari untuk tier gratis)
  if (kelas === 'crypto') {
    const id = simbol.toLowerCase()
    if (!/^[a-z0-9\-]{1,60}$/.test(id)) return NextResponse.json({ m: [] }, { status: 400 })
    const awalMs = Date.parse(dari + 'T00:00:00Z')
    const selisihHari = isFinite(awalMs) ? Math.ceil((Date.now() - awalMs) / 864e5) + 3 : 30
    const potong = selisihHari > 364
    const days = Math.min(364, Math.max(2, selisihHari))

    try {
      const r = await fetch(
        `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(id)}/market_chart?vs_currency=idr&days=${days}&interval=daily`,
        { signal: AbortSignal.timeout(8000), next: { revalidate: 300 } },
      )
      if (!r.ok) return NextResponse.json({ m: [] }, { status: 502 })
      const j = await r.json()
      const prices: unknown[] = j?.prices || []
      const peta = new Map<string, number>()
      for (const item of prices) {
        if (!Array.isArray(item) || typeof item[0] !== 'number' || typeof item[1] !== 'number' || item[1] <= 0) continue
        const tgl = new Date(item[0]).toISOString().slice(0, 10)
        peta.set(tgl, item[1])
      }
      const m = Array.from(peta.entries()).sort((a, b) => (a[0] < b[0] ? -1 : 1))
      return NextResponse.json({ m, ...(potong ? { potong: true } : {}) })
    } catch {
      return NextResponse.json({ m: [] }, { status: 502 })
    }
  }

  const q = periodParams(dari)

  // 2. Emas dunia (GC=F dalam USD/troy oz) dikonversi ke IDR/gram memakai USDIDR=X
  if (kelas === 'emas') {
    const [goldRes, kursRes] = await Promise.all([
      fetchYahooChart('GC=F', q, 300),
      fetchYahooChart('USDIDR=X', q, 300),
    ])
    const gold = ekstrakSeriYahoo(goldRes)
    const kurs = ekstrakSeriYahoo(kursRes)
    if (!gold.length) return NextResponse.json({ m: [] }, { status: 502 })

    let idx = 0
    let curKurs = kurs[0]?.[1] || 16200
    const m: TitikMentah[] = gold.map(([tgl, usdOz]) => {
      while (idx < kurs.length && kurs[idx][0] <= tgl) {
        curKurs = kurs[idx][1]
        idx++
      }
      return [tgl, (usdOz * curKurs) / 31.1035]
    })
    return NextResponse.json({ m })
  }

  // 3. Saham IDX, Saham AS / Indeks, dan Valas
  let yahooSymbol = ''
  if (kelas === 'saham') {
    const clean = simbol.toUpperCase().replace(/\.JK$/i, '')
    if (!/^[A-Z0-9]{1,10}$/.test(clean)) return NextResponse.json({ m: [] }, { status: 400 })
    yahooSymbol = `${clean}.JK`
  } else if (kelas === 'ussaham') {
    const clean = simbol.toUpperCase()
    if (!/^[\^A-Z0-9.\-]{1,15}$/.test(clean)) return NextResponse.json({ m: [] }, { status: 400 })
    yahooSymbol = clean
  } else if (kelas === 'forex') {
    const clean = simbol.toUpperCase()
    if (!/^[A-Z]{3}$/.test(clean)) return NextResponse.json({ m: [] }, { status: 400 })
    yahooSymbol = `${clean}IDR=X`
  } else {
    return NextResponse.json({ m: [] }, { status: 400 })
  }

  const res = await fetchYahooChart(yahooSymbol, q, 300)
  if (!res) return NextResponse.json({ m: [] }, { status: 502 })

  return NextResponse.json({ m: ekstrakSeriYahoo(res) })
}
