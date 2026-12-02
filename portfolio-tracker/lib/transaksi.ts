// Riwayat transaksi (beli & jual) per aset.
// Total jumlah, harga rata-rata tertimbang, untung/rugi terealisasi, dan tanggal beli pertama
// selalu DIHITUNG dari daftar ini, lalu disalin ke field utama aset.
import { Aset, Kelas, Trx } from './types'

export type { Trx }

export type TrxKelas = 'saham' | 'ussaham' | 'reksa' | 'crypto' | 'forex' | 'emas'

// Kelas yang mendukung riwayat transaksi bertahap. Properti dan deposito tidak ikut.
export const BISA: TrxKelas[] = ['saham', 'ussaham', 'reksa', 'crypto', 'forex', 'emas']
export const punyaTrx = (k: Kelas): k is TrxKelas => BISA.includes(k as TrxKelas)

// Nama field jumlah (q) dan harga beli (h) pada tiap kelas aset
export const KUNCI: Record<TrxKelas, { q: string; h: string }> = {
  saham: { q: 'lembar', h: 'hargaBeli' },
  ussaham: { q: 'jumlah', h: 'hargaBeli' },
  reksa: { q: 'unit', h: 'navBeli' },
  crypto: { q: 'jumlah', h: 'hargaBeli' },
  forex: { q: 'jumlah', h: 'kursBeli' },
  emas: { q: 'gram', h: 'hargaBeli' },
}

const bulat = (n: number) => Math.round(n * 1e12) / 1e12 // buang sisa pecahan floating point (0.1 + 0.2)

// Urutkan transaksi dari terlama; jika tanggal sama, transaksi beli diproses sebelum jual.
export const urutTrx = (l: Trx[]): Trx[] =>
  [...l].sort((x, y) => {
    if (x.tanggal !== y.tanggal) return x.tanggal < y.tanggal ? -1 : 1
    const tx = x.tipe === 'jual' ? 1 : 0
    const ty = y.tipe === 'jual' ? 1 : 0
    return tx - ty
  })

// Daftar transaksi terurut dari yang terlama. Aset lama tanpa riwayat dianggap satu transaksi beli.
export function daftarTrx(k: Kelas, a: Aset): Trx[] {
  if (!punyaTrx(k)) return []
  const rec = a as Record<string, unknown>
  if (Array.isArray(rec.transaksi) && rec.transaksi.length > 0) {
    return urutTrx(rec.transaksi as Trx[])
  }
  const K = KUNCI[k]
  const kurs = typeof rec.kursBeli === 'number' && rec.kursBeli > 0 ? rec.kursBeli : undefined
  return [
    {
      id: 'awal',
      tipe: 'beli',
      tanggal: String(rec.tanggal || ''),
      jumlah: Number(rec[K.q]) || 0,
      harga: Number(rec[K.h]) || 0,
      ...(kurs ? { kurs } : {}),
    },
  ]
}

export type RingkasanTrx = {
  jumlah: number
  modal: number // sisa modal dalam mata uang asli aset (IDR atau USD)
  modalIdr: number // sisa modal dalam IDR (memakai kurs historis bila tersedia)
  rata: number // harga beli rata-rata tertimbang per unit (mata uang asli aset)
  kursRata: number // kurs USD/IDR rata-rata tertimbang untuk sisa unit
  realisasi: number // untung/rugi terealisasi dari penjualan (mata uang asli aset)
  realisasiIdr: number // untung/rugi terealisasi dalam IDR
  awal: string
  akhir: string
}

export function ringkasTrx(trx: Trx[], fallbackKurs = 1): RingkasanTrx {
  const l = urutTrx(trx)
  let qty = 0
  let cost = 0
  let costIdr = 0
  let realisasi = 0
  let realisasiIdr = 0
  let awal = ''
  let akhir = ''

  for (const x of l) {
    const tipe = x.tipe === 'jual' ? 'jual' : 'beli'
    const k = x.kurs && x.kurs > 0 ? x.kurs : fallbackKurs
    if (tipe === 'beli') {
      if (qty <= 1e-12) awal = x.tanggal
      qty = bulat(qty + x.jumlah)
      cost += x.jumlah * x.harga
      costIdr += x.jumlah * x.harga * k
    } else {
      const avg = qty > 0 ? cost / qty : 0
      const avgIdr = qty > 0 ? costIdr / qty : 0
      const jualQty = Math.min(qty, x.jumlah)
      realisasi += jualQty * (x.harga - avg)
      realisasiIdr += jualQty * (x.harga * k - avgIdr)
      qty = bulat(Math.max(0, qty - jualQty))
      cost = qty > 0 ? Math.max(0, cost - jualQty * avg) : 0
      costIdr = qty > 0 ? Math.max(0, costIdr - jualQty * avgIdr) : 0
    }
    akhir = x.tanggal
  }

  return {
    jumlah: qty,
    modal: cost,
    modalIdr: costIdr,
    rata: qty > 0 ? cost / qty : 0,
    kursRata: cost > 0 ? costIdr / cost : fallbackKurs,
    realisasi,
    realisasiIdr,
    awal,
    akhir,
  }
}

// Memastikan saldo unit tidak pernah negatif di titik mana pun dalam urutan waktu.
export function validasiUrutanTrx(trx: Trx[]): boolean {
  let qty = 0
  for (const x of urutTrx(trx)) {
    if (x.tipe === 'jual') {
      qty = bulat(qty - x.jumlah)
      if (qty < -1e-9) return false
    } else {
      qty = bulat(qty + x.jumlah)
    }
  }
  return true
}

// Pasang daftar transaksi ke aset dan hitung ulang jumlah sisa, harga rata-rata, kurs rata-rata, dan tanggal beli.
export function terapkan<T extends Aset>(k: TrxKelas, a: T, trx: Trx[], fallbackKurs = 1): T {
  const K = KUNCI[k]
  const r = ringkasTrx(trx, fallbackKurs)
  const terurut = urutTrx(trx)
  const adaKurs = terurut.some(x => typeof x.kurs === 'number' && x.kurs > 0)
  return {
    ...a,
    transaksi: terurut,
    [K.q]: r.jumlah,
    [K.h]: r.rata,
    ...(adaKurs ? { kursBeli: r.kursRata } : {}),
    tanggal: r.awal || a.tanggal,
  }
}

export type PosisiTanggal = {
  qty: number
  modalIdr: number
  arusIdr: number // arus kas bersih hari itu (+ beli, - jual)
  realisasiIdr: number // realisasi untung/rugi hari itu
}

// Menghitung posisi unit, sisa modal, dan arus kas eksternal untuk setiap tanggal dalam deret `tanggalList`.
export function posisiHarian(trx: Trx[], tanggalList: string[], fallbackKurs = 1): Map<string, PosisiTanggal> {
  const l = urutTrx(trx)
  const out = new Map<string, PosisiTanggal>()
  let idx = 0
  let qty = 0
  let costIdr = 0

  for (const t of tanggalList) {
    let arusIdr = 0
    let realisasiIdr = 0
    while (idx < l.length && l[idx].tanggal <= t) {
      const x = l[idx++]
      const k = x.kurs && x.kurs > 0 ? x.kurs : fallbackKurs
      if (x.tipe === 'jual') {
        const avgIdr = qty > 0 ? costIdr / qty : 0
        const jualQty = Math.min(qty, x.jumlah)
        const hasilJual = jualQty * x.harga * k
        realisasiIdr += hasilJual - jualQty * avgIdr
        arusIdr -= hasilJual
        qty = bulat(Math.max(0, qty - jualQty))
        costIdr = qty > 0 ? Math.max(0, costIdr - jualQty * avgIdr) : 0
      } else {
        const nilaiBeli = x.jumlah * x.harga * k
        arusIdr += nilaiBeli
        qty = bulat(qty + x.jumlah)
        costIdr += nilaiBeli
      }
    }
    out.set(t, { qty, modalIdr: costIdr, arusIdr, realisasiIdr })
  }
  return out
}
