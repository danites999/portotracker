// Penerimaan tunai dari aset: dividen, kupon, sewa, staking.
import { Aset, Kelas, Terima } from './types'

export type { Terima }

export const JENIS_TERIMA: Partial<Record<Kelas, string[]>> = {
  saham: ['Dividen'],
  ussaham: ['Dividen'],
  reksa: ['Dividen', 'Kupon'],
  properti: ['Sewa'],
  crypto: ['Staking', 'Airdrop'],
}

export const bisaTerima = (k: Kelas) => k in JENIS_TERIMA

// Satuan input penerimaan mengikuti mata uang aset (USD untuk Saham AS dan crypto USD).
export const mataTerima = (k: Kelas, a: Aset): 'IDR' | 'USD' =>
  k === 'ussaham' || (k === 'crypto' && 'mata' in a && a.mata === 'USD') ? 'USD' : 'IDR'

const getPenerimaan = (a: Aset): Terima[] =>
  'penerimaan' in a && Array.isArray(a.penerimaan) ? a.penerimaan : []

export const daftarTerima = (a: Aset): Terima[] =>
  [...getPenerimaan(a)].sort((x, y) => (x.tanggal < y.tanggal ? 1 : -1))

export const totalTerima = (a: Aset): number =>
  getPenerimaan(a).reduce((s, x) => s + (Number(x.jumlah) || 0), 0)

export const tambahTerima = <T extends Aset>(a: T, t: Terima): T => ({
  ...a,
  penerimaan: [...getPenerimaan(a), t],
})

export const hapusTerima = <T extends Aset>(a: T, id: string): T => ({
  ...a,
  penerimaan: getPenerimaan(a).filter(x => x.id !== id),
})
