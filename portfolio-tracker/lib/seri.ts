// Membangun deret harian (tanggal beli -> hari ini) untuk tiap aset, lalu menjumlahkannya jadi riwayat total.
import { Data, Kelas, Aset, AsetSaham, AsetUsSaham, AsetReksa, AsetCrypto, AsetForex, AsetEmas, AsetProperti, AsetDeposito } from './types'
import { Baris } from './calc'
import { punyaTrx, posisiPadaTanggal } from './transaksi'

export type Titik = { t: string; v: number }
export type Mentah = [string, number][]
export type Cache = Record<string, { m: Mentah; potong?: boolean } | 'gagal'>

const DAY = 864e5
export const hariIni = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD sesuai zona waktu lokal pengguna
const ms = (s: string) => new Date(s + 'T00:00:00Z').getTime()
export const selisihHari = (a: string, b: string) => Math.round((ms(b) - ms(a)) / DAY)

export function harian(dari: string, sampai: string): string[] {
  const out: string[] = []
  const n = selisihHari(dari, sampai)
  if (!isFinite(n) || n < 0 || n > 20000) return out
  for (let i = 0; i <= n; i++) out.push(new Date(ms(dari) + i * DAY).toISOString().slice(0, 10))
  return out
}

export const dariApi = (k: Kelas) => k === 'saham' || k === 'ussaham' || k === 'crypto' || k === 'forex' || k === 'emas'
export const simbolApi = (k: Kelas, a: Aset): string =>
  k === 'saham' || k === 'ussaham' ? (a as AsetSaham | AsetUsSaham).kode
  : k === 'crypto' ? (a as AsetCrypto).coinId
  : k === 'forex' ? (a as AsetForex).mata
  : ''
export const kunciSeri = (k: Kelas, a: Aset) => `${k}|${simbolApi(k, a)}|${a.tanggal}`
export const jumlahAset = (k: Kelas, a: Aset): number =>
  k === 'saham' ? (a as AsetSaham).lembar
  : k === 'crypto' || k === 'forex' || k === 'ussaham' ? (a as AsetCrypto | AsetForex | AsetUsSaham).jumlah
  : k === 'emas' ? (a as AsetEmas).gram
  : k === 'reksa' ? (a as AsetReksa).unit
  : 1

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

export function seriAset(k: Kelas, a: Aset, c?: Cache[string], kurs?: number): Titik[] | null {
  const today = hariIni()
  const dari = a.tanggal
  if (!dari || dari > today) return null
  if (dariApi(k) && !(k === 'emas' && (a as AsetEmas).hargaManual > 0)) {
    if (!c || c === 'gagal') return null
    const s = isiHari(c.m, dari, today)
    if (k === 'ussaham') return s.length && kurs ? s.map(p => ({ t: p.t, v: p.v * kurs })) : null
    return s.length ? s : null
  }
  if (k === 'emas') {
    const e = a as AsetEmas
    return linear(dari, e.hargaBeli, today, e.hargaManual, dari, today)
  }
  if (k === 'reksa') {
    const r = a as AsetReksa
    return linear(dari, r.navBeli, r.tglNav > dari ? r.tglNav : today, r.navTerbaru, dari, today)
  }
  if (k === 'properti') {
    const p = a as AsetProperti
    return linear(dari, p.hargaBeli, p.tglNilai > dari ? p.tglNilai : today, p.nilai, dari, today)
  }
  if (k === 'deposito') {
    const dp = a as AsetDeposito
    const mulai = new Date(dp.tanggal + 'T00:00:00Z')
    const jt = new Date(mulai)
    jt.setUTCMonth(jt.getUTCMonth() + dp.tenor)
    const hariTenor = (jt.getTime() - mulai.getTime()) / DAY
    const net = 1 - dp.pajak / 100
    return harian(dari, today).map(t => {
      const hr = Math.max(0, Math.min(selisihHari(dari, t), dp.aro ? 1e9 : hariTenor))
      return { t, v: dp.pokok + ((dp.pokok * dp.bunga) / 100) * (hr / 365) * net }
    })
  }
  return null
}

export type TitikTotal = Titik & { m: number }
export function totalHarian(d: Data, rows: Record<Kelas, Baris[]>, cache: Cache, kurs?: number): { seri: TitikTotal[]; tanpaData: number } {
  const peta = new Map<string, number>()
  const pm = new Map<string, number>()
  const today = hariIni()
  let awal = today
  let tanpaData = 0

  for (const k of Object.keys(rows) as Kelas[]) {
    for (const a of (d[k] || []) as Aset[]) {
      if (!a.tanggal || a.tanggal > today) continue
      const s = seriAset(k, a, cache[kunciSeri(k, a)], kurs)
      const modal = rows[k].find(r => r.id === a.id)?.modal ?? 0
      const berTransaksi = punyaTrx(k)
      const usd = k === 'ussaham' || (k === 'crypto' && (a as AsetCrypto).mata === 'USD')
      const kursDef = usd ? kurs || 16000 : 1

      if (a.tanggal < awal) awal = a.tanggal
      harian(a.tanggal, today).forEach(t => {
        const mAt = berTransaksi ? posisiPadaTanggal(k, a, t, kursDef).modalIdr : modal
        pm.set(t, (pm.get(t) || 0) + mAt)
      })

      if (s && s[0].t > a.tanggal) {
        harian(a.tanggal, s[0].t)
          .slice(0, -1)
          .forEach(t => {
            const mAt = berTransaksi ? posisiPadaTanggal(k, a, t, kursDef).modalIdr : modal
            peta.set(t, (peta.get(t) || 0) + mAt)
          })
      }

      if (s) {
        s.forEach(p => {
          const qAt = berTransaksi ? posisiPadaTanggal(k, a, p.t, kursDef).jumlah : 1
          peta.set(p.t, (peta.get(p.t) || 0) + (berTransaksi ? qAt * p.v : p.v))
        })
      } else {
        tanpaData++
        harian(a.tanggal, today).forEach(t => {
          const mAt = berTransaksi ? posisiPadaTanggal(k, a, t, kursDef).modalIdr : modal
          peta.set(t, (peta.get(t) || 0) + mAt)
        })
      }
    }
  }

  const seri = harian(awal, today)
    .filter(t => peta.has(t))
    .map(t => ({ t, v: peta.get(t)!, m: pm.get(t) || 0 }))
  return { seri, tanpaData }
}

export function ringkas<T extends { t: string }>(s: T[], maks = 400): T[] {
  if (s.length <= maks) return s
  const step = Math.ceil(s.length / maks)
  const out = s.filter((_, i) => i % step === 0)
  if (out[out.length - 1] !== s[s.length - 1]) out.push(s[s.length - 1])
  return out
}
