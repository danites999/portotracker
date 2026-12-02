// Helper Yahoo Finance dengan cadangan host (query1 -> query2) dan pembatas konkurensi agar terhindar dari HTTP 429.
const HOSTS = ['https://query1.finance.yahoo.com', 'https://query2.finance.yahoo.com']
const HEADERS = { 'User-Agent': 'Mozilla/5.0' }

export async function fetchYahoo(path: string, revalidate = 120): Promise<any> {
  let lastErr: unknown
  for (const host of HOSTS) {
    try {
      const r = await fetch(`${host}${path}`, { headers: HEADERS, next: { revalidate } })
      if (!r.ok) {
        lastErr = new Error(`yahoo ${r.status}`)
        continue
      }
      return await r.json()
    } catch (e) {
      lastErr = e
    }
  }
  throw lastErr || new Error('yahoo gagal')
}

export async function batasi<T, R>(items: T[], fn: (item: T, index: number) => Promise<R>, maks = 5): Promise<R[]> {
  const hasil = new Array<R>(items.length)
  let idx = 0
  const pekerja = async () => {
    while (idx < items.length) {
      const i = idx++
      hasil[i] = await fn(items[i], i)
    }
  }
  await Promise.all(Array.from({ length: Math.min(maks, items.length) }, pekerja))
  return hasil
}
