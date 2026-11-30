'use client'
import { useState } from 'react'
import { Kelas, Aset, Trx, Terima } from '@/lib/types'
import { punyaTrx, KUNCI, daftarTrx, ringkasTrx, posisiPadaTanggal } from '@/lib/transaksi'
import { JENIS_TERIMA, mataTerima } from '@/lib/penerimaan'
import { rp } from '@/lib/calc'
import { hariIni } from '@/lib/seri'
import { InputUang } from './InputUang'

export const NAMA: Record<Kelas, string> = {
  saham: 'Saham',
  ussaham: 'Saham AS & ETF',
  reksa: 'Reksadana',
  crypto: 'Crypto',
  forex: 'Forex',
  emas: 'Emas',
  properti: 'Properti',
  deposito: 'Deposito',
}
export const WARNA: Record<Kelas, string> = {
  saham: '#2563eb',
  ussaham: '#4f46e5',
  reksa: '#059669',
  crypto: '#d97706',
  forex: '#0891b2',
  emas: '#ca8a04',
  properti: '#be123c',
  deposito: '#7c3aed',
}
export const KELAS = Object.keys(NAMA) as Kelas[]

type Fld = [string, string, string, string[]?]
export const F: Record<Kelas, Fld[]> = {
  saham: [
    ['kode', 'Kode saham (mis. BBCA)', 'text'],
    ['jumlah', 'Jumlah', 'number'],
    ['satuan', 'Satuan', 'select', ['Lot', 'Lembar']],
    ['hargaBeli', 'Harga beli per lembar (Rp)', 'number'],
    ['tanggal', 'Tanggal beli', 'date'],
  ],
  ussaham: [
    ['kode', 'Kode saham/ETF AS (mis. AAPL, VOO)', 'text'],
    ['jenis', 'Jenis', 'select', ['Saham', 'ETF']],
    ['jumlah', 'Jumlah lembar (boleh pecahan)', 'desimal'],
    ['hargaBeli', 'Harga beli per lembar (USD)', 'number'],
    ['kursBeli', 'Kurs beli USD/IDR (opsional, default kurs sekarang)', 'number'],
    ['tanggal', 'Tanggal beli', 'date'],
  ],
  reksa: [
    ['nama', 'Nama produk', 'text'],
    ['jenis', 'Jenis', 'select', ['Pasar uang', 'Obligasi', 'Campuran', 'Saham']],
    ['unit', 'Jumlah unit', 'number'],
    ['navBeli', 'NAV beli per unit (Rp)', 'number'],
    ['tanggal', 'Tanggal beli', 'date'],
    ['navTerbaru', 'NAV terbaru (Rp)', 'number'],
    ['tglNav', 'Tanggal NAV terbaru', 'date'],
  ],
  crypto: [
    ['coinId', 'ID coin CoinGecko (mis. bitcoin)', 'text'],
    ['simbol', 'Simbol (mis. BTC)', 'text'],
    ['jumlah', 'Jumlah koin', 'desimal'],
    ['hargaBeli', 'Harga beli per koin', 'number'],
    ['mata', 'Mata uang harga beli', 'select', ['IDR', 'USD']],
    ['kursBeli', 'Kurs beli USD/IDR (opsional, default kurs sekarang)', 'number'],
    ['tanggal', 'Tanggal beli', 'date'],
  ],
  forex: [
    ['mata', 'Mata uang', 'select', ['USD', 'EUR', 'SGD', 'JPY', 'GBP', 'AUD', 'MYR', 'CNY', 'HKD', 'SAR']],
    ['jumlah', 'Jumlah (dalam mata uang asing)', 'number'],
    ['kursBeli', 'Kurs beli (Rp per 1 unit)', 'number'],
    ['tanggal', 'Tanggal beli', 'date'],
  ],
  emas: [
    ['jenis', 'Jenis', 'select', ['Emas batangan', 'Perhiasan', 'Emas digital']],
    ['gram', 'Jumlah (gram)', 'number'],
    ['hargaBeli', 'Harga beli per gram (Rp)', 'number'],
    ['hargaManual', 'Harga jual sekarang per gram (opsional)', 'number'],
    ['tanggal', 'Tanggal beli', 'date'],
  ],
  properti: [
    ['nama', 'Nama properti', 'text'],
    ['jenis', 'Jenis', 'select', ['Tanah', 'Rumah', 'Apartemen', 'Ruko']],
    ['lokasi', 'Lokasi (opsional)', 'text'],
    ['hargaBeli', 'Harga beli (Rp)', 'number'],
    ['nilai', 'Estimasi nilai sekarang (Rp)', 'number'],
    ['tglNilai', 'Tanggal estimasi nilai', 'date'],
    ['tanggal', 'Tanggal beli', 'date'],
  ],
  deposito: [
    ['bank', 'Bank', 'text'],
    ['pokok', 'Nominal pokok (Rp)', 'number'],
    ['bunga', 'Bunga per tahun (%)', 'number'],
    ['tanggal', 'Tanggal mulai', 'date'],
    ['tenor', 'Tenor (bulan)', 'number'],
    ['pajak', 'Pajak bunga (%)', 'number'],
    ['aro', 'Perpanjang otomatis (ARO)', 'select', ['Tidak', 'Ya']],
  ],
}

const UANG = new Set(['hargaBeli', 'kursBeli', 'navBeli', 'navTerbaru', 'hargaManual', 'nilai', 'pokok'])
const kolomUang = (k: Kelas, key: string) => UANG.has(key) || (k === 'forex' && key === 'jumlah')
const OPSIONAL = new Set(['hargaManual', 'lokasi', 'kursBeli'])

const SEMBUNYI: Record<string, string[]> = {
  saham: ['jumlah', 'satuan', 'hargaBeli', 'tanggal'],
  ussaham: ['jumlah', 'hargaBeli', 'kursBeli', 'tanggal'],
  reksa: ['unit', 'navBeli', 'tanggal'],
  crypto: ['jumlah', 'hargaBeli', 'kursBeli', 'tanggal'],
  forex: ['jumlah', 'kursBeli', 'tanggal'],
  emas: ['gram', 'hargaBeli', 'tanggal'],
}

export const labelJumlah = (k: Kelas, q: number, a: any, loc: string, t: (s: string) => string) => {
  const f = (n: number) => n.toLocaleString(loc, { maximumFractionDigits: 8 })
  return k === 'ussaham'
    ? `${f(q)} ${t('lembar')}`
    : k === 'saham'
      ? q % 100 === 0
        ? `${f(q / 100)} lot (${f(q)} ${t('lembar')})`
        : `${f(q)} ${t('lembar')}`
      : k === 'reksa'
        ? `${f(q)} ${t('unit')}`
        : k === 'crypto'
          ? `${f(q)} ${a.simbol}`
          : k === 'forex'
            ? `${f(q)} ${a.mata}`
            : `${f(q)} gram`
}

export function Form({ k, awal, t, onSave, onClose }: { t: (s: string) => string; k: Kelas; awal?: any; onSave: (o: any) => void; onClose: () => void }) {
  const today = hariIni()
  const lokalUang = t('id-ID').startsWith('id') ? 'id' : 'en'
  const [v, setV] = useState<Record<string, string>>(() => {
    const o: Record<string, string> = {}
    F[k].forEach(([key, , tp, opts]) => {
      let x = awal?.[key]
      if (k === 'saham' && key === 'jumlah') x = awal?.lembar
      if (k === 'saham' && key === 'satuan') x = awal ? 'Lembar' : 'Lot'
      if (key === 'aro' && awal) x = awal.aro ? 'Ya' : 'Tidak'
      if ((key === 'hargaManual' || key === 'kursBeli') && !x) x = ''
      o[key] =
        x != null
          ? tp === 'desimal'
            ? Number(x).toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 12 })
            : String(x)
          : tp === 'date'
            ? today
            : key === 'pajak'
              ? '20'
              : opts
                ? opts[0]
                : ''
    })
    return o
  })

  const fields = F[k].filter(([key]) => {
    if (awal && SEMBUNYI[k]?.includes(key)) return false
    if (k === 'crypto' && key === 'kursBeli' && v.mata !== 'USD') return false
    return true
  })

  const [err, setErr] = useState('')
  const [opsi, setOpsi] = useState<any[]>([])

  const ubah = (key: string, val: string) => {
    setV(p => ({ ...p, [key]: val }))
    if (k === 'crypto' && key === 'coinId') {
      const m = opsi.find(c => c.id === val)
      if (m) setV(p => ({ ...p, simbol: m.symbol.toUpperCase() }))
      else if (val.length > 1) fetch(`/api/crypto?q=${encodeURIComponent(val)}`).then(r => r.json()).then(j => setOpsi(j.coins || [])).catch(() => {})
    }
  }

  const kirim = () => {
    for (const [key, label, tp] of fields) {
      const x = (v[key] || '').trim()
      if (tp === 'select') continue
      if (!x) {
        if (OPSIONAL.has(key)) continue
        return setErr(`${t(label)} ${t('wajib diisi')}`)
      }
      if (tp === 'number' || tp === 'desimal') {
        const n = Number(x.replace(',', '.'))
        if (!isFinite(n) || n < 0) return setErr(`${t(label)} ${t('harus berupa angka positif')}`)
        if (n === 0 && key !== 'bunga' && key !== 'pajak' && key !== 'kursBeli') return setErr(`${t(label)} ${t('harus lebih dari 0')}`)
      }
    }
    if (k === 'ussaham') {
      const x = (v.kode || '').trim().toLowerCase()
      const idx = /s\s*&?\s*p\s*-?\s*500|^sp-?500$/.test(x)
        ? t('S&P 500 adalah indeks, bukan produk yang bisa dibeli langsung. Pilih ETF yang mengikutinya, mis. VOO, SPY, atau IVV.')
        : /^(nasdaq|ndx)/.test(x)
          ? t('Nasdaq adalah indeks. Pilih ETF yang mengikutinya, mis. QQQ.')
          : /^(dow\s*jones|dow\s*30|djia$|dji$)/.test(x)
            ? t('Dow Jones adalah indeks. Pilih ETF yang mengikutinya, mis. DIA.')
            : ''
      if (idx) return setErr(idx)
      if (!/^[A-Za-z0-9.-]{1,10}$/.test(x)) return setErr(t('Kode tidak valid (mis. AAPL, VOO)'))
    }
    if (k === 'saham' && !awal) {
      const lb = (v.satuan === 'Lot' ? 100 : 1) * Number(v.jumlah)
      if (Math.abs(lb - Math.round(lb)) > 1e-9) return setErr(t('Jumlah lembar harus bilangan bulat'))
    }
    if (k === 'deposito' && (Number(v.pajak) > 100 || !Number.isInteger(Number(v.tenor)))) {
      return setErr(t('Pajak maksimal 100% dan tenor harus bilangan bulat'))
    }

    const o: any = { ...(awal || {}), id: awal?.id || Math.random().toString(36).slice(2) + Date.now().toString(36) }
    fields.forEach(([key, , tp]) => {
      if (key === 'kursBeli' && !(v[key] || '').trim()) {
        delete o.kursBeli
        return
      }
      o[key] = tp === 'number' ? Number(v[key]) : tp === 'desimal' ? Number(v[key].trim().replace(',', '.')) : v[key].trim()
    })
    if (k === 'saham') {
      if (!awal) o.lembar = Math.round(v.satuan === 'Lot' ? o.jumlah * 100 : o.jumlah)
      o.kode = o.kode.toUpperCase()
      delete o.jumlah
      delete o.satuan
    }
    if (k === 'crypto') {
      o.coinId = o.coinId.toLowerCase()
      o.simbol = o.simbol.toUpperCase()
      if (o.mata !== 'USD') delete o.kursBeli
    }
    if (k === 'ussaham') o.kode = String(o.kode).trim().toUpperCase()
    if (k === 'deposito') o.aro = v.aro === 'Ya'
    if (punyaTrx(k) && !awal) {
      o.transaksi = [
        {
          id: Math.random().toString(36).slice(2) + Date.now().toString(36),
          tanggal: o.tanggal,
          jumlah: o[KUNCI[k].q],
          harga: o[KUNCI[k].h],
          jenis: 'beli',
          ...(o.kursBeli ? { kurs: o.kursBeli } : {}),
        },
      ]
    }
    onSave(o)
  }

  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/50 sm:items-center" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-5 dark:bg-slate-900 sm:rounded-2xl" onClick={e => e.stopPropagation()}>
        <h2 className="mb-4 text-lg font-semibold">{t(awal ? 'Ubah' : 'Tambah')} {t(NAMA[k]).toLowerCase()}</h2>
        <div className="space-y-3">
          {fields.map(([key, label, tp, opts]) => (
            <label key={key} className="block text-sm">
              <span className="mb-1 block text-slate-600 dark:text-slate-400">{t(label)}</span>
              {tp === 'select' ? (
                <select value={v[key]} onChange={e => ubah(key, e.target.value)}>
                  {opts!.map(o => <option key={o} value={o}>{t(o)}</option>)}
                </select>
              ) : kolomUang(k, key) ? (
                <InputUang lokal={lokalUang} value={v[key]} onChange={x => ubah(key, x)} />
              ) : (
                <input
                  type={tp === 'number' ? 'number' : tp === 'desimal' ? 'text' : tp}
                  step="any"
                  inputMode={tp === 'number' || tp === 'desimal' ? 'decimal' : undefined}
                  placeholder={tp === 'desimal' ? '0.5' : undefined}
                  list={key === 'coinId' ? 'coins' : k === 'ussaham' && key === 'kode' ? 'etf-us' : undefined}
                  value={v[key]}
                  onChange={e =>
                    ubah(
                      key,
                      tp === 'desimal'
                        ? e.target.value.replace(',', '.').replace(/[^0-9.]/g, '').replace(/^(\d*\.\d*)\..*$/, '$1')
                        : e.target.value,
                    )
                  }
                />
              )}
            </label>
          ))}
          {punyaTrx(k) && (
            <p className="text-xs text-slate-500">
              {awal
                ? t('Jumlah, harga, dan tanggal beli diatur lewat Riwayat pembelian (tombol Ringkasan).')
                : t('Pembelian berikutnya bisa ditambahkan dengan tombol Beli lagi. Harga rata-rata dihitung otomatis.')}
            </p>
          )}
          <datalist id="etf-us">
            {[
              ['VOO', 'Vanguard S&P 500 ETF'],
              ['SPY', 'SPDR S&P 500 ETF'],
              ['IVV', 'iShares Core S&P 500 ETF'],
              ['QQQ', 'Invesco QQQ (Nasdaq 100)'],
              ['VTI', 'Vanguard Total US Market'],
              ['DIA', 'SPDR Dow Jones Industrial'],
              ['VT', 'Vanguard Total World'],
              ['SCHD', 'Schwab US Dividend Equity'],
              ['AAPL', 'Apple'],
              ['MSFT', 'Microsoft'],
              ['NVDA', 'NVIDIA'],
              ['GOOGL', 'Alphabet'],
              ['AMZN', 'Amazon'],
              ['TSLA', 'Tesla'],
              ['META', 'Meta'],
            ].map(([c, n]) => <option key={c} value={c}>{n}</option>)}
          </datalist>
          <datalist id="coins">{opsi.map(c => <option key={c.id} value={c.id}>{c.name} ({c.symbol})</option>)}</datalist>
        </div>
        {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn" onClick={onClose}>{t('Batal')}</button>
          <button className="btn-p" onClick={kirim}>{t('Simpan')}</button>
        </div>
      </div>
    </div>
  )
}

export function FormTrx({ k, a, awal, t, onSave, onClose }: {
  k: Kelas
  a: Aset
  awal?: Trx
  t: (s: string) => string
  onSave: (x: Trx) => void
  onClose: () => void
}) {
  const raw = a as Record<string, any>
  const today = hariIni()
  const saham = k === 'saham'
  const desimal = k === 'crypto' || k === 'ussaham'
  const loc = t('id-ID')
  const usd = (k === 'crypto' && raw.mata === 'USD') || k === 'ussaham'
  const plain = (n: number) => n.toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 12 })
  const kelipatanLot = !!awal && saham && awal.jumlah % 100 === 0

  const [jenis, setJenis] = useState<'beli' | 'jual'>(awal?.jenis || 'beli')
  const [tgl, setTgl] = useState(awal?.tanggal || today)
  const [satuan, setSatuan] = useState(saham && awal && !kelipatanLot ? 'Lembar' : 'Lot')
  const [jml, setJml] = useState(awal ? plain(saham && kelipatanLot ? awal.jumlah / 100 : awal.jumlah) : '')
  const [hrg, setHrg] = useState(awal ? plain(awal.harga) : '')
  const [kursTrx, setKursTrx] = useState(awal?.kurs ? plain(awal.kurs) : '')
  const [err, setErr] = useState('')

  const num = (x: string) => Number(x.trim().replace(',', '.'))
  const lembar = saham && satuan === 'Lot' ? num(jml) * 100 : num(jml)
  const qLabel = F[k].find(f => f[0] === (saham ? 'jumlah' : KUNCI[k].q))![1]
  const hLabel =
    jenis === 'jual'
      ? k === 'saham'
        ? 'Harga jual per lembar (Rp)'
        : k === 'ussaham'
          ? 'Harga jual per lembar (USD)'
          : k === 'reksa'
            ? 'NAV jual per unit (Rp)'
            : k === 'crypto'
              ? 'Harga jual per koin'
              : k === 'forex'
                ? 'Kurs jual (Rp per 1 unit)'
                : 'Harga jual per gram (Rp)'
      : F[k].find(f => f[0] === KUNCI[k].h)![1]
  const hLabelPenuh = t(hLabel) + (k === 'crypto' ? ` (${raw.mata})` : '')
  const uang = (n: number) => (usd ? `US$${n.toLocaleString(loc, { maximumFractionDigits: 2 })}` : rp(n))

  const trxLain = daftarTrx(k, a).filter(x => x.id !== awal?.id)
  const valid = jml.trim() !== '' && hrg.trim() !== '' && isFinite(lembar) && lembar > 0 && isFinite(num(hrg)) && num(hrg) > 0
  const simulasi = valid
    ? ringkasTrx([
        ...trxLain,
        { id: 'x', tanggal: tgl || today, jumlah: lembar, harga: num(hrg), jenis, kurs: usd && kursTrx.trim() ? num(kursTrx) : undefined },
      ])
    : null

  const kirim = () => {
    if (!tgl) return setErr(`${t('Tanggal beli')} ${t('wajib diisi')}`)
    if (tgl > today) return setErr(t('Tanggal beli tidak boleh di masa depan'))
    if (!jml.trim() || !isFinite(num(jml)) || num(jml) <= 0) return setErr(`${t(qLabel)} ${t('harus lebih dari 0')}`)
    if (!hrg.trim() || !isFinite(num(hrg)) || num(hrg) <= 0) return setErr(`${hLabelPenuh} ${t('harus lebih dari 0')}`)
    if (saham && Math.abs(lembar - Math.round(lembar)) > 1e-9) return setErr(t('Jumlah lembar harus bilangan bulat'))
    if (usd && kursTrx.trim() && (!isFinite(num(kursTrx)) || num(kursTrx) <= 0)) {
      return setErr(`${t('Kurs transaksi USD/IDR (opsional)')} ${t('harus lebih dari 0')}`)
    }
    if (simulasi && !simulasi.valid) {
      const sisa = ringkasTrx(trxLain.filter(x => x.tanggal <= tgl)).jumlah
      return setErr(`${t('Jumlah jual melebihi sisa kepemilikan')} (${labelJumlah(k, sisa, raw, loc, t)})`)
    }
    onSave({
      id: awal?.id || Math.random().toString(36).slice(2) + Date.now().toString(36),
      tanggal: tgl,
      jumlah: saham ? Math.round(lembar) : lembar,
      harga: num(hrg),
      jenis,
      ...(usd && kursTrx.trim() ? { kurs: num(kursTrx) } : {}),
    })
  }

  const nama = raw.kode || raw.simbol || raw.nama || raw.mata || t(raw.jenis || '')
  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/50 sm:items-center" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-5 dark:bg-slate-900 sm:rounded-2xl" onClick={e => e.stopPropagation()}>
        <h2 className="mb-4 text-lg font-semibold">{t(awal ? 'Ubah transaksi' : 'Catat transaksi')} {nama}</h2>
        <div className="space-y-3">
          <label className="block text-sm">
            <span className="mb-1 block text-slate-600 dark:text-slate-400">{t('Jenis transaksi')}</span>
            <select value={jenis} onChange={e => setJenis(e.target.value as 'beli' | 'jual')}>
              <option value="beli">{t('Beli')}</option>
              <option value="jual">{t('Jual')}</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-slate-600 dark:text-slate-400">{t('Tanggal beli')}</span>
            <input type="date" max={today} value={tgl} onChange={e => setTgl(e.target.value)} />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-slate-600 dark:text-slate-400">{t(qLabel)}</span>
            <span className="flex gap-2">
              <input
                type={desimal ? 'text' : 'number'}
                step="any"
                inputMode="decimal"
                placeholder={desimal ? '0.5' : undefined}
                value={jml}
                onChange={e =>
                  setJml(
                    desimal
                      ? e.target.value.replace(',', '.').replace(/[^0-9.]/g, '').replace(/^(\d*\.\d*)\..*$/, '$1')
                      : e.target.value,
                  )
                }
              />
              {saham && (
                <select className="!w-28" value={satuan} onChange={e => setSatuan(e.target.value)}>
                  <option value="Lot">{t('Lot')}</option>
                  <option value="Lembar">{t('Lembar')}</option>
                </select>
              )}
            </span>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-slate-600 dark:text-slate-400">{hLabelPenuh}</span>
            <InputUang lokal={loc.startsWith('id') ? 'id' : 'en'} value={hrg} onChange={setHrg} />
          </label>
          {usd && (
            <label className="block text-sm">
              <span className="mb-1 block text-slate-600 dark:text-slate-400">{t('Kurs transaksi USD/IDR (opsional)')}</span>
              <InputUang lokal={loc.startsWith('id') ? 'id' : 'en'} value={kursTrx} onChange={setKursTrx} />
            </label>
          )}
        </div>
        {simulasi && simulasi.valid && (
          <p className="mt-3 rounded-xl bg-slate-100 p-3 text-sm dark:bg-slate-800">
            {t('Setelah disimpan')}: <b>{labelJumlah(k, simulasi.jumlah, raw, loc, t)}</b>
            {simulasi.jumlah > 0 && (
              <>
                , {t('harga rata-rata')} <b>{uang(simulasi.rata)}</b>
              </>
            )}
            {simulasi.realisasi !== 0 && (
              <>
                {' '}· {t('Untung/rugi terealisasi')} <b>{uang(simulasi.realisasi)}</b>
              </>
            )}
          </p>
        )}
        {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn" onClick={onClose}>{t('Batal')}</button>
          <button className="btn-p" onClick={kirim}>{t('Simpan')}</button>
        </div>
      </div>
    </div>
  )
}

export function FormTerima({ k, a, awal, t, onSave, onClose }: {
  k: Kelas
  a: Aset
  awal?: Terima
  t: (s: string) => string
  onSave: (x: Terima) => void
  onClose: () => void
}) {
  const raw = a as Record<string, any>
  const today = hariIni()
  const loc = t('id-ID')
  const lokalUang = loc.startsWith('id') ? 'id' : 'en'
  const usd = mataTerima(k, a) === 'USD'
  const opsi = JENIS_TERIMA[k] || ['Lainnya']
  const bisaPerUnit = (k === 'saham' || k === 'ussaham' || k === 'reksa') && punyaTrx(k)

  const [tgl, setTgl] = useState(awal?.tanggal || today)
  const [jenis, setJenis] = useState(awal?.jenis || opsi[0])
  const [modeDiv, setModeDiv] = useState<'perUnit' | 'langsung'>(
    awal ? (awal.perUnit && awal.perUnit > 0 ? 'perUnit' : 'langsung') : bisaPerUnit && opsi[0] === 'Dividen' ? 'perUnit' : 'langsung',
  )
  const [tglCatat, setTglCatat] = useState(awal?.tglCatat || awal?.tanggal || today)
  const [perUnit, setPerUnit] = useState(awal?.perUnit ? String(awal.perUnit) : '')
  const [pajak, setPajak] = useState(awal?.pajak != null ? String(awal.pajak) : k === 'ussaham' ? '15' : '0')
  const [jml, setJml] = useState(awal ? String(awal.jumlah) : '')
  const [err, setErr] = useState('')

  const pakaiPerUnit = bisaPerUnit && jenis === 'Dividen' && modeDiv === 'perUnit'
  const unitPadaTglCatat = pakaiPerUnit && tglCatat ? posisiPadaTanggal(k, a, tglCatat).jumlah : 0
  const nilaiPerUnit = Number(perUnit.trim().replace(',', '.')) || 0
  const nilaiPajak = Math.min(100, Math.max(0, Number(pajak.trim().replace(',', '.')) || 0))
  const divKotor = unitPadaTglCatat * nilaiPerUnit
  const divPotongan = divKotor * (nilaiPajak / 100)
  const divBersih = Math.max(0, divKotor - divPotongan)
  const uang = (n: number) => (usd ? `US$${n.toLocaleString(loc, { maximumFractionDigits: 4 })}` : rp(n))

  const kirim = () => {
    if (!tgl) return setErr(`${t('Tanggal diterima')} ${t('wajib diisi')}`)
    if (tgl > today) return setErr(t('Tanggal diterima tidak boleh di masa depan'))

    if (pakaiPerUnit) {
      if (!tglCatat) return setErr(`${t('Tanggal pencatatan (recording date)')} ${t('wajib diisi')}`)
      if (unitPadaTglCatat <= 0) return setErr(t('Belum ada kepemilikan pada tanggal pencatatan tersebut'))
      if (!perUnit.trim() || !isFinite(nilaiPerUnit) || nilaiPerUnit <= 0) {
        return setErr(`${t('Dividen per lembar / unit')} ${t('harus lebih dari 0')}`)
      }
      onSave({
        id: awal?.id || Math.random().toString(36).slice(2) + Date.now().toString(36),
        tanggal: tgl,
        jumlah: Number(divBersih.toFixed(usd ? 4 : 2)),
        jenis,
        tglCatat,
        perUnit: nilaiPerUnit,
        pajak: nilaiPajak,
      })
      return
    }

    const n = Number(jml.trim().replace(',', '.'))
    if (!jml.trim() || !isFinite(n) || n <= 0) return setErr(`${t('Jumlah diterima')} ${t('harus lebih dari 0')}`)
    onSave({ id: awal?.id || Math.random().toString(36).slice(2) + Date.now().toString(36), tanggal: tgl, jumlah: n, jenis })
  }

  const nama = raw.kode || raw.simbol || raw.nama || ''
  const lbl = 'mb-1 block text-slate-600 dark:text-slate-400'
  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/50 sm:items-center" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-5 dark:bg-slate-900 sm:rounded-2xl" onClick={e => e.stopPropagation()}>
        <h2 className="mb-4 text-lg font-semibold">{t(awal ? 'Ubah penerimaan' : 'Catat penerimaan')} {nama}</h2>
        <div className="space-y-3">
          <label className="block text-sm">
            <span className={lbl}>{t('Jenis penerimaan')}</span>
            <select value={jenis} onChange={e => setJenis(e.target.value)}>{opsi.map(o => <option key={o} value={o}>{t(o)}</option>)}</select>
          </label>

          {bisaPerUnit && jenis === 'Dividen' && (
            <label className="block text-sm">
              <span className={lbl}>{t('Metode perhitungan')}</span>
              <select value={modeDiv} onChange={e => setModeDiv(e.target.value as 'perUnit' | 'langsung')}>
                <option value="perUnit">{t('Per lembar / unit (otomatis)')}</option>
                <option value="langsung">{t('Nominal total langsung')}</option>
              </select>
            </label>
          )}

          {pakaiPerUnit ? (
            <>
              <label className="block text-sm">
                <span className={lbl}>{t('Tanggal pencatatan (recording date)')}</span>
                <input type="date" max={today} value={tglCatat} onChange={e => setTglCatat(e.target.value)} />
              </label>

              <label className="block text-sm">
                <span className={lbl}>{t('Dividen per lembar / unit')} ({usd ? 'USD' : 'Rp'})</span>
                <InputUang lokal={lokalUang} value={perUnit} onChange={setPerUnit} />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-sm">
                  <span className={lbl}>{t('Pajak dividen (%)')}</span>
                  <input type="number" step="any" min="0" max="100" value={pajak} onChange={e => setPajak(e.target.value)} />
                </label>
                <label className="block text-sm">
                  <span className={lbl}>{t('Tanggal diterima')}</span>
                  <input type="date" max={today} value={tgl} onChange={e => setTgl(e.target.value)} />
                </label>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-xs space-y-1 dark:border-slate-800 dark:bg-slate-800/50">
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('Kepemilikan pada tanggal pencatatan')}</span>
                  <span className="font-medium tabular-nums">
                    {unitPadaTglCatat > 0 ? labelJumlah(k, unitPadaTglCatat, raw, loc, t) : `0 (${t('Belum ada kepemilikan pada tanggal pencatatan tersebut')})`}
                  </span>
                </div>
                {unitPadaTglCatat > 0 && nilaiPerUnit > 0 && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-500">{t('Dividen kotor')}</span>
                      <span className="tabular-nums">{uang(divKotor)}</span>
                    </div>
                    {nilaiPajak > 0 && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">{t('Potongan pajak')} ({nilaiPajak}%)</span>
                        <span className="tabular-nums text-red-600">-{uang(divPotongan)}</span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-slate-200 pt-1.5 font-semibold text-emerald-700 dark:border-slate-700 dark:text-emerald-400">
                      <span>{t('Total dividen bersih diterima')}</span>
                      <span className="tabular-nums">{uang(divBersih)}</span>
                    </div>
                  </>
                )}
              </div>
            </>
          ) : (
            <>
              <label className="block text-sm">
                <span className={lbl}>{t('Tanggal diterima')}</span>
                <input type="date" max={today} value={tgl} onChange={e => setTgl(e.target.value)} />
              </label>
              <label className="block text-sm">
                <span className={lbl}>{usd ? t('Jumlah diterima (USD, setelah pajak)') : t('Jumlah diterima (Rp, setelah pajak)')}</span>
                <InputUang lokal={lokalUang} value={jml} onChange={setJml} />
              </label>
            </>
          )}
        </div>
        {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn" onClick={onClose}>{t('Batal')}</button>
          <button className="btn-p" onClick={kirim}>{t('Simpan')}</button>
        </div>
      </div>
    </div>
  )
}
