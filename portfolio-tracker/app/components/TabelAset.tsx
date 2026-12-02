'use client'

import { Plus, Pencil, ArrowLeftRight, Coins, Trash2, AlertTriangle, Info } from 'lucide-react'
import { Aset, Kelas } from '@/lib/types'
import { Baris } from '@/lib/calc'
import { punyaTrx } from '@/lib/transaksi'
import { bisaTerima } from '@/lib/penerimaan'

type Props = {
  kelas: Kelas
  judul: string
  items: Aset[]
  rows: Baris[]
  M: (idr: number) => string
  t: (s: string) => string
  onTambah: () => void
  onUbah: (item: Aset) => void
  onTrx: (item: Aset, nama: string) => void
  onTerima: (item: Aset, nama: string) => void
  onHapus: (id: string) => void
}

export default function TabelAset({
  kelas,
  judul,
  items,
  rows,
  M,
  t,
  onTambah,
  onUbah,
  onTrx,
  onTerima,
  onHapus,
}: Props) {
  const mapAset = new Map(items.map(a => [a.id, a]))
  const bisaTransaksi = punyaTrx(kelas)
  const bisaPenerimaan = bisaTerima(kelas)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-white">{t(judul)}</h2>
        <button
          type="button"
          onClick={onTambah}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
        >
          <Plus className="h-4 w-4" />
          {t('Tambah Aset')}
        </button>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
          {t('Belum ada aset pada kategori ini.')}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/70">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase tracking-wider text-slate-400">
                <th className="px-4 py-3.5">{t('Aset')}</th>
                <th className="px-4 py-3.5 text-right">{t('Modal')}</th>
                <th className="px-4 py-3.5 text-right">{t('Nilai Kini')}</th>
                <th className="px-4 py-3.5 text-right">{t('Untung / Rugi')}</th>
                <th className="px-4 py-3.5 text-right">{t('Aksi')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {rows.map(r => {
                const asal = mapAset.get(r.id)
                const pl = r.nilai - r.modal
                const plPct = r.modal > 0 ? (pl / r.modal) * 100 : 0

                return (
                  <tr key={r.id} className="hover:bg-slate-800/30">
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-semibold text-white">{r.nama}</p>
                      <p className="text-xs text-slate-400">{r.sub}</p>
                      {r.info && (
                        <p
                          className={`mt-1 flex items-center gap-1 text-[11px] ${
                            r.warn ? 'text-amber-300' : 'text-slate-400'
                          }`}
                        >
                          {r.warn ? (
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <Info className="h-3.5 w-3.5 shrink-0" />
                          )}
                          <span>{r.info}</span>
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-right align-top font-medium text-slate-200">{M(r.modal)}</td>

                    <td className="px-4 py-3.5 text-right align-top">
                      <p className="font-semibold text-white">{M(r.nilai)}</p>
                      {r.est !== undefined && (
                        <p className="text-[11px] text-slate-400">
                          {t('Estimasi saat jatuh tempo')}: {M(r.est)}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-right align-top">
                      <p className={`font-semibold ${pl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {pl >= 0 ? '+' : ''}
                        {M(pl)} ({pl >= 0 ? '+' : ''}
                        {plPct.toFixed(2)}%)
                      </p>

                      {r.plUsd !== undefined && r.dampakKurs !== undefined && (
                        <div className="mt-0.5 space-y-0.5 text-[11px] text-slate-400">
                          <p>
                            {t('Imbal hasil USD')}:{' '}
                            <span className={r.plUsd >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                              {r.plUsd >= 0 ? '+' : ''}
                              {M(r.plUsd)}
                            </span>
                          </p>
                          <p>
                            {t('Dampak kurs')}:{' '}
                            <span className={r.dampakKurs >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                              {r.dampakKurs >= 0 ? '+' : ''}
                              {M(r.dampakKurs)}
                            </span>
                          </p>
                        </div>
                      )}

                      {r.terima !== undefined && r.terima > 0 && (
                        <p className="mt-0.5 text-[11px] text-emerald-400">
                          +{M(r.terima)} ({t('Penerimaan')})
                        </p>
                      )}

                      {r.realisasi !== undefined && r.realisasi !== 0 && (
                        <p
                          className={`mt-0.5 text-[11px] ${
                            r.realisasi > 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {t('Terealisasi')}: {r.realisasi > 0 ? '+' : ''}
                          {M(r.realisasi)}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-right align-top">
                      {asal && (
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onUbah(asal)}
                            title={t('Ubah')}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>{t('Ubah')}</span>
                          </button>

                          {bisaTransaksi && (
                            <button
                              type="button"
                              onClick={() => onTrx(asal, r.nama)}
                              title={t('Transaksi')}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-emerald-300 hover:bg-slate-700"
                            >
                              <ArrowLeftRight className="h-3.5 w-3.5" />
                              <span>{t('Transaksi')}</span>
                            </button>
                          )}

                          {bisaPenerimaan && (
                            <button
                              type="button"
                              onClick={() => onTerima(asal, r.nama)}
                              title={t('Penerimaan')}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-sky-300 hover:bg-slate-700"
                            >
                              <Coins className="h-3.5 w-3.5" />
                              <span>{t('Penerimaan')}</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(t('Yakin ingin menghapus aset ini?'))) {
                                onHapus(r.id)
                              }
                            }}
                            title={t('Hapus')}
                            className="inline-flex items-center rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
