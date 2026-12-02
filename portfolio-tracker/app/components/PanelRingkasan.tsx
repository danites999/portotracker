'use client'

import { BellRing, ArrowRight, Sparkles } from 'lucide-react'
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts'
import { Data, Kelas } from '@/lib/types'
import { Baris, daftarPengingat } from '@/lib/calc'
import { TitikTotal, ringkas } from '@/lib/seri'

type Props = {
  data: Data
  rows: Record<Kelas, Baris[]>
  seri: TitikTotal[]
  M: (idr: number) => string
  t: (s: string) => string
  onPilihKelas: (k: Kelas) => void
  onMuatContoh: () => void
}

const META_KELAS: { key: Kelas; label: string; color: string }[] = [
  { key: 'saham', label: 'Saham IDX', color: '#10b981' },
  { key: 'ussaham', label: 'Saham AS & ETF', color: '#3b82f6' },
  { key: 'reksa', label: 'Reksadana', color: '#8b5cf6' },
  { key: 'crypto', label: 'Crypto', color: '#f59e0b' },
  { key: 'forex', label: 'Valas', color: '#06b6d4' },
  { key: 'emas', label: 'Emas', color: '#eab308' },
  { key: 'properti', label: 'Properti', color: '#ec4899' },
  { key: 'deposito', label: 'Deposito', color: '#64748b' },
]

export default function PanelRingkasan({ data, rows, seri, M, t, onPilihKelas, onMuatContoh }: Props) {
  const semuaBaris = META_KELAS.flatMap(m => rows[m.key] || [])
  const totalNilai = semuaBaris.reduce((s, r) => s + r.nilai, 0)
  const totalModal = semuaBaris.reduce((s, r) => s + r.modal, 0)
  const totalTerima = semuaBaris.reduce((s, r) => s + (r.terima || 0), 0)
  const totalRealisasi = semuaBaris.reduce((s, r) => s + (r.realisasi || 0), 0)
  const totalPlUsd = semuaBaris.reduce((s, r) => s + (r.plUsd || 0), 0)
  const totalDampakKurs = semuaBaris.reduce((s, r) => s + (r.dampakKurs || 0), 0)
  const adaAsetUsd = semuaBaris.some(r => r.kursBeli !== undefined)

  const unrealized = totalNilai - totalModal
  const unrealizedPct = totalModal > 0 ? (unrealized / totalModal) * 100 : 0
  const totalHasil = unrealized + totalTerima + totalRealisasi
  const totalHasilPct = totalModal > 0 ? (totalHasil / totalModal) * 100 : 0

  const pengingat = daftarPengingat(data)

  const alokasi = META_KELAS.map(m => {
    const nilai = (rows[m.key] || []).reduce((s, r) => s + r.nilai, 0)
    return {
      key: m.key,
      name: t(m.label),
      value: nilai,
      pct: totalNilai > 0 ? (nilai / totalNilai) * 100 : 0,
      color: m.color,
    }
  }).filter(x => x.value > 0)

  const grafik = ringkas(seri, 250)

  if (semuaBaris.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-10 text-center">
        <p className="text-lg font-semibold text-white">{t('Belum ada aset di portofolio.')}</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
          {t('Mulai dengan menambahkan aset atau muat data contoh untuk melihat simulasi.')}
        </p>
        <button
          type="button"
          onClick={onMuatContoh}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
        >
          <Sparkles className="h-4 w-4" />
          {t('Data Contoh')}
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Pengingat Proaktif */}
      {pengingat.length > 0 && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
          <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-amber-300">
            <BellRing className="h-4 w-4" />
            <span>
              {t('Perlu Perhatian')} ({pengingat.length})
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {pengingat.map(p => (
              <div
                key={`${p.kelas}-${p.id}`}
                className="flex items-center justify-between rounded-xl border border-amber-500/20 bg-slate-950/60 px-3.5 py-2.5 text-xs"
              >
                <div className="pr-2">
                  <p className="font-semibold text-slate-100">{p.nama}</p>
                  <p className="text-slate-300">
                    {p.tipe === 'nav' && `${t('NAV belum diperbarui selama')} ${p.hari} ${t('hari')}`}
                    {p.tipe === 'properti' && `${t('Estimasi nilai belum diperbarui selama')} ${p.hari} ${t('hari')}`}
                    {p.tipe === 'deposito_dekat' && `${t('Jatuh tempo dalam')} ${p.hari} ${t('hari lagi')}`}
                    {p.tipe === 'deposito_lewat' && `${t('Sudah jatuh tempo')} ${p.hari} ${t('hari yang lalu')}`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onPilihKelas(p.kelas)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-500/20 px-2.5 py-1.5 font-medium text-amber-200 hover:bg-amber-500/30"
                >
                  {t('Periksa')}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4 Kartu Ringkasan Utama */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <p className="text-xs text-slate-400">{t('Total Nilai Portofolio')}</p>
          <p className="mt-1.5 text-2xl font-bold text-white">{M(totalNilai)}</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <p className="text-xs text-slate-400">{t('Total Modal Aktif')}</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-100">{M(totalModal)}</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <p className="text-xs text-slate-400">{t('Keuntungan / Rugi')}</p>
          <p className={`mt-1.5 text-2xl font-bold ${unrealized >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {unrealized >= 0 ? '+' : ''}
            {M(unrealized)}
          </p>
          <p className={`mt-0.5 text-xs ${unrealized >= 0 ? 'text-emerald-400/80' : 'text-rose-400/80'}`}>
            {unrealized >= 0 ? '+' : ''}
            {unrealizedPct.toFixed(2)}%
          </p>
          {adaAsetUsd && (
            <div className="mt-2 space-y-0.5 border-t border-slate-800 pt-2 text-[11px] text-slate-400">
              <p>
                {t('Imbal hasil USD')}:{' '}
                <span className={totalPlUsd >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  {totalPlUsd >= 0 ? '+' : ''}
                  {M(totalPlUsd)}
                </span>
              </p>
              <p>
                {t('Dampak kurs')}:{' '}
                <span className={totalDampakKurs >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  {totalDampakKurs >= 0 ? '+' : ''}
                  {M(totalDampakKurs)}
                </span>
              </p>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <p className="text-xs text-slate-400">{t('Total Hasil (Termasuk Penerimaan & Realisasi)')}</p>
          <p className={`mt-1.5 text-2xl font-bold ${totalHasil >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {totalHasil >= 0 ? '+' : ''}
            {M(totalHasil)}
          </p>
          <p className={`mt-0.5 text-xs ${totalHasil >= 0 ? 'text-emerald-400/80' : 'text-rose-400/80'}`}>
            {totalHasil >= 0 ? '+' : ''}
            {totalHasilPct.toFixed(2)}%
          </p>
          {(totalTerima > 0 || totalRealisasi !== 0) && (
            <div className="mt-2 space-y-0.5 border-t border-slate-800 pt-2 text-[11px] text-slate-400">
              {totalTerima > 0 && (
                <p>
                  {t('Penerimaan pasif')}: <span className="text-emerald-400">+{M(totalTerima)}</span>
                </p>
              )}
              {totalRealisasi !== 0 && (
                <p>
                  {t('Untung/rugi terealisasi')}:{' '}
                  <span className={totalRealisasi >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                    {totalRealisasi >= 0 ? '+' : ''}
                    {M(totalRealisasi)}
                  </span>
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Grafik Alokasi & Pertumbuhan */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 lg:col-span-5">
          <h3 className="mb-4 text-sm font-semibold text-slate-200">{t('Alokasi Aset')}</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={alokasi} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
                  {alokasi.map(entry => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v: number) => M(v)}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 space-y-2">
            {alokasi.map(item => (
              <button
                key={item.key}
                type="button"
                onClick={() => onPilihKelas(item.key)}
                className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs hover:bg-slate-800/70"
              >
                <span className="flex items-center gap-2 text-slate-200">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  {item.name}
                </span>
                <span className="font-medium text-slate-300">
                  {item.pct.toFixed(1)}% · {M(item.value)}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 lg:col-span-7">
          <h3 className="mb-4 text-sm font-semibold text-slate-200">{t('Pertumbuhan Nilai Portofolio')}</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={grafik}>
                <defs>
                  <linearGradient id="gradNilai" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="t" tick={{ fill: '#94a3b8', fontSize: 11 }} minTickGap={30} />
                <YAxis
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  width={75}
                  tickFormatter={v => (v >= 1e9 ? `${(v / 1e9).toFixed(1)}M` : v >= 1e6 ? `${(v / 1e6).toFixed(0)}jt` : String(v))}
                />
                <Tooltip
                  formatter={(v: number, name: string) => [
                    M(v),
                    name === 'v' ? t('Nilai Portofolio') : t('Modal Aktif'),
                  ]}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px' }}
                />
                <Area type="monotone" dataKey="v" stroke="#10b981" strokeWidth={2} fill="url(#gradNilai)" />
                <Area type="monotone" dataKey="m" stroke="#64748b" strokeWidth={1.5} strokeDasharray="4 4" fill="none" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}
