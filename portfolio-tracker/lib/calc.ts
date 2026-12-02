import { Data, Kelas, hariIni } from './types'
import { totalTerima, mataTerima } from './penerimaan'
import { daftarTrx, ringkasTrx } from './transaksi'

export const rp = (n: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: Math.abs(n) < 1000 ? 2 : 0,
  }).format(n)

export type Baris = {
  id: string
  nama: string
  sub: string
  modal: number
  nilai: number
  terima?: number
  realisasi?: number
  beli?: number
  kini?: number
  info?: string
  warn?: boolean
  est?: number
  kursBeli?: number
  kursKini?: number
  plUsd?: number
  dampakKurs?: number
}

export type Pengingat = {
  id: string
  kelas: Kelas
  nama: string
  tipe: 'nav' | 'properti' | 'deposito_dekat' | 'deposito_lewat'
  hari: number
}

const selisihHariLokal = (tglIso: string, refIso = hariIni()): number => {
  const a = Date.parse(tglIso + 'T00:00:00Z')
  const b = Date.parse(refIso + 'T00:00:00Z')
  if (!isFinite(a) || !isFinite(b)) return 0
  return Math.floor((b - a) / 864e5)
}

export function hitung(d: Data, t: (s: string) => string = s => s): Record<Kelas, Baris[]> {
  const h = d.harga
  const today = hariIni()
  const nol = t('Harga belum tersedia, nilai memakai modal')

  const saham: Baris[] = d.saham.map(a => {
    const rt = ringkasTrx(daftarTrx('saham', a), 1)
    const p = h.saham[a.kode]
    const modal = rt.modalIdr
    return {
      id: a.id,
      nama: a.kode,
      sub: `${a.lembar / 100} lot (${a.lembar} ${t('lembar')})`,
      modal,
      nilai: p ? a.lembar * p : modal,
      realisasi: rt.realisasiIdr,
      beli: a.hargaBeli,
      kini: p,
      info: p ? undefined : nol,
      warn: !p,
    }
  })

  const reksa: Baris[] = d.reksa.map(a => {
    const rt = ringkasTrx(daftarTrx('reksa', a), 1)
    const u = selisihHariLokal(a.tglNav, today)
    return {
      id: a.id,
      nama: a.nama,
      sub: `${t(a.jenis)}, ${a.unit} ${t('unit')}`,
      modal: rt.modalIdr,
      nilai: a.unit * a.navTerbaru,
      realisasi: rt.realisasiIdr,
      beli: a.navBeli,
      kini: a.navTerbaru,
      info: `${t('NAV diperbarui')} ${u} ${t('hari lalu')}` + (u > 7 ? `, ${t('perlu diperbarui')}` : ''),
      warn: u > 7,
    }
  })

  const crypto: Baris[] = d.crypto.map(a => {
    const isUsd = a.mata === 'USD'
    const rt = ringkasTrx(daftarTrx('crypto', a), isUsd ? h.kurs : 1)
    const p = h.crypto[a.coinId]
    const modal = rt.modalIdr
    const beli = isUsd ? a.hargaBeli * rt.kursRata : a.hargaBeli
    const nilai = p ? a.jumlah * p : modal
    const plUsd = isUsd && p ? a.jumlah * (p / h.kurs - a.hargaBeli) * h.kurs : undefined
    const dampakKurs = isUsd && p ? a.jumlah * a.hargaBeli * (h.kurs - rt.kursRata) : undefined
    return {
      id: a.id,
      nama: a.simbol,
      sub: `${a.jumlah.toLocaleString(t('id-ID'), { maximumFractionDigits: 8 })} ${t('koin')}`,
      modal,
      nilai,
      realisasi: rt.realisasiIdr,
      beli,
      kini: p,
      kursBeli: isUsd ? rt.kursRata : undefined,
      kursKini: isUsd ? h.kurs : undefined,
      plUsd,
      dampakKurs,
      info: p ? undefined : nol,
      warn: !p,
    }
  })

  const forex: Baris[] = (d.forex || []).map(a => {
    const rt = ringkasTrx(daftarTrx('forex', a), 1)
    const p = (h.forex || {})[a.mata]
    const modal = rt.modalIdr
    return {
      id: a.id,
      nama: a.mata,
      sub: `${a.jumlah.toLocaleString(t('id-ID'))} ${a.mata}`,
      modal,
      nilai: p ? a.jumlah * p : modal,
      realisasi: rt.realisasiIdr,
      beli: a.kursBeli,
      kini: p,
      info: p ? undefined : t('Kurs belum tersedia, nilai memakai modal'),
      warn: !p,
    }
  })

  const emas: Baris[] = (d.emas || []).map(a => {
    const rt = ringkasTrx(daftarTrx('emas', a), 1)
    const man = a.hargaManual > 0
    const p = man ? a.hargaManual : h.emas
    const modal = rt.modalIdr
    return {
      id: a.id,
      nama: t(a.jenis),
      sub: `${a.gram} gram`,
      modal,
      nilai: p ? a.gram * p : modal,
      realisasi: rt.realisasiIdr,
      beli: a.hargaBeli,
      kini: p || undefined,
      info: man
        ? t('Harga manual')
        : p
          ? t('Harga emas dunia per gram, bisa berbeda dari harga toko/Antam')
          : nol,
      warn: !man && !p,
    }
  })

  const properti: Baris[] = (d.properti || []).map(a => {
    const u = selisihHariLokal(a.tglNilai, today)
    return {
      id: a.id,
      nama: a.nama,
      sub: t(a.jenis) + (a.lokasi ? `, ${a.lokasi}` : ''),
      modal: a.hargaBeli,
      nilai: a.nilai,
      info: `${t('Estimasi nilai diperbarui')} ${u} ${t('hari lalu')}` + (u > 365 ? `, ${t('perlu diperbarui')}` : ''),
      warn: u > 365,
    }
  })

  const deposito: Baris[] = d.deposito.map(a => {
    const mulai = new Date(a.tanggal + 'T00:00:00')
    const now = new Date(today + 'T00:00:00')
    const tambah = (n: number) => {
      const x = new Date(mulai)
      x.setMonth(x.getMonth() + n)
      return x
    }
    let jt = tambah(a.tenor)
    if (a.aro) {
      let n = a.tenor
      while (jt < now && n < 1200) {
        n += a.tenor
        jt = tambah(n)
      }
    }
    const hariTenor = (jt.getTime() - mulai.getTime()) / 864e5
    const hr = Math.max(0, Math.min(selisihHariLokal(a.tanggal, today), a.aro ? 1e9 : hariTenor))
    const net = 1 - a.pajak / 100
    const sisa = Math.max(0, Math.ceil((jt.getTime() - now.getTime()) / 864e5))
    return {
      id: a.id,
      nama: a.bank,
      sub: `${a.bunga}%${t('/thn')}, ${a.tenor} ${t('bln')}${a.aro ? ', ARO' : ''}`,
      modal: a.pokok,
      nilai: a.pokok + ((a.pokok * a.bunga) / 100) * (hr / 365) * net,
      est: a.pokok + ((a.pokok * a.bunga) / 100) * (hariTenor / 365) * net,
      info: `${t('Jatuh tempo')} ${jt.toLocaleDateString(t('id-ID'), { day: 'numeric', month: 'short', year: 'numeric' })} (${sisa} ${t('hari lagi')}). ${t('Nilai = pokok + bunga bersih berjalan')}`,
    }
  })

  // Saham AS & ETF: modal memakai kurs beli historis (jika tersedia) atau kurs terkini; nilai memakai kurs terkini.
  const ussaham: Baris[] = (d.ussaham || []).map(a => {
    const rt = ringkasTrx(daftarTrx('ussaham', a), h.kurs)
    const p = (h.us || {})[a.kode]
    const kurs = h.kurs
    const modal = rt.modalIdr
    const nilai = p ? a.jumlah * p * kurs : modal
    const plUsd = p ? a.jumlah * (p - a.hargaBeli) * kurs : undefined
    const dampakKurs = p ? a.jumlah * a.hargaBeli * (kurs - rt.kursRata) : undefined
    return {
      id: a.id,
      nama: a.kode,
      sub: `${a.jumlah.toLocaleString(t('id-ID'), { maximumFractionDigits: 8 })} ${t('lembar')} · ${t(a.jenis || 'Saham')}`,
      modal,
      nilai,
      realisasi: rt.realisasiIdr,
      beli: a.hargaBeli * rt.kursRata,
      kini: p ? p * kurs : undefined,
      kursBeli: rt.kursRata,
      kursKini: kurs,
      plUsd,
      dampakKurs,
      info: p
        ? `US$${p.toLocaleString(t('id-ID'), { maximumFractionDigits: 2 })} × ${t('kurs')} ${rp(kurs)}` +
          (Math.abs(rt.kursRata - kurs) > 1 ? ` (${t('kurs beli')} ${rp(rt.kursRata)})` : '')
        : nol,
      warn: !p,
    }
  })

  const hasil: Record<Kelas, Baris[]> = { saham, ussaham, reksa, crypto, forex, emas, properti, deposito }

  // Penerimaan (dividen, kupon, sewa, staking) dijumlahkan ke tiap baris.
  const asal: Record<Kelas, Data[Kelas]> = {
    saham: d.saham,
    ussaham: d.ussaham || [],
    reksa: d.reksa,
    crypto: d.crypto,
    forex: d.forex || [],
    emas: d.emas || [],
    properti: d.properti || [],
    deposito: d.deposito,
  }
  ;(Object.keys(hasil) as Kelas[]).forEach(k => {
    if (k === 'deposito' || k === 'forex' || k === 'emas') return
    hasil[k].forEach(r => {
      const a = asal[k].find(x => x.id === r.id)
      if (a) r.terima = totalTerima(a) * (mataTerima(k, a) === 'USD' ? h.kurs : 1)
    })
  })

  return hasil
}

// Mengumpulkan pengingat proaktif untuk halaman Ringkasan Total (NAV kadaluarsa, nilai properti lama, deposito jatuh tempo).
export function daftarPengingat(d: Data): Pengingat[] {
  const today = hariIni()
  const out: Pengingat[] = []

  for (const a of d.reksa || []) {
    const u = selisihHariLokal(a.tglNav, today)
    if (u > 7) out.push({ id: a.id, kelas: 'reksa', nama: a.nama, tipe: 'nav', hari: u })
  }

  for (const a of d.properti || []) {
    const u = selisihHariLokal(a.tglNilai, today)
    if (u > 365) out.push({ id: a.id, kelas: 'properti', nama: a.nama, tipe: 'properti', hari: u })
  }

  const now = new Date(today + 'T00:00:00')
  for (const a of d.deposito || []) {
    const mulai = new Date(a.tanggal + 'T00:00:00')
    const tambah = (n: number) => {
      const x = new Date(mulai)
      x.setMonth(x.getMonth() + n)
      return x
    }
    let jt = tambah(a.tenor)
    if (a.aro) {
      let n = a.tenor
      while (jt < now && n < 1200) {
        n += a.tenor
        jt = tambah(n)
      }
    }
    const sisa = Math.ceil((jt.getTime() - now.getTime()) / 864e5)
    if (!a.aro && sisa <= 0) {
      out.push({ id: a.id, kelas: 'deposito', nama: a.bank, tipe: 'deposito_lewat', hari: Math.abs(sisa) })
    } else if (sisa >= 0 && sisa <= 14) {
      out.push({ id: a.id, kelas: 'deposito', nama: a.bank, tipe: 'deposito_dekat', hari: sisa })
    }
  }

  return out
}
