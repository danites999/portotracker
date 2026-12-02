'use client'

import { useEffect, useMemo, useState } from 'react'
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
import { Data } from '@/lib/types'
import { Mentah, TitikTotal, isiHari, ringkas } from '@/lib/seri'
import {
  BENCH,
  Periode,
  kurvaTwr,
  penerimaanHarian,
  potongPeriode,
  ringkasPerforma,
  selaraskanBench,
} from '@/lib/performa'

type Props = {
  data: Data
  seri: TitikTotal[]
  t: (s: string) => string
}

type TitikGrafik = {
  t: string
  porto: number
  [key: string]: string | number
}

const PERIODES: Periode[] = ['1B', '3B', '6B', 'YTD', '1T', 'Semua']
const WARNA_BENCH = ['#3b82f6', '#f59e0b', '#ec4899']

export default function PanelPerforma({ data, seri, t }: Props) {
  const [periode, setPeriode] = useState<Periode>('Semua')
  const [pilihBench, setPilihBench] = useState<string[]>(['ihsg'])
  const [cacheBench, setCacheBench] = useState<Record<string, Mentah>>({})

  const seriPotong = useMemo(() => potongPeriode(seri, periode), [seri, periode])
  const terimaMap = useMemo(() => penerimaanHarian(data), [data])
  const kurva = useMemo(() => kurvaTwr(seriPotong, terimaMap), [seriPotong, terimaMap])
  const stat = useMemo(() => ringkasPerforma(kurva), [kurva])

  const tanggalAwal = seri[0]?.t || ''
  const tanggalAkhir = seri[seri.length - 1]?.t || ''

  useEffect(() => {
    if (!tanggalAwal) return
    pilihBench.forEach(id => {
      const def = BENCH.find(b => b.id === id)
      if (!def) return
      const key = `${id}|${tanggalAwal}`
      if (cacheBench[key]) return

      const q = new URLSearchParams({
        kelas: def.kelas,
        simbol: def.simbol,
        dari: tanggalAwal,
      })
      fetch(`/api/riwayat?${q.toString()}`)
        .then(r => r.json())
        .then(j => {
          if (Array.isArray(j.m)) {
            setCacheBench(prev => ({ ...prev, [key]: j.m }))
          }
        })
        .catch(() => {})
    })
  }, [pilihBench, tanggalAwal, cacheBench])

  function toggleBench(id: string) {
    setPilihBench(prev => {
      if (prev.includes(id)) return prev.filter(x => x !== id)
      if (prev.length >= 3) return [...prev.slice(1), id]
      return [...prev, id]
    })
  }

  const dataGrafik = useMemo(() => {
    const benchSeries: Record<string, Map<string, number>> = {}
    for (const id of pilihBench) {
      const mentah = cacheBench[`${id}|${tanggalAwal}`]
      if (!mentah || !tanggalAwal || !tanggalAkhir) continue
      const harianBench = isiHari(mentah, tanggalAwal, tanggalAkhir)
      const selaras = selaraskanBench(kurva, harianBench)
      benchSeries[id] = new Map(selaras.map(p => [p.t, p.v]))
    }

    const gabung: TitikGrafik[] = kurva.map(p => {
      const row: TitikGrafik = {
        t: p.t,
        porto: Number(p.v.toFixed(2)),
      }
      for (const id of pilihBench) {
        const val = benchSeries[id]?.get(p.t)
        if (val !== undefined) row[id] = Number(val.toFixed(2))
      }
      return row
    })

    return ringkas(gabung, 260)
  }, [kurva, pilihBench, cacheBench, tanggalAwal, tanggalAkhir])

  if (!stat) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
        {t('Belum ada aset di portofolio.')}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-white">{t('Performa')} (TWR)</h2>
        <div className="flex flex-wrap gap-1 rounded-xl border border-slate-800 bg-slate-950 p-1">
          {PERIODES.map(p => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriode(p)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                periode === p ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Kartu Statistik TWR */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <p className="text-xs text-slate-400">Time-Weighted Return (TWR)</p>
          <p className={`mt-1 text-2xl font-bold ${stat.totalPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {stat.totalPct >= 0 ? '+' : ''}
            {stat.totalPct.toFixed(2)}%
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {stat.awal} → {stat.akhir} ({stat.hari} {t('hari')})
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <p className="text-xs text-slate-400">CAGR</p>
          <p className="mt-1 text-2xl font-bold text-white">
            {stat.cagr !== null ? `${stat.cagr >= 0 ? '+' : ''}${stat.cagr.toFixed(2)}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-400">≥ 30 {t('hari')}</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <p className="text-xs text-slate-400">Max Drawdown</p>
          <p className="mt-1 text-2xl font-bold text-rose-400">{stat.maxDd.toFixed(2)}%</p>
        </div>
      </div>

      {/* Pemilih Benchmark */}
      <div className="flex flex-wrap items-center gap-2">
        {BENCH.map(b => {
          const aktif = pilihBench.includes(b.id)
          const idx = pilihBench.indexOf(b.id)
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => toggleBench(b.id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                aktif
                  ? 'border-slate-600 bg-slate-800 text-white'
                  : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-white'
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: aktif ? WARNA_BENCH[idx] : '#475569' }}
              />
              {b.nama}
            </button>
          )
        })}
      </div>

      {/* Grafik Garis TWR vs Benchmark */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={dataGrafik}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="t" tick={{ fill: '#94a3b8', fontSize: 11 }} minTickGap={30} />
              <YAxis
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                width={60}
                tickFormatter={v => `${v}%`}
              />
              <ReferenceLine y={0} stroke="#475569" strokeDasharray="3 3" />
              <Tooltip
                formatter={(v, name) => {
                  const num = Number(v ?? 0)
                  const key = String(name ?? '')
                  const label = key === 'porto' ? 'Portfolio (TWR)' : BENCH.find(b => b.id === key)?.nama || key
                  return [`${num >= 0 ? '+' : ''}${num.toFixed(2)}%`, label]
                }}
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px' }}
              />
              <Line
                type="monotone"
                dataKey="porto"
                stroke="#10b981"
                strokeWidth={2.5}
                dot={false}
              />
              {pilihBench.map((id, idx) => (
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
