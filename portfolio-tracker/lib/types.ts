export type Kelas = 'saham' | 'ussaham' | 'reksa' | 'crypto' | 'forex' | 'emas' | 'properti' | 'deposito'

export type Trx = {
  id: string
  tanggal: string
  jumlah: number
  harga: number
  jenis?: 'beli' | 'jual'
  kurs?: number
}

export type Terima = {
  id: string
  tanggal: string
  jumlah: number
  jenis: string
  tglCatat?: string
  perUnit?: number
  pajak?: number
}

export type DasarAset = {
  id: string
  tanggal: string
  transaksi?: Trx[]
  penerimaan?: Terima[]
  realisasi?: number
}

export type AsetSaham = DasarAset & { kode: string; lembar: number; hargaBeli: number }
export type AsetUsSaham = DasarAset & { kode: string; jenis?: string; jumlah: number; hargaBeli: number; kursBeli?: number }
export type AsetReksa = DasarAset & { nama: string; jenis: string; unit: number; navBeli: number; navTerbaru: number; tglNav: string }
export type AsetCrypto = DasarAset & { coinId: string; simbol: string; jumlah: number; hargaBeli: number; mata: string; kursBeli?: number }
export type AsetForex = DasarAset & { mata: string; jumlah: number; kursBeli: number }
export type AsetEmas = DasarAset & { jenis: string; gram: number; hargaBeli: number; hargaManual: number }
export type AsetProperti = DasarAset & { nama: string; jenis: string; lokasi?: string; hargaBeli: number; nilai: number; tglNilai: string }
export type AsetDeposito = DasarAset & { bank: string; pokok: number; bunga: number; tenor: number; pajak: number; aro: boolean }

export type Aset = AsetSaham | AsetUsSaham | AsetReksa | AsetCrypto | AsetForex | AsetEmas | AsetProperti | AsetDeposito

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
  saham: AsetSaham[]
  ussaham: AsetUsSaham[]
  reksa: AsetReksa[]
  crypto: AsetCrypto[]
  forex: AsetForex[]
  emas: AsetEmas[]
  properti: AsetProperti[]
  deposito: AsetDeposito[]
  riwayat: { t: string; v: number; m?: number }[]
  harga: Harga
}
