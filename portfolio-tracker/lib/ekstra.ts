import { Data, Kelas } from './types'

export type TipeKas = 'RDN' | 'Dompet Kripto' | 'Kas USD' | 'Rekening Kas'

export type AkunKas = {
  id: string
  nama: string
  tipe: TipeKas
  mata: 'IDR' | 'USD'
  saldo: number
  catatan?: string
}

export type MutasiKas = {
  id: string
  akunId: string
  akunNama: string
  tanggal: string
  jenis: 'masuk' | 'keluar'
  jumlah: number
  mata: 'IDR' | 'USD'
  keterangan: string
}

export type KelasWatchlist = 'saham' | 'ussaham' | 'crypto' | 'forex' | 'emas'

export type ItemWatchlist = {
  id: string
  kelas: KelasWatchlist
  simbol: string
  nama: string
  kondisi: 'dibawah' | 'diatas'
  targetHarga: number
  catatan?: string
  dibuat: string
}

export type DataEkstra = Data & {
  kas?: AkunKas[]
  mutasiKas?: MutasiKas[]
  autoSyncKas?: boolean
  watchlist?: ItemWatchlist[]
}

export function ambilKas(d: Data): AkunKas[] {
  const raw = (d as DataEkstra).kas
  return Array.isArray(raw) ? raw : []
}

export function ambilMutasiKas(d: Data): MutasiKas[] {
  const raw = (d as DataEkstra).mutasiKas
  return Array.isArray(raw) ? raw : []
}

export function ambilAutoSyncKas(d: Data): boolean {
  return Boolean((d as DataEkstra).autoSyncKas)
}

export function ambilWatchlist(d: Data): ItemWatchlist[] {
  const raw = (d as DataEkstra).watchlist
  return Array.isArray(raw) ? raw : []
}

export function hitungTotalKasIDR(kas: AkunKas[], kursUsd: number): number {
  const rate = kursUsd > 0 ? kursUsd : 16000
  return kas.reduce((acc, a) => acc + (a.mata === 'USD' ? a.saldo * rate : a.saldo), 0)
}

export function hargaWatchlist(item: ItemWatchlist, d: Data): number {
  const sym = item.simbol.trim()
  if (item.kelas === 'saham') return Number(d.harga.saham?.[sym.toUpperCase()] || 0)
  if (item.kelas === 'ussaham') return Number(d.harga.us?.[sym.toUpperCase()] || 0)
  if (item.kelas === 'crypto') return Number(d.harga.crypto?.[sym.toLowerCase()] || 0)
  if (item.kelas === 'forex') return Number(d.harga.forex?.[sym.toUpperCase()] || 0)
  if (item.kelas === 'emas') return Number(d.harga.emas || 0)
  return 0
}

export function targetWatchlistTercapai(item: ItemWatchlist, hargaKini: number): boolean {
  if (!(hargaKini > 0) || !(item.targetHarga > 0)) return false
  return item.kondisi === 'dibawah' ? hargaKini <= item.targetHarga : hargaKini >= item.targetHarga
}

export const LABEL_KELAS_WATCHLIST: Record<KelasWatchlist, string> = {
  saham: 'Saham Indonesia',
  ussaham: 'Saham AS / ETF',
  crypto: 'Crypto',
  forex: 'Forex',
  emas: 'Emas',
}

export const SEMUA_KELAS: Kelas[] = [
  'saham',
  'ussaham',
  'reksa',
  'crypto',
  'forex',
  'emas',
  'properti',
  'deposito',
]
