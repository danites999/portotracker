// Helper server untuk mengambil data chart Yahoo Finance dengan fallback domain dan batas konkurensi.
const HOSTS = ['https://query1.finance.yahoo.com', 'https://query2.finance.yahoo.com']
const HEADERS = { 'User-Agent': 'Mozilla/5.0' }

export async function fetchYahooChart(symbol: string, query: string, revalidate = 120): Promise<any | null> {
  const path = `/v8/finance/chart/${encodeURIComponent(symbol)}?${query}`
  for (const host of HOSTS) {
    try {
      const res = await fetch(`${host}${path}`, {
        headers: HEADERS,
        signal: AbortSignal.timeout(8000),
        next: { revalidate },
      })
      if (!res.ok) continue
      const json = await res.json()
      const result = json?.chart?.result?.[0]
      if (result) return result
    } catch {
      // Lanjut mencoba host cadangan berikutnya
    }
  }
  return null
}

// Menjalankan tugas async secara paralel dengan batas jumlah worker bersamaan (mencegah HTTP 429).
export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T, index: number) => Promise<R>): Promise<R[]> {
  if (!items.length) return []
  const out = new Array<R>(items.length)
  let nextIdx = 0
  const workers = Array.from({ length: Math.min(Math.max(1, limit), items.length) }, async () => {
    while (nextIdx < items.length) {
      const i = nextIdx++
      out[i] = await fn(items[i], i)
    }
  })
  await Promise.all(workers)
  return out
}
