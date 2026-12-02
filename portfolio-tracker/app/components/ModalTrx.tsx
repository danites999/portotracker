'use client'

import { useState } from 'react'
import { X, Plus, Trash2, ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { Aset, TipeTrx, Trx, hariIni } from '@/lib/types'
import { TrxKelas, daftarTrx, ringkasTrx, terapkan, validasiUrutanTrx } from '@/lib/transaksi'
import { rp } from '@/lib/calc'

type Props = {
  kelas: TrxKelas
  aset: Aset
  namaAset: string
  kursSekarang: number
  M: (idr: number) => string
  t: (s: string) => string
  onSave: (asetBaru: Aset) => void
  onClose: () => void
}

export default function ModalTrx({ kelas, aset, namaAset, kursSekarang, M, t, onSave, onClose }: Props) {
  const isUsd = kelas === 'ussaham' || (kelas === 'crypto' && 'mata' in aset && aset.mata === 'USD')
  const [list, setList] = useState<Trx[]>(() => daftarTrx(kelas, aset))
  const [tipe, setTipe] = useState<TipeTrx>('beli')
  const [tanggal, setTanggal] = useState<string>(hariIni())
  const [jumlah, setJumlah] = useState<string>('')
  const [harga, setHarga] = useState<string>('')
  const [kurs, setKurs] = useState<string>(String(kursSekarang || 16200))
  const [err, setErr] = useState<string>('')

  const ringkas = ringkasTrx(list, isUsd ? kursSekarang : 1)
  const fmtUnit = (n: number) => n.toLocaleString(t('id-ID'), { maximumFractionDigits: 8 })
  const fmtHarga = (n: number) =>
    isUsd
      ? `US$${n.toLocaleString(t('id-ID'), { maximumFractionDigits: 4 })}`
      : M(n)

  function tambah(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    const today = hariIni()
    if (!tanggal || tanggal > today) {
      setErr(t('Tanggal transaksi tidak boleh melebihi hari ini.'))
      return
    }
    const q = Number(jumlah)
    const h = Number(harga)
    const k = Number(kurs)
    if (!isFinite(q) || q <= 0 || !isFinite(h) || h <= 0) {
      setErr(t('Jumlah dan harga harus lebih dari 0.'))
      return
    }

    const itemBaru: Trx = {
      id: `trx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tipe,
      tanggal,
      jumlah: q,
      harga: h,
      ...(isUsd && isFinite(k) && k > 0 ? { kurs: k } : {}),
    }

    const kandidat = [...list, itemBaru]
    if (!validasiUrutanTrx(kandidat)) {
      setErr(t('Saldo unit tidak mencukupi pada tanggal tersebut.'))
      return
    }

    setList(kandidat)
    onSave(terapkan(kelas, aset, kandidat, isUsd ? kursSekarang : 1))
    setJumlah('')
    setHarga('')
  }

  function hapus(id: string) {
    setErr('')
    const kandidat = list.filter(x => x.id !== id)
    if (!validasiUrutanTrx(kandidat)) {
      setErr(t('Saldo unit tidak mencukupi pada tanggal tersebut.'))
      return
    }
    setList(kandidat)
    onSave(terapkan(kelas, aset, kandidat, isUsd ? kursSekarang : 1))
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-800 bg-slate-900 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold">
              {t('Riwayat Transaksi')} — <span className="text-emerald-400">{namaAset}</span>
            </h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Ringkasan Posisi */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <p className="text-xs text-slate-400">{t('Sisa unit')}</p>
              <p className="mt-1 font-semibold text-white">{fmtUnit(ringkas.jumlah)}</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <p className="text-xs text-slate-400">{t('Harga rata-rata')}</p>
              <p className="mt-1 font-semibold text-white">{fmtHarga(ringkas.rata)}</p>
              {isUsd && (
                <p className="text-[11px] text-slate-400">
                  {t('Kurs rata-rata')}: {rp(ringkas.kursRata)}
                </p>
              )}
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <p className="text-xs text-slate-400">{t('Modal aktif')}</p>
              <p className="mt-1 font-semibold text-white">{M(ringkas.modalIdr)}</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <p className="text-xs text-slate-400">{t('Untung/rugi terealisasi')}</p>
              <p
                className={`mt-1 font-semibold ${
                  ringkas.realisasiIdr > 0
                    ? 'text-emerald-400'
                    : ringkas.realisasiIdr < 0
                      ? 'text-rose-400'
                      : 'text-slate-300'
                }`}
              >
                {ringkas.realisasiIdr >= 0 ? '+' : ''}
                {M(ringkas.realisasiIdr)}
              </p>
            </div>
          </div>

          {/* Form Tambah Transaksi Beli / Jual */}
          <form onSubmit={tambah} className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/50 p-4">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setTipe('beli')}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                  tipe === 'beli'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <ArrowDownLeft className="h-4 w-4" />
                {t('Beli')}
              </button>
              <button
                type="button"
                onClick={() => setTipe('jual')}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                  tipe === 'jual'
                    ? 'bg-amber-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <ArrowUpRight className="h-4 w-4" />
                {t('Jual')}
              </button>
            </div>

            <div className={`grid grid-cols-1 gap-3 ${isUsd ? 'sm:grid-cols-4' : 'sm:grid-cols-3'}`}>
              <div>
                <label className="mb-1 block text-xs text-slate-400">{t('Tanggal')}</label>
                <input
                  type="date"
                  max={hariIni()}
                  value={tanggal}
                  onChange={e => setTanggal(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs text-slate-400">{t('Jumlah')}</label>
                  {tipe === 'jual' && ringkas.jumlah > 0 && (
                    <button
                      type="button"
                      onClick={() => setJumlah(String(ringkas.jumlah))}
                      className="text-[11px] text-amber-400 hover:underline"
                    >
                      {t('Jual semua')}
                    </button>
                  )}
                </div>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={jumlah}
                  onChange={e => setJumlah(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  {t('Harga per satuan')} ({isUsd ? 'USD' : 'IDR'})
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={harga}
                  onChange={e => setHarga(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {isUsd && (
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    {tipe === 'beli' ? t('Kurs beli (USD/IDR)') : t('Kurs jual (USD/IDR)')}
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={kurs}
                    onChange={e => setKurs(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              )}
            </div>

            {err && <p className="text-xs text-rose-400">{err}</p>}

            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <Plus className="h-4 w-4" />
              {t('Tambah Transaksi')}
            </button>
          </form>

          {/* Daftar Riwayat */}
          <div className="space-y-2">
            {list.length === 0 ? (
              <p className="py-4 text-center text-sm text-slate-400">{t('Belum ada riwayat transaksi.')}</p>
            ) : (
              [...list]
                .sort((a, b) => (a.tanggal < b.tanggal ? 1 : -1))
                .map(x => {
                  const isJual = x.tipe === 'jual'
                  return (
                    <div
                      key={x.id}
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/40 px-4 py-2.5 text-sm"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                            isJual
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-emerald-500/15 text-emerald-300'
                          }`}
                        >
                          {isJual ? t('Jual') : t('Beli')}
                        </span>
                        <div>
                          <p className="font-medium text-white">
                            {fmtUnit(x.jumlah)} × {fmtHarga(x.harga)}
                            {isUsd && x.kurs ? (
                              <span className="ml-2 text-xs text-slate-400">
                                ({t('kurs')} {rp(x.kurs)})
                              </span>
                            ) : null}
                          </p>
                          <p className="text-xs text-slate-400">{x.tanggal}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => hapus(x.id)}
                        title={t('Hapus')}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )
                })
            )}
          </div>
        </div>

        <div className="border-t border-slate-800 px-6 py-3 text-right">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"
          >
            {t('Tutup')}
          </button>
        </div>
      </div>
    </div>
  )
}
