export type Kelas =
  | 'saham'
  | 'ussaham'
  | 'reksa'
  | 'crypto'
  | 'forex'
  | 'emas'
  | 'properti'
  | 'deposito'

export type TipeTrx = 'beli' | 'jual'

export type Trx = {
  id: string
  tipe?: TipeTrx // default 'beli' jika kosong (kompatibel dengan data lama)
  tanggal: string
  jumlah: number
  harga: number
  kurs?: number // kurs USD/IDR historis saat transaksi (untuk Saham AS & Crypto USD)
}

export type Terima = {
  id: string
  tanggal: string
  jumlah: number
  jenis: string
}

export type SahamAset = {
  id: string
  kode: string
  lembar: number
  hargaBeli: number
  tanggal: string
  transaksi?: Trx[]
  penerimaan?: Terima[]
}

export type UsSahamAset = {
  id: string
  kode: string
  jenis?: 'Saham' | 'ETF'
  jumlah: number
  hargaBeli: number
  kursBeli?: number // kurs USD/IDR rata-rata tertimbang saat beli
  tanggal: string
  transaksi?: Trx[]
  penerimaan?: Terima[]
}

export type ReksaAset = {
  id: string
  nama: string
  jenis: string
  unit: number
  navBeli: number
  tanggal: string
  navTerbaru: number
  tglNav: string
  transaksi?: Trx[]
  penerimaan?: Terima[]
}

export type CryptoAset = {
  id: string
  coinId: string
  simbol: string
  jumlah: number
  hargaBeli: number
  mata: 'IDR' | 'USD'
  kursBeli?: number // kurs USD/IDR rata-rata tertimbang jika mata === 'USD'
  tanggal: string
  transaksi?: Trx[]
  penerimaan?: Terima[]
}

export type ForexAset = {
  id: string
  mata: string
  jumlah: number
  kursBeli: number
  tanggal: string
  transaksi?: Trx[]
}

export type EmasAset = {
  id: string
  jenis: string
  gram: number
  hargaBeli: number
  hargaManual: number
  tanggal: string
  transaksi?: Trx[]
}

export type PropertiAset = {
  id: string
  nama: string
  jenis: string
  lokasi?: string
  hargaBeli: number
  nilai: number
  tglNilai: string
  tanggal: string
  penerimaan?: Terima[]
}

export type DepositoAset = {
  id: string
  bank: string
  pokok: number
  bunga: number
  tanggal: string
  tenor: number
  pajak: number
  aro: boolean
}

export type AsetMap = {
  saham: SahamAset
  ussaham: UsSahamAset
  reksa: ReksaAset
  crypto: CryptoAset
  forex: ForexAset
  emas: EmasAset
  properti: PropertiAset
  deposito: DepositoAset
}

export type Aset = AsetMap[Kelas]

export type Harga = {
  saham: Record<string, number>
  us: Record<string, number>
  crypto: Record<string, number>
  forex: Record<string, number>
  emas: number
  kurs: number
  waktu: { saham?: string; us?: string; crypto?: string; forex?: string }
}

export type Data = {
  target: Partial<Record<Kelas, number>>
  saham: SahamAset[]
  ussaham: UsSahamAset[]
  reksa: ReksaAset[]
  crypto: CryptoAset[]
  forex: ForexAset[]
  emas: EmasAset[]
  properti: PropertiAset[]
  deposito: DepositoAset[]
  riwayat: { t: string; v: number; m?: number }[]
  harga: Harga
}

// Tanggal hari ini mengikuti zona waktu lokal perangkat (format YYYY-MM-DD), bukan UTC.
export const hariIni = (): string => new Date().toLocaleDateString('en-CA')
