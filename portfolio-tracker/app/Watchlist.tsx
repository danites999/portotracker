'use client'
import { useMemo, useState } from 'react'
import { Data, Kelas } from '@/lib/types'
import { rp } from '@/lib/calc'
import { hariIni } from '@/lib/seri'
import {
  ItemWatchlist,
  KelasWatchlist,
  LABEL_KELAS_WATCHLIST,
  ambilWatchlist,
  hargaWatchlist,
  targetWatchlistTercapai,
} from '@/lib/ekstra'

const card = 'rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-900/[0.02] transition-all duration-200 dark:border-slate-800/80 dark:bg-slate-900'
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36)

const KELAS_LIST: KelasWatchlist[] = ['saham', 'ussaham', 'crypto', 'forex', 'emas']

export function Watchlist({
  d,
  t,
  onSimpanWatchlist,
  onCekHarga,
  onTambahKePorto,
}: {
  d: Data
  t: (s: string) => string
  onSimpanWatchlist: (items: ItemWatchlist[]) => void
  onCekHarga: (kelas: KelasWatchlist, simbol: string) => Promise<void>
  onTambahKePorto: (kelas: Kelas) => void
}) {
  const items = useMemo(() => ambilWatchlist(d), [d])
  const [filterKelas, setFilterKelas] = useState<'semua' | KelasWatchlist>('semua')
  const [memuatHarga, setMemuatHarga] = useState(false)
  const [formBuka, setFormBuka] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [kelas, setKelas] = useState<KelasWatchlist>('saham')
  const [simbol, setSimbol] = useState('')
  const [nama, setNama] = useState('')
  const [kondisi, setKondisi] = useState<'dibawah' | 'diatas'>('dibawah')
  const [targetHarga, setTargetHarga] = useState('')
  const [catatan, setCatatan] = useState('')

  const formatHargaItem = (k: KelasWatchlist, val: number) => {
    if (!(val > 0)) return '-'
    if (k === 'ussaham') return `US$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    return rp(val)
  }

  const tercapaiList = useMemo(
    () => items.filter(it => targetWatchlistTercapai(it, hargaWatchlist(it, d))),
    [items, d],
  )

  const tampilItems = useMemo(
    () => (filterKelas === 'semua' ? items : items.filter(it => it.kelas === filterKelas)),
    [items, filterKelas],
  )

  const resetForm = () => {
    setFormBuka(false)
    setEditId(null)
    setKelas('saham')
    setSimbol('')
    setNama('')
    setKondisi('dibawah')
    setTargetHarga('')
    setCatatan('')
  }

  const mulaiEdit = (it: ItemWatchlist) => {
    setEditId(it.id)
    setKelas(it.kelas)
    setSimbol(it.simbol)
    setNama(it.nama)
    setKondisi(it.kondisi)
    setTargetHarga(String(it.targetHarga))
    setCatatan(it.catatan || '')
    setFormBuka(true)
  }

  const simpanItem = async (e: React.FormEvent) => {
    e.preventDefault()
    const symBersih =
      kelas === 'emas'
        ? 'EMAS'
        : kelas === 'crypto'
          ? simbol.trim().toLowerCase()
          : simbol.trim().toUpperCase().replace(/\.JK$/i, '')
    const targetNum = Math.abs(Number(targetHarga) || 0)
    if (!symBersih || targetNum <= 0) return

    const itemBaru: ItemWatchlist = {
      id: editId || uid(),
      kelas,
      simbol: symBersih,
      nama: nama.trim() || (kelas === 'emas' ? 'Emas Dunia (per gram)' : symBersih.toUpperCase()),
      kondisi,
      targetHarga: targetNum,
      catatan: catatan.trim() || undefined,
      dibuat: hariIni(),
    }

    const berikut = editId
      ? items.map(x => (x.id === editId ? itemBaru : x))
      : [itemBaru, ...items]

    onSimpanWatchlist(berikut)
    resetForm()

    setMemuatHarga(true)
    try {
      await onCekHarga(kelas, symBersih)
    } finally {
      setMemuatHarga(false)
    }
  }

  const hapusItem = (id: string) => {
    if (!confirm('Hapus aset ini dari watchlist?')) return
    onSimpanWatchlist(items.filter(x => x.id !== id))
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">Watchlist & Pengingat Harga Target</h2>
          <p className="text-xs text-slate-500">
            Pantau harga incaran secara real-time. Pemberitahuan muncul otomatis saat target harga tersentuh.
          </p>
        </div>
        <button
          type="button"
          className="btn-p text-xs"
          onClick={() => {
            if (formBuka) resetForm()
            else setFormBuka(true)
          }}
        >
          {formBuka ? t('Tutup') : '+ Tambah Watchlist'}
        </button>
      </div>

      {/* Ringkasan Status Watchlist */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className={card}>
          <p className="text-xs font-medium text-slate-500">Total Aset Dipantau</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{items.length}</p>
        </div>
        <div className={card}>
          <p className="text-xs font-medium text-slate-500">Target Harga Tercapai</p>
          <p className={`mt-1 text-2xl font-bold tabular-nums ${tercapaiList.length > 0 ? 'text-emerald-600' : ''}`}>
            {tercapaiList.length}
          </p>
        </div>
        <div className={card}>
          <p className="text-xs font-medium text-slate-500">Menunggu Harga Target</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{Math.max(0, items.length - tercapaiList.length)}</p>
        </div>
      </div>

      {/* Form Tambah / Edit Watchlist */}
      {formBuka && (
        <form onSubmit={simpanItem} className={`animate-expand-card ${card} space-y-3 border-emerald-500/40`}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">
              {editId ? 'Ubah Target Watchlist' : 'Tambah Aset ke Watchlist'}
            </h3>
            <button type="button" className="btn !px-2 !py-1 text-xs" onClick={resetForm}>
              ✕
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">Kelas Aset</span>
              <select
                value={kelas}
                onChange={e => {
                  const k = e.target.value as KelasWatchlist
                  setKelas(k)
                  if (k === 'emas') {
                    setSimbol('EMAS')
                    setNama('Emas Dunia (per gram)')
                  } else {
                    setSimbol('')
                    setNama('')
                  }
                }}
              >
                {KELAS_LIST.map(k => (
                  <option key={k} value={k}>{LABEL_KELAS_WATCHLIST[k]}</option>
                ))}
              </select>
            </label>

            {kelas !== 'emas' && (
              <label className="block text-xs">
                <span className="mb-1 block text-slate-500">
                  {kelas === 'crypto'
                    ? 'CoinGecko ID (contoh: bitcoin, solana) *'
                    : kelas === 'forex'
                      ? 'Kode Mata Uang (contoh: USD, SGD) *'
                      : 'Kode Ticker (contoh: BBCA, NVDA) *'}
                </span>
                <input
                  required
                  placeholder={kelas === 'crypto' ? 'bitcoin' : kelas === 'forex' ? 'USD' : 'BBCA'}
                  value={simbol}
                  onChange={e => setSimbol(e.target.value)}
                />
              </label>
            )}

            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">Nama Tampilan (opsional)</span>
              <input
                placeholder="Contoh: Bank Central Asia"
                value={nama}
                onChange={e => setNama(e.target.value)}
              />
            </label>

            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">Kondisi Pengingat</span>
              <select
                value={kondisi}
                onChange={e => setKondisi(e.target.value as 'dibawah' | 'diatas')}
              >
                <option value="dibawah">Target Beli (Harga ≤ Target)</option>
                <option value="diatas">Target Breakout / Jual (Harga ≥ Target)</option>
              </select>
            </label>

            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">
                Harga Target ({kelas === 'ussaham' ? 'USD' : 'IDR'}) *
              </span>
              <input
                type="number"
                step="any"
                min="0.0001"
                required
                placeholder={kelas === 'ussaham' ? '120' : '8500'}
                value={targetHarga}
                onChange={e => setTargetHarga(e.target.value)}
              />
            </label>

            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">Catatan Strategi (opsional)</span>
              <input
                placeholder="Contoh: Area support kuat / cicil 3 tahap"
                value={catatan}
                onChange={e => setCatatan(e.target.value)}
              />
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" className="btn text-xs" onClick={resetForm}>
              {t('Batal')}
            </button>
            <button type="submit" className="btn-p text-xs" disabled={memuatHarga}>
              {memuatHarga ? t('Memuat…') : t('Simpan')}
            </button>
          </div>
        </form>
      )}

      {/* Filter Kelas */}
      {items.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setFilterKelas('semua')}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
              filterKelas === 'semua'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'bg-slate-200/70 text-slate-600 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-400'
            }`}
          >
            Semua ({items.length})
          </button>
          {KELAS_LIST.map(k => {
            const cnt = items.filter(it => it.kelas === k).length
            if (!cnt) return null
            return (
              <button
                key={k}
                type="button"
                onClick={() => setFilterKelas(k)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  filterKelas === k
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'bg-slate-200/70 text-slate-600 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-400'
                }`}
              >
                {LABEL_KELAS_WATCHLIST[k]} ({cnt})
              </button>
            )
          })}
        </div>
      )}

      {/* Daftar Item Watchlist */}
      {tampilItems.length === 0 ? (
        <div className={`${card} py-12 text-center text-sm text-slate-500`}>
          Belum ada aset di daftar pantauan. Tambahkan saham, kripto, forex, atau emas incaranmu.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tampilItems.map(it => {
            const kini = hargaWatchlist(it, d)
            const kena = targetWatchlistTercapai(it, kini)
            const selisihPct = kini > 0 ? ((it.targetHarga - kini) / kini) * 100 : null

            return (
              <div
                key={it.id}
                className={`${card} flex flex-col justify-between hover:-translate-y-0.5 hover:shadow-md ${
                  kena ? 'border-emerald-500 ring-1 ring-emerald-500/40 bg-emerald-50/30 dark:bg-emerald-950/20' : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {LABEL_KELAS_WATCHLIST[it.kelas]}
                        </span>
                        {kena && (
                          <span className="rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            🎯 Target Tercapai
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 font-bold">{it.nama}</h3>
                      {it.nama.toUpperCase() !== it.simbol.toUpperCase() && (
                        <p className="text-[11px] uppercase text-slate-500">{it.simbol}</p>
                      )}
                    </div>
                    <div className="flex gap-2 text-xs">
                      <button type="button" className="text-blue-600 hover:underline" onClick={() => mulaiEdit(it)}>
                        {t('Ubah')}
                      </button>
                      <button type="button" className="text-red-600 hover:underline" onClick={() => hapusItem(it.id)}>
                        {t('Hapus')}
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-50/90 p-2.5 dark:bg-slate-800/50">
                    <div>
                      <p className="text-[11px] text-slate-500">Harga Pasar</p>
                      <p className="mt-0.5 text-sm font-bold tabular-nums">
                        {kini > 0 ? formatHargaItem(it.kelas, kini) : 'Memuat…'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500">
                        {it.kondisi === 'dibawah' ? 'Target Beli (≤)' : 'Target Jual (≥)'}
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                        {formatHargaItem(it.kelas, it.targetHarga)}
                      </p>
                    </div>
                  </div>

                  {selisihPct !== null && (
                    <p className={`mt-2 text-xs font-medium tabular-nums ${kena ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>
                      {kena
                        ? 'Harga sudah masuk area target!'
                        : `Jarak ke target: ${selisihPct >= 0 ? '+' : ''}${selisihPct.toFixed(2)}%`}
                    </p>
                  )}

                  {it.catatan && (
                    <p className="mt-1.5 text-xs text-slate-500">{it.catatan}</p>
                  )}
                </div>

                <div className="mt-4 border-t border-slate-200/70 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    className={`w-full text-xs ${kena ? 'btn-p' : 'btn'}`}
                    onClick={() => onTambahKePorto(it.kelas)}
                  >
                    + Catat ke Portofolio {LABEL_KELAS_WATCHLIST[it.kelas]}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
