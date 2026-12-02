export type Kelas =
  | 'saham'
  | 'ussaham'
  | 'reksa'
  | 'crypto'
  | 'forex'
  | 'emas'
  | 'properti'
  | 'deposito'

export interface Trx {
  id: string
  tanggal: string
  jenis: 'beli' | 'jual'
  jumlah: number
  harga: number
}

export interface Terima {
  id: string
  tanggal: string
  jenis: string
  jumlah: number
  perUnit?: number
  tglCatat?: string
}

export interface AsetDasar {
  id: string
  tanggal: string
  trx?: Trx[]
  terima?: Terima[]
}

export interface Saham extends AsetDasar {
  kode: string
  jumlah: number
  hargaBeli: number
}

export interface UsSaham extends AsetDasar {
  kode: string
  jenis: 'Saham' | 'ETF' | string
  jumlah: number
  hargaBeli: number
  kursBeli?: number
}

export interface Reksa extends AsetDasar {
  nama: string
  jenis: string
  unit: number
  navBeli: number
  navTerbaru: number
  tglNav: string
}

export interface Crypto extends AsetDasar {
  coinId: string
  simbol: string
  mata: 'IDR' | 'USD'
  jumlah: number
  hargaBeli: number
}

export interface Forex extends AsetDasar {
  mata: string
  jumlah: number
  kursBeli: number
}

export interface Emas extends AsetDasar {
  jenis: string
  gram: number
  hargaBeli: number
  hargaManual: number
}

export interface Properti extends AsetDasar {
  jenis: string
  lokasi: string
  hargaBeli: number
  nilaiSekarang: number
}

export interface Deposito extends AsetDasar {
  bank: string
  pokok: number
  bunga: number
  tenor: number
  jatuhTempo: string
  autoRollOver: boolean
}

export type Aset =
  | Saham
  | UsSaham
  | Reksa
  | Crypto
  | Forex
  | Emas
  | Properti
  | Deposito

export interface Data {
  saham: Saham[]
  ussaham: UsSaham[]
  reksa: Reksa[]
  crypto: Crypto[]
  forex: Forex[]
  emas: Emas[]
  properti: Properti[]
  deposito: Deposito[]
  kurs: number
  harga: Record<string, number>
  kas?: any[]
  mutasiKas?: any[]
  autoSyncKas?: boolean
  watchlist?: any[]
}
