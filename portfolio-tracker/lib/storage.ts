// Semua akses data lewat modul ini.
import { Data, Kelas } from './types'
import { sb } from './supabase'
import { terapkan } from './transaksi'
import { hariIni } from './seri'

const KEY = 'portfolio-tracker-v1'
const KELAS_LIST: Kelas[] = ['saham', 'ussaham', 'reksa', 'crypto', 'forex', 'emas', 'properti', 'deposito']

export const kosong = (): Data => ({
  target: {},
  saham: [],
  ussaham: [],
  reksa: [],
  crypto: [],
  forex: [],
  emas: [],
  properti: [],
  deposito: [],
  riwayat: [],
  harga: { saham: {}, us: {}, crypto: {}, forex: {}, emas: 0, kurs: 16000, waktu: {} },
})

const gabung = (j: any): Data => {
  const k = kosong()
  return { ...k, ...j, harga: { ...k.harga, ...(j.harga || {}) } }
}

export function muat(): Data {
  try {
    const r = localStorage.getItem(KEY)
    return r ? gabung(JSON.parse(r)) : kosong()
  } catch {
    return kosong()
  }
}

export function simpan(d: Data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(d))
  } catch {}
}

export function ekspor(d: Data) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }))
  a.download = `portofolio-${hariIni()}.json`
  a.click()
}

const angkaValid = (v: unknown) => typeof v === 'number' && isFinite(v)
const tglValid = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
const teksValid = (v: unknown) => typeof v === 'string' && v.trim().length > 0

export async function impor(f: File): Promise<Data> {
  const j = JSON.parse(await f.text())
  if (!j || typeof j !== 'object' || Array.isArray(j)) {
    throw new Error('File backup tidak valid atau format datanya rusak')
  }
  const adaKelas = KELAS_LIST.some(k => Array.isArray(j[k]))
  if (!adaKelas) throw new Error('File backup tidak valid atau format datanya rusak')

  const bersih: any = kosong()
  for (const k of KELAS_LIST) {
    if (j[k] == null) continue
    if (!Array.isArray(j[k])) throw new Error(`Format kelas ${k} tidak valid`)
    bersih[k] = j[k].map((item: any, idx: number) => {
      if (!item || typeof item !== 'object') throw new Error(`Data ke-${idx + 1} pada ${k} rusak`)
      const out: any = { ...item, id: teksValid(item.id) ? item.id : id() }
      if (!tglValid(out.tanggal)) throw new Error(`Tanggal tidak valid pada ${k} #${idx + 1}`)
      const cekAngka = (fields: string[]) => {
        for (const fld of fields) {
          out[fld] = Number(out[fld])
          if (!angkaValid(out[fld]) || out[fld] < 0) throw new Error(`Nilai ${fld} tidak valid pada ${k} #${idx + 1}`)
        }
      }
      if (k === 'saham') {
        if (!teksValid(out.kode)) throw new Error(`Kode saham kosong pada #${idx + 1}`)
        cekAngka(['lembar', 'hargaBeli'])
      } else if (k === 'ussaham') {
        if (!teksValid(out.kode)) throw new Error(`Kode saham AS kosong pada #${idx + 1}`)
        cekAngka(['jumlah', 'hargaBeli'])
        if (out.kursBeli != null) out.kursBeli = Number(out.kursBeli) || undefined
      } else if (k === 'reksa') {
        if (!teksValid(out.nama)) throw new Error(`Nama reksadana kosong pada #${idx + 1}`)
        if (!tglValid(out.tglNav)) out.tglNav = out.tanggal
        cekAngka(['unit', 'navBeli', 'navTerbaru'])
      } else if (k === 'crypto') {
        if (!teksValid(out.coinId) || !teksValid(out.simbol)) throw new Error(`Data crypto tidak lengkap pada #${idx + 1}`)
        cekAngka(['jumlah', 'hargaBeli'])
        if (out.kursBeli != null) out.kursBeli = Number(out.kursBeli) || undefined
      } else if (k === 'forex') {
        if (!teksValid(out.mata)) throw new Error(`Mata uang forex kosong pada #${idx + 1}`)
        cekAngka(['jumlah', 'kursBeli'])
      } else if (k === 'emas') {
        out.hargaManual = Number(out.hargaManual) || 0
        cekAngka(['gram', 'hargaBeli', 'hargaManual'])
      } else if (k === 'properti') {
        if (!teksValid(out.nama)) throw new Error(`Nama properti kosong pada #${idx + 1}`)
        if (!tglValid(out.tglNilai)) out.tglNilai = out.tanggal
        cekAngka(['hargaBeli', 'nilai'])
      } else if (k === 'deposito') {
        if (!teksValid(out.bank)) throw new Error(`Nama bank kosong pada #${idx + 1}`)
        out.aro = Boolean(out.aro)
        cekAngka(['pokok', 'bunga', 'tenor', 'pajak'])
      }
      if (Array.isArray(out.transaksi)) {
        out.transaksi = out.transaksi.filter((t: any) => t && tglValid(t.tanggal) && angkaValid(Number(t.jumlah)) && angkaValid(Number(t.harga)))
      }
      if (Array.isArray(out.penerimaan)) {
        out.penerimaan = out.penerimaan.filter((p: any) => p && tglValid(p.tanggal) && angkaValid(Number(p.jumlah)))
      }
      return out
    })
  }

  if (j.target && typeof j.target === 'object') {
    for (const k of KELAS_LIST) {
      if (angkaValid(Number(j.target[k])) && Number(j.target[k]) >= 0) bersih.target[k] = Number(j.target[k])
    }
  }
  if (Array.isArray(j.riwayat)) {
    bersih.riwayat = j.riwayat.filter((r: any) => r && tglValid(r.t) && angkaValid(Number(r.v)))
  }
  if (j.harga && typeof j.harga === 'object') {
    bersih.harga = { ...bersih.harga, ...j.harga }
  }
  return bersih as Data
}

const id = () => Math.random().toString(36).slice(2) + Date.now().toString(36)

export const contoh = (): Data => ({
  ...kosong(),
  saham: [
    terapkan(
      'saham',
      { id: id(), kode: 'BBCA', lembar: 0, hargaBeli: 0, tanggal: '2026-03-10', penerimaan: [{ id: id(), tanggal: '2026-06-15', jumlah: 150000, jenis: 'Dividen' }] },
      [
        { id: id(), tanggal: '2026-03-10', jumlah: 500, harga: 8800, jenis: 'beli' },
        { id: id(), tanggal: '2026-04-20', jumlah: 500, harga: 9200, jenis: 'beli' },
      ],
    ),
    { id: id(), kode: 'TLKM', lembar: 2000, hargaBeli: 3000, tanggal: '2026-05-02' },
  ],
  ussaham: [
    terapkan(
      'ussaham',
      { id: id(), kode: 'VOO', jenis: 'ETF', jumlah: 0, hargaBeli: 0, tanggal: '2026-05-05' },
      [
        { id: id(), tanggal: '2026-05-05', jumlah: 1.5, harga: 480, jenis: 'beli' },
        { id: id(), tanggal: '2026-08-12', jumlah: 1, harga: 520, jenis: 'beli' },
      ],
    ),
    { id: id(), kode: 'AAPL', jenis: 'Saham', jumlah: 2, hargaBeli: 200, tanggal: '2026-06-10' },
  ],
  reksa: [{ id: id(), nama: 'Contoh Pasar Uang', jenis: 'Pasar uang', unit: 5000, navBeli: 1500, tanggal: '2026-02-01', navTerbaru: 1520, tglNav: hariIni() }],
  crypto: [
    { id: id(), coinId: 'bitcoin', simbol: 'BTC', jumlah: 0.01, hargaBeli: 60000, mata: 'USD', tanggal: '2026-04-01' },
    { id: id(), coinId: 'ethereum', simbol: 'ETH', jumlah: 0.2, hargaBeli: 40000000, mata: 'IDR', tanggal: '2026-04-15' },
  ],
  forex: [
    { id: id(), mata: 'USD', jumlah: 1000, kursBeli: 16000, tanggal: '2026-06-01' },
    { id: id(), mata: 'SGD', jumlah: 500, kursBeli: 12000, tanggal: '2026-07-01' },
  ],
  emas: [{ id: id(), jenis: 'Emas batangan', gram: 10, hargaBeli: 1200000, hargaManual: 0, tanggal: '2026-01-15' }],
  properti: [{ id: id(), nama: 'Tanah Contoh', jenis: 'Tanah', lokasi: 'Lokasi contoh', hargaBeli: 300000000, nilai: 350000000, tglNilai: '2026-10-01', tanggal: '2024-05-01' }],
  deposito: [{ id: id(), bank: 'Bank Contoh', pokok: 50000000, bunga: 4.5, tanggal: '2026-09-01', tenor: 6, pajak: 20, aro: false }],
})

export async function muatCloud(): Promise<Data | null> {
  const { data, error } = await sb!.from('portfolios').select('data').maybeSingle()
  if (error) throw error
  return data ? gabung(data.data) : null
}

export async function simpanCloud(uid: string, d: Data) {
  const { error } = await sb!.from('portfolios').upsert({ user_id: uid, data: d, updated_at: new Date().toISOString() })
  if (error) throw error
}
