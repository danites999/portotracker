'use client'

import { useState } from 'react'
import { X, Plus, Trash2 } from 'lucide-react'
import { Aset, Kelas, Terima, hariIni } from '@/lib/types'
import { JENIS_TERIMA, daftarTerima, hapusTerima, mataTerima, tambahTerima, totalTerima } from '@/lib/penerimaan'

type Props = {
  kelas: Kelas
  aset: Aset
  namaAset: string
  kursSekarang: number
  M: (idr: number) => string
  t: (s: string) => string
  onSave: (asetBaru: Aset) => void
  onClose: () => void
}

export default function ModalTerima({ kelas, aset, namaAset, kursSekarang, M, t, onSave, onClose }: Props) {
  const opsiJenis = JENIS_TERIMA[kelas] || ['Dividen']
  const mata = mataTerima(kelas, aset)
  const [curAset, setCurAset] = useState<Aset>(aset)
  const [jenis, setJenis] = useState<string>(opsiJenis[0])
  const [tanggal, setTanggal] = useState<string>(hariIni())
  const [jumlah, setJumlah] = useState<string>('')
  const [err, setErr] = useState<string>('')

  const list = daftarTerima(curAset)
  const total = totalTerima(curAset)

  const fmtNominal = (n: number) =>
    mata === 'USD'
      ? `US$${n.toLocaleString(t('id-ID'), { maximumFractionDigits: 2 })} (${M(n * kursSekarang)})`
      : M(n)

  function tambah(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    if (!tanggal || tanggal > hariIni()) {
      setErr(t('Tanggal tidak boleh melebihi hari ini.'))
      return
    }
    const q = Number(jumlah)
    if (!isFinite(q) || q <= 0) {
      setErr(t('Lengkapi seluruh kolom wajib dengan nilai yang valid.'))
      return
    }
    const item: Terima = {
      id: `inc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tanggal,
      jumlah: q,
      jenis,
    }
    const updated = tambahTerima(curAset, item)
    setCurAset(updated)
    onSave(updated)
    setJumlah('')
  }

  function hapus(id: string) {
    const updated = hapusTerima(curAset, id)
    setCurAset(updated)
    onSave(updated)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl border border-slate-800 bg-slate-900 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <h2 className="text-lg font-semibold">
            {t('Riwayat Penerimaan')} — <span className="text-emerald-400">{namaAset}</span>
          </h2>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6 text-sm">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <p className="text-xs text-slate-400">{t('Total diterima')}</p>
            <p className="mt-1 text-base font-semibold text-emerald-400">{fmtNominal(total)}</p>
          </div>

          <form onSubmit={tambah} className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/40 p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-slate-400">{t('Jenis Penerimaan')}</label>
                <select
                  value={jenis}
                  onChange={e => setJenis(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                >
                  {opsiJenis.map(j => (
                    <option key={j} value={j}>
                      {t(j)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">{t('Tanggal')}</label>
                <input
                  type="date"
                  max={hariIni()}
                  value={tanggal}
                  onChange={e => setTanggal(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  {t('Jumlah Diterima')} ({mata})
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={jumlah}
                  onChange={e => setJumlah(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                />
              </div>
            </div>

            {err && <p className="text-xs text-rose-400">{err}</p>}

            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <Plus className="h-4 w-4" />
              {t('Tambah Penerimaan')}
            </button>
          </form>

          <div className="space-y-2">
            {list.length === 0 ? (
              <p className="py-4 text-center text-slate-400">{t('Belum ada catatan penerimaan.')}</p>
            ) : (
              list.map(x => (
                <div
                  key={x.id}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/40 px-4 py-2.5"
                >
                  <div>
                    <p className="font-medium text-white">
                      {t(x.jenis)} · {fmtNominal(x.jumlah)}
                    </p>
                    <p className="text-xs text-slate-400">{x.tanggal}</p>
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
              ))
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
