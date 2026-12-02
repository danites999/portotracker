'use client'
import { useState, useMemo, useEffect } from 'react'
import { Data, Kelas } from '@/lib/types'
import { rp } from '@/lib/calc'
import { hariIni } from '@/lib/seri'
import { InputAngka, parseAngka } from './InputAngka'
import {
  ItemWatchlist,
  KelasWatchlist,
  ambilWatchlist,
  hargaWatchlist,
  targetWatchlistTercapai,
} from '@/lib/ekstra'

const card =
  'rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-900/[0.02] transition-all duration-200 dark:border-slate-800/80 dark:bg-slate-900'
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36)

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
  onTambahKePorto: (k: Kelas) => void
}) {
  const items = useMemo(() => ambilWatchlist(d), [d.watchlist])
  const [bukaForm, setBukaForm] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)

  const [kelas, setKelas] = useState<KelasWatchlist>('saham')
  const [simbol, setSimbol] = useState('')
  const [nama, setNama] = useState('')
  const [kondisi, setKondisi] = useState<'dibawah' | 'diatas'>('dibawah')
  const [targetHarga, setTargetHarga] = useState('')
  const [catatan, setCatatan] = useState('')

  useEffect(() => {
    items.forEach(it => {
      onCekHarga(it.kelas, it.simbol)
    })
  }, [items, onCekHarga])

  const tutupForm = () => {
    setBukaForm(false)
    setEditId(null)
    setSimbol('')
    setNama('')
    setTargetHarga('')
    setCatatan('')
  }

  const simpanItem = (e: React.FormEvent) => {
    e.preventDefault()
    const sym =
      kelas === 'crypto'
        ? simbol.trim().toLowerCase()
        : simbol.trim().toUpperCase()
    const tgt = parseAngka(targetHarga)
    if (!sym || tgt <= 0) return

    const itemBaru: ItemWatchlist = {
      id: editId || uid(),
      kelas,
      simbol: sym,
      nama: nama.trim() || sym.toUpperCase(),
      kondisi,
      targetHarga: tgt,
      catatan: catatan.trim() || undefined,
      dibuat: hariIni(),
    }

    const next = editId
      ? items.map(it => (it.id === editId ? itemBaru : it))
      : [itemBaru, ...items]

    onSimpanWatchlist(next)
    tutupForm()
  }

  const editItem = (it: ItemWatchlist) => {
    setEditId(it.id)
    setKelas(it.kelas)
    setSimbol(it.simbol)
    setNama(it.nama)
    setKondisi(it.kondisi)
    setTargetHarga(String(it.targetHarga))
    setCatatan(it.catatan || '')
    setBukaForm(true)
  }

  const hapusItem = (id: string) => {
    if (!confirm('Hapus aset ini dari watchlist?')) return
    onSimpanWatchlist(items.filter(it => it.id !== id))
  }

  const tercapaiCount = useMemo(
    () =>
      items.filter(it => targetWatchlistTercapai(it, hargaWatchlist(it, d)))
        .length,
    [items, d],
  )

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
            tutupForm()
            setBukaForm(true)
          }}
        >
          + Tambah Watchlist
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className={card}>
          <p className="text-xs font-medium text-slate-500">Total Aset Dipantau</p>
          <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">
            {items.length}
          </p>
        </div>

        <div className={card}>
          <p className="text-xs font-medium text-slate-500">Target Harga Tercapai</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-emerald-600 tabular-nums dark:text-emerald-400">
            {tercapaiCount}
          </p>
        </div>

        <div className={card}>
          <p className="text-xs font-medium text-slate-500">Menunggu Harga Target</p>
          <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">
            {items.length - tercapaiCount}
          </p>
        </div>
      </div>

      {bukaForm && (
        <form
          onSubmit={simpanItem}
          className={`animate-expand-card ${card} space-y-3.5 border-emerald-500/40`}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">
              {editId ? 'Ubah Target Watchlist' : 'Tambah Aset ke Watchlist'}
            </h3>
            <button
              type="button"
              className="btn !px-2 !py-1 text-xs"
              onClick={tutupForm}
            >
              ✕
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">Kelas Aset</span>
              <select
                value={kelas}
                onChange={e => setKelas(e.target.value as KelasWatchlist)}
              >
                <option value="saham">Saham Indonesia</option>
                <option value="ussaham">Saham AS / ETF</option>
                <option value="crypto">Crypto</option>
                <option value="forex">Forex</option>
                <option value="emas">Emas</option>
              </select>
            </label>

            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">
                {kelas === 'crypto'
                  ? 'CoinGecko ID, misal bitcoin *'
                  : kelas === 'forex'
                    ? 'Kode Mata Uang, misal USD *'
                    : kelas === 'emas'
                      ? 'Simbol (EMAS) *'
                      : 'Kode Ticker, misal BBCA *'}
              </span>
              <input
                required
                placeholder={
                  kelas === 'crypto'
                    ? 'bitcoin'
                    : kelas === 'ussaham'
                      ? 'AAPL'
                      : 'BBCA'
                }
                value={simbol}
                onChange={e => setSimbol(e.target.value)}
              />
            </label>

            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">Nama Tampilan</span>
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
                onChange={e =>
                  setKondisi(e.target.value as 'dibawah' | 'diatas')
                }
              >
                <option value="dibawah">Target Beli · Harga ≤ Target</option>
                <option value="diatas">
                  Target Breakout / Jual · Harga ≥ Target
                </option>
              </select>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">
                Harga Target ({kelas === 'ussaham' ? 'USD' : 'IDR'}) *
              </span>
              <InputAngka
                required
                placeholder="9000"
                value={targetHarga}
                onChange={e => setTargetHarga(e.target.value)}
              />
            </label>

            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">Catatan Strategi</span>
              <input
                placeholder="Contoh: Area support kuat / cicil 3 tahap"
                value={catatan}
                onChange={e => setCatatan(e.target.value)}
              />
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" className="btn text-xs" onClick={tutupForm}>
              {t('Batal')}
            </button>
            <button type="submit" className="btn-p text-xs">
              {t('Simpan')}
            </button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <div className={`${card} py-12 text-center text-sm text-slate-500`}>
          Belum ada aset di daftar pantauan. Tambahkan saham, kripto, forex, atau emas incaranmu.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(it => {
            const hrg = hargaWatchlist(it, d)
            const tercapai = targetWatchlistTercapai(it, hrg)
            const selisih =
              hrg > 0 ? ((hrg - it.targetHarga) / it.targetHarga) * 100 : 0

            return (
              <div
                key={it.id}
                className={`${card} flex flex-col justify-between transition hover:-translate-y-0.5 hover:shadow-md ${
                  tercapai
                    ? 'border-emerald-500/60 bg-emerald-50/40 dark:bg-emerald-950/20'
                    : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {it.kelas.toUpperCase()}
                        </span>
                        {tercapai && (
                          <span className="rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            Target Tercapai
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 text-base font-bold">
                        {it.simbol.toUpperCase()}
                      </h3>
                      <p className="text-xs text-slate-500">{it.nama}</p>
                    </div>

                    <div className="flex gap-2 text-xs">
                      <button
                        type="button"
                        className="text-blue-600 hover:underline"
                        onClick={() => editItem(it)}
                      >
                        {t('Ubah')}
                      </button>
                      <button
                        type="button"
                        className="text-red-600 hover:underline"
                        onClick={() => hapusItem(it.id)}
                      >
                        {t('Hapus')}
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/50">
                    <div>
                      <p className="text-[11px] text-slate-500">Harga Pasar</p>
                      <p className="mt-0.5 text-sm font-bold tabular-nums">
                        {hrg > 0
                          ? it.kelas === 'ussaham'
                            ? `US$${hrg}`
                            : rp(hrg)
                          : 'Memuat…'}
                      </p>
                    </div>

                    <div>
                      <p className="text-[11px] text-slate-500">
                        {it.kondisi === 'dibawah'
                          ? 'Target Beli ≤'
                          : 'Target Jual ≥'}
                      </p>
                      <p className="mt-0.5 text-sm font-bold tabular-nums">
                        {it.kelas === 'ussaham'
                          ? `US$${it.targetHarga}`
                          : rp(it.targetHarga)}
                      </p>
                    </div>
                  </div>

                  {hrg > 0 && (
                    <p
                      className={`mt-2 text-[11px] font-medium tabular-nums ${
                        selisih <= 0 ? 'text-emerald-600' : 'text-slate-500'
                      }`}
                    >
                      Jarak ke target: {selisih >= 0 ? '+' : ''}
                      {selisih.toFixed(2)}%
                    </p>
                  )}

                  {it.catatan && (
                    <p className="mt-1 text-xs text-slate-500">{it.catatan}</p>
                  )}
                </div>

                <div className="mt-4 border-t border-slate-200/70 pt-2 dark:border-slate-800">
                  <button
                    type="button"
                    className="btn w-full !py-1 text-xs"
                    onClick={() => {
                      const mapping: Record<string, Kelas> = {
                        saham: 'saham',
                        ussaham: 'ussaham',
                        crypto: 'crypto',
                        forex: 'forex',
                        emas: 'emas',
                      }
                      onTambahKePorto(mapping[it.kelas] || 'saham')
                    }}
                  >
                    + Catat ke Portofolio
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
