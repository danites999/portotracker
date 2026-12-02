import { Data } from './types'
import { hariIni } from './seri'

export interface AkunKas {
  id: string
  nama: string
  tipe: 'RDN' | 'Tabungan' | 'E-Wallet' | 'Valas'
  mata: 'IDR' | 'USD'
  saldo: number
  catatan?: string
}

export interface MutasiKas {
  id: string
  akunId: string
  akunNama: string
  tanggal: string
  jenis: 'masuk' | 'keluar'
  jumlah: number
  mata: 'IDR' | 'USD'
  keterangan?: string
}

export type KelasWatchlist = 'saham' | 'ussaham' | 'crypto' | 'forex' | 'emas'

export interface ItemWatchlist {
  id: string
  kelas: KelasWatchlist
  simbol: string
  nama: string
  kondisi: 'dibawah' | 'diatas'
  targetHarga: number
  catatan?: string
  dibuat: string
}

export function ambilKas(d: Data): AkunKas[] {
  return Array.isArray(d.kas) ? d.kas : []
}

export function ambilMutasiKas(d: Data): MutasiKas[] {
  return Array.isArray(d.mutasiKas) ? d.mutasiKas : []
}

export function ambilAutoSyncKas(d: Data): boolean {
  return d.autoSyncKas !== false
}

export function hitungTotalKasIDR(kas: AkunKas[], kurs: number): number {
  const rate = kurs > 0 ? kurs : 16000
  return kas.reduce((acc, a) => {
    const saldo = Number(a.saldo) || 0
    return acc + (a.mata === 'USD' ? saldo * rate : saldo)
  }, 0)
}

export function sinkronTrxKas(
  d: Data,
  jenisTrx: 'beli' | 'jual',
  nominal: number,
  mata: 'IDR' | 'USD',
  keterangan: string,
  tanggal = hariIni(),
): Pick<Data, 'kas' | 'mutasiKas'> {
  const kas = ambilKas(d)
  const mutasi = ambilMutasiKas(d)
  if (!ambilAutoSyncKas(d) || nominal <= 0 || kas.length === 0) {
    return { kas, mutasiKas: mutasi }
  }

  const target =
    kas.find(a => a.tipe === 'RDN' && a.mata === mata) ||
    kas.find(a => a.mata === mata) ||
    kas[0]

  if (!target) return { kas, mutasiKas: mutasi }

  const rate = d.kurs > 0 ? d.kurs : 16000
  let delta = nominal
  if (target.mata !== mata) {
    delta = target.mata === 'IDR' ? nominal * rate : nominal / rate
  }

  const jenisMutasi = jenisTrx === 'beli' ? 'keluar' : 'masuk'
  const nextKas = kas.map(a =>
    a.id === target.id
      ? {
          ...a,
          saldo:
            jenisMutasi === 'masuk'
              ? a.saldo + delta
              : Math.max(0, a.saldo - delta),
        }
      : a,
  )

  const itemMutasi: MutasiKas = {
    id: Math.random().toString(36).slice(2) + Date.now().toString(36),
    akunId: target.id,
    akunNama: target.nama,
    tanggal,
    jenis: jenisMutasi,
    jumlah: Number(delta.toFixed(target.mata === 'USD' ? 2 : 0)),
    mata: target.mata,
    keterangan,
  }

  return {
    kas: nextKas,
    mutasiKas: [itemMutasi, ...mutasi].slice(0, 200),
  }
}

export function ambilWatchlist(d: Data): ItemWatchlist[] {
  return Array.isArray(d.watchlist) ? d.watchlist : []
}

export function hargaWatchlist(it: ItemWatchlist, d: Data): number {
  const h = d.harga || {}
  const sym = String(it.simbol || '').trim()
  if (!sym) return 0

  if (it.kelas === 'saham') {
    return Number(h[`saham:${sym.toUpperCase()}`]) || 0
  }
  if (it.kelas === 'ussaham') {
    return Number(h[`ussaham:${sym.toUpperCase()}`]) || 0
  }
  if (it.kelas === 'crypto') {
    return (
      Number(h[`crypto:${sym.toLowerCase()}:IDR`]) ||
      Number(h[`crypto:${sym.toLowerCase()}`]) ||
      0
    )
  }
  if (it.kelas === 'forex') {
    return Number(h[`forex:${sym.toUpperCase()}`]) || 0
  }
  if (it.kelas === 'emas') {
    return Number(h['emas:IDR']) || Number(h['emas']) || 0
  }
  return 0
}

export function targetWatchlistTercapai(
  it: ItemWatchlist,
  hrg: number,
): boolean {
  if (!(hrg > 0) || !(it.targetHarga > 0)) return false
  return it.kondisi === 'dibawah'
    ? hrg <= it.targetHarga
    : hrg >= it.targetHarga
}
