import { Kelas, Trx } from './types'

export const KUNCI: Partial<Record<Kelas, { q: string; h: string }>> = {
  saham: { q: 'jumlah', h: 'hargaBeli' },
  ussaham: { q: 'jumlah', h: 'hargaBeli' },
  reksa: { q: 'unit', h: 'navBeli' },
  crypto: { q: 'jumlah', h: 'hargaBeli' },
  forex: { q: 'jumlah', h: 'kursBeli' },
  emas: { q: 'gram', h: 'hargaBeli' },
}

export function punyaTrx(k: Kelas): boolean {
  return Boolean(KUNCI[k])
}

export function daftarTrx(k: Kelas, a: any): Trx[] {
  if (Array.isArray(a?.trx) && a.trx.length > 0) {
    return [...a.trx].sort((x, y) => String(x.tanggal).localeCompare(String(y.tanggal)))
  }
  const spec = KUNCI[k]
  if (!spec) return []
  const q = Number(a?.[spec.q]) || 0
  const h = Number(a?.[spec.h]) || 0
  if (q <= 0) return []
  return [
    {
      id: `init-${a?.id || '1'}`,
      tanggal: a?.tanggal || '1970-01-01',
      jenis: 'beli',
      jumlah: q,
      harga: h,
    },
  ]
}

export function ringkasTrx(trx: Trx[]): {
  jumlah: number
  modal: number
  rata: number
  realisasi: number
} {
  const urut = [...trx].sort((x, y) => String(x.tanggal).localeCompare(String(y.tanggal)))
  let jumlah = 0
  let modal = 0
  let realisasi = 0

  for (const x of urut) {
    const qty = Number(x.jumlah) || 0
    const hrg = Number(x.harga) || 0
    if (qty <= 0) continue

    if (x.jenis === 'beli') {
      jumlah += qty
      modal += qty * hrg
    } else if (x.jenis === 'jual' && jumlah > 0) {
      const rataKini = modal / jumlah
      const qtyJual = Math.min(qty, jumlah)
      realisasi += qtyJual * (hrg - rataKini)
      modal -= qtyJual * rataKini
      jumlah -= qtyJual
      if (jumlah <= 1e-12) {
        jumlah = 0
        modal = 0
      }
    }
  }

  const rata = jumlah > 0 ? modal / jumlah : 0
  return { jumlah, modal, rata, realisasi }
}

export function terapkan(k: Kelas, a: any, trx: Trx[]): any {
  const urut = [...trx].sort((x, y) => String(x.tanggal).localeCompare(String(y.tanggal)))
  const rt = ringkasTrx(urut)
  const spec = KUNCI[k]
  if (!spec) return { ...a, trx: urut }

  return {
    ...a,
    [spec.q]: rt.jumlah,
    [spec.h]: rt.rata,
    tanggal: urut[0]?.tanggal || a.tanggal,
    trx: urut,
  }
}
