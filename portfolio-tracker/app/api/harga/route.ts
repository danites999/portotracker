import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const UA = 'Mozilla/5.0 (compatible; PortfolioTracker/1.0)'

async function fetchJson(url: string, timeoutMs = 8000): Promise<any | null> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      cache: 'no-store',
      signal: ctrl.signal,
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

async function fetchYahooQuote(symbol: string): Promise<number> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=5d&interval=1d`
  const data = await fetchJson(url)
  const result = data?.chart?.result?.[0]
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

async function fetchYahooSeries(
  symbol: string,
  range = '2y',
): Promise<{ t: string; v: number }[]> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=1d`
  const data = await fetchJson(url)
  const result = data?.chart?.result?.[0]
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

interface ReqPayload {
  saham: string[]
  ussaham: string[]
  crypto: string[]
  forex: string[]
  emas: boolean
  seri: string[]
}

function parseList(raw: string | null): string[] {
  if (!raw) return []
  return Array.from(
    new Set(
      raw
        .split(',')
        .map(s => s.trim())
        .filter(Boolean),
    ),
  )
}

async function prosesHarga(reqData: ReqPayload) {
  const harga: Record<string, number> = {}
  const seri: Record<string, { points: { t: string; v: number }[]; potong?: boolean }> = {}

  // 1. Ambil kurs USD -> IDR dan valas lain
  let kursUsd = 0
  const erData = await fetchJson('https://open.er-api.com/v6/latest/USD')
  const rates: Record<string, number> = erData?.rates || {}
  if (Number(rates.IDR) > 0) {
    kursUsd = Number(rates.IDR)
  } else {
    const yUsd = await fetchYahooQuote('USDIDR=X')
    if (yUsd > 0) kursUsd = yUsd
  }
  if (!(kursUsd > 0)) kursUsd = 16000
  harga['forex:USD'] = kursUsd

  for (const mtRaw of reqData.forex) {
    const mt = mtRaw.toUpperCase()
    if (mt === 'IDR') {
      harga['forex:IDR'] = 1
      continue
    }
    if (mt === 'USD') {
      harga['forex:USD'] = kursUsd
      continue
    }
    if (Number(rates[mt]) > 0) {
      harga[`forex:${mt}`] = kursUsd / Number(rates[mt])
    } else {
      const q = await fetchYahooQuote(`${mt}IDR=X`)
      if (q > 0) harga[`forex:${mt}`] = q
    }
  }

  // 2. Saham Indonesia (IDX)
  await Promise.all(
    reqData.saham.map(async kodeRaw => {
      const kd = kodeRaw.toUpperCase().replace(/\.JK$/i, '')
      const p = await fetchYahooQuote(`${kd}.JK`)
      if (p > 0) harga[`saham:${kd}`] = p
    }),
  )

  // 3. Saham AS / ETF
  await Promise.all(
    reqData.ussaham.map(async kodeRaw => {
      const kd = kodeRaw.toUpperCase()
      const p = await fetchYahooQuote(kd)
      if (p > 0) harga[`ussaham:${kd}`] = p
    }),
  )

  // 4. Crypto (CoinGecko)
  if (reqData.crypto.length > 0) {
    const ids = reqData.crypto.map(c => c.toLowerCase()).join(',')
    const cg = await fetchJson(
      `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(ids)}&vs_currencies=idr,usd`,
    )
    if (cg && typeof cg === 'object') {
      for (const cid of reqData.crypto) {
        const key = cid.toLowerCase()
        const idr = Number(cg[key]?.idr)
        const usd = Number(cg[key]?.usd)
        if (idr > 0) {
          harga[`crypto:${key}:IDR`] = idr
          harga[`crypto:${key}`] = idr
        }
        if (usd > 0) {
          harga[`crypto:${key}:USD`] = usd
        }
      }
    }
  }

  // 5. Emas (XAU -> IDR per gram)
  if (reqData.emas) {
    const ozUsd = await fetchYahooQuote('GC=F')
    if (ozUsd > 0) {
      const perGramIdr = (ozUsd / 31.1034768) * kursUsd
      harga['emas:IDR'] = Math.round(perGramIdr)
      harga['emas'] = Math.round(perGramIdr)
    }
  }

  // 6. Riwayat harga historis untuk grafik RingkasanAset
  await Promise.all(
    reqData.seri.map(async kunci => {
      const parts = kunci.split(':')
      const jenis = parts[0]

      if (jenis === 'saham' && parts[1]) {
        const kd = parts[1].toUpperCase().replace(/\.JK$/i, '')
        const pts = await fetchYahooSeries(`${kd}.JK`, '2y')
        if (pts.length > 0) seri[kunci] = { points: pts }
      } else if (jenis === 'ussaham' && parts[1]) {
        const kd = parts[1].toUpperCase()
        const pts = await fetchYahooSeries(kd, '2y')
        if (pts.length > 0) seri[kunci] = { points: pts }
      } else if (jenis === 'forex' && parts[1]) {
        const mt = parts[1].toUpperCase()
        const pts = await fetchYahooSeries(`${mt}IDR=X`, '2y')
        if (pts.length > 0) seri[kunci] = { points: pts }
      } else if (jenis === 'emas') {
        const [ptsGold, ptsUsd] = await Promise.all([
          fetchYahooSeries('GC=F', '2y'),
          fetchYahooSeries('USDIDR=X', '2y'),
        ])
        if (ptsGold.length > 0) {
          const usdMap = new Map(ptsUsd.map(p => [p.t, p.v]))
          let lastRate = kursUsd
          const pts = ptsGold.map(p => {
            const r = usdMap.get(p.t)
            if (r && r > 0) lastRate = r
            return { t: p.t, v: Math.round((p.v / 31.1034768) * lastRate) }
          })
          seri[kunci] = { points: pts }
        }
      } else if (jenis === 'crypto' && parts[1]) {
        const cid = parts[1].toLowerCase()
        const vs = (parts[2] || 'IDR').toLowerCase()
        const cgHist = await fetchJson(
          `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(cid)}/market_chart?vs_currency=${vs}&days=365&interval=daily`,
        )
        const prices: any[] = cgHist?.prices || []
        const map = new Map<string, number>()
        for (const pair of prices) {
          const ts = Number(pair?.[0])
          const val = Number(pair?.[1])
          if (!Number.isFinite(ts) || !Number.isFinite(val) || val <= 0) continue
          const t = new Date(ts).toISOString().slice(0, 10)
          map.set(t, val)
        }
        const pts = Array.from(map.entries())
          .sort((a, b) => a[0].localeCompare(b[0]))
          .map(([t, v]) => ({ t, v }))
        if (pts.length > 0) {
          seri[kunci] = { points: pts, potong: true }
        }
      }
    }),
  )

  return { harga, kurs: kursUsd, seri }
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams
  const payload: ReqPayload = {
    saham: parseList(sp.get('saham')),
    ussaham: parseList(sp.get('ussaham')),
    crypto: parseList(sp.get('crypto')),
    forex: parseList(sp.get('forex')),
    emas: sp.get('emas') === '1' || sp.get('emas') === 'true',
    seri: parseList(sp.get('seri')),
  }

  const hasil = await prosesHarga(payload)
  return NextResponse.json(hasil)
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  const payload: ReqPayload = {
    saham: Array.isArray(body.saham) ? body.saham.map(String) : [],
    ussaham: Array.isArray(body.ussaham) ? body.ussaham.map(String) : [],
    crypto: Array.isArray(body.crypto) ? body.crypto.map(String) : [],
    forex: Array.isArray(body.forex) ? body.forex.map(String) : [],
    emas: Boolean(body.emas),
    seri: Array.isArray(body.seri) ? body.seri.map(String) : [],
  }

  const hasil = await prosesHarga(payload)
  return NextResponse.json(hasil)
}
