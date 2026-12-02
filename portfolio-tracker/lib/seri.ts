import { Aset, Kelas } from './types'

export interface TitikSeri {
  t: string
  v: number
}

export type CacheItem =
  | 'gagal'
  | {
      points: TitikSeri[]
      potong?: boolean
    }

export type Cache = Record<string, CacheItem | undefined>

export function hariIni(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function selisihHari(awal: string, akhir: string): number {
  const t1 = Date.parse(`${awal}T00:00:00Z`)
  const t2 = Date.parse(`${akhir}T00:00:00Z`)
  if (isNaN(t1) || isNaN(t2)) return 0
  return Math.max(0, Math.round((t2 - t1) / 86400000))
}

export function dariApi(k: Kelas): boolean {
  return (
    k === 'saham' ||
    k === 'ussaham' ||
    k === 'crypto' ||
    k === 'forex' ||
    k === 'emas'
  )
}

export function kunciSeri(k: Kelas, a: any): string {
  if (k === 'saham') return `saham:${String(a?.kode || '').toUpperCase()}`
  if (k === 'ussaham') return `ussaham:${String(a?.kode || '').toUpperCase()}`
  if (k === 'crypto') {
    const cid = String(a?.coinId || '').toLowerCase()
    const mt = a?.mata === 'USD' ? 'USD' : 'IDR'
    return `crypto:${cid}:${mt}`
  }
  if (k === 'forex') return `forex:${String(a?.mata || 'USD').toUpperCase()}`
  if (k === 'emas') return 'emas:IDR'
  return `${k}:${a?.id || ''}`
}

export function seriAset(
  k: Kelas,
  a: Aset,
  c: CacheItem | undefined,
  kurs: number,
): TitikSeri[] | null {
  const raw = a as Record<string, any>
  const tglMulai = raw.tanggal || hariIni()
  const tglAkhir = hariIni()
  const rate = kurs > 0 ? kurs : 16000

  if (k === 'properti') {
    const awal = Number(raw.hargaBeli) || 0
    const kini = Number(raw.nilaiSekarang) || awal
    if (awal <= 0) return null
    const hari = Math.max(1, selisihHari(tglMulai, tglAkhir))
    const step = Math.max(1, Math.floor(hari / 30))
    const hasil: TitikSeri[] = []
    const baseMs = Date.parse(`${tglMulai}T00:00:00Z`)
    for (let i = 0; i <= hari; i += step) {
      const rasio = i / hari
      const tgl = new Date(baseMs + i * 86400000).toISOString().slice(0, 10)
      hasil.push({ t: tgl, v: awal + (kini - awal) * rasio })
    }
    if (hasil[hasil.length - 1]?.t !== tglAkhir) {
      hasil.push({ t: tglAkhir, v: kini })
    }
    return hasil
  }

  if (k === 'deposito') {
    const pokok = Number(raw.pokok) || 0
    const bunga = Number(raw.bunga) || 0
    if (pokok <= 0) return null
    const hari = Math.max(1, selisihHari(tglMulai, tglAkhir))
    const step = Math.max(1, Math.floor(hari / 30))
    const hasil: TitikSeri[] = []
    const baseMs = Date.parse(`${tglMulai}T00:00:00Z`)
    for (let i = 0; i <= hari; i += step) {
      const nilai = pokok + pokok * (bunga / 100) * (i / 365) * 0.8
      const tgl = new Date(baseMs + i * 86400000).toISOString().slice(0, 10)
      hasil.push({ t: tgl, v: nilai })
    }
    const nilaiKini = pokok + pokok * (bunga / 100) * (hari / 365) * 0.8
    if (hasil[hasil.length - 1]?.t !== tglAkhir) {
      hasil.push({ t: tglAkhir, v: nilaiKini })
    }
    return hasil
  }

  if (k === 'emas' && Number(raw.hargaManual) > 0) {
    const hBeli = Number(raw.hargaBeli) || 0
    const hKini = Number(raw.hargaManual) || hBeli
    return [
      { t: tglMulai, v: hBeli },
      { t: tglAkhir, v: hKini },
    ]
  }

  if (!c || c === 'gagal' || !Array.isArray(c.points)) return null

  const perluKurs =
    k === 'ussaham' || (k === 'crypto' && raw.mata === 'USD')

  const filtered = c.points
    .filter(p => p.t >= tglMulai)
    .map(p => ({
      t: p.t,
      v: perluKurs ? p.v * rate : p.v,
    }))

  return filtered.length > 0 ? filtered : c.points.map(p => ({
    t: p.t,
    v: perluKurs ? p.v * rate : p.v,
  }))
}

export function ringkas(s: TitikSeri[], max: number): TitikSeri[] {
  if (s.length <= max || max < 2) return s
  const hasil: TitikSeri[] = [s[0]]
  const step = (s.length - 1) / (max - 1)
  for (let i = 1; i < max - 1; i++) {
    hasil.push(s[Math.round(i * step)])
  }
  hasil.push(s[s.length - 1])
  return hasil
}
