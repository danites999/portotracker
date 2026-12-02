// Membangun deret harian (tanggal beli -> hari ini) untuk tiap aset, lalu menjumlahkannya jadi riwayat total.
import { Aset, Data, Kelas, hariIni } from './types'
import { Baris } from './calc'
import { daftarTrx, posisiHarian, punyaTrx } from './transaksi'

export { hariIni }

export type Titik = { t: string; v: number }
export type Mentah = [string, number][]
export type Cache = Record<string, { m: Mentah; potong?: boolean } | 'gagal'>

const DAY = 864e5
const ms = (s: string) => new Date(s + 'T00:00:00Z').getTime()
export const selisihHari = (a: string, b: string) => Math.round((ms(b) - ms(a)) / DAY)

export function harian(dari: string, sampai: string): string[] {
  const out: string[] = []
  const n = selisihHari(dari, sampai)
  if (!isFinite(n) || n < 0 || n > 20000) return out
  for (let i = 0; i <= n; i++) out.push(new Date(ms(dari) + i * DAY).toISOString().slice(0, 10))
  return out
}

// Aset yang harga historisnya diambil dari /api/riwayat
export const dariApi = (k: Kelas) => k === 'saham' || k === 'ussaham' || k === 'crypto' || k === 'forex' || k === 'emas'

export const simbolApi = (k: Kelas, a: Aset): string => {
  if (k === 'saham' || k === 'ussaham') return (a as { kode: string }).kode
  if (k === 'crypto') return (a as { coinId: string }).coinId
  if (k === 'forex') return (a as { mata: string }).mata
  return ''
}

export const kunciSeri = (k: Kelas, a: Aset) => `${k}|${simbolApi(k, a)}|${a.tanggal}`

// Isi hari tanpa data (akhir pekan/libur) dengan harga terakhir yang diketahui.
export function isiHari(m: Mentah, dari: string, sampai: string): Titik[] {
  const urut = [...m].sort((x, y) => (x[0] < y[0] ? -1 : 1))
  const out: Titik[] = []
  let i = 0
  let cur: number | undefined = urut[0]?.[1]
  const first = urut[0]?.[0]
  for (const t of harian(dari, sampai)) {
    while (i < urut.length && urut[i][0] <= t) {
      cur = urut[i][1]
      i++
    }
    // Hari sebelum data pertama hanya diisi mundur maksimal 7 hari (beli di akhir pekan/libur); selebihnya dikosongkan.
    if (first && t < first && selisihHari(t, first) > 7) continue
    if (cur != null) out.push({ t, v: cur })
  }
  return out
}

function linear(t0: string, v0: number, t1: string, v1: number, dari: string, sampai: string): Titik[] {
  const span = selisihHari(t0, t1)
  return harian(dari, sampai).map(t => {
    if (span <= 0 || t >= t1) return { t, v: v1 }
    if (t <= t0) return { t, v: v0 }
    return { t, v: v0 + ((v1 - v0) * selisihHari(t0, t)) / span }
  })
}

// Harga per satuan (atau nilai total untuk properti & deposito) dari tanggal beli sampai hari ini. null = tidak ada data.
export function seriAset(k: Kelas, a: Aset, c?: Cache[string], kurs?: number): Titik[] | null {
  const today = hariIni()
  const dari = a.tanggal
  if (!dari || dari > today) return null

  if (dariApi(k) && !(k === 'emas' && 'hargaManual' in a && a.hargaManual > 0)) {
    if (!c || c === 'gagal') return null
    const s = isiHari(c.m, dari, today)
    if (k === 'ussaham') return s.length && kurs ? s.map(p => ({ t: p.t, v: p.v * kurs })) : null
    return s.length ? s : null
  }
  if (k === 'emas' && 'hargaManual' in a) return linear(dari, a.hargaBeli, today, a.hargaManual, dari, today)
  if (k === 'reksa' && 'navBeli' in a) return linear(dari, a.navBeli, a.tglNav > dari ? a.tglNav : today, a.navTerbaru, dari, today)
  if (k === 'properti' && 'nilai' in a) return linear(dari, a.hargaBeli, a.tglNilai > dari ? a.tglNilai : today, a.nilai, dari, today)
  if (k === 'deposito' && 'pokok' in a) {
    const mulai = new Date(a.tanggal + 'T00:00:00Z')
    const jt = new Date(mulai)
    jt.setUTCMonth(jt.getUTCMonth() + a.tenor)
    const hariTenor = (jt.getTime() - mulai.getTime()) / DAY
    const net = 1 - a.pajak / 100
    return harian(dari, today).map(t => {
      const hr = Math.max(0, Math.min(selisihHari(dari, t), a.aro ? 1e9 : hariTenor))
      return { t, v: a.pokok + ((a.pokok * a.bunga) / 100) * (hr / 365) * net }
    })
  }
  return null
}

// Riwayat total portofolio dari tanggal beli paling awal sampai hari ini.
export type TitikTotal = Titik & {
  m: number // sisa total modal aktif pada hari itu
  arus: number // arus kas eksternal bersih pada hari itu (+ beli, - jual)
  realisasi: number // realisasi untung/rugi hari itu
}

export function totalHarian(
  d: Data,
  rows: Record<Kelas, Baris[]>,
  cache: Cache,
  kurs?: number,
): { seri: TitikTotal[]; tanpaData: number } {
  const peta = new Map<string, number>()
  const pm = new Map<string, number>()
  const parus = new Map<string, number>()
  const preal = new Map<string, number>()
  const today = hariIni()
  let awal = today
  let tanpaData = 0

  for (const k of Object.keys(rows) as Kelas[]) {
    for (const a of (d[k] || []) as Aset[]) {
      if (!a.tanggal || a.tanggal > today) continue
      const s = seriAset(k, a, cache[kunciSeri(k, a)], kurs)
      const modalBaris = rows[k].find(r => r.id === a.id)?.modal ?? 0
      const dates = harian(a.tanggal, today)
      if (!dates.length) continue
      if (a.tanggal < awal) awal = a.tanggal

      if (punyaTrx(k)) {
        const trx = daftarTrx(k, a)
        const isUsd = k === 'ussaham' || (k === 'crypto' && 'mata' in a && a.mata === 'USD')
        const posMap = posisiHarian(trx, dates, isUsd ? kurs || 1 : 1)
        const hargaMap = s ? new Map(s.map(p => [p.t, p.v])) : null

        dates.forEach(t => {
          const pos = posMap.get(t)!
          pm.set(t, (pm.get(t) || 0) + pos.modalIdr)
          parus.set(t, (parus.get(t) || 0) + pos.arusIdr)
          preal.set(t, (preal.get(t) || 0) + pos.realisasiIdr)

          const h = hargaMap?.get(t)
          if (h != null) {
            peta.set(t, (peta.get(t) || 0) + pos.qty * h)
          } else {
            peta.set(t, (peta.get(t) || 0) + pos.modalIdr)
          }
        })
        if (!s) tanpaData++
      } else {
        // Properti dan deposito (pembelian tunggal)
        dates.forEach((t, idx) => {
          pm.set(t, (pm.get(t) || 0) + modalBaris)
          if (idx === 0) parus.set(t, (parus.get(t) || 0) + modalBaris)
        })
        if (s) {
          if (s[0].t > a.tanggal) {
            harian(a.tanggal, s[0].t)
              .slice(0, -1)
              .forEach(t => peta.set(t, (peta.get(t) || 0) + modalBaris))
          }
          s.forEach(p => peta.set(p.t, (peta.get(p.t) || 0) + p.v))
        } else {
          tanpaData++
          dates.forEach(t => peta.set(t, (peta.get(t) || 0) + modalBaris))
        }
      }
    }
  }

  const seri = harian(awal, today)
    .filter(t => peta.has(t))
    .map(t => ({
      t,
      v: peta.get(t)!,
      m: pm.get(t) || 0,
      arus: parus.get(t) || 0,
      realisasi: preal.get(t) || 0,
    }))

  return { seri, tanpaData }
}

// Kurangi jumlah titik supaya grafik tetap ringan.
export function ringkas<T extends { t: string }>(s: T[], maks = 400): T[] {
  if (s.length <= maks) return s
  const step = Math.ceil(s.length / maks)
  const out = s.filter((_, i) => i % step === 0)
  if (out[out.length - 1] !== s[s.length - 1]) out.push(s[s.length - 1])
  return out
}
