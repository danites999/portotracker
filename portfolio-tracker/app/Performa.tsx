'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts'
import { hariIni } from '@/lib/types'
import { Mentah, TitikTotal, ringkas } from '@/lib/seri'
import {
  BENCH,
  BenchDef,
  RENTANG,
  Rentang,
  hitungPerforma,
  seriBenchmark,
  tanggalMulai,
} from '@/lib/performa'
import { T } from './Awal'

type Props = {
  t: (s: string) => string
  seri: TitikTotal[]
  income: Record<string, number>
  memuat?: boolean
}

type TitikGrafik = {
  t: string
  porto: number
  [key: string]: string | number
}

const WARNA_BENCH = ['#2563eb', '#d97706', '#db2777']

export function Performa({ t, seri, income, memuat }: Props) {
  const [rentang, setRentang] = useState<Rentang>('ALL')
  const [dgnIncome, setDgnIncome] = useState<boolean>(true)
  const [pilih, setPilih] = useState<string[]>(['ihsg'])
  const [cache, setCache] = useState<Record<string, Mentah>>({})
  const sedang = useRef<Set<string>>(new Set())

  const mulai = useMemo(() => tanggalMulai(rentang, hariIni(), seri[0]?.t), [rentang, seri])
  const port = useMemo(
    () => hitungPerforma(seri, income, dgnIncome, mulai),
    [seri, income, dgnIncome, mulai],
  )

  const kunci = (b: BenchDef) => `${b.id}|${port.mulaiEfektif}`

  useEffect(() => {
    if (!port.pts.length || !port.mulaiEfektif) return
    pilih.forEach(id => {
      const b = BENCH.find(x => x.id === id)
      if (!b) return
      const key = kunci(b)
      if (cache[key] || sedang.current.has(key)) return

      sedang.current.add(key)
      const q = new URLSearchParams({
        kelas: b.kelas,
        simbol: b.simbol,
        dari: port.mulaiEfektif,
      })
      fetch(`/api/riwayat?${q.toString()}`)
        .then(r => r.json())
        .then(j => {
          if (Array.isArray(j.m)) {
            setCache(prev => ({ ...prev, [key]: j.m }))
          }
        })
        .catch(() => {})
        .finally(() => {
          sedang.current.delete(key)
        })
    })
  }, [pilih, port.pts, port.mulaiEfektif, cache])

  function toggleBench(id: string) {
    setPilih(prev => {
      if (prev.includes(id)) return prev.filter(x => x !== id)
      if (prev.length >= 3) return [...prev.slice(1), id]
      return [...prev, id]
    })
  }

  const dataGrafik = useMemo(() => {
    if (!port.pts.length) return []
    const benchMap: Record<string, Map<string, number>> = {}

    for (const id of pilih) {
      const b = BENCH.find(x => x.id === id)
      if (!b) continue
      const m = cache[kunci(b)]
      if (!m) continue
      const serBench = seriBenchmark(m, port.pts)
      benchMap[id] = new Map(serBench.map(p => [p.t, p.v]))
    }

    const gabung: TitikGrafik[] = port.pts.map(p => {
      const row: TitikGrafik = {
        t: p.t,
        porto: Number(p.v.toFixed(2)),
      }
      for (const id of pilih) {
        const val = benchMap[id]?.get(p.t)
        if (val !== undefined) row[id] = Number(val.toFixed(2))
      }
      return row
    })

    return ringkas(gabung, 260)
  }, [port.pts, pilih, cache])

  const card = 'rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900'

  if (port.pts.length < 2) {
    return (
      <div className={`${card} py-10 text-center text-xs text-slate-500 dark:text-slate-400`}>
        {memuat ? t('Memuat data historis...') : t('Belum ada aset di portofolio.')}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header Kontrol Rentang & Toggle Income */}
      <div className={`${card} flex flex-wrap items-center justify-between gap-3`}>
        <div>
          <h2 className="text-base font-bold">{t('Performa')} (Time-Weighted Return)</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {port.awal} → {port.akhir} ({port.hari} {t('hari')})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-800">
            <input
              type="checkbox"
              checked={dgnIncome}
              onChange={e => setDgnIncome(e.target.checked)}
            />
            <span>{t('Termasuk Penerimaan')}</span>
          </label>

          <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
            {RENTANG.map(r => (
              <button
                key={r}
                type="button"
                onClick={() => setRentang(r)}
                style={rentang === r ? { backgroundColor: T.bg, color: T.emas } : undefined}
                className={`rounded-md px-2.5 py-1 text-xs font-bold transition ${
                  rentang === r ? '' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3 Kartu Statistik TWR, CAGR, Max Drawdown */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className={card}>
          <p className="text-xs text-slate-500 dark:text-slate-400">Time-Weighted Return (TWR)</p>
          <p
            className={`mt-1.5 text-2xl font-bold ${
              port.twr >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {port.twr >= 0 ? '+' : ''}
            {port.twr.toFixed(2)}%
          </p>
        </div>

        <div className={card}>
          <p className="text-xs text-slate-500 dark:text-slate-400">CAGR</p>
          <p className="mt-1.5 text-2xl font-bold">
            {port.cagr !== null ? `${port.cagr >= 0 ? '+' : ''}${port.cagr.toFixed(2)}%` : '—'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">≥ 30 {t('hari')}</p>
        </div>

        <div className={card}>
          <p className="text-xs text-slate-500 dark:text-slate-400">Max Drawdown</p>
          <p className="mt-1.5 text-2xl font-bold text-rose-600 dark:text-rose-400">
            {port.mdd.toFixed(2)}%
          </p>
        </div>
      </div>

      {/* Pemilih Benchmark */}
      <div className="flex flex-wrap items-center gap-2">
        {BENCH.map(b => {
          const aktif = pilih.includes(b.id)
          const idx = pilih.indexOf(b.id)
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => toggleBench(b.id)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                aktif
                  ? 'border-slate-400 bg-white text-slate-900 shadow-xs dark:border-slate-600 dark:bg-slate-800 dark:text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-500 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: aktif ? WARNA_BENCH[idx] : '#94a3b8' }}
              />
              {b.nama}
            </button>
          )
        })}
      </div>

      {/* Grafik Perbandingan Kurva TWR vs Benchmark */}
      <div className={card}>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={dataGrafik}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} />
              <XAxis dataKey="t" tick={{ fontSize: 11 }} minTickGap={30} />
              <YAxis tick={{ fontSize: 11 }} width={58} tickFormatter={v => `${v}%`} />
              <ReferenceLine y={0} stroke="#64748b" strokeDasharray="3 3" />
              <Tooltip
                formatter={(v: unknown, name: unknown) => {
                  const num = Number(v ?? 0)
                  const key = String(name ?? '')
                  const label = key === 'porto' ? 'Portfolio (TWR)' : BENCH.find(b => b.id === key)?.nama || key
                  return [`${num >= 0 ? '+' : ''}${num.toFixed(2)}%`, label]
                }}
              />
              <Line type="monotone" dataKey="porto" stroke="#059669" strokeWidth={2.5} dot={false} />
              {pilih.map((id, idx) => (
                <Line
                  key={id}
                  type="monotone"
                  dataKey={id}
                  stroke={WARNA_BENCH[idx]}
                  strokeWidth={1.75}
                  dot={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}

export default Performa
