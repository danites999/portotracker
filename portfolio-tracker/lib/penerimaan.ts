import { Kelas, Terima } from './types'

const KELAS_TERIMA: Kelas[] = ['saham', 'ussaham', 'reksa', 'crypto', 'properti', 'deposito']

export function punyaTerima(k: Kelas): boolean {
  return KELAS_TERIMA.includes(k)
}

export function mataTerima(k: Kelas, a: any): 'IDR' | 'USD' {
  if (k === 'ussaham') return 'USD'
  if (k === 'crypto' && a?.mata === 'USD') return 'USD'
  return 'IDR'
}

export function daftarTerima(a: any): Terima[] {
  if (!Array.isArray(a?.terima)) return []
  return [...a.terima].sort((x, y) => String(y.tanggal).localeCompare(String(x.tanggal)))
}

export function totalTerima(a: any): number {
  return daftarTerima(a).reduce((acc, x) => acc + (Number(x.jumlah) || 0), 0)
}
