'use client'
import { useEffect, useMemo, useState } from 'react'
import { ResponsiveContainer, AreaChart, XAxis, YAxis, Tooltip, ReferenceLine, Area } from 'recharts'
import { Kelas, Aset } from '@/lib/types'
import { Lang } from '@/lib/i18n'
import { Baris } from '@/lib/calc'
import { punyaTrx, daftarTrx, ringkasTrx } from '@/lib/transaksi'
import { punyaTerima, mataTerima, daftarTerima, totalTerima } from '@/lib/penerimaan'
import { Cache, seriAset, kunciSeri, dariApi, hariIni, selisihHari, ringkas } from '@/lib/seri'
import { WARNA, labelJumlah } from './FormAset'
import { InputAngka, parseAngka } from './InputAngka'

const card =
  'rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-900/[0.02] transition-all duration-200 dark:border-slate-800/80 dark:bg-slate-900'
const pct = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`
const warna = (n: number) => (n >= 0 ? 'text-emerald-600' : 'text-red-600')

const lalu = (iso: string, t: (s: string) => string) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  return m < 60
    ? `${m} ${t('menit lalu')}`
    : m < 1440
      ? `${Math.floor(m / 60)} ${t('jam lalu')}`
      : `${Math.floor(m / 1440)} ${t('hari lalu')}`
}

export function Berita({
  q,
  label,
  lang,
  t,
}: {
  q: string
  label: string
  lang: Lang
  t: (s: string) => string
}) {
  const [st, setSt] = useState<{ items: any[]; rentang?: string; error?: boolean } | null>(null)
  useEffect(() => {
    let on = true
    setSt(null)
    fetch(`/api/berita?q=${encodeURIComponent(q)}&lang=${lang}`)
      .then(r => r.json())
      .then(j => on && setSt(j))
      .catch(() => on && setSt({ items: [], error: true }))
    return () => {
      on = false
    }
  }, [q, lang])

  const kosong = 'py-6 text-center text-sm text-slate-500'
  return (
    <aside className={`${card} lg:sticky lg:top-28 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto`}>
      <h2 className="font-semibold">{t('Berita hari ini')}</h2>
      <p className="mb-2 text-xs text-slate-500">{label}</p>
      {!st ? (
        <p className={kosong}>{t('Memuat berita…')}</p>
      ) : st.error ? (
        <p className={`${kosong} !text-amber-600`}>{t('Berita gagal dimuat. Coba lagi nanti.')}</p>
      ) : !st.items.length ? (
        <p className={kosong}>{t('Belum ada berita untuk topik ini.')}</p>
      ) : (
        <>
          {st.rentang === '7d' && (
            <p className="mb-2 text-xs text-amber-600">
              {t('Belum ada berita 24 jam terakhir, menampilkan 7 hari terakhir.')}
            </p>
          )}
          <ul className="divide-y divide-slate-200/80 dark:divide-slate-800">
            {st.items.map((b, i) => (
              <li key={i} className="py-2.5">
                <a
                  href={b.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium leading-snug transition-colors duration-150 hover:text-emerald-600 hover:underline dark:hover:text-emerald-400"
                >
                  {b.judul}
                </a>
                <p className="mt-0.5 text-xs text-slate-500">
                  {b.sumber}
                  {b.waktu && ` · ${lalu(b.waktu, t)}`}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </aside>
  )
}

function SimulasiAverage({
  k,
  a,
  r,
  kurs,
  saldoKasIdr,
  M,
  t,
}: {
  k: Kelas
  a: Aset
  r: Baris
  kurs: number
  saldoKasIdr?: number
  M: (n: number, asli?: boolean) => string
  t: (s: string) => string
}) {
  const [buka, setBuka] = useState(false)
  const [mode, setMode] = useState<'jumlah' | 'target'>('jumlah')
  const [satuanSaham, setSatuanSaham] = useState<'Lot' | 'Lembar'>('Lot')
  const [inputQty, setInputQty] = useState('10')
  const [inputHarga, setInputHarga] = useState('')
  const [targetAvg, setTargetAvg] = useState('')

  const raw = a as Record<string, any>
  const loc = t('id-ID')
  const usd = (k === 'crypto' && raw.mata === 'USD') || k === 'ussaham'
  const rateUsd = kurs > 0 ? kurs : 16000

  const { qtyUnit, avgSaatIni, modalAsli, hargaPasarAsli } = useMemo(() => {
    const rt = ringkasTrx(daftarTrx(k, a))
    const marketNative = r.kini != null ? (usd ? r.kini / rateUsd : r.kini) : rt.rata
    return {
      qtyUnit: rt.jumlah,
      avgSaatIni: rt.rata,
      modalAsli: rt.modal,
      hargaPasarAsli: marketNative,
    }
  }, [k, a, r.kini, usd, rateUsd])

  const hargaBeliSim = useMemo(() => {
    const num = parseAngka(inputHarga)
    return num > 0 ? num : hargaPasarAsli
  }, [inputHarga, hargaPasarAsli])

  const formatNative = (n: number) =>
    usd
      ? `US$${n.toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : M(n, true)

  const hasilSim = useMemo(() => {
    if (!(qtyUnit > 0) || !(avgSaatIni > 0) || !(hargaBeliSim > 0)) return null

    if (mode === 'jumlah') {
      const qIn = Math.max(0, parseAngka(inputQty))
      const tambahUnit = k === 'saham' && satuanSaham === 'Lot' ? qIn * 100 : qIn
      const danaTambahan = tambahUnit * hargaBeliSim
      const totalUnitBaru = qtyUnit + tambahUnit
      const totalModalBaru = modalAsli + danaTambahan
      const avgBaru = totalUnitBaru > 0 ? totalModalBaru / totalUnitBaru : avgSaatIni
      const selisihAvg = avgBaru - avgSaatIni
      const selisihPct = (selisihAvg / avgSaatIni) * 100
      const nilaiPasarBaru = totalUnitBaru * hargaPasarAsli
      const plBaru = nilaiPasarBaru - totalModalBaru
      const plBaruPct = totalModalBaru > 0 ? (plBaru / totalModalBaru) * 100 : 0

      return {
        valid: tambahUnit > 0,
        tambahUnit,
        danaTambahan,
        totalUnitBaru,
        avgBaru,
        selisihAvg,
        selisihPct,
        plBaru,
        plBaruPct,
        pesanTarget: '',
      }
    }

    const tgt = parseAngka(targetAvg)
    if (!(tgt > 0)) {
      return {
        valid: false,
        tambahUnit: 0,
        danaTambahan: 0,
        totalUnitBaru: qtyUnit,
        avgBaru: avgSaatIni,
        selisihAvg: 0,
        selisihPct: 0,
        plBaru: 0,
        plBaruPct: 0,
        pesanTarget: 'Masukkan target harga rata-rata yang diinginkan.',
      }
    }

    const bisaTurun = hargaBeliSim < avgSaatIni && tgt < avgSaatIni && tgt > hargaBeliSim
    const bisaNaik = hargaBeliSim > avgSaatIni && tgt > avgSaatIni && tgt < hargaBeliSim

    if (!bisaTurun && !bisaNaik) {
      return {
        valid: false,
        tambahUnit: 0,
        danaTambahan: 0,
        totalUnitBaru: qtyUnit,
        avgBaru: avgSaatIni,
        selisihAvg: 0,
        selisihPct: 0,
        plBaru: 0,
        plBaruPct: 0,
        pesanTarget:
          hargaBeliSim < avgSaatIni
            ? `Target rata-rata harus di antara ${formatNative(hargaBeliSim)} dan ${formatNative(avgSaatIni)}.`
            : `Target rata-rata harus di antara ${formatNative(avgSaatIni)} dan ${formatNative(hargaBeliSim)}.`,
      }
    }

    let tambahUnit = (qtyUnit * (avgSaatIni - tgt)) / (tgt - hargaBeliSim)
    if (k === 'saham') {
      tambahUnit = Math.ceil(tambahUnit / 100) * 100
    }
    const danaTambahan = tambahUnit * hargaBeliSim
    const totalUnitBaru = qtyUnit + tambahUnit
    const totalModalBaru = modalAsli + danaTambahan
    const avgBaru = totalModalBaru / totalUnitBaru
    const selisihAvg = avgBaru - avgSaatIni
    const selisihPct = (selisihAvg / avgSaatIni) * 100
    const nilaiPasarBaru = totalUnitBaru * hargaPasarAsli
    const plBaru = nilaiPasarBaru - totalModalBaru
    const plBaruPct = totalModalBaru > 0 ? (plBaru / totalModalBaru) * 100 : 0

    return {
      valid: true,
      tambahUnit,
      danaTambahan,
      totalUnitBaru,
      avgBaru,
      selisihAvg,
      selisihPct,
      plBaru,
      plBaruPct,
      pesanTarget: '',
    }
  }, [
    mode,
    qtyUnit,
    avgSaatIni,
    modalAsli,
    hargaBeliSim,
    hargaPasarAsli,
    inputQty,
    targetAvg,
    k,
    satuanSaham,
  ])

  if (!(qtyUnit > 0) || !(avgSaatIni > 0)) return null

  const danaTambahanIdr = hasilSim
    ? usd
      ? hasilSim.danaTambahan * rateUsd
      : hasilSim.danaTambahan
    : 0
  const cukupKas =
    saldoKasIdr !== undefined && saldoKasIdr > 0 && danaTambahanIdr > 0
      ? saldoKasIdr >= danaTambahanIdr
      : null

  return (
    <div
      className="mt-5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
      onClick={e => e.stopPropagation()}
      onKeyDown={e => e.stopPropagation()}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">Simulasi Average Down & Average Up</h3>
          <p className="text-[11px] text-slate-500">
            Hitung perubahan harga rata-rata sebelum menambah pembelian baru.
          </p>
        </div>
        <button
          type="button"
          className="btn !px-3 !py-1 text-xs"
          onClick={() => {
            if (!buka && !inputHarga && hargaPasarAsli > 0) {
              setInputHarga(String(Number(hargaPasarAsli.toFixed(usd ? 2 : 0))))
            }
            setBuka(!buka)
          }}
        >
          {buka ? 'Sembunyikan' : 'Buka Simulator'}
        </button>
      </div>

      {buka && (
        <div className="animate-expand-card mt-3.5 space-y-3 border-t border-slate-200/80 pt-3.5 dark:border-slate-700/70">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl bg-slate-200/80 p-1 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setMode('jumlah')}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  mode === 'jumlah'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Simulasi Jumlah Beli
              </button>
              <button
                type="button"
                onClick={() => setMode('target')}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  mode === 'target'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Hitung dari Target Avg
              </button>
            </div>

            {hargaPasarAsli > 0 && (
              <div className="flex flex-wrap gap-1">
                {[
                  ['Pasar', 1],
                  ['-5%', 0.95],
                  ['-10%', 0.9],
                  ['-15%', 0.85],
                ].map(([lbl, mult]) => (
                  <button
                    key={lbl}
                    type="button"
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    onClick={() =>
                      setInputHarga(
                        String(Number((hargaPasarAsli * Number(mult)).toFixed(usd ? 2 : 0))),
                      )
                    }
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">
                Harga Beli Rencana · {usd ? 'USD' : 'IDR'}
              </span>
              <InputAngka value={inputHarga} onChange={e => setInputHarga(e.target.value)} />
            </label>

            {mode === 'jumlah' ? (
              <>
                <label className="block text-xs">
                  <span className="mb-1 block text-slate-500">
                    Rencana Tambah · {k === 'saham' ? satuanSaham : 'Unit'}
                  </span>
                  <InputAngka value={inputQty} onChange={e => setInputQty(e.target.value)} />
                </label>

                {k === 'saham' && (
                  <label className="block text-xs">
                    <span className="mb-1 block text-slate-500">Satuan</span>
                    <select
                      value={satuanSaham}
                      onChange={e => setSatuanSaham(e.target.value as 'Lot' | 'Lembar')}
                    >
                      <option value="Lot">Lot · 100 lembar</option>
                      <option value="Lembar">Lembar</option>
                    </select>
                  </label>
                )}
              </>
            ) : (
              <label className="block text-xs sm:col-span-2">
                <span className="mb-1 block text-slate-500">
                  Target Harga Rata-rata Baru · {usd ? 'USD' : 'IDR'}
                </span>
                <InputAngka
                  placeholder={`Saat ini: ${formatNative(avgSaatIni)}`}
                  value={targetAvg}
                  onChange={e => setTargetAvg(e.target.value)}
                />
              </label>
            )}
          </div>

          {hasilSim?.pesanTarget && (
            <p className="rounded-xl bg-amber-100/80 p-2.5 text-xs text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
              {hasilSim.pesanTarget}
            </p>
          )}

          {hasilSim && hasilSim.valid && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-xl bg-white p-2.5 dark:bg-slate-900">
                  <p className="text-[11px] text-slate-500">
                    {hasilSim.selisihAvg <= 0 ? 'Avg Baru · Down' : 'Avg Baru · Up'}
                  </p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums">
                    {formatNative(hasilSim.avgBaru)}
                  </p>
                  <p
                    className={`text-[11px] font-medium tabular-nums ${
                      hasilSim.selisihAvg <= 0 ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    {hasilSim.selisihAvg >= 0 ? '+' : ''}
                    {hasilSim.selisihPct.toFixed(2)}%
                  </p>
                </div>

                <div className="rounded-xl bg-white p-2.5 dark:bg-slate-900">
                  <p className="text-[11px] text-slate-500">Beli Tambahan</p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums">
                    {labelJumlah(k, hasilSim.tambahUnit, raw, loc, t)}
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    Total: {labelJumlah(k, hasilSim.totalUnitBaru, raw, loc, t)}
                  </p>
                </div>

                <div className="rounded-xl bg-white p-2.5 dark:bg-slate-900">
                  <p className="text-[11px] text-slate-500">Modal Tambahan</p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums">
                    {formatNative(hasilSim.danaTambahan)}
                  </p>
                  {cukupKas !== null && (
                    <p
                      className={`text-[11px] font-medium ${
                        cukupKas ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {cukupKas ? 'Saldo RDN cukup' : 'Saldo RDN kurang'}
                    </p>
                  )}
                </div>

                <div className="rounded-xl bg-white p-2.5 dark:bg-slate-900">
                  <p className="text-[11px] text-slate-500">Estimasi P/L Baru</p>
                  <p className={`mt-0.5 text-sm font-bold tabular-nums ${warna(hasilSim.plBaru)}`}>
                    {pct(hasilSim.plBaruPct)}
                  </p>
                  <p className={`text-[11px] tabular-nums ${warna(hasilSim.plBaru)}`}>
                    {formatNative(hasilSim.plBaru)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function RiwayatBeli({
  k,
  a,
  M,
  t,
  onTambah,
  onImpor,
  onUbah,
  onHapus,
}: {
  k: Kelas
  a: Aset
  M: (n: number, asli?: boolean) => string
  t: (s: string) => string
  onTambah: () => void
  onImpor: () => void
  onUbah: (id: string) => void
  onHapus: (id: string) => void
}) {
  const raw = a as Record<string, any>
  const loc = t('id-ID')
  const trx = daftarTrx(k, a)
  const rt = ringkasTrx(trx)
  const usd = (k === 'crypto' && raw.mata === 'USD') || k === 'ussaham'
  const tgl = (x: string) =>
    new Date(x + 'T00:00:00Z').toLocaleDateString(loc, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    })
  const uang = (n: number) =>
    usd ? `US$${n.toLocaleString(loc, { maximumFractionDigits: 2 })}` : M(n, true)
  const td = 'px-2.5 py-2'
  const th = 'px-2.5 py-2 font-medium'

  return (
    <div className="mt-6" onClick={e => e.stopPropagation()}>
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{t('Riwayat transaksi')}</h3>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn !text-xs" onClick={onImpor}>
            {t('Impor CSV / Excel')} / PDF
          </button>
          <button type="button" className="btn-p !text-xs" onClick={onTambah}>
            {t('Tambah transaksi')}
          </button>
        </div>
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500 dark:bg-slate-800/60">
            <tr>
              <th className={th}>{t('Tanggal beli')}</th>
              <th className={th}>{t('Jenis transaksi')}</th>
              <th className={th}>{t('Jumlah')}</th>
              <th className={th}>{t('Harga')}</th>
              <th className={th}>{t('Nilai transaksi')}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {trx.map(x => {
              const jual = x.jenis === 'jual'
              return (
                <tr
                  key={x.id}
                  className="border-t border-slate-200/80 transition-colors hover:bg-slate-50/70 dark:border-slate-800 dark:hover:bg-slate-800/30"
                >
                  <td className={`${td} whitespace-nowrap tabular-nums`}>{tgl(x.tanggal)}</td>
                  <td className={td}>
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                        jual
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      {t(jual ? 'Jual' : 'Beli')}
                    </span>
                  </td>
                  <td className={`${td} tabular-nums`}>
                    {labelJumlah(k, x.jumlah, raw, loc, t)}
                  </td>
                  <td className={`${td} tabular-nums`}>{uang(x.harga)}</td>
                  <td className={`${td} tabular-nums`}>{uang(x.jumlah * x.harga)}</td>
                  <td className={`${td} whitespace-nowrap text-right`}>
                    <button
                      type="button"
                      className="mr-3 text-blue-600 hover:underline"
                      onClick={() => onUbah(x.id)}
                    >
                      {t('Ubah')}
                    </button>
                    {trx.length > 1 && (
                      <button
                        type="button"
                        className="text-red-600 hover:underline"
                        onClick={() => confirm(t('Hapus transaksi ini?')) && onHapus(x.id)}
                      >
                        {t('Hapus')}
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot className="bg-slate-50/70 dark:bg-slate-800/40">
            <tr className="border-t border-slate-200 font-medium dark:border-slate-700">
              <td className={td} colSpan={2}>
                {t('Sisa kepemilikan')}
              </td>
              <td className={`${td} tabular-nums`}>{labelJumlah(k, rt.jumlah, raw, loc, t)}</td>
              <td className={`${td} tabular-nums`}>
                {rt.jumlah > 0 ? (
                  <>
                    {uang(rt.rata)}{' '}
                    <span className="text-xs font-normal text-slate-500">· {t('rata-rata')}</span>
                  </>
                ) : (
                  '-'
                )}
              </td>
              <td className={`${td} tabular-nums`}>{uang(rt.modal)}</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}

export function RiwayatTerima({
  k,
  a,
  M,
  t,
  onTambah,
  onUbah,
  onHapus,
}: {
  k: Kelas
  a: Aset
  M: (n: number, asli?: boolean) => string
  t: (s: string) => string
  onTambah: () => void
  onUbah: (id: string) => void
  onHapus: (id: string) => void
}) {
  const loc = t('id-ID')
  const l = daftarTerima(a)
  const usd = mataTerima(k, a) === 'USD'
  const total = totalTerima(a)
  const tgl = (x: string) =>
    new Date(x + 'T00:00:00Z').toLocaleDateString(loc, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    })
  const uang = (n: number) =>
    usd ? `US$${n.toLocaleString(loc, { maximumFractionDigits: 2 })}` : M(n, true)
  const td = 'px-2.5 py-2'
  const th = 'px-2.5 py-2 font-medium'

  return (
    <div className="mt-6" onClick={e => e.stopPropagation()}>
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{t('Riwayat penerimaan')}</h3>
        <button type="button" className="btn !text-xs" onClick={onTambah}>
          {t('Catat penerimaan')}
        </button>
      </div>
      {!l.length ? (
        <p className="text-xs text-slate-500">
          {t(
            'Belum ada penerimaan. Catat dividen, kupon, atau sewa yang sudah kamu terima agar ikut dihitung di hasil investasi.',
          )}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs text-slate-500 dark:bg-slate-800/60">
              <tr>
                <th className={th}>{t('Tanggal diterima')}</th>
                <th className={th}>{t('Jenis penerimaan')}</th>
                <th className={th}>{t('Jumlah')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {l.map(x => (
                <tr
                  key={x.id}
                  className="border-t border-slate-200/80 transition-colors hover:bg-slate-50/70 dark:border-slate-800 dark:hover:bg-slate-800/30"
                >
                  <td className={`${td} whitespace-nowrap tabular-nums`}>{tgl(x.tanggal)}</td>
                  <td className={td}>
                    <span>{x.jenis}</span>
                    {x.perUnit && x.perUnit > 0 && (
                      <span className="block text-xs text-slate-500 tabular-nums">
                        {uang(x.perUnit)} {t('per lembar/unit')}
                        {x.tglCatat ? ` · ${t('tgl catat')} ${tgl(x.tglCatat)}` : ''}
                      </span>
                    )}
                  </td>
                  <td className={`${td} tabular-nums font-medium`}>{uang(x.jumlah)}</td>
                  <td className={`${td} whitespace-nowrap text-right`}>
                    <button
                      type="button"
                      className="mr-3 text-blue-600 hover:underline"
                      onClick={() => onUbah(x.id)}
                    >
                      {t('Ubah')}
                    </button>
                    <button
                      type="button"
                      className="text-red-600 hover:underline"
                      onClick={() => confirm(t('Hapus penerimaan ini?')) && onHapus(x.id)}
                    >
                      {t('Hapus')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50/70 dark:bg-slate-800/40">
              <tr className="border-t border-slate-200 font-medium dark:border-slate-700">
                <td className={td} colSpan={2}>
                  {t('Total')}
                </td>
                <td className={`${td} tabular-nums`}>{uang(total)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  )
}

export function RingkasanAset({
  k,
  a,
  r,
  cache,
  M,
  t,
  kurs,
  saldoKasIdr,
  onClose,
  onTambahTrx,
  onImporTrx,
  onUbahTrx,
  onHapusTrx,
  onTambahTerima,
  onUbahTerima,
  onHapusTerima,
}: {
  k: Kelas
  a: Aset
  r: Baris
  cache: Cache
  M: (n: number, asli?: boolean) => string
  t: (s: string) => string
  kurs: number
  saldoKasIdr?: number
  onClose?: () => void
  onTambahTrx: () => void
  onImporTrx: () => void
  onUbahTrx: (id: string) => void
  onHapusTrx: (id: string) => void
  onTambahTerima: () => void
  onUbahTerima: (id: string) => void
  onHapusTerima: (id: string) => void
}) {
  const loc = t('id-ID')
  const pasar = k === 'saham' || k === 'ussaham' || k === 'crypto' || k === 'forex' || k === 'emas'
  const c =
    dariApi(k) && !(k === 'emas' && (a as any).hargaManual > 0)
      ? cache[kunciSeri(k, a)]
      : undefined
  const s = useMemo(() => seriAset(k, a, c, kurs), [k, a, c, kurs])
  const tgl = (x: string) =>
    new Date(x + 'T00:00:00Z').toLocaleDateString(loc, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    })
  const tick = (x: string) =>
    new Date(x + 'T00:00:00Z').toLocaleDateString(
      loc,
      s && s.length > 180
        ? { month: 'short', year: '2-digit', timeZone: 'UTC' }
        : { day: 'numeric', month: 'short', timeZone: 'UTC' },
    )
  const lama = a.tanggal ? selisihHari(a.tanggal, hariIni()) : 0
  const plHarga = r.nilai - r.modal
  const terima = r.terima || 0
  const realisasi = r.realisasi || 0
  const pl = plHarga + terima + realisasi
  const pp = r.modal ? (pl / r.modal) * 100 : 0
  const hi = s && pasar ? s.reduce((m, p) => (p.v > m.v ? p : m), s[0]) : null
  const lo = s && pasar ? s.reduce((m, p) => (p.v < m.v ? p : m), s[0]) : null
  const ubah = r.beli && r.kini ? (r.kini / r.beli - 1) * 100 : null
  const ref = r.beli ?? r.modal
  const wr = WARNA[k]
  const stat = (l: string, v: string, cls = '') => (
    <div
      key={l}
      className="rounded-xl bg-slate-50/80 p-2.5 transition-colors hover:bg-slate-100/80 dark:bg-slate-800/40 dark:hover:bg-slate-800/70"
    >
      <p className="text-[11px] text-slate-500">{l}</p>
      <p className={`mt-0.5 text-sm font-semibold tabular-nums ${cls}`}>{v}</p>
    </div>
  )
  const msg = 'py-8 text-center text-sm text-slate-500'

  return (
    <div
      role={onClose ? 'button' : undefined}
      tabIndex={onClose ? 0 : undefined}
      onClick={onClose}
      onKeyDown={e => {
        if (!onClose || e.target !== e.currentTarget) return
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onClose()
        }
      }}
      className={`animate-expand-card ${card}${
        onClose ? ' cursor-pointer hover:border-slate-300 hover:shadow-md dark:hover:border-slate-700' : ''
      }`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-semibold">
          {t('Ringkasan')} {r.nama}
        </h2>
        {onClose && (
          <span className="text-[11px] text-slate-400">
            {t('Tutup')} ✕
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {stat(t('Tanggal beli'), a.tanggal ? `${tgl(a.tanggal)} · ${lama} ${t('hari')}` : '-')}
        {stat(t('Harga beli'), r.beli != null ? M(r.beli) : '-')}
        {stat(t('Harga hari ini'), r.kini != null ? M(r.kini) : '-')}
        {stat(t('Perubahan harga'), ubah != null ? pct(ubah) : '-', ubah != null ? warna(ubah) : '')}
        {stat(t('Modal'), M(r.modal))}
        {stat(t('Nilai sekarang'), M(r.nilai))}
        {stat(t('Selisih harga'), M(plHarga), warna(plHarga))}
        {punyaTerima(k) && stat(t('Penerimaan'), M(terima))}
        {punyaTrx(k) &&
          realisasi !== 0 &&
          stat(t('Untung/rugi terealisasi'), M(realisasi), warna(realisasi))}
        {stat(t('Total hasil'), M(pl), warna(pl))}
        {stat('%', pct(pp), warna(pl))}
        {punyaTerima(k) &&
          terima > 0 &&
          r.modal > 0 &&
          stat(t('Yield penerimaan'), `${((terima / r.modal) * 100).toFixed(2)}%`)}
        {hi && lo && stat(t('Tertinggi sejak beli'), `${M(hi.v)} · ${tgl(hi.t)}`)}
        {hi && lo && stat(t('Terendah sejak beli'), `${M(lo.v)} · ${tgl(lo.t)}`)}
      </div>

      {punyaTrx(k) && (
        <SimulasiAverage
          k={k}
          a={a}
          r={r}
          kurs={kurs}
          saldoKasIdr={saldoKasIdr}
          M={M}
          t={t}
        />
      )}

      <div className="mt-4" onClick={e => e.stopPropagation()}>
        {c === 'gagal' ? (
          <p className={`${msg} !text-amber-600`}>
            {t('Riwayat harga tidak tersedia. Tekan Refresh untuk mencoba lagi.')}
          </p>
        ) : pasar && !c && !(k === 'emas' && (a as any).hargaManual > 0) ? (
          <p className={msg}>{t('Memuat riwayat harga…')}</p>
        ) : s && s.length > 1 ? (
          <>
            <p className="mb-1 text-xs text-slate-500">
              {t(
                k === 'properti' || k === 'deposito'
                  ? 'Nilai sejak tanggal beli'
                  : 'Harga per satuan sejak tanggal beli',
              )}{' '}
              · {t('Garis putus-putus = harga beli')}
            </p>
            <div className="h-52">
              <ResponsiveContainer>
                <AreaChart data={ringkas(s, 300)}>
                  <XAxis dataKey="t" tick={{ fontSize: 11 }} tickFormatter={tick} minTickGap={40} />
                  <YAxis hide domain={['auto', 'auto']} />
                  <Tooltip formatter={(v: number) => M(v)} labelFormatter={(x: string) => tgl(x)} />
                  <ReferenceLine y={ref} stroke="#94a3b8" strokeDasharray="4 4" ifOverflow="extendDomain" />
                  <Area dataKey="v" type="monotone" stroke={wr} strokeWidth={2} fill={wr + '26'} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            {k === 'crypto' && typeof c === 'object' && c.potong && (
              <p className="mt-1 text-xs text-slate-500">
                {t('Data harga crypto gratis hanya mencakup 365 hari terakhir.')}
              </p>
            )}
          </>
        ) : (
          <p className={msg}>{t('Belum cukup data untuk grafik.')}</p>
        )}
      </div>

      {k === 'ussaham' && !(a as any).kursBeli && (
        <p className="mt-2 text-xs text-slate-500">
          {t('Nilai dalam USD dikonversi dengan kurs hari ini, jadi selisih kurs tidak ikut dihitung.')}
        </p>
      )}

      {punyaTrx(k) && (
        <RiwayatBeli
          k={k}
          a={a}
          M={M}
          t={t}
          onTambah={onTambahTrx}
          onImpor={onImporTrx}
          onUbah={onUbahTrx}
          onHapus={onHapusTrx}
        />
      )}

      {punyaTerima(k) && (
        <RiwayatTerima
          k={k}
          a={a}
          M={M}
          t={t}
          onTambah={onTambahTerima}
          onUbah={onUbahTerima}
          onHapus={onHapusTerima}
        />
      )}
    </div>
  )
}

export function Daftar({
  rows,
  M,
  t,
  onEdit,
  onDel,
  fokus,
  onFokus,
  bisaBeli,
  onBeli,
}: {
  t: (s: string) => string
  rows: Baris[]
  M: (n: number) => string
  onEdit: (id: string) => void
  onDel: (id: string) => void
  fokus: string | null
  onFokus: (id: string) => void
  bisaBeli: boolean
  onBeli: (id: string) => void
}) {
  if (!rows.length) {
    return (
      <p className="py-12 text-center text-sm text-slate-500">
        {t('Belum ada aset di sini. Tekan Tambah untuk memasukkan yang pertama.')}
      </p>
    )
  }
  const pl = (r: Baris) => r.nilai - r.modal + (r.terima || 0) + (r.realisasi || 0)
  const pp = (r: Baris) => (r.modal ? (pl(r) / r.modal) * 100 : 0)
  const Aksi = ({ id }: { id: string }) => (
    <span
      className="flex flex-wrap justify-end gap-x-3 gap-y-1 text-xs font-medium"
      onClick={e => e.stopPropagation()}
      onKeyDown={e => e.stopPropagation()}
    >
      {bisaBeli && (
        <button
          type="button"
          className="text-slate-700 transition-colors hover:text-slate-950 hover:underline dark:text-slate-300 dark:hover:text-white"
          onClick={() => onBeli(id)}
        >
          {t('Transaksi')}
        </button>
      )}
      <button type="button" className="text-blue-600 hover:underline" onClick={() => onEdit(id)}>
        {t('Ubah')}
      </button>
      <button
        type="button"
        className="text-red-600 hover:underline"
        onClick={() => confirm(t('Hapus aset ini?')) && onDel(id)}
      >
        {t('Hapus')}
      </button>
    </span>
  )
  const Info = ({ r }: { r: Baris }) => (
    <p className={`mt-0.5 text-xs ${r.warn ? 'text-amber-600' : 'text-slate-500'}`}>
      {r.info}
      {r.est != null && ` · ${t('Estimasi saat jatuh tempo')} ${M(r.est)}`}
    </p>
  )

  return (
    <>
      <div className="space-y-3 md:hidden">
        {rows.map(r => (
          <div
            key={r.id}
            role="button"
            tabIndex={0}
            aria-expanded={fokus === r.id}
            onClick={() => {
              if (fokus !== r.id) onFokus(r.id)
            }}
            onKeyDown={e => {
              if (e.target !== e.currentTarget) return
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                if (fokus !== r.id) onFokus(r.id)
              }
            }}
            className={`${card}${
              fokus === r.id
                ? ' ring-2 ring-emerald-600 shadow-md'
                : ' cursor-pointer hover:-translate-y-0.5 hover:border-emerald-500/50 hover:shadow-md active:translate-y-0 active:scale-[0.99]'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold">{r.nama}</p>
                <p className="text-xs text-slate-500">{r.sub}</p>
              </div>
              <Aksi id={r.id} />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <p className="text-lg font-bold tabular-nums">{M(r.nilai)}</p>
              <p className={`text-sm font-medium tabular-nums ${warna(pl(r))}`}>
                {M(pl(r))} · {pct(pp(r))}
              </p>
            </div>
            {!!r.terima && (
              <p className="text-xs text-slate-500">
                {t('termasuk penerimaan')} {M(r.terima)}
              </p>
            )}
            {!!r.realisasi && (
              <p className="text-xs text-slate-500">
                {t('terealisasi')} {M(r.realisasi)}
              </p>
            )}
            <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
              {t('Modal')} {M(r.modal)}
              {r.beli != null && ` · ${t('Beli')} ${M(r.beli)}`}
              {r.kini != null && ` · ${t('Kini')} ${M(r.kini)}`}
            </p>
            <Info r={r} />
          </div>
        ))}
      </div>
      <div className={`hidden md:block ${card} !p-0 overflow-hidden`}>
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
            <tr>
              {['Aset', 'Harga beli', 'Harga kini', 'Modal', 'Nilai', 'Untung/rugi', ''].map(h => (
                <th key={h} className="px-3.5 py-2.5 font-medium">
                  {t(h)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr
                key={r.id}
                tabIndex={0}
                aria-expanded={fokus === r.id}
                onClick={() => {
                  if (fokus !== r.id) onFokus(r.id)
                }}
                onKeyDown={e => {
                  if (e.target !== e.currentTarget) return
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    if (fokus !== r.id) onFokus(r.id)
                  }
                }}
                className={`border-t border-slate-200/80 align-top transition-colors duration-150 dark:border-slate-800${
                  fokus === r.id
                    ? ' bg-emerald-50/70 dark:bg-emerald-950/30'
                    : ' cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                }`}
              >
                <td className="px-3.5 py-3">
                  <p className="font-semibold">{r.nama}</p>
                  <p className="text-xs text-slate-500">{r.sub}</p>
                  <Info r={r} />
                </td>
                <td className="px-3.5 py-3 tabular-nums">{r.beli != null ? M(r.beli) : '-'}</td>
                <td className="px-3.5 py-3 tabular-nums">{r.kini != null ? M(r.kini) : '-'}</td>
                <td className="px-3.5 py-3 tabular-nums">{M(r.modal)}</td>
                <td className="px-3.5 py-3 font-semibold tabular-nums">{M(r.nilai)}</td>
                <td className={`px-3.5 py-3 tabular-nums ${warna(pl(r))}`}>
                  <span className="font-medium">{M(pl(r))}</span>
                  <span className="block text-xs">{pct(pp(r))}</span>
                  {!!r.terima && (
                    <span className="block text-[11px] text-slate-500">
                      {t('termasuk penerimaan')} {M(r.terima)}
                    </span>
                  )}
                  {!!r.realisasi && (
                    <span className="block text-[11px] text-slate-500">
                      {t('terealisasi')} {M(r.realisasi)}
                    </span>
                  )}
                </td>
                <td className="px-3.5 py-3">
                  <Aksi id={r.id} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
