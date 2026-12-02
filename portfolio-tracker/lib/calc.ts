import { Data, Kelas, Aset } from './types'
import { totalTerima, mataTerima } from './penerimaan'
import { punyaTrx, daftarTrx, ringkasTrx } from './transaksi'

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
  sisaHari?: number
}

const hari = (a: string, b = new Date()) => Math.floor((b.getTime() - new Date(a).getTime()) / 864e5)

export function hitung(d: Data, t: (s: string) => string = s => s) {
  const h = d.harga
  const nol = t('Harga belum tersedia, nilai memakai modal')

  const saham: Baris[] = d.saham.map(a => {
    const p = h.saham[a.kode]
    const modal = a.lembar * a.hargaBeli
    return {
      id: a.id,
      nama: a.kode,
      sub: `${a.lembar / 100} lot (${a.lembar} ${t('lembar')})`,
      modal,
      nilai: p ? a.lembar * p : modal,
      beli: a.hargaBeli,
      kini: p,
      info: p ? undefined : nol,
      warn: !p && a.lembar > 0,
    }
  })

  const reksa: Baris[] = d.reksa.map(a => {
    const u = hari(a.tglNav)
    return {
      id: a.id,
      nama: a.nama,
      sub: `${t(a.jenis)}, ${a.unit} ${t('unit')}`,
      modal: a.unit * a.navBeli,
      nilai: a.unit * a.navTerbaru,
      beli: a.navBeli,
      kini: a.navTerbaru,
      info: `${t('NAV diperbarui')} ${u} ${t('hari lalu')}` + (u > 7 ? `, ${t('perlu diperbarui')}` : ''),
      warn: u > 7 && a.unit > 0,
    }
  })

  const crypto: Baris[] = d.crypto.map(a => {
    const p = h.crypto[a.coinId]
    const usd = a.mata === 'USD'
    const kb = usd ? (a.kursBeli && a.kursBeli > 0 ? a.kursBeli : h.kurs) : 1
    const bi = a.hargaBeli * kb
    const modal = a.jumlah * bi
    const infoKurs = usd && a.kursBeli && a.kursBeli > 0 ? `${t('kurs beli')} ${rp(a.kursBeli)} · ${t('kini')} ${rp(h.kurs)}` : undefined
    return {
      id: a.id,
      nama: a.simbol,
      sub: `${a.jumlah.toLocaleString(t('id-ID'), { maximumFractionDigits: 8 })} ${t('koin')}`,
      modal,
      nilai: p ? a.jumlah * p : modal,
      beli: bi,
      kini: p,
      info: p ? infoKurs : nol,
      warn: !p && a.jumlah > 0,
    }
  })

  const forex: Baris[] = (d.forex || []).map(a => {
    const p = (h.forex || {})[a.mata]
    const modal = a.jumlah * a.kursBeli
    return {
      id: a.id,
      nama: a.mata,
      sub: `${a.jumlah.toLocaleString(t('id-ID'))} ${a.mata}`,
      modal,
      nilai: p ? a.jumlah * p : modal,
      beli: a.kursBeli,
      kini: p,
      info: p ? undefined : t('Kurs belum tersedia, nilai memakai modal'),
      warn: !p && a.jumlah > 0,
    }
  })

  const emas: Baris[] = (d.emas || []).map(a => {
    const man = a.hargaManual > 0
    const p = man ? a.hargaManual : h.emas
    const modal = a.gram * a.hargaBeli
    return {
      id: a.id,
      nama: t(a.jenis),
      sub: `${a.gram} gram`,
      modal,
      nilai: p ? a.gram * p : modal,
      beli: a.hargaBeli,
      kini: p || undefined,
      info: man ? t('Harga manual') : p ? t('Harga emas dunia per gram, bisa berbeda dari harga toko/Antam') : nol,
      warn: !man && !p && a.gram > 0,
    }
  })

  const properti: Baris[] = (d.properti || []).map(a => {
    const u = hari(a.tglNilai)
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
    const mulai = new Date(a.tanggal)
    const now = new Date()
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
    const hr = Math.max(0, Math.min(hari(a.tanggal), a.aro ? 1e9 : hariTenor))
    const net = 1 - a.pajak / 100
    const sisa = Math.max(0, Math.ceil((jt.getTime() - now.getTime()) / 864e5))
    return {
      id: a.id,
      nama: a.bank,
      sub: `${a.bunga}%${t('/thn')}, ${a.tenor} ${t('bln')}${a.aro ? ', ARO' : ''}`,
      modal: a.pokok,
      nilai: a.pokok + ((a.pokok * a.bunga) / 100) * (hr / 365) * net,
      est: a.pokok + ((a.pokok * a.bunga) / 100) * (hariTenor / 365) * net,
      sisaHari: sisa,
      info: `${t('Jatuh tempo')} ${jt.toLocaleDateString(t('id-ID'), { day: 'numeric', month: 'short', year: 'numeric' })} (${sisa} ${t('hari lagi')}). ${t('Nilai = pokok + bunga bersih berjalan')}`,
    }
  })

  const ussaham: Baris[] = (d.ussaham || []).map(a => {
    const p = (h.us || {})[a.kode]
    const kurs = h.kurs
    const kb = a.kursBeli && a.kursBeli > 0 ? a.kursBeli : kurs
    const modal = a.jumlah * a.hargaBeli * kb
    const infoKurs = a.kursBeli && a.kursBeli > 0 ? ` · ${t('kurs beli')} ${rp(a.kursBeli)}` : ''
    return {
      id: a.id,
      nama: a.kode,
      sub: `${a.jumlah.toLocaleString(t('id-ID'), { maximumFractionDigits: 8 })} ${t('lembar')} · ${t(a.jenis || 'Saham')}`,
      modal,
      nilai: p ? a.jumlah * p * kurs : modal,
      beli: a.hargaBeli * kb,
      kini: p ? p * kurs : undefined,
      info: p ? `US$${p.toLocaleString(t('id-ID'), { maximumFractionDigits: 2 })} × ${t('kurs')} ${rp(kurs)}${infoKurs}` : nol,
      warn: !p && a.jumlah > 0,
    }
  })

  const hasil: Record<Kelas, Baris[]> = { saham, ussaham, reksa, crypto, forex, emas, properti, deposito }
  const asal: Record<Kelas, Aset[]> = {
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
    hasil[k].forEach(r => {
      const a = asal[k].find(x => x.id === r.id)
      if (!a) return
      if (k !== 'deposito' && k !== 'forex' && k !== 'emas') {
        r.terima = totalTerima(a) * (mataTerima(k, a) === 'USD' ? h.kurs : 1)
      }
      if (punyaTrx(k)) {
        const usd = k === 'ussaham' || (k === 'crypto' && (a as any).mata === 'USD')
        const rt = ringkasTrx(daftarTrx(k, a), usd ? h.kurs : 1)
        r.realisasi = rt.realisasiIdr
      }
    })
  })

  return hasil
}
