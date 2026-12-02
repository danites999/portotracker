import {
  CryptoAset,
  Data,
  DepositoAset,
  EmasAset,
  ForexAset,
  Harga,
  Kelas,
  PropertiAset,
  ReksaAset,
  SahamAset,
  Terima,
  Trx,
  UsSahamAset,
  hariIni,
} from './types'
import { supabase } from './supabase'

const KEY = 'portfolio-tracker-v1'

export const KOSONG: Data = {
  target: {
    saham: 30,
    ussaham: 15,
    reksa: 15,
    crypto: 10,
    forex: 5,
    emas: 10,
    properti: 0,
    deposito: 15,
  },
  saham: [],
  ussaham: [],
  reksa: [],
  crypto: [],
  forex: [],
  emas: [],
  properti: [],
  deposito: [],
  riwayat: [],
  harga: { saham: {}, us: {}, crypto: {}, forex: {}, emas: 0, kurs: 16200, waktu: {} },
}

export const CONTOH: Data = {
  ...KOSONG,
  saham: [
    {
      id: '1',
      kode: 'BBCA',
      lembar: 500,
      hargaBeli: 9200,
      tanggal: '2025-06-15',
      transaksi: [{ id: 't1', tipe: 'beli', tanggal: '2025-06-15', jumlah: 500, harga: 9200 }],
      penerimaan: [{ id: 'p1', tanggal: '2025-12-10', jumlah: 135000, jenis: 'Dividen' }],
    },
    {
      id: '2',
      kode: 'TLKM',
      lembar: 1000,
      hargaBeli: 3100,
      tanggal: '2025-08-20',
      transaksi: [{ id: 't2', tipe: 'beli', tanggal: '2025-08-20', jumlah: 1000, harga: 3100 }],
    },
  ],
  ussaham: [
    {
      id: '8',
      kode: 'VOO',
      jenis: 'ETF',
      jumlah: 1.5,
      hargaBeli: 510,
      kursBeli: 15900,
      tanggal: '2025-07-01',
      transaksi: [{ id: 't8', tipe: 'beli', tanggal: '2025-07-01', jumlah: 1.5, harga: 510, kurs: 15900 }],
    },
  ],
  reksa: [
    {
      id: '3',
      nama: 'Sucorinvest Money Market Fund',
      jenis: 'Pasar Uang',
      unit: 2500,
      navBeli: 1850,
      tanggal: '2025-05-10',
      navTerbaru: 1935,
      tglNav: hariIni(),
    },
  ],
  crypto: [
    {
      id: '4',
      coinId: 'bitcoin',
      simbol: 'BTC',
      jumlah: 0.015,
      hargaBeli: 1350000000,
      mata: 'IDR',
      tanggal: '2025-09-01',
      transaksi: [{ id: 't4', tipe: 'beli', tanggal: '2025-09-01', jumlah: 0.015, harga: 1350000000 }],
    },
  ],
  forex: [{ id: '6', mata: 'USD', jumlah: 300, kursBeli: 15800, tanggal: '2025-07-12' }],
  emas: [{ id: '7', jenis: 'Emas fisik / Antam', gram: 5, hargaBeli: 1420000, hargaManual: 0, tanggal: '2025-04-05' }],
  deposito: [{ id: '5', bank: 'BCA', pokok: 10000000, bunga: 4.25, tanggal: '2025-11-01', tenor: 6, pajak: 20, aro: true }],
}

// --- Helper sanitasi skema impor & pemuatan data ---
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const num = (v: unknown, def = 0): number => (typeof v === 'number' && isFinite(v) ? v : Number(v) && isFinite(Number(v)) ? Number(v) : def)
const posNum = (v: unknown, def = 0): number => Math.max(0, num(v, def))
const str = (v: unknown, def = ''): string => (typeof v === 'string' ? v.trim() : def)
const tgl = (v: unknown, def = hariIni()): string => {
  const s = str(v)
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : def
}
const uid = (v: unknown, i: number) => str(v) || `imp-${Date.now()}-${i}`

function sanitasiTrx(raw: unknown): Trx[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const out: Trx[] = []
  raw.forEach((item, i) => {
    if (!isObj(item)) return
    const jumlah = posNum(item.jumlah)
    const harga = posNum(item.harga)
    if (jumlah <= 0) return
    const tipe = item.tipe === 'jual' ? 'jual' : 'beli'
    const kurs = posNum(item.kurs)
    out.push({
      id: uid(item.id, i),
      tipe,
      tanggal: tgl(item.tanggal),
      jumlah,
      harga,
      ...(kurs > 0 ? { kurs } : {}),
    })
  })
  return out.length ? out : undefined
}

function sanitasiTerima(raw: unknown): Terima[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const out: Terima[] = []
  raw.forEach((item, i) => {
    if (!isObj(item)) return
    const jumlah = posNum(item.jumlah)
    if (jumlah <= 0) return
    out.push({
      id: uid(item.id, i),
      tanggal: tgl(item.tanggal),
      jumlah,
      jenis: str(item.jenis, 'Dividen'),
    })
  })
  return out.length ? out : undefined
}

function sanitasiSaham(raw: unknown): SahamAset[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((x, i) => {
    if (!isObj(x)) return []
    const kode = str(x.kode).toUpperCase()
    if (!kode) return []
    return [{
      id: uid(x.id, i),
      kode,
      lembar: posNum(x.lembar),
      hargaBeli: posNum(x.hargaBeli),
      tanggal: tgl(x.tanggal),
      transaksi: sanitasiTrx(x.transaksi),
      penerimaan: sanitasiTerima(x.penerimaan),
    }]
  })
}

function sanitasiUsSaham(raw: unknown): UsSahamAset[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((x, i) => {
    if (!isObj(x)) return []
    const kode = str(x.kode).toUpperCase()
    if (!kode) return []
    const kursBeli = posNum(x.kursBeli)
    return [{
      id: uid(x.id, i),
      kode,
      jenis: x.jenis === 'ETF' ? 'ETF' : 'Saham',
      jumlah: posNum(x.jumlah),
      hargaBeli: posNum(x.hargaBeli),
      ...(kursBeli > 0 ? { kursBeli } : {}),
      tanggal: tgl(x.tanggal),
      transaksi: sanitasiTrx(x.transaksi),
      penerimaan: sanitasiTerima(x.penerimaan),
    }]
  })
}

function sanitasiReksa(raw: unknown): ReksaAset[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((x, i) => {
    if (!isObj(x)) return []
    const nama = str(x.nama)
    if (!nama) return []
    return [{
      id: uid(x.id, i),
      nama,
      jenis: str(x.jenis, 'Pasar Uang'),
      unit: posNum(x.unit),
      navBeli: posNum(x.navBeli),
      tanggal: tgl(x.tanggal),
      navTerbaru: posNum(x.navTerbaru, posNum(x.navBeli)),
      tglNav: tgl(x.tglNav, tgl(x.tanggal)),
      transaksi: sanitasiTrx(x.transaksi),
      penerimaan: sanitasiTerima(x.penerimaan),
    }]
  })
}

function sanitasiCrypto(raw: unknown): CryptoAset[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((x, i) => {
    if (!isObj(x)) return []
    const coinId = str(x.coinId).toLowerCase()
    if (!coinId) return []
    const kursBeli = posNum(x.kursBeli)
    return [{
      id: uid(x.id, i),
      coinId,
      simbol: str(x.simbol, coinId).toUpperCase(),
      jumlah: posNum(x.jumlah),
      hargaBeli: posNum(x.hargaBeli),
      mata: x.mata === 'USD' ? 'USD' : 'IDR',
      ...(kursBeli > 0 ? { kursBeli } : {}),
      tanggal: tgl(x.tanggal),
      transaksi: sanitasiTrx(x.transaksi),
      penerimaan: sanitasiTerima(x.penerimaan),
    }]
  })
}

function sanitasiForex(raw: unknown): ForexAset[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((x, i) => {
    if (!isObj(x)) return []
    const mata = str(x.mata).toUpperCase()
    if (!mata) return []
    return [{
      id: uid(x.id, i),
      mata,
      jumlah: posNum(x.jumlah),
      kursBeli: posNum(x.kursBeli),
      tanggal: tgl(x.tanggal),
      transaksi: sanitasiTrx(x.transaksi),
    }]
  })
}

function sanitasiEmas(raw: unknown): EmasAset[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((x, i) => {
    if (!isObj(x)) return []
    return [{
      id: uid(x.id, i),
      jenis: str(x.jenis, 'Emas fisik / Antam'),
      gram: posNum(x.gram),
      hargaBeli: posNum(x.hargaBeli),
      hargaManual: posNum(x.hargaManual),
      tanggal: tgl(x.tanggal),
      transaksi: sanitasiTrx(x.transaksi),
    }]
  })
}

function sanitasiProperti(raw: unknown): PropertiAset[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((x, i) => {
    if (!isObj(x)) return []
    const nama = str(x.nama)
    if (!nama) return []
    const lokasi = str(x.lokasi)
    return [{
      id: uid(x.id, i),
      nama,
      jenis: str(x.jenis, 'Rumah'),
      ...(lokasi ? { lokasi } : {}),
      hargaBeli: posNum(x.hargaBeli),
      nilai: posNum(x.nilai, posNum(x.hargaBeli)),
      tglNilai: tgl(x.tglNilai, tgl(x.tanggal)),
      tanggal: tgl(x.tanggal),
      penerimaan: sanitasiTerima(x.penerimaan),
    }]
  })
}

function sanitasiDeposito(raw: unknown): DepositoAset[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((x, i) => {
    if (!isObj(x)) return []
    const bank = str(x.bank)
    if (!bank) return []
    return [{
      id: uid(x.id, i),
      bank,
      pokok: posNum(x.pokok),
      bunga: posNum(x.bunga),
      tanggal: tgl(x.tanggal),
      tenor: Math.max(1, Math.round(posNum(x.tenor, 1))),
      pajak: Math.min(100, posNum(x.pajak, 20)),
      aro: Boolean(x.aro),
    }]
  })
}

function sanitasiHarga(raw: unknown): Harga {
  if (!isObj(raw)) return { ...KOSONG.harga }
  const mapNum = (m: unknown): Record<string, number> => {
    if (!isObj(m)) return {}
    const out: Record<string, number> = {}
    for (const [k, v] of Object.entries(m)) {
      const n = posNum(v)
      if (n > 0) out[k] = n
    }
    return out
  }
  const w = isObj(raw.waktu) ? raw.waktu : {}
  return {
    saham: mapNum(raw.saham),
    us: mapNum(raw.us),
    crypto: mapNum(raw.crypto),
    forex: mapNum(raw.forex),
    emas: posNum(raw.emas),
    kurs: posNum(raw.kurs, 16200) || 16200,
    waktu: {
      ...(str(w.saham) ? { saham: str(w.saham) } : {}),
      ...(str(w.us) ? { us: str(w.us) } : {}),
      ...(str(w.crypto) ? { crypto: str(w.crypto) } : {}),
      ...(str(w.forex) ? { forex: str(w.forex) } : {}),
    },
  }
}

export function sanitasiData(raw: unknown): Data | null {
  if (!isObj(raw)) return null
  // Minimal harus merupakan objek portofolio yang memiliki struktur array aset yang dikenali
  const kunciAset: Kelas[] = ['saham', 'ussaham', 'reksa', 'crypto', 'forex', 'emas', 'properti', 'deposito']
  if (!kunciAset.some(k => Array.isArray(raw[k]))) return null

  const target: Partial<Record<Kelas, number>> = { ...KOSONG.target }
  if (isObj(raw.target)) {
    for (const k of kunciAset) {
      if (raw.target[k] != null) target[k] = Math.min(100, posNum(raw.target[k]))
    }
  }

  const riwayat = Array.isArray(raw.riwayat)
    ? raw.riwayat.flatMap(r => {
        if (!isObj(r)) return []
        const t = tgl(r.t, '')
        if (!t) return []
        const m = r.m != null ? posNum(r.m) : undefined
        return [{ t, v: posNum(r.v), ...(m != null ? { m } : {}) }]
      })
    : []

  return {
    target,
    saham: sanitasiSaham(raw.saham),
    ussaham: sanitasiUsSaham(raw.ussaham),
    reksa: sanitasiReksa(raw.reksa),
    crypto: sanitasiCrypto(raw.crypto),
    forex: sanitasiForex(raw.forex),
    emas: sanitasiEmas(raw.emas),
    properti: sanitasiProperti(raw.properti),
    deposito: sanitasiDeposito(raw.deposito),
    riwayat,
    harga: sanitasiHarga(raw.harga),
  }
}

export function muat(): Data {
  if (typeof window === 'undefined') return KOSONG
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return KOSONG
    return sanitasiData(JSON.parse(raw)) || KOSONG
  } catch {
    return KOSONG
  }
}

export function simpan(d: Data) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(KEY, JSON.stringify(d))
  } catch {
    // Abaikan jika storage penuh atau diblokir mode privat
  }
}

export function ekspor(d: Data) {
  const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `portofolio-${hariIni()}.json`
  a.click()
  URL.revokeObjectURL(a.href)
}

export function impor(file: File): Promise<Data> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => {
      try {
        const parsed = JSON.parse(String(r.result))
        const bersih = sanitasiData(parsed)
        if (!bersih) throw new Error('Struktur berkas cadangan tidak valid')
        resolve(bersih)
      } catch (e) {
        reject(e)
      }
    }
    r.onerror = () => reject(new Error('Gagal membaca berkas'))
    r.readAsText(file)
  })
}

export async function muatCloud(uid: string): Promise<Data | null> {
  if (!supabase) return null
  const { data, error } = await supabase.from('portfolios').select('data').eq('user_id', uid).maybeSingle()
  if (error || !data?.data) return null
  return sanitasiData(data.data)
}

export async function simpanCloud(uid: string, d: Data): Promise<boolean> {
  if (!supabase) return false
  const { error } = await supabase
    .from('portfolios')
    .upsert({ user_id: uid, data: d, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
  return !error
}
