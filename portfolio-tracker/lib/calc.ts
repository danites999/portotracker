export interface Baris {
  id: string
  nama: string
  sub: string
  info: string
  beli?: number
  kini?: number
  modal: number
  nilai: number
  terima?: number
  realisasi?: number
  warn?: boolean
  est?: number
}

export function rp(n: number): string {
  const val = Number(n) || 0
  const neg = val < 0
  const abs = Math.abs(val)
  const formatted =
    abs >= 100
      ? Math.round(abs).toLocaleString('id-ID')
      : abs.toLocaleString('id-ID', { maximumFractionDigits: 2 })
  return `${neg ? '-' : ''}Rp ${formatted}`
}
