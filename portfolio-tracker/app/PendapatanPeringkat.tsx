'use client'
import { useMemo, useState } from 'react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { Data, Kelas } from '@/lib/types'
import { Baris } from '@/lib/calc'
import { daftarTerima, mataTerima } from '@/lib/penerimaan'
import { NAMA, WARNA, KELAS } from './FormAset'
import { KUNCI } from '@/lib/transaksi'

const card = 'rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-900/[0.02] transition-all duration-200 dark:border-slate-800/80 dark:bg-slate-900'
const pct = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`
const warna = (n: number) => (n >= 0 ? 'text-emerald-600' : 'text-red-600')

type ItemPeringkat = {
  id: string
  k: Kelas
  nama: string
  sub: string
  modal: number
  nilai: number
  terima: number
  realisasi: number
  totalHasil: number
  persen: number
}

export function PendapatanPeringkat({
  d,
  rows,
  M,
  t,
  onBukaAset,
}: {
  d: Data
  rows: Record<Kelas, Baris[]>
  M: (n: number, asli?: boolean) => string
  t: (s: string) => string
  onBukaAset: (k: Kelas, id: string) => void
}) {
  const [rentangBulan, setRentangBulan] = useState<6 | 12 | 0>(12)
  const [urutBerdasar, setUrutBerdasar] = useState<'persen' | 'nominal'>('persen')
  const loc = t('id-ID')
  const kursUsd = d.harga.kurs > 0 ? d.harga.kurs : 16000

  // 1. Agregasi Pendapatan Pasif Bulanan (dividen, kupon, bunga deposito, sewa)
  const { grafikBulanan, totalPasif, rataBulanan, bulanTertinggi, rincianSumber } = useMemo(() => {
    const perBulan = new Map<string, number>()
    const perAset = new Map<string, { nama: string; kelas: Kelas; total: number; jumlahCatat: number }>()

    KELAS.forEach(k => {
      ;(d[k] as any[]).forEach(a => {
        const list = daftarTerima(a)
        if (!list.length) return
        const isUsd = mataTerima(k, a) === 'USD'
        const namaAset = String(a.kode || a.simbol || a.nama || a.bank || a.jenis || t(NAMA[k]))

        list.forEach(trm => {
          const nilaiIdr = isUsd ? trm.jumlah * kursUsd : trm.jumlah
          if (!(nilaiIdr > 0) || !trm.tanggal) return
          const ym = trm.tanggal.slice(0, 7)
          perBulan.set(ym, (perBulan.get(ym) || 0) + nilaiIdr)

          const keyAset = `${k}-${a.id}`
          const eks = perAset.get(keyAset) || { nama: namaAset, kelas: k, total: 0, jumlahCatat: 0 }
          eks.total += nilaiIdr
          eks.jumlahCatat += 1
          perAset.set(keyAset, eks)
        })
      })
    })

    const semuaBulan = Array.from(perBulan.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([ym, total]) => {
        const label = new Date(`${ym}-01T00:00:00Z`).toLocaleDateString(loc, {
          month: 'short',
          year: '2-digit',
          timeZone: 'UTC',
        })
        return { ym, label, total }
      })

    const terfilter = rentangBulan > 0 ? semuaBulan.slice(-rentangBulan) : semuaBulan
    const sum = terfilter.reduce((acc, x) => acc + x.total, 0)
    const avg = terfilter.length > 0 ? sum / terfilter.length : 0
    const maxItem = terfilter.reduce<{ label: string; total: number } | null>(
      (best, cur) => (!best || cur.total > best.total ? cur : best),
      null,
    )

    const sumber = Array.from(perAset.values()).sort((a, b) => b.total - a.total)

    return {
      grafikBulanan: terfilter,
      totalPasif: sum,
      rataBulanan: avg,
      bulanTertinggi: maxItem,
      rincianSumber: sumber,
    }
  }, [d, kursUsd, loc, rentangBulan, t])

  // 2. Peringkat Performa Seluruh Aset Dimiliki
  const { daftarPeringkat, top3, bottom3 } = useMemo(() => {
    const semua: ItemPeringkat[] = []

    KELAS.forEach(k => {
      const qKey = (KUNCI as Record<string, { q: string } | undefined>)[k]?.q
      const mapAset = new Map((d[k] as any[]).map(a => [a.id, a]))

      rows[k].forEach(r => {
        const a = mapAset.get(r.id)
        if (qKey && a && Number(a[qKey] ?? 0) <= 1e-9) return
        const totalHasil = r.nilai - r.modal + (r.terima || 0) + (r.realisasi || 0)
        const persen = r.modal > 0 ? (totalHasil / r.modal) * 100 : 0
        semua.push({
          id: r.id,
          k,
          nama: r.nama,
          sub: r.sub,
          modal: r.modal,
          nilai: r.nilai,
          terima: r.terima || 0,
          realisasi: r.realisasi || 0,
          totalHasil,
          persen,
        })
      })
    })

    const terurut = semua.slice().sort((a, b) =>
      urutBerdasar === 'persen' ? b.persen - a.persen : b.totalHasil - a.totalHasil,
    )

    return {
      daftarPeringkat: terurut,
      top3: terurut.slice(0, 3),
      bottom3: terurut.length > 3 ? terurut.slice(-3).reverse() : terurut.slice().reverse(),
    }
  }, [d, rows, urutBerdasar])

  return (
    <div className="space-y-5">
      {/* Bagian 1: Grafik Pendapatan Pasif */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold">Grafik Pendapatan Pasif & Peringkat Aset</h2>
            <p className="text-xs text-slate-500">
              Pantau arus kas dividen, kupon, bunga deposito, dan peringkat imbal hasil seluruh aset.
            </p>
          </div>
          <div className="inline-flex rounded-xl bg-slate-200/70 p-1 dark:bg-slate-900">
            {([
              [6, '6 Bulan'],
              [12, '12 Bulan'],
              [0, 'Semua'],
            ] as const).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => setRentangBulan(val)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  rentangBulan === val
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className={card}>
            <p className="text-xs font-medium text-slate-500">Total Pendapatan Pasif (Periode)</p>
            <p className="mt-1 text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
              {M(totalPasif)}
            </p>
          </div>
          <div className={card}>
            <p className="text-xs font-medium text-slate-500">Rata-rata per Bulan Aktif</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{M(rataBulanan)}</p>
          </div>
          <div className={card}>
            <p className="text-xs font-medium text-slate-500">Bulan Tertinggi</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">
              {bulanTertinggi ? M(bulanTertinggi.total) : '-'}
            </p>
            {bulanTertinggi && (
              <p className="mt-0.5 text-[11px] text-slate-500">{bulanTertinggi.label}</p>
            )}
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className={card}>
            <h3 className="mb-3 text-sm font-semibold">Arus Kas Pasif Bulanan (Dividen, Kupon & Bunga)</h3>
            {grafikBulanan.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer>
                  <BarChart data={grafikBulanan}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b826" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis hide />
                    <Tooltip formatter={(v: number) => [M(v), 'Pendapatan Pasif']} />
                    <Bar dataKey="total" fill="#059669" radius={[8, 8, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="py-16 text-center text-sm text-slate-500">
                Belum ada catatan penerimaan dividen, kupon, atau bunga deposito.
              </p>
            )}
          </div>

          <div className={card}>
            <h3 className="mb-3 text-sm font-semibold">Penyumbang Pendapatan Pasif Terbesar</h3>
            {rincianSumber.length > 0 ? (
              <ul className="divide-y divide-slate-200/80 text-xs dark:divide-slate-800">
                {rincianSumber.slice(0, 6).map((s, idx) => (
                  <li key={`${s.nama}-${idx}`} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-semibold">{s.nama}</p>
                      <p className="text-[11px] text-slate-500">
                        {t(NAMA[s.kelas])} · {s.jumlahCatat}x penerimaan
                      </p>
                    </div>
                    <span className="font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                      {M(s.total)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-16 text-center text-xs text-slate-500">
                Catat dividen atau bunga di kartu detail masing-masing aset untuk melihat rincian di sini.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Bagian 2: Peringkat Aset Terbaik & Terendah */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold">Peringkat Performa Aset Dimiliki</h3>
          <div className="inline-flex rounded-xl bg-slate-200/70 p-1 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setUrutBerdasar('persen')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                urutBerdasar === 'persen'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              Berdasarkan % Return
            </button>
            <button
              type="button"
              onClick={() => setUrutBerdasar('nominal')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                urutBerdasar === 'nominal'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              Berdasarkan Nominal
            </button>
          </div>
        </div>

        {daftarPeringkat.length === 0 ? (
          <div className={`${card} py-10 text-center text-sm text-slate-500`}>
            Belum ada aset aktif yang dimiliki untuk diperingkatkan.
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {/* Top 3 Terbaik */}
              <div className={card}>
                <h4 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                  <span>🏆</span> 3 Aset Performa Terbaik
                </h4>
                <div className="space-y-2.5">
                  {top3.map((item, i) => (
                    <button
                      key={`${item.k}-${item.id}`}
                      type="button"
                      onClick={() => onBukaAset(item.k, item.id)}
                      className="flex w-full items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-left transition hover:-translate-y-0.5 hover:border-emerald-500/50 hover:shadow-sm dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                          {i + 1}
                        </span>
                        <div>
                          <p className="text-sm font-bold">{item.nama}</p>
                          <p className="text-[11px] text-slate-500">{t(NAMA[item.k])}</p>
                        </div>
                      </div>
                      <div className="text-right tabular-nums">
                        <p className={`text-sm font-bold ${warna(item.totalHasil)}`}>{pct(item.persen)}</p>
                        <p className={`text-xs ${warna(item.totalHasil)}`}>{M(item.totalHasil)}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Bottom 3 Terendah */}
              <div className={card}>
                <h4 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-amber-700 dark:text-amber-400">
                  <span>📉</span> 3 Aset Performa Terendah
                </h4>
                <div className="space-y-2.5">
                  {bottom3.map((item, i) => (
                    <button
                      key={`${item.k}-${item.id}`}
                      type="button"
                      onClick={() => onBukaAset(item.k, item.id)}
                      className="flex w-full items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-left transition hover:-translate-y-0.5 hover:border-amber-500/50 hover:shadow-sm dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-600 text-xs font-bold text-white">
                          {daftarPeringkat.length - i}
                        </span>
                        <div>
                          <p className="text-sm font-bold">{item.nama}</p>
                          <p className="text-[11px] text-slate-500">{t(NAMA[item.k])}</p>
                        </div>
                      </div>
                      <div className="text-right tabular-nums">
                        <p className={`text-sm font-bold ${warna(item.totalHasil)}`}>{pct(item.persen)}</p>
                        <p className={`text-xs ${warna(item.totalHasil)}`}>{M(item.totalHasil)}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Tabel Peringkat Lengkap */}
            <div className={`${card} !p-0 overflow-hidden`}>
              <div className="border-b border-slate-200/80 px-4 py-3 dark:border-slate-800">
                <h4 className="text-sm font-semibold">Semua Peringkat Aset ({daftarPeringkat.length})</h4>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-left text-slate-500 dark:bg-slate-800/60">
                    <tr>
                      <th className="px-3.5 py-2.5 font-medium">#</th>
                      <th className="px-3.5 py-2.5 font-medium">Aset</th>
                      <th className="px-3.5 py-2.5 text-right font-medium">Modal</th>
                      <th className="px-3.5 py-2.5 text-right font-medium">Nilai Kini</th>
                      <th className="px-3.5 py-2.5 text-right font-medium">Total Hasil</th>
                      <th className="px-3.5 py-2.5 text-right font-medium">Return</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                    {daftarPeringkat.map((item, idx) => (
                      <tr
                        key={`${item.k}-${item.id}`}
                        onClick={() => onBukaAset(item.k, item.id)}
                        className="cursor-pointer transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-3.5 py-2.5 font-semibold text-slate-400 tabular-nums">{idx + 1}</td>
                        <td className="px-3.5 py-2.5">
                          <span className="font-semibold">{item.nama}</span>
                          <span className="ml-2 inline-flex items-center gap-1 text-[11px] text-slate-500">
                            <i className="inline-block h-2 w-2 rounded-full" style={{ background: WARNA[item.k] }} />
                            {t(NAMA[item.k])}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 text-right tabular-nums">{M(item.modal)}</td>
                        <td className="px-3.5 py-2.5 text-right font-medium tabular-nums">{M(item.nilai)}</td>
                        <td className={`px-3.5 py-2.5 text-right font-medium tabular-nums ${warna(item.totalHasil)}`}>
                          {M(item.totalHasil)}
                        </td>
                        <td className={`px-3.5 py-2.5 text-right font-bold tabular-nums ${warna(item.totalHasil)}`}>
                          {pct(item.persen)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
