// Riwayat transaksi (beli & jual) per aset. Sisa jumlah, harga rata-rata tertimbang, untung/rugi terealisasi,
// dan tanggal beli pertama dihitung dari daftar ini lalu disalin ke field utama aset.
import { Kelas, Aset, Trx } from './types'

export type { Trx }

export const BISA: Kelas[] = ['saham', 'ussaham', 'reksa', 'crypto', 'forex', 'emas']
export const punyaTrx = (k: Kelas) => BISA.includes(k)

export const KUNCI: Record<string, { q: string; h: string }> = {
  saham: { q: 'lembar', h: 'hargaBeli' },
  ussaham: { q: 'jumlah', h: 'hargaBeli' },
  reksa: { q: 'unit', h: 'navBeli' },
  crypto: { q: 'jumlah', h: 'hargaBeli' },
  forex: { q: 'jumlah', h: 'kursBeli' },
  emas: { q: 'gram', h: 'hargaBeli' },
}

const bulat = (n: number) => Math.round(n * 1e12) / 1e12
const urut = (l: Trx[]) =>
  [...l].sort((x, y) => {
    if (x.tanggal !== y.tanggal) return x.tanggal < y.tanggal ? -1 : 1
    const jx = x.jenis === 'jual' ? 1 : 0
    const jy = y.jenis === 'jual' ? 1 : 0
    return jx - jy
  })

export function daftarTrx(k: Kelas, a: Aset): Trx[] {
  if (!punyaTrx(k)) return []
  if (Array.isArray(a.transaksi) && a.transaksi.length) return urut(a.transaksi)
  const K = KUNCI[k]
  const raw = a as Record<string, any>
  return [{ id: 'awal', tanggal: a.tanggal, jumlah: raw[K.q], harga: raw[K.h], jenis: 'beli', kurs: raw.kursBeli }]
}

export function ringkasTrx(trx: Trx[], kursDefault = 1) {
  const l = urut(trx)
  let jumlah = 0
  let modal = 0
  let modalIdr = 0
  let realisasi = 0
  let realisasiIdr = 0
  let valid = true

  for (const x of l) {
    const isJual = x.jenis === 'jual'
    const kx = x.kurs && x.kurs > 0 ? x.kurs : kursDefault
    if (!isJual) {
      jumlah = bulat(jumlah + x.jumlah)
      modal += x.jumlah * x.harga
      modalIdr += x.jumlah * x.harga * kx
    } else {
      if (x.jumlah > jumlah + 1e-9) valid = false
      const qtyJual = Math.min(jumlah, x.jumlah)
      const rataSebelum = jumlah > 0 ? modal / jumlah : 0
      const rataIdrSebelum = jumlah > 0 ? modalIdr / jumlah : 0
      const modalKeluar = qtyJual * rataSebelum
      const modalIdrKeluar = qtyJual * rataIdrSebelum
      realisasi += qtyJual * x.harga - modalKeluar
      realisasiIdr += qtyJual * x.harga * kx - modalIdrKeluar
      jumlah = bulat(Math.max(0, jumlah - qtyJual))
      modal = jumlah > 0 ? Math.max(0, modal - modalKeluar) : 0
      modalIdr = jumlah > 0 ? Math.max(0, modalIdr - modalIdrKeluar) : 0
    }
  }

  const beliPertama = l.find(x => x.jenis !== 'jual')?.tanggal || l[0]?.tanggal || ''
  return {
    jumlah,
    modal,
    modalIdr,
    rata: jumlah > 0 ? modal / jumlah : 0,
    kursRata: modal > 0 ? modalIdr / modal : undefined,
    realisasi,
    realisasiIdr,
    awal: beliPertama,
    akhir: l[l.length - 1]?.tanggal || '',
    valid,
  }
}

export function posisiPadaTanggal(k: Kelas, a: Aset, t: string, kursDefault = 1) {
  const l = daftarTrx(k, a).filter(x => x.tanggal <= t)
  const r = ringkasTrx(l, kursDefault)
  return { jumlah: r.jumlah, modalIdr: r.modalIdr }
}

export function terapkan<T extends Aset>(k: Kelas, a: T, trx: Trx[]): T {
  const K = KUNCI[k]
  const r = ringkasTrx(trx)
  const out: any = {
    ...a,
    transaksi: urut(trx),
    [K.q]: r.jumlah,
    [K.h]: r.rata,
    realisasi: r.realisasi,
    tanggal: r.awal || a.tanggal,
  }
  if ('kursBeli' in a || trx.some(x => x.kurs && x.kurs > 0)) {
    const adaKurs = trx.some(x => x.kurs && x.kurs > 0)
    out.kursBeli = adaKurs ? r.kursRata : undefined
  }
  return out as T
}
