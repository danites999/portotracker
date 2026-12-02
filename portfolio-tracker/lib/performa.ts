// Kalkulasi Time-Weighted Return (TWR), CAGR, Max Drawdown, dan perbandingan benchmark.
import { Data, Kelas, hariIni } from './types'
import { Mentah, Titik, TitikTotal, isiHari, selisihHari } from './seri'
import { daftarTerima, mataTerima } from './penerimaan'

export type Periode = '1B' | '3B' | '6B' | 'YTD' | '1T' | 'Semua'
export type Rentang = '1M' | '6M' | 'YTD' | '1Y' | 'ALL'

export const RENTANG: Rentang[] = ['1M', '6M', 'YTD', '1Y', 'ALL']

export type Pt = {
  t: string
  v: number
  m: number
  arus?: number
  realisasi?: number
}

export type BenchDef = {
  id: string
  nama: string
  kelas: Kelas
  simbol: string
}

export const BENCH: BenchDef[] = [
  { id: 'ihsg', nama: 'IHSG', kelas: 'ussaham', simbol: '^JKSE' },
  { id: 'lq45', nama: 'LQ45', kelas: 'ussaham', simbol: '^JKLQ45' },
  { id: 'sp500', nama: 'S&P 500', kelas: 'ussaham', simbol: '^GSPC' },
  { id: 'nasdaq', nama: 'Nasdaq', kelas: 'ussaham', simbol: '^IXIC' },
  { id: 'emas', nama: 'Emas Dunia', kelas: 'emas', simbol: '' },
]

// Peta total penerimaan (dividen, kupon, sewa, staking) per tanggal dalam IDR.
export function penerimaanHarian(d: Data): Record<string, number> {
  const out: Record<string, number> = {}
  const kurs = d.harga.kurs || 1
  const kelasList: Kelas[] = ['saham', 'ussaham', 'reksa', 'crypto', 'properti']
  for (const k of kelasList) {
    for (const a of d[k] || []) {
      const mul = mataTerima(k, a) === 'USD' ? kurs : 1
      for (const tr of daftarTerima(a)) {
        if (!tr.tanggal) continue
        out[tr.tanggal] = (out[tr.tanggal] || 0) + tr.jumlah * mul
      }
    }
  }
  return out
}

// Menghitung tanggal mulai berdasarkan rentang waktu (mendukung 2 atau 3 argumen).
export function tanggalMulai(r: Rentang | Periode, todayOrAwal?: string, awalArg?: string): string {
  const today = awalArg !== undefined && todayOrAwal ? todayOrAwal : hariIni()
  const awal = awalArg !== undefined ? awalArg : todayOrAwal
  if (r === 'ALL' || r === 'Semua') return awal || today
  if (r === 'YTD') {
    const ytd = `${today.slice(0, 4)}-01-01`
    return awal && ytd < awal ? awal : ytd
  }
  const ref = new Date(today + 'T00:00:00Z')
  const bulan =
    r === '1M' || r === '1B'
      ? 1
      : r === '3B'
        ? 3
        : r === '6M' || r === '6B'
          ? 6
          : 12
  ref.setUTCMonth(ref.getUTCMonth() - bulan)
  const batas = ref.toISOString().slice(0, 10)
  return awal && batas < awal ? awal : batas
}

// Memotong deret harian sesuai rentang periode yang dipilih pengguna.
export function potongPeriode(seri: TitikTotal[], periode: Periode): TitikTotal[] {
  if (seri.length <= 1 || periode === 'Semua') return seri
  const batas = tanggalMulai(periode, seri[0].t)
  const f = seri.filter(p => p.t >= batas)
  return f.length >= 2 ? f : seri
}

// Kurva imbal hasil kumulatif (%) memakai Time-Weighted Return (TWR).
// Arus kas eksternal (b.arus) dihitung di awal hari (a.v + b.arus) agar pembelian/penjualan baru
// tidak mendistorsi persentase imbal hasil modal lama.
export function kurvaTwr(seri: Pt[], terima: Record<string, number> = {}): Titik[] {
  if (!seri.length) return []
  let k = 1
  const out: Titik[] = [{ t: seri[0].t, v: 0 }]

  for (let i = 1; i < seri.length; i++) {
    const a = seri[i - 1]
    const b = seri[i]
    const arus = typeof b.arus === 'number' ? b.arus : b.m - a.m
    const inc = terima[b.t] || 0
    const modalEfektif = a.v + arus

    let r = 0
    if (modalEfektif > 1e-6) {
      r = (b.v + inc) / modalEfektif - 1
      if (!isFinite(r) || r <= -1) r = 0
    }
    k *= 1 + r
    out.push({ t: b.t, v: (k - 1) * 100 })
  }
  return out
}

export type RingkasanPerforma = {
  totalPct: number
  cagr: number | null
  maxDd: number
  hari: number
  awal: string
  akhir: string
}

export function ringkasPerforma(kurva: Titik[]): RingkasanPerforma | null {
  if (kurva.length < 2) return null
  const awal = kurva[0].t
  const akhir = kurva[kurva.length - 1].t
  const totalPct = kurva[kurva.length - 1].v
  const hari = Math.max(1, selisihHari(awal, akhir))

  const faktor = 1 + totalPct / 100
  const cagr = hari >= 30 && faktor > 0 ? (Math.pow(faktor, 365 / hari) - 1) * 100 : null

  let puncak = 1
  let maxDd = 0
  for (const p of kurva) {
    const idx = 1 + p.v / 100
    if (idx > puncak) puncak = idx
    const dd = puncak > 0 ? ((idx - puncak) / puncak) * 100 : 0
    if (dd < maxDd) maxDd = dd
  }

  return { totalPct, cagr, maxDd, hari, awal, akhir }
}

// Kompatibilitas untuk komponen app/Performa.tsx
export function hitungPerforma(
  seri: Pt[],
  terima: Record<string, number> = {},
  dgnIncome = true,
  mulai?: string,
) {
  const terpotong = mulai && seri.length > 1 ? seri.filter(p => p.t >= mulai) : seri
  const aktif = terpotong.length >= 2 ? terpotong : seri
  const petaTerima = dgnIncome ? terima : {}

  const kurva = kurvaTwr(aktif, petaTerima)
  const stat = ringkasPerforma(kurva)
  const awalPt = aktif[0]
  const akhirPt = aktif[aktif.length - 1]
  const mulaiEfektif = awalPt?.t || mulai || ''
  const akhirEfektif = akhirPt?.t || ''

  let totalIncome = 0
  if (dgnIncome && mulaiEfektif) {
    for (const [tgl, nom] of Object.entries(terima)) {
      if (tgl > mulaiEfektif && (!akhirEfektif || tgl <= akhirEfektif)) {
        totalIncome += nom
      }
    }
  }

  const selisihUnrealized = awalPt && akhirPt ? akhirPt.v - akhirPt.m - (awalPt.v - awalPt.m) : 0
  const selisihRealisasi =
    awalPt && akhirPt && typeof akhirPt.realisasi === 'number' && typeof awalPt.realisasi === 'number'
      ? akhirPt.realisasi - awalPt.realisasi
      : 0
  const untung = selisihUnrealized + selisihRealisasi + totalIncome

  return {
    mulaiEfektif,
    akhirEfektif,
    pts: kurva,
    kurva,
    seri: kurva,
    twr: stat?.totalPct ?? 0,
    total: stat?.totalPct ?? 0,
    totalPct: stat?.totalPct ?? 0,
    cagr: stat?.cagr ?? null,
    dd: stat?.maxDd ?? 0,
    mdd: stat?.maxDd ?? 0,
    maxDd: stat?.maxDd ?? 0,
    untung,
    laba: untung,
    hari: stat?.hari ?? 0,
    awal: stat?.awal ?? mulaiEfektif,
    akhir: stat?.akhir ?? akhirEfektif,
  }
}

// Menyelaraskan deret harga benchmark ke rentang tanggal kurva portofolio (mulai dari 0%).
export function selaraskanBench(kurva: Titik[], bench: Titik[]): Titik[] {
  if (kurva.length < 2 || bench.length < 2) return []
  const urut = [...bench].sort((a, b) => (a.t < b.t ? -1 : 1))
  let idx = 0
  let cur: number | undefined
  let basis: number | undefined
  const out: Titik[] = []

  for (const p of kurva) {
    while (idx < urut.length && urut[idx].t <= p.t) {
      cur = urut[idx].v
      idx++
    }
    if (cur == null && urut[0] && selisihHari(p.t, urut[0].t) <= 7) {
      cur = urut[0].v
    }
    if (cur != null && cur > 0) {
      if (basis == null) basis = cur
      out.push({ t: p.t, v: ((cur - basis) / basis) * 100 })
    }
  }
  return out
}

export function seriBenchmark(m: Mentah, dariAtauKurva: string | Titik[], sampai = hariIni()): Titik[] {
  if (Array.isArray(dariAtauKurva)) {
    const awal = dariAtauKurva[0]?.t
    const akhir = dariAtauKurva[dariAtauKurva.length - 1]?.t || sampai
    if (!awal) return []
    return selaraskanBench(dariAtauKurva, isiHari(m, awal, akhir))
  }
  const harianBench = isiHari(m, dariAtauKurva, sampai)
  if (harianBench.length < 2) return []
  const basis = harianBench[0].v
  if (!basis || basis <= 0) return []
  return harianBench.map(p => ({ t: p.t, v: ((p.v - basis) / basis) * 100 }))
}

export function gabungPerforma(
  kurva: Titik[] | { pts?: Titik[]; kurva?: Titik[]; seri?: Titik[] },
  bench: Record<string, Titik[]> | { id: string; seri?: Titik[]; pts?: Titik[] }[],
): Record<string, string | number>[] {
  const k = Array.isArray(kurva) ? kurva : kurva.pts || kurva.kurva || kurva.seri || []
  const petaBench: Record<string, Map<string, number>> = {}

  if (Array.isArray(bench)) {
    for (const b of bench) {
      const list = b.seri || b.pts || []
      petaBench[b.id] = new Map(list.map(p => [p.t, p.v]))
    }
  } else {
    for (const [id, list] of Object.entries(bench)) {
      petaBench[id] = new Map(list.map(p => [p.t, p.v]))
    }
  }

  return k.map(p => {
    const val = Number(p.v.toFixed(2))
    const row: Record<string, string | number> = {
      t: p.t,
      porto: val,
      port: val,
      v: val,
    }
    for (const [id, mp] of Object.entries(petaBench)) {
      const v = mp.get(p.t)
      if (v !== undefined) row[id] = Number(v.toFixed(2))
    }
    return row
  })
}
// Kalkulasi Time-Weighted Return (TWR), CAGR, Max Drawdown, dan perbandingan benchmark.
import { Data, Kelas, hariIni } from './types'
import { Mentah, Titik, TitikTotal, isiHari, selisihHari } from './seri'
import { daftarTerima, mataTerima } from './penerimaan'

export type Periode = '1B' | '3B' | '6B' | 'YTD' | '1T' | 'Semua'
export type Rentang = '1M' | '6M' | 'YTD' | '1Y' | 'ALL'

export const RENTANG: Rentang[] = ['1M', '6M', 'YTD', '1Y', 'ALL']

export type Pt = {
  t: string
  v: number
  m: number
  arus?: number
  realisasi?: number
}

export type BenchDef = {
  id: string
  nama: string
  kelas: Kelas
  simbol: string
}

export const BENCH: BenchDef[] = [
  { id: 'ihsg', nama: 'IHSG', kelas: 'ussaham', simbol: '^JKSE' },
  { id: 'lq45', nama: 'LQ45', kelas: 'ussaham', simbol: '^JKLQ45' },
  { id: 'sp500', nama: 'S&P 500', kelas: 'ussaham', simbol: '^GSPC' },
  { id: 'nasdaq', nama: 'Nasdaq', kelas: 'ussaham', simbol: '^IXIC' },
  { id: 'emas', nama: 'Emas Dunia', kelas: 'emas', simbol: '' },
]

// Peta total penerimaan (dividen, kupon, sewa, staking) per tanggal dalam IDR.
export function penerimaanHarian(d: Data): Record<string, number> {
  const out: Record<string, number> = {}
  const kurs = d.harga.kurs || 1
  const kelasList: Kelas[] = ['saham', 'ussaham', 'reksa', 'crypto', 'properti']
  for (const k of kelasList) {
    for (const a of d[k] || []) {
      const mul = mataTerima(k, a) === 'USD' ? kurs : 1
      for (const tr of daftarTerima(a)) {
        if (!tr.tanggal) continue
        out[tr.tanggal] = (out[tr.tanggal] || 0) + tr.jumlah * mul
      }
    }
  }
  return out
}

// Menghitung tanggal mulai berdasarkan rentang waktu (mendukung 2 atau 3 argumen).
export function tanggalMulai(r: Rentang | Periode, todayOrAwal?: string, awalArg?: string): string {
  const today = awalArg !== undefined && todayOrAwal ? todayOrAwal : hariIni()
  const awal = awalArg !== undefined ? awalArg : todayOrAwal
  if (r === 'ALL' || r === 'Semua') return awal || today
  if (r === 'YTD') {
    const ytd = `${today.slice(0, 4)}-01-01`
    return awal && ytd < awal ? awal : ytd
  }
  const ref = new Date(today + 'T00:00:00Z')
  const bulan =
    r === '1M' || r === '1B'
      ? 1
      : r === '3B'
        ? 3
        : r === '6M' || r === '6B'
          ? 6
          : 12
  ref.setUTCMonth(ref.getUTCMonth() - bulan)
  const batas = ref.toISOString().slice(0, 10)
  return awal && batas < awal ? awal : batas
}

// Memotong deret harian sesuai rentang periode yang dipilih pengguna.
export function potongPeriode(seri: TitikTotal[], periode: Periode): TitikTotal[] {
  if (seri.length <= 1 || periode === 'Semua') return seri
  const batas = tanggalMulai(periode, seri[0].t)
  const f = seri.filter(p => p.t >= batas)
  return f.length >= 2 ? f : seri
}

// Kurva imbal hasil kumulatif (%) memakai Time-Weighted Return (TWR).
// Arus kas eksternal (b.arus) dihitung di awal hari (a.v + b.arus) agar pembelian/penjualan baru
// tidak mendistorsi persentase imbal hasil modal lama.
export function kurvaTwr(seri: Pt[], terima: Record<string, number> = {}): Titik[] {
  if (!seri.length) return []
  let k = 1
  const out: Titik[] = [{ t: seri[0].t, v: 0 }]

  for (let i = 1; i < seri.length; i++) {
    const a = seri[i - 1]
    const b = seri[i]
    const arus = typeof b.arus === 'number' ? b.arus : b.m - a.m
    const inc = terima[b.t] || 0
    const modalEfektif = a.v + arus

    let r = 0
    if (modalEfektif > 1e-6) {
      r = (b.v + inc) / modalEfektif - 1
      if (!isFinite(r) || r <= -1) r = 0
    }
    k *= 1 + r
    out.push({ t: b.t, v: (k - 1) * 100 })
  }
  return out
}

export type RingkasanPerforma = {
  totalPct: number
  cagr: number | null
  maxDd: number
  hari: number
  awal: string
  akhir: string
}

export function ringkasPerforma(kurva: Titik[]): RingkasanPerforma | null {
  if (kurva.length < 2) return null
  const awal = kurva[0].t
  const akhir = kurva[kurva.length - 1].t
  const totalPct = kurva[kurva.length - 1].v
  const hari = Math.max(1, selisihHari(awal, akhir))

  const faktor = 1 + totalPct / 100
  const cagr = hari >= 30 && faktor > 0 ? (Math.pow(faktor, 365 / hari) - 1) * 100 : null

  let puncak = 1
  let maxDd = 0
  for (const p of kurva) {
    const idx = 1 + p.v / 100
    if (idx > puncak) puncak = idx
    const dd = puncak > 0 ? ((idx - puncak) / puncak) * 100 : 0
    if (dd < maxDd) maxDd = dd
  }

  return { totalPct, cagr, maxDd, hari, awal, akhir }
}

// Kompatibilitas untuk komponen app/Performa.tsx
export function hitungPerforma(
  seri: Pt[],
  terima: Record<string, number> = {},
  dgnIncome = true,
  mulai?: string,
) {
  const terpotong = mulai && seri.length > 1 ? seri.filter(p => p.t >= mulai) : seri
  const aktif = terpotong.length >= 2 ? terpotong : seri
  const petaTerima = dgnIncome ? terima : {}

  const kurva = kurvaTwr(aktif, petaTerima)
  const stat = ringkasPerforma(kurva)
  const awalPt = aktif[0]
  const akhirPt = aktif[aktif.length - 1]
  const mulaiEfektif = awalPt?.t || mulai || ''
  const akhirEfektif = akhirPt?.t || ''

  let totalIncome = 0
  if (dgnIncome && mulaiEfektif) {
    for (const [tgl, nom] of Object.entries(terima)) {
      if (tgl > mulaiEfektif && (!akhirEfektif || tgl <= akhirEfektif)) {
        totalIncome += nom
      }
    }
  }

  const selisihUnrealized = awalPt && akhirPt ? akhirPt.v - akhirPt.m - (awalPt.v - awalPt.m) : 0
  const selisihRealisasi =
    awalPt && akhirPt && typeof akhirPt.realisasi === 'number' && typeof awalPt.realisasi === 'number'
      ? akhirPt.realisasi - awalPt.realisasi
      : 0
  const untung = selisihUnrealized + selisihRealisasi + totalIncome

  return {
    mulaiEfektif,
    akhirEfektif,
    kurva,
    seri: kurva,
    twr: stat?.totalPct ?? 0,
    total: stat?.totalPct ?? 0,
    totalPct: stat?.totalPct ?? 0,
    cagr: stat?.cagr ?? null,
    dd: stat?.maxDd ?? 0,
    mdd: stat?.maxDd ?? 0,
    maxDd: stat?.maxDd ?? 0,
    untung,
    hari: stat?.hari ?? 0,
    awal: stat?.awal ?? mulaiEfektif,
    akhir: stat?.akhir ?? akhirEfektif,
  }
}

// Menyelaraskan deret harga benchmark ke rentang tanggal kurva portofolio (mulai dari 0%).
export function selaraskanBench(kurva: Titik[], bench: Titik[]): Titik[] {
  if (kurva.length < 2 || bench.length < 2) return []
  const urut = [...bench].sort((a, b) => (a.t < b.t ? -1 : 1))
  let idx = 0
  let cur: number | undefined
  let basis: number | undefined
  const out: Titik[] = []

  for (const p of kurva) {
    while (idx < urut.length && urut[idx].t <= p.t) {
      cur = urut[idx].v
      idx++
    }
    if (cur == null && urut[0] && selisihHari(p.t, urut[0].t) <= 7) {
      cur = urut[0].v
    }
    if (cur != null && cur > 0) {
      if (basis == null) basis = cur
      out.push({ t: p.t, v: ((cur - basis) / basis) * 100 })
    }
  }
  return out
}

export function seriBenchmark(m: Mentah, dariAtauKurva: string | Titik[], sampai = hariIni()): Titik[] {
  if (Array.isArray(dariAtauKurva)) {
    const awal = dariAtauKurva[0]?.t
    const akhir = dariAtauKurva[dariAtauKurva.length - 1]?.t || sampai
    if (!awal) return []
    return selaraskanBench(dariAtauKurva, isiHari(m, awal, akhir))
  }
  const harianBench = isiHari(m, dariAtauKurva, sampai)
  if (harianBench.length < 2) return []
  const basis = harianBench[0].v
  if (!basis || basis <= 0) return []
  return harianBench.map(p => ({ t: p.t, v: ((p.v - basis) / basis) * 100 }))
}

export function gabungPerforma(
  kurva: Titik[] | { kurva?: Titik[]; seri?: Titik[] },
  bench: Record<string, Titik[]> | { id: string; seri: Titik[] }[],
): Record<string, string | number>[] {
  const k = Array.isArray(kurva) ? kurva : kurva.kurva || kurva.seri || []
  const petaBench: Record<string, Map<string, number>> = {}

  if (Array.isArray(bench)) {
    for (const b of bench) {
      petaBench[b.id] = new Map(b.seri.map(p => [p.t, p.v]))
    }
  } else {
    for (const [id, list] of Object.entries(bench)) {
      petaBench[id] = new Map(list.map(p => [p.t, p.v]))
    }
  }

  return k.map(p => {
    const row: Record<string, string | number> = {
      t: p.t,
      porto: Number(p.v.toFixed(2)),
    }
    for (const [id, mp] of Object.entries(petaBench)) {
      const v = mp.get(p.t)
      if (v !== undefined) row[id] = Number(v.toFixed(2))
    }
    return row
  })
}
