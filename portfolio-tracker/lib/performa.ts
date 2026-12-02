// Kalkulasi Time-Weighted Return (TWR), CAGR, Max Drawdown, dan perbandingan benchmark.
import { Data, Kelas, hariIni } from './types'
import { Titik, TitikTotal, selisihHari } from './seri'
import { daftarTerima, mataTerima } from './penerimaan'

export type Periode = '1B' | '3B' | '6B' | 'YTD' | '1T' | 'Semua'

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

// Memotong deret harian sesuai rentang periode yang dipilih pengguna (berbasis tanggal lokal).
export function potongPeriode(seri: TitikTotal[], periode: Periode): TitikTotal[] {
  if (seri.length <= 1 || periode === 'Semua') return seri
  const today = hariIni()
  const ref = new Date(today + 'T00:00:00Z')
  if (periode === 'YTD') {
    const awalTahun = `${today.slice(0, 4)}-01-01`
    const f = seri.filter(p => p.t >= awalTahun)
    return f.length >= 2 ? f : seri
  }
  const bulan = periode === '1B' ? 1 : periode === '3B' ? 3 : periode === '6B' ? 6 : 12
  ref.setUTCMonth(ref.getUTCMonth() - bulan)
  const batas = ref.toISOString().slice(0, 10)
  const f = seri.filter(p => p.t >= batas)
  return f.length >= 2 ? f : seri
}

// Kurva imbal hasil kumulatif (%) memakai Time-Weighted Return (TWR).
// Arus kas eksternal (b.arus) dihitung di awal hari (a.v + b.arus) agar pembelian/penjualan baru
// tidak mendistorsi persentase imbal hasil modal lama.
export function kurvaTwr(seri: TitikTotal[], terima: Record<string, number> = {}): Titik[] {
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
      // Batasi lonjakan ekstrem akibat anomali data sumber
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
