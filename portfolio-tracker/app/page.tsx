'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  RefreshCw,
  Download,
  Upload,
  Sparkles,
  Trash2,
  User,
  Sun,
  Moon,
  Eye,
  EyeOff,
  Plus,
  Pencil,
  ArrowLeftRight,
  Coins,
  BellRing,
  ArrowRight,
  X,
  Search,
  KeyRound,
  Copy,
  Check,
  LogOut,
  ArrowDownLeft,
  ArrowUpRight,
  AlertTriangle,
  Info,
} from 'lucide-react'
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
import { Aset, Data, Kelas, Terima, TipeTrx, Trx, hariIni } from '@/lib/types'
import { CONTOH, KOSONG, ekspor, impor, muat, muatCloud, simpan, simpanCloud } from '@/lib/storage'
import { Baris, daftarPengingat, hitung, rp } from '@/lib/calc'
import { Lang, tr } from '@/lib/i18n'
import { Cache, dariApi, kunciSeri, ringkas, simbolApi, totalHarian } from '@/lib/seri'
import { TrxKelas, daftarTrx, punyaTrx, ringkasTrx, terapkan, validasiUrutanTrx } from '@/lib/transaksi'
import {
  JENIS_TERIMA,
  bisaTerima,
  daftarTerima,
  hapusTerima,
  mataTerima,
  tambahTerima,
  totalTerima,
} from '@/lib/penerimaan'
import { penerimaanHarian } from '@/lib/performa'
import { namaSapaan, supabase, toEmail } from '@/lib/supabase'
import { Awal, T } from './Awal'
import { Performa } from './Performa'

type Tab =
  | 'ringkasan'
  | Kelas
  | 'performa'
  | 'rebalance'
  | 'analisis'
  | 'rencana'
  | 'kalender'

const TABS: { id: Tab; label: string }[] = [
  { id: 'ringkasan', label: 'Ringkasan' },
  { id: 'saham', label: 'Saham IDX' },
  { id: 'ussaham', label: 'Saham AS & ETF' },
  { id: 'reksa', label: 'Reksadana' },
  { id: 'crypto', label: 'Crypto' },
  { id: 'forex', label: 'Valas' },
  { id: 'emas', label: 'Emas' },
  { id: 'properti', label: 'Properti' },
  { id: 'deposito', label: 'Deposito' },
  { id: 'performa', label: 'Performa' },
  { id: 'rebalance', label: 'Rebalance' },
  { id: 'analisis', label: 'Analisis' },
  { id: 'rencana', label: 'Rencana' },
  { id: 'kalender', label: 'Kalender' },
]

const META_KELAS: { key: Kelas; label: string; color: string }[] = [
  { key: 'saham', label: 'Saham IDX', color: '#059669' },
  { key: 'ussaham', label: 'Saham AS & ETF', color: '#2563eb' },
  { key: 'reksa', label: 'Reksadana', color: '#7c3aed' },
  { key: 'crypto', label: 'Crypto', color: '#d97706' },
  { key: 'forex', label: 'Valas', color: '#0891b2' },
  { key: 'emas', label: 'Emas', color: '#eab308' },
  { key: 'properti', label: 'Properti', color: '#db2777' },
  { key: 'deposito', label: 'Deposito', color: '#475569' },
]

const MATA_LIST = [
  'IDR', 'USD', 'SGD', 'EUR', 'JPY', 'AUD', 'GBP', 'MYR', 'CNY', 'SAR',
  'KRW', 'HKD', 'THB', 'PHP', 'VND', 'INR', 'CHF', 'CAD', 'NZD', 'AED',
]

const card = 'rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900'

type TickerItem = { simbol: string; nama: string; harga: number; chg: number }
type CoinHasil = { id: string; symbol: string; name: string }

export default function HomePage() {
  const [data, setData] = useState<Data>(KOSONG)
  const [siap, setSiap] = useState(false)
  const [sudahMulai, setSudahMulai] = useState(false)
  const [tab, setTab] = useState<Tab>('ringkasan')
  const [lang, setLang] = useState<Lang>('id')
  const [dark, setDark] = useState<boolean>(false)
  const [privasi, setPrivasi] = useState<boolean>(false)
  const [mata, setMata] = useState<string>('IDR')
  const [refreshing, setRefreshing] = useState(false)
  const [savingCloud, setSavingCloud] = useState(false)
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null)
  const [ticker, setTicker] = useState<TickerItem[]>([])
  const [cacheSeri, setCacheSeri] = useState<Cache>({})

  // State tab Analisis, Rebalance, dan Rencana
  const [profilRisiko, setProfilRisiko] = useState<'konservatif' | 'moderat' | 'agresif'>('moderat')
  const [danaBaru, setDanaBaru] = useState<string>('5000000')
  const [targetDana, setTargetDana] = useState<string>('500000000')
  const [setoranBulanan, setSetoranBulanan] = useState<string>('3000000')
  const [returnTahunan, setReturnTahunan] = useState<string>('10')

  // State modal
  const [modalAset, setModalAset] = useState<{ kelas: Kelas; aset: Aset | null } | null>(null)
  const [modalTrx, setModalTrx] = useState<{ kelas: TrxKelas; aset: Aset; nama: string } | null>(null)
  const [modalTerima, setModalTerima] = useState<{ kelas: Kelas; aset: Aset; nama: string } | null>(null)
  const [modalAkun, setModalAkun] = useState(false)

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const t = useMemo(() => tr(lang), [lang])

  // Sinkronisasi tema terang/gelap
  useEffect(() => {
    const savedTheme = typeof window !== 'undefined' ? localStorage.getItem('pt-theme') : null
    const isDark = savedTheme === 'dark'
    setDark(isDark)
    document.documentElement.classList.toggle('dark', isDark)
  }, [])

  function toggleTema() {
    setDark(prev => {
      const next = !prev
      document.documentElement.classList.toggle('dark', next)
      localStorage.setItem('pt-theme', next ? 'dark' : 'light')
      return next
    })
  }

  // Format mata uang + dukungan mode privasi
  const fmtUang = useCallback(
    (idr: number, paksaTampil = false): string => {
      if (privasi && !paksaTampil) return '••••••'
      let val = idr
      let cur = 'IDR'
      if (mata !== 'IDR') {
        const rate = mata === 'USD' ? data.harga.kurs : data.harga.forex[mata]
        if (rate && rate > 0) {
          val = idr / rate
          cur = mata
        }
      }
      const noDec = cur === 'IDR' || cur === 'JPY' || cur === 'KRW' || cur === 'VND'
      try {
        return new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'id-ID', {
          style: 'currency',
          currency: cur,
          maximumFractionDigits: noDec && Math.abs(val) >= 100 ? 0 : 2,
        }).format(val)
      } catch {
        return `${cur} ${val.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID', { maximumFractionDigits: 2 })}`
      }
    },
    [privasi, mata, data.harga.kurs, data.harga.forex, lang],
  )

  // Muat data awal dari localStorage & Supabase
  useEffect(() => {
    const lokal = muat()
    setData(lokal)
    const adaAset = META_KELAS.some(m => (lokal[m.key] || []).length > 0)
    if (adaAset || localStorage.getItem('pt-started') === '1') {
      setSudahMulai(true)
    }
    setSiap(true)

    if (!supabase) return
    supabase.auth.getUser().then(async ({ data: authData }) => {
      const u = authData.user
      if (u) {
        setUser({ id: u.id, email: u.email })
        const cloud = await muatCloud(u.id)
        if (cloud) {
          setData(cloud)
          simpan(cloud)
          setSudahMulai(true)
        }
      }
    })
  }, [])

  // Ambil ticker pasar
  useEffect(() => {
    fetch('/api/ticker')
      .then(r => r.json())
      .then(j => {
        if (Array.isArray(j.items)) setTicker(j.items)
      })
      .catch(() => {})
  }, [])

  const perbaruiData = useCallback(
    (updater: (prev: Data) => Data) => {
      setData(prev => {
        const next = updater(prev)
        simpan(next)
        if (user) {
          setSavingCloud(true)
          simpanCloud(user.id, next).finally(() => setSavingCloud(false))
        }
        return next
      })
    },
    [user],
  )

  const refreshHarga = useCallback(async () => {
    setRefreshing(true)
    try {
      const kodeIdx = Array.from(new Set(data.saham.map(s => s.kode))).join(',')
      const kodeUs = Array.from(new Set(data.ussaham.map(s => s.kode))).join(',')
      const coinIds = Array.from(new Set(data.crypto.map(c => c.coinId))).join(',')

      const [resIdx, resUs, resFx] = await Promise.all([
        kodeIdx ? fetch(`/api/saham?kode=${encodeURIComponent(kodeIdx)}`).then(r => r.json()) : Promise.resolve(null),
        kodeUs ? fetch(`/api/ussaham?kode=${encodeURIComponent(kodeUs)}`).then(r => r.json()) : Promise.resolve(null),
        fetch('/api/forex').then(r => r.json()).catch(() => null),
      ])

      const kursDariFx = Number(resFx?.forex?.USD || resFx?.kurs || 0)
      const butuhCrypto = Boolean(coinIds) || kursDariFx <= 0
      const resCrypto = butuhCrypto
        ? await fetch(`/api/crypto?ids=${encodeURIComponent(coinIds)}`).then(r => r.json()).catch(() => null)
        : null

      perbaruiData(prev => {
        const forexBaru = { ...prev.harga.forex, ...(resFx?.forex || {}) }
        const kursBaru =
          kursDariFx > 0
            ? kursDariFx
            : Number(resCrypto?.kurs || 0) > 0
              ? Number(resCrypto.kurs)
              : prev.harga.kurs
        if (kursBaru > 0) forexBaru.USD = kursBaru

        return {
          ...prev,
          harga: {
            saham: { ...prev.harga.saham, ...(resIdx?.harga || {}) },
            us: { ...prev.harga.us, ...(resUs?.harga || {}) },
            crypto: { ...prev.harga.crypto, ...(resCrypto?.harga || {}) },
            forex: forexBaru,
            emas: Number(resFx?.emas || 0) > 0 ? Number(resFx.emas) : prev.harga.emas,
            kurs: kursBaru,
            waktu: {
              ...prev.harga.waktu,
              ...(resIdx?.waktu ? { saham: resIdx.waktu } : {}),
              ...(resUs?.waktu ? { us: resUs.waktu } : {}),
              ...(resCrypto?.waktu ? { crypto: resCrypto.waktu } : {}),
              ...(resFx?.waktu ? { forex: resFx.waktu } : {}),
            },
          },
        }
      })
    } finally {
      setRefreshing(false)
    }
  }, [data.saham, data.ussaham, data.crypto, perbaruiData])

  // Muat deret historis
  const [memuatSeri, setMemuatSeri] = useState(false)
  useEffect(() => {
    if (!siap) return
    const kelasList: Kelas[] = ['saham', 'ussaham', 'crypto', 'forex', 'emas']
    let pending = 0
    for (const k of kelasList) {
      if (!dariApi(k)) continue
      for (const a of data[k]) {
        if (k === 'emas' && 'hargaManual' in a && a.hargaManual > 0) continue
        const key = kunciSeri(k, a)
        if (cacheSeri[key]) continue
        pending++
        setMemuatSeri(true)

        const q = new URLSearchParams({
          kelas: k,
          simbol: simbolApi(k, a),
          dari: a.tanggal,
        })
        fetch(`/api/riwayat?${q.toString()}`)
          .then(r => r.json())
          .then(j => {
            if (Array.isArray(j.m) && j.m.length > 0) {
              setCacheSeri(prev => ({ ...prev, [key]: { m: j.m, potong: Boolean(j.potong) } }))
            } else {
              setCacheSeri(prev => ({ ...prev, [key]: 'gagal' }))
            }
          })
          .catch(() => {
            setCacheSeri(prev => ({ ...prev, [key]: 'gagal' }))
          })
          .finally(() => {
            pending--
            if (pending <= 0) setMemuatSeri(false)
          })
      }
    }
  }, [siap, data, cacheSeri])

  const rows = useMemo(() => hitung(data, t), [data, t])
  const { seri } = useMemo(() => totalHarian(data, rows, cacheSeri, data.harga.kurs), [data, rows, cacheSeri])
  const income = useMemo(() => penerimaanHarian(data), [data])
  const pengingat = useMemo(() => daftarPengingat(data), [data])

  const semuaBaris = useMemo(() => META_KELAS.flatMap(m => rows[m.key] || []), [rows])
  const totalNilai = useMemo(() => semuaBaris.reduce((s, r) => s + r.nilai, 0), [semuaBaris])
  const totalModal = useMemo(() => semuaBaris.reduce((s, r) => s + r.modal, 0), [semuaBaris])
  const totalTerimaAll = useMemo(() => semuaBaris.reduce((s, r) => s + (r.terima || 0), 0), [semuaBaris])
  const totalRealisasiAll = useMemo(() => semuaBaris.reduce((s, r) => s + (r.realisasi || 0), 0), [semuaBaris])
  const totalPlUsd = useMemo(() => semuaBaris.reduce((s, r) => s + (r.plUsd || 0), 0), [semuaBaris])
  const totalDampakKurs = useMemo(() => semuaBaris.reduce((s, r) => s + (r.dampakKurs || 0), 0), [semuaBaris])
  const adaAsetUsd = useMemo(() => semuaBaris.some(r => r.kursBeli !== undefined), [semuaBaris])

  function simpanItemAset(kelas: Kelas, item: Aset) {
    perbaruiData(prev => {
      const list = prev[kelas] as Aset[]
      const ada = list.some(x => x.id === item.id)
      const nextList = ada ? list.map(x => (x.id === item.id ? item : x)) : [...list, item]
      return { ...prev, [kelas]: nextList }
    })
  }

  function hapusItemAset(kelas: Kelas, id: string) {
    perbaruiData(prev => ({
      ...prev,
      [kelas]: (prev[kelas] as Aset[]).filter(x => x.id !== id),
    }))
  }

  async function handleImpor(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const hasil = await impor(file)
      perbaruiData(() => hasil)
      setSudahMulai(true)
      localStorage.setItem('pt-started', '1')
      window.alert(t('Impor berhasil!'))
    } catch {
      window.alert(t('Gagal mengimpor berkas. Pastikan format JSON valid.'))
    }
  }

  async function sinkronUlangAkun() {
    if (!supabase) return
    const { data: authData } = await supabase.auth.getUser()
    const u = authData.user
    if (u) {
      setUser({ id: u.id, email: u.email })
      const cloud = await muatCloud(u.id)
      if (cloud) {
        setData(cloud)
        simpan(cloud)
        setSudahMulai(true)
      } else {
        await simpanCloud(u.id, data)
      }
    } else {
      setUser(null)
    }
  }

  // Tampilkan layar sambutan Awal jika portofolio masih kosong & pengguna belum menekan Mulai
  if (siap && !sudahMulai && semuaBaris.length === 0) {
    return (
      <>
        <Awal
          lang={lang}
          onLang={setLang}
          onMulai={() => {
            setSudahMulai(true)
            localStorage.setItem('pt-started', '1')
          }}
          onContoh={() => {
            perbaruiData(() => CONTOH)
            setSudahMulai(true)
            localStorage.setItem('pt-started', '1')
          }}
          onImpor={() => fileInputRef.current?.click()}
          onAkun={() => setModalAkun(true)}
          adaCloud={Boolean(supabase)}
        />
        <input ref={fileInputRef} type="file" accept=".json,application/json" onChange={handleImpor} className="hidden" />
        {modalAkun && (
          <ModalAkun
            user={user}
            t={t}
            onClose={() => setModalAkun(false)}
            onAuthSuccess={sinkronUlangAkun}
          />
        )}
      </>
    )
  }

  const unrealized = totalNilai - totalModal
  const unrealizedPct = totalModal > 0 ? (unrealized / totalModal) * 100 : 0
  const totalHasil = unrealized + totalTerimaAll + totalRealisasiAll
  const totalHasilPct = totalModal > 0 ? (totalHasil / totalModal) * 100 : 0

  const alokasiPie = META_KELAS.map(m => {
    const nilai = (rows[m.key] || []).reduce((s, r) => s + r.nilai, 0)
    return {
      key: m.key,
      name: t(m.label),
      value: nilai,
      pct: totalNilai > 0 ? (nilai / totalNilai) * 100 : 0,
      color: m.color,
    }
  }).filter(x => x.value > 0)

  const grafikRingkas = ringkas(seri, 250)

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Pita Ticker Pasar */}
      {ticker.length > 0 && (
        <div
          style={{ backgroundColor: T.bg, borderColor: T.garis, color: T.teks }}
          className="border-b px-4 py-1.5 text-xs"
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-1">
            {ticker.map(item => (
              <span key={item.simbol} className="inline-flex items-center gap-1.5">
                <span className="font-semibold">{item.nama}</span>
                <span style={{ color: T.redup }}>
                  {item.harga.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID', { maximumFractionDigits: 2 })}
                </span>
                <span className={item.chg >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  {item.chg >= 0 ? '+' : ''}
                  {item.chg.toFixed(2)}%
                </span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Header Utama */}
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div className="flex items-center gap-3">
            <span
              style={{ backgroundColor: T.bg, color: T.emas }}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-base font-extrabold shadow-sm"
            >
              Rp
            </span>
            <div>
              <h1 className="text-lg font-bold tracking-tight">{t('Buat Masa Depan')}</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('Pelacak Portofolio Investasi')} ·{' '}
                <span className="font-medium text-emerald-600 dark:text-emerald-400">
                  {savingCloud ? t('Menyimpan...') : user ? t('Tersinkron cloud') : t('Tersimpan lokal')}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mode Privasi */}
            <button
              type="button"
              onClick={() => setPrivasi(p => !p)}
              title="Mode Privasi"
              className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              {privasi ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>

            {/* Tema Terang / Gelap */}
            <button
              type="button"
              onClick={toggleTema}
              title={dark ? 'Mode Terang' : 'Mode Gelap'}
              className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              {dark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Pemilih 20 Mata Uang */}
            <select
              value={mata}
              onChange={e => setMata(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              {MATA_LIST.map(m => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            {/* Pemilih Bahasa ID / EN */}
            <button
              type="button"
              onClick={() => setLang(prev => (prev === 'id' ? 'en' : 'id'))}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800"
            >
              {lang.toUpperCase()}
            </button>

            <button
              type="button"
              onClick={refreshHarga}
              disabled={refreshing}
              style={{ backgroundColor: T.bg, color: T.emas }}
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold hover:opacity-95 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? t('Memperbarui...') : t('Perbarui Harga')}
            </button>

            <button
              type="button"
              onClick={() => ekspor(data)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              {t('Ekspor')}
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
            >
              <Upload className="h-3.5 w-3.5" />
              {t('Impor')}
            </button>
            <input ref={fileInputRef} type="file" accept=".json,application/json" onChange={handleImpor} className="hidden" />

            <button
              type="button"
              onClick={() => perbaruiData(() => CONTOH)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              {t('Data Contoh')}
            </button>

            <button
              type="button"
              onClick={() => {
                if (window.confirm(t('Yakin ingin mengosongkan semua data portofolio?'))) {
                  perbaruiData(() => KOSONG)
                }
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t('Kosongkan')}
            </button>

            <button
              type="button"
              onClick={() => setModalAkun(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
            >
              <User className="h-3.5 w-3.5" />
              {user?.email ? `@${namaSapaan(user.email)}` : t('Akun')}
            </button>
          </div>
        </div>

        {/* Navigasi Tab */}
        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-2.5">
          {TABS.map(item => {
            const aktif = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                style={aktif ? { backgroundColor: T.bg, color: T.emas } : undefined}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  aktif
                    ? 'shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
                }`}
              >
                {t(item.label)}
              </button>
            )
          })}
        </nav>
      </header>

      {/* Konten Utama */}
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6">
        {/* TAB 1: RINGKASAN */}
        {tab === 'ringkasan' && (
          <>
            {/* Pengingat Proaktif */}
            {pengingat.length > 0 && (
              <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-4 dark:border-amber-800/60 dark:bg-amber-950/30">
                <div className="mb-2.5 flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
                  <BellRing className="h-4 w-4" />
                  <span>
                    {t('Perlu Perhatian')} ({pengingat.length})
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {pengingat.map(p => (
                    <div
                      key={`${p.kelas}-${p.id}`}
                      className="flex items-center justify-between rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs dark:border-amber-900/40 dark:bg-slate-900"
                    >
                      <div className="pr-2">
                        <p className="font-semibold">{p.nama}</p>
                        <p className="text-slate-500 dark:text-slate-400">
                          {p.tipe === 'nav' && `${t('NAV belum diperbarui selama')} ${p.hari} ${t('hari')}`}
                          {p.tipe === 'properti' && `${t('Estimasi nilai belum diperbarui selama')} ${p.hari} ${t('hari')}`}
                          {p.tipe === 'deposito_dekat' && `${t('Jatuh tempo dalam')} ${p.hari} ${t('hari lagi')}`}
                          {p.tipe === 'deposito_lewat' && `${t('Sudah jatuh tempo')} ${p.hari} ${t('hari yang lalu')}`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTab(p.kelas)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-100 px-2.5 py-1 font-semibold text-amber-800 hover:bg-amber-200 dark:bg-amber-900/50 dark:text-amber-200"
                      >
                        {t('Periksa')}
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4 Kartu Ringkasan */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className={card}>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t('Total Nilai Portofolio')}</p>
                <p className="mt-1.5 text-2xl font-bold">{fmtUang(totalNilai)}</p>
              </div>

              <div className={card}>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t('Total Modal Aktif')}</p>
                <p className="mt-1.5 text-2xl font-bold">{fmtUang(totalModal)}</p>
              </div>

              <div className={card}>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t('Keuntungan / Rugi')}</p>
                <p
                  className={`mt-1.5 text-2xl font-bold ${
                    unrealized >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {unrealized >= 0 ? '+' : ''}
                  {fmtUang(unrealized)}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {unrealized >= 0 ? '+' : ''}
                  {unrealizedPct.toFixed(2)}%
                </p>
                {adaAsetUsd && (
                  <div className="mt-2 space-y-0.5 border-t border-slate-100 pt-2 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <p>
                      {t('Imbal hasil USD')}:{' '}
                      <span className={totalPlUsd >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                        {totalPlUsd >= 0 ? '+' : ''}
                        {fmtUang(totalPlUsd)}
                      </span>
                    </p>
                    <p>
                      {t('Dampak kurs')}:{' '}
                      <span className={totalDampakKurs >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                        {totalDampakKurs >= 0 ? '+' : ''}
                        {fmtUang(totalDampakKurs)}
                      </span>
                    </p>
                  </div>
                )}
              </div>

              <div className={card}>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('Total Hasil (Termasuk Penerimaan & Realisasi)')}
                </p>
                <p
                  className={`mt-1.5 text-2xl font-bold ${
                    totalHasil >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {totalHasil >= 0 ? '+' : ''}
                  {fmtUang(totalHasil)}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {totalHasil >= 0 ? '+' : ''}
                  {totalHasilPct.toFixed(2)}%
                </p>
                {(totalTerimaAll > 0 || totalRealisasiAll !== 0) && (
                  <div className="mt-2 space-y-0.5 border-t border-slate-100 pt-2 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    {totalTerimaAll > 0 && (
                      <p>
                        {t('Penerimaan pasif')}:{' '}
                        <span className="text-emerald-600 dark:text-emerald-400">+{fmtUang(totalTerimaAll)}</span>
                      </p>
                    )}
                    {totalRealisasiAll !== 0 && (
                      <p>
                        {t('Untung/rugi terealisasi')}:{' '}
                        <span className={totalRealisasiAll >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                          {totalRealisasiAll >= 0 ? '+' : ''}
                          {fmtUang(totalRealisasiAll)}
                        </span>
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {semuaBaris.length === 0 ? (
              <div className={`${card} py-10 text-center`}>
                <p className="text-base font-semibold">{t('Belum ada aset di portofolio.')}</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t('Mulai dengan menambahkan aset atau muat data contoh untuk melihat simulasi.')}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                {/* Donat Alokasi */}
                <div className={`${card} lg:col-span-5`}>
                  <h2 className="mb-3 text-sm font-bold">{t('Alokasi Aset')}</h2>
                  <div className="h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={alokasiPie} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={2}>
                          {alokasiPie.map(entry => (
                            <Cell key={entry.key} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v: unknown) => fmtUang(Number(v ?? 0))} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-2 space-y-1.5">
                    {alokasiPie.map(item => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setTab(item.key)}
                        className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <span className="flex items-center gap-2 font-medium">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                          {item.name}
                        </span>
                        <span className="text-slate-600 dark:text-slate-300">
                          {item.pct.toFixed(1)}% · {fmtUang(item.value)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Grafik Pertumbuhan */}
                <div className={`${card} lg:col-span-7`}>
                  <h2 className="mb-3 text-sm font-bold">{t('Pertumbuhan Nilai Portofolio')}</h2>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={grafikRingkas}>
                        <defs>
                          <linearGradient id="gradPorto" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#059669" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={dark ? '#1e293b' : '#e2e8f0'} />
                        <XAxis dataKey="t" tick={{ fontSize: 11 }} minTickGap={30} />
                        <YAxis
                          tick={{ fontSize: 11 }}
                          width={72}
                          tickFormatter={v =>
                            privasi
                              ? '•••'
                              : v >= 1e9
                                ? `${(v / 1e9).toFixed(1)}M`
                                : v >= 1e6
                                  ? `${(v / 1e6).toFixed(0)}jt`
                                  : String(v)
                          }
                        />
                        <Tooltip
                          formatter={(v: unknown, name: unknown) => [
                            fmtUang(Number(v ?? 0)),
                            String(name) === 'v' ? t('Nilai Portofolio') : t('Modal Aktif'),
                          ]}
                        />
                        <Area type="monotone" dataKey="v" stroke="#059669" strokeWidth={2} fill="url(#gradPorto)" />
                        <Area type="monotone" dataKey="m" stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="4 4" fill="none" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* TAB 2: PERFORMA (Komponen Asli Performa.tsx) */}
        {tab === 'performa' && <Performa t={t} seri={seri} income={income} memuat={memuatSeri} />}

        {/* TAB 3: REBALANCE */}
        {tab === 'rebalance' && (() => {
          const totalTarget = META_KELAS.reduce((s, m) => s + (Number(data.target[m.key]) || 0), 0)
          return (
            <div className="space-y-4">
              <div className={`${card} flex flex-wrap items-center justify-between gap-2`}>
                <div>
                  <h2 className="text-base font-bold">{t('Rebalance')}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'id'
                      ? 'Sesuaikan persentase target tiap kelas aset (total harus 100%).'
                      : 'Adjust target allocation percentages per asset class (total must equal 100%).'}
                  </p>
                </div>
                <span
                  className={`rounded-lg px-3 py-1 text-xs font-bold ${
                    Math.round(totalTarget) === 100
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                  }`}
                >
                  Total Target: {totalTarget.toFixed(0)}%
                </span>
              </div>

              <div className={`${card} overflow-x-auto`}>
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="py-2.5">{t('Aset')}</th>
                      <th className="py-2.5 text-right">{t('Nilai Kini')}</th>
                      <th className="py-2.5 text-right">{lang === 'id' ? 'Aktual (%)' : 'Actual (%)'}</th>
                      <th className="py-2.5 text-right">Target (%)</th>
                      <th className="py-2.5 text-right">{lang === 'id' ? 'Selisih (IDR)' : 'Drift (IDR)'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {META_KELAS.map(m => {
                      const nilai = (rows[m.key] || []).reduce((s, r) => s + r.nilai, 0)
                      const aktualPct = totalNilai > 0 ? (nilai / totalNilai) * 100 : 0
                      const targetPct = Number(data.target[m.key]) || 0
                      const targetIdr = (totalNilai * targetPct) / 100
                      const selisih = targetIdr - nilai
                      return (
                        <tr key={m.key}>
                          <td className="py-2.5 font-semibold">{t(m.label)}</td>
                          <td className="py-2.5 text-right">{fmtUang(nilai)}</td>
                          <td className="py-2.5 text-right">{aktualPct.toFixed(1)}%</td>
                          <td className="py-2.5 text-right">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={targetPct}
                              onChange={e => {
                                const val = Math.max(0, Math.min(100, Number(e.target.value) || 0))
                                perbaruiData(prev => ({
                                  ...prev,
                                  target: { ...prev.target, [m.key]: val },
                                }))
                              }}
                              className="w-20 rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-right text-xs dark:border-slate-700 dark:bg-slate-800"
                            />
                          </td>
                          <td
                            className={`py-2.5 text-right font-semibold ${
                              selisih > 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : selisih < 0
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : ''
                            }`}
                          >
                            {selisih > 0 ? '+' : ''}
                            {fmtUang(selisih)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )
        })()}

        {/* TAB 4: ANALISIS & ALOKASI DANA */}
        {tab === 'analisis' && (() => {
          const profilBobot: Record<'konservatif' | 'moderat' | 'agresif', Record<Kelas, number>> = {
            konservatif: { deposito: 40, reksa: 30, emas: 15, saham: 10, ussaham: 5, forex: 0, crypto: 0, properti: 0 },
            moderat: { saham: 30, reksa: 25, ussaham: 15, deposito: 15, emas: 10, crypto: 5, forex: 0, properti: 0 },
            agresif: { saham: 35, ussaham: 30, crypto: 15, reksa: 10, emas: 5, forex: 5, deposito: 0, properti: 0 },
          }
          const dana = Math.max(0, Number(danaBaru) || 0)
          const bobot = profilBobot[profilRisiko]
          const peringatan: string[] = []
          for (const m of META_KELAS) {
            const val = (rows[m.key] || []).reduce((s, r) => s + r.nilai, 0)
            if (totalNilai > 0 && val / totalNilai > 0.45) {
              peringatan.push(
                lang === 'id'
                  ? `Konsentrasi kelas ${t(m.label)} mencapai ${((val / totalNilai) * 100).toFixed(1)}% (>45%).`
                  : `${t(m.label)} concentration is ${((val / totalNilai) * 100).toFixed(1)}% (>45%).`,
              )
            }
          }
          for (const r of semuaBaris) {
            if (totalNilai > 0 && r.nilai / totalNilai > 0.25) {
              peringatan.push(
                lang === 'id'
                  ? `Aset tunggal ${r.nama} menyumbang ${((r.nilai / totalNilai) * 100).toFixed(1)}% dari total portofolio.`
                  : `Single asset ${r.nama} accounts for ${((r.nilai / totalNilai) * 100).toFixed(1)}% of total portfolio.`,
              )
            }
          }

          return (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className={card}>
                <h2 className="text-base font-bold">
                  {lang === 'id' ? 'Simulasi Alokasi Dana Baru' : 'New Capital Allocation Simulator'}
                </h2>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs text-slate-500 dark:text-slate-400">
                      {lang === 'id' ? 'Profil Risiko' : 'Risk Profile'}
                    </label>
                    <select
                      value={profilRisiko}
                      onChange={e => setProfilRisiko(e.target.value as 'konservatif' | 'moderat' | 'agresif')}
                      className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value="konservatif">Konservatif</option>
                      <option value="moderat">Moderat</option>
                      <option value="agresif">Agresif</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-500 dark:text-slate-400">
                      {lang === 'id' ? 'Dana Masuk (IDR)' : 'Incoming Funds (IDR)'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1000"
                      value={danaBaru}
                      onChange={e => setDanaBaru(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  {META_KELAS.filter(m => bobot[m.key] > 0).map(m => {
                    const nominal = Math.round(((dana * bobot[m.key]) / 100) / 1000) * 1000
                    return (
                      <div
                        key={m.key}
                        className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs dark:border-slate-800"
                      >
                        <span className="font-semibold">
                          {t(m.label)} ({bobot[m.key]}%)
                        </span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">{fmtUang(nominal)}</span>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className={card}>
                <h2 className="text-base font-bold">
                  {lang === 'id' ? 'Catatan Kesehatan & Konsentrasi' : 'Portfolio Health & Concentration Notes'}
                </h2>
                {peringatan.length === 0 ? (
                  <p className="mt-3 text-xs text-emerald-600 dark:text-emerald-400">
                    {lang === 'id'
                      ? 'Diversifikasi portofolio terlihat seimbang tanpa konsentrasi berlebihan.'
                      : 'Portfolio diversification looks balanced with no excessive concentration.'}
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2 text-xs">
                    {peringatan.map((msg, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200"
                      >
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{msg}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )
        })()}

        {/* TAB 5: RENCANA TUJUAN KEUANGAN */}
        {tab === 'rencana' && (() => {
          const target = Math.max(1, Number(targetDana) || 500000000)
          const pmt = Math.max(0, Number(setoranBulanan) || 0)
          const rBulan = Math.max(0, Number(returnTahunan) || 0) / 100 / 12
          let saldo = totalNilai
          let bulan = 0
          while (saldo < target && bulan < 600) {
            saldo = saldo * (1 + rBulan) + pmt
            bulan++
          }
          const progres = Math.min(100, (totalNilai / target) * 100)

          return (
            <div className={card}>
              <h2 className="text-base font-bold">{lang === 'id' ? 'Rencana Tujuan Keuangan' : 'Financial Goal Planner'}</h2>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'id' ? 'Target Dana (IDR)' : 'Target Amount (IDR)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={targetDana}
                    onChange={e => setTargetDana(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'id' ? 'Investasi Rutin / Bulan (IDR)' : 'Monthly Contribution (IDR)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={setoranBulanan}
                    onChange={e => setSetoranBulanan(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'id' ? 'Asumsi Imbal Hasil / Tahun (%)' : 'Expected Annual Return (%)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={returnTahunan}
                    onChange={e => setReturnTahunan(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="mt-5">
                <div className="mb-1.5 flex justify-between text-xs font-semibold">
                  <span>
                    {fmtUang(totalNilai)} / {fmtUang(target)}
                  </span>
                  <span>{progres.toFixed(1)}%</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div style={{ width: `${progres}%`, backgroundColor: T.emas }} className="h-full transition-all" />
                </div>
                <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">
                  {saldo >= target
                    ? lang === 'id'
                      ? `Estimasi tercapai dalam ${Math.floor(bulan / 12)} tahun ${bulan % 12} bulan (${bulan} bulan).`
                      : `Estimated to reach goal in ${Math.floor(bulan / 12)} years ${bulan % 12} months (${bulan} months).`
                    : lang === 'id'
                      ? 'Perlu menaikkan setoran bulanan atau target jangka waktu (>50 tahun).'
                      : 'Consider increasing monthly contribution or extending horizon (>50 years).'}
                </p>
              </div>
            </div>
          )
        })()}

        {/* TAB 6: KALENDER JATUH TEMPO & PENERIMAAN */}
        {tab === 'kalender' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className={card}>
              <h2 className="mb-3 text-sm font-bold">
                {lang === 'id' ? 'Jadwal Jatuh Tempo Deposito' : 'Time Deposit Maturity Schedule'}
              </h2>
              {rows.deposito.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">{t('Belum ada aset pada kategori ini.')}</p>
              ) : (
                <div className="space-y-2">
                  {rows.deposito.map(d => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between rounded-lg border border-slate-100 p-3 text-xs dark:border-slate-800"
                    >
                      <div>
                        <p className="font-bold">{d.nama}</p>
                        <p className="text-slate-500 dark:text-slate-400">{d.info}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-emerald-600 dark:text-emerald-400">{fmtUang(d.est ?? d.nilai)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className={card}>
              <h2 className="mb-3 text-sm font-bold">{t('Riwayat Penerimaan')}</h2>
              {Object.keys(income).length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">{t('Belum ada catatan penerimaan.')}</p>
              ) : (
                <div className="space-y-2">
                  {Object.entries(income)
                    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
                    .map(([tgl, nom]) => (
                      <div
                        key={tgl}
                        className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs dark:border-slate-800"
                      >
                        <span className="font-medium">{tgl}</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">+{fmtUang(nom)}</span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 7: 8 KELAS ASET */}
        {tab !== 'ringkasan' &&
          tab !== 'performa' &&
          tab !== 'rebalance' &&
          tab !== 'analisis' &&
          tab !== 'rencana' &&
          tab !== 'kalender' && (() => {
            const kelas = tab
            const judul = TABS.find(x => x.id === kelas)?.label || kelas
            const items = data[kelas] as Aset[]
            const listBaris = rows[kelas] || []
            const mapAset = new Map(items.map(a => [a.id, a]))
            const bisaTransaksi = punyaTrx(kelas)
            const bisaPenerimaan = bisaTerima(kelas)

            return (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold">{t(judul)}</h2>
                  <button
                    type="button"
                    onClick={() => setModalAset({ kelas, aset: null })}
                    style={{ backgroundColor: T.bg, color: T.emas }}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold hover:opacity-95"
                  >
                    <Plus className="h-4 w-4" />
                    {t('Tambah Aset')}
                  </button>
                </div>

                {listBaris.length === 0 ? (
                  <div className={`${card} py-8 text-center text-xs text-slate-500 dark:text-slate-400`}>
                    {t('Belum ada aset pada kategori ini.')}
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                    <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                          <th className="px-4 py-3">{t('Aset')}</th>
                          <th className="px-4 py-3 text-right">{t('Modal')}</th>
                          <th className="px-4 py-3 text-right">{t('Nilai Kini')}</th>
                          <th className="px-4 py-3 text-right">{t('Untung / Rugi')}</th>
                          <th className="px-4 py-3 text-right">{t('Aksi')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {listBaris.map((r: Baris) => {
                          const asal = mapAset.get(r.id)
                          const pl = r.nilai - r.modal
                          const plPct = r.modal > 0 ? (pl / r.modal) * 100 : 0

                          return (
                            <tr key={r.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                              <td className="px-4 py-3 align-top">
                                <p className="font-bold">{r.nama}</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">{r.sub}</p>
                                {r.info && (
                                  <p
                                    className={`mt-1 flex items-center gap-1 text-[11px] ${
                                      r.warn ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'
                                    }`}
                                  >
                                    {r.warn ? <AlertTriangle className="h-3 w-3 shrink-0" /> : <Info className="h-3 w-3 shrink-0" />}
                                    <span>{r.info}</span>
                                  </p>
                                )}
                              </td>

                              <td className="px-4 py-3 text-right align-top font-medium">{fmtUang(r.modal)}</td>

                              <td className="px-4 py-3 text-right align-top">
                                <p className="font-bold">{fmtUang(r.nilai)}</p>
                                {r.est !== undefined && (
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {t('Estimasi saat jatuh tempo')}: {fmtUang(r.est)}
                                  </p>
                                )}
                              </td>

                              <td className="px-4 py-3 text-right align-top">
                                <p
                                  className={`font-bold ${
                                    pl >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                                  }`}
                                >
                                  {pl >= 0 ? '+' : ''}
                                  {fmtUang(pl)} ({pl >= 0 ? '+' : ''}
                                  {plPct.toFixed(2)}%)
                                </p>

                                {r.plUsd !== undefined && r.dampakKurs !== undefined && (
                                  <div className="mt-0.5 space-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                    <p>
                                      {t('Imbal hasil USD')}:{' '}
                                      <span className={r.plUsd >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                                        {r.plUsd >= 0 ? '+' : ''}
                                        {fmtUang(r.plUsd)}
                                      </span>
                                    </p>
                                    <p>
                                      {t('Dampak kurs')}:{' '}
                                      <span className={r.dampakKurs >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                                        {r.dampakKurs >= 0 ? '+' : ''}
                                        {fmtUang(r.dampakKurs)}
                                      </span>
                                    </p>
                                  </div>
                                )}

                                {r.terima !== undefined && r.terima > 0 && (
                                  <p className="mt-0.5 text-[11px] text-emerald-600 dark:text-emerald-400">
                                    +{fmtUang(r.terima)} ({t('Penerimaan')})
                                  </p>
                                )}

                                {r.realisasi !== undefined && r.realisasi !== 0 && (
                                  <p
                                    className={`mt-0.5 text-[11px] ${
                                      r.realisasi > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                                    }`}
                                  >
                                    {t('Terealisasi')}: {r.realisasi > 0 ? '+' : ''}
                                    {fmtUang(r.realisasi)}
                                  </p>
                                )}
                              </td>

                              <td className="px-4 py-3 text-right align-top">
                                {asal && (
                                  <div className="inline-flex flex-wrap justify-end gap-1">
                                    <button
                                      type="button"
                                      onClick={() => setModalAset({ kelas, aset: asal })}
                                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800"
                                    >
                                      <Pencil className="h-3 w-3" />
                                      <span>{t('Ubah')}</span>
                                    </button>

                                    {bisaTransaksi && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setModalTrx({ kelas: kelas as TrxKelas, aset: asal, nama: r.nama })
                                        }
                                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                                      >
                                        <ArrowLeftRight className="h-3 w-3" />
                                        <span>{t('Transaksi')}</span>
                                      </button>
                                    )}

                                    {bisaPenerimaan && (
                                      <button
                                        type="button"
                                        onClick={() => setModalTerima({ kelas, aset: asal, nama: r.nama })}
                                        className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2 py-1 text-xs text-sky-700 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300"
                                      >
                                        <Coins className="h-3 w-3" />
                                        <span>{t('Penerimaan')}</span>
                                      </button>
                                    )}

                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (window.confirm(t('Yakin ingin menghapus aset ini?'))) {
                                          hapusItemAset(kelas, r.id)
                                        }
                                      }}
                                      className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-400"
                                    >
                                      <Trash2 className="h-3 w-3" />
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
          })()}
      </main>

      {/* MODAL TAMBAH / UBAH ASET */}
      {modalAset && (
        <ModalAsetForm
          kelas={modalAset.kelas}
          aset={modalAset.aset}
          kursSekarang={data.harga.kurs}
          t={t}
          onSave={item => {
            simpanItemAset(modalAset.kelas, item)
            setModalAset(null)
          }}
          onClose={() => setModalAset(null)}
        />
      )}

      {/* MODAL TRANSAKSI BELI & JUAL */}
      {modalTrx && (
        <ModalTrxForm
          kelas={modalTrx.kelas}
          aset={modalTrx.aset}
          namaAset={modalTrx.nama}
          kursSekarang={data.harga.kurs}
          fmtUang={v => fmtUang(v, true)}
          t={t}
          onSave={asetBaru => {
            simpanItemAset(modalTrx.kelas, asetBaru)
            setModalTrx(prev => (prev ? { ...prev, aset: asetBaru } : null))
          }}
          onClose={() => setModalTrx(null)}
        />
      )}

      {/* MODAL PENERIMAAN PASIF */}
      {modalTerima && (
        <ModalTerimaForm
          kelas={modalTerima.kelas}
          aset={modalTerima.aset}
          namaAset={modalTerima.nama}
          kursSekarang={data.harga.kurs}
          fmtUang={v => fmtUang(v, true)}
          t={t}
          onSave={asetBaru => {
            simpanItemAset(modalTerima.kelas, asetBaru)
            setModalTerima(prev => (prev ? { ...prev, aset: asetBaru } : null))
          }}
          onClose={() => setModalTerima(null)}
        />
      )}

      {/* MODAL AKUN & KODE PEMULIHAN */}
      {modalAkun && (
        <ModalAkun
          user={user}
          t={t}
          onClose={() => setModalAkun(false)}
          onAuthSuccess={sinkronUlangAkun}
        />
      )}
    </div>
  )
}

/* ============================================================================
   MODAL TAMBAH / UBAH ASET
============================================================================ */
function ModalAsetForm({
  kelas,
  aset,
  kursSekarang,
  t,
  onSave,
  onClose,
}: {
  kelas: Kelas
  aset: Aset | null
  kursSekarang: number
  t: (s: string) => string
  onSave: (item: Aset) => void
  onClose: () => void
}) {
  const isEdit = aset !== null
  const today = hariIni()
  const judulKelas = META_KELAS.find(m => m.key === kelas)?.label || kelas

  const [kode, setKode] = useState<string>(aset && 'kode' in aset && aset.kode ? aset.kode : '')
  const [lembar, setLembar] = useState<string>(aset && 'lembar' in aset ? String(aset.lembar) : '')
  const [jenisUs, setJenisUs] = useState<'Saham' | 'ETF'>(
    aset && 'jenis' in aset && aset.jenis === 'ETF' ? 'ETF' : 'Saham',
  )
  const [kursBeli, setKursBeli] = useState<string>(
    aset && 'kursBeli' in aset && typeof aset.kursBeli === 'number'
      ? String(aset.kursBeli)
      : String(kursSekarang || 16200),
  )

  const [nama, setNama] = useState<string>(aset && 'nama' in aset && aset.nama ? aset.nama : '')
  const [jenisReksa, setJenisReksa] = useState<string>(
    aset && 'jenis' in aset && kelas === 'reksa' && aset.jenis ? aset.jenis : 'Pasar Uang',
  )
  const [unit, setUnit] = useState<string>(aset && 'unit' in aset ? String(aset.unit) : '')
  const [navBeli, setNavBeli] = useState<string>(aset && 'navBeli' in aset ? String(aset.navBeli) : '')
  const [navTerbaru, setNavTerbaru] = useState<string>(aset && 'navTerbaru' in aset ? String(aset.navTerbaru) : '')
  const [tglNav, setTglNav] = useState<string>(aset && 'tglNav' in aset && aset.tglNav ? aset.tglNav : today)

  const [cariKoin, setCariKoin] = useState<string>('')
  const [hasilKoin, setHasilKoin] = useState<CoinHasil[]>([])
  const [mencari, setMencari] = useState(false)
  const [coinId, setCoinId] = useState<string>(aset && 'coinId' in aset && aset.coinId ? aset.coinId : '')
  const [simbol, setSimbol] = useState<string>(aset && 'simbol' in aset && aset.simbol ? aset.simbol : '')
  const [mataCrypto, setMataCrypto] = useState<'IDR' | 'USD'>(
    aset && 'mata' in aset && kelas === 'crypto' && aset.mata === 'USD' ? 'USD' : 'IDR',
  )

  const [mataForex, setMataForex] = useState<string>(
    aset && 'mata' in aset && kelas === 'forex' && aset.mata ? aset.mata : 'USD',
  )
  const [jenisEmas, setJenisEmas] = useState<string>(
    aset && 'jenis' in aset && kelas === 'emas' && aset.jenis ? aset.jenis : 'Emas fisik / Antam',
  )
  const [gram, setGram] = useState<string>(aset && 'gram' in aset ? String(aset.gram) : '')
  const [hargaManual, setHargaManual] = useState<string>(
    aset && 'hargaManual' in aset ? String(aset.hargaManual) : '0',
  )

  const [jenisProp, setJenisProp] = useState<string>(
    aset && 'jenis' in aset && kelas === 'properti' && aset.jenis ? aset.jenis : 'Rumah',
  )
  const [lokasi, setLokasi] = useState<string>(aset && 'lokasi' in aset && aset.lokasi ? aset.lokasi : '')
  const [nilaiProp, setNilaiProp] = useState<string>(aset && 'nilai' in aset ? String(aset.nilai) : '')
  const [tglNilai, setTglNilai] = useState<string>(aset && 'tglNilai' in aset && aset.tglNilai ? aset.tglNilai : today)

  const [bank, setBank] = useState<string>(aset && 'bank' in aset && aset.bank ? aset.bank : '')
  const [pokok, setPokok] = useState<string>(aset && 'pokok' in aset ? String(aset.pokok) : '')
  const [bunga, setBunga] = useState<string>(aset && 'bunga' in aset ? String(aset.bunga) : '')
  const [tenor, setTenor] = useState<string>(aset && 'tenor' in aset ? String(aset.tenor) : '6')
  const [pajak, setPajak] = useState<string>(aset && 'pajak' in aset ? String(aset.pajak) : '20')
  const [aro, setAro] = useState<boolean>(aset && 'aro' in aset ? Boolean(aset.aro) : false)

  const [jumlah, setJumlah] = useState<string>(aset && 'jumlah' in aset ? String(aset.jumlah) : '')
  const [hargaBeli, setHargaBeli] = useState<string>(
    aset && 'hargaBeli' in aset
      ? String(aset.hargaBeli)
      : aset && 'kursBeli' in aset && typeof aset.kursBeli === 'number'
        ? String(aset.kursBeli)
        : '',
  )
  const [tanggal, setTanggal] = useState<string>(aset ? aset.tanggal : today)
  const [err, setErr] = useState<string>('')

  const inp =
    'w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800'

  async function cariCrypto() {
    const q = cariKoin.trim()
    if (!q) return
    setMencari(true)
    try {
      const res = await fetch(`/api/crypto?q=${encodeURIComponent(q)}`)
      const j = await res.json()
      setHasilKoin(Array.isArray(j.hasil) ? j.hasil.slice(0, 6) : [])
    } catch {
      setHasilKoin([])
    } finally {
      setMencari(false)
    }
  }

  function buatTrxAwal(q: number, h: number, tgl: string, kurs?: number): Trx[] {
    return [{ id: `trx-${Date.now()}`, tipe: 'beli', tanggal: tgl, jumlah: q, harga: h, ...(kurs && kurs > 0 ? { kurs } : {}) }]
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    const id = aset ? aset.id : `${kelas}-${Date.now()}`

    if (tanggal > today || (kelas === 'reksa' && tglNav > today) || (kelas === 'properti' && tglNilai > today)) {
      setErr(t('Tanggal tidak boleh melebihi hari ini.'))
      return
    }

    if (kelas === 'saham') {
      const k = kode.trim().toUpperCase().replace(/\.JK$/i, '')
      const q = isEdit && aset && 'lembar' in aset ? aset.lembar : Number(lembar)
      const h = isEdit && aset && 'hargaBeli' in aset ? aset.hargaBeli : Number(hargaBeli)
      if (!k || (!isEdit && (q <= 0 || h <= 0))) return setErr(t('Lengkapi seluruh kolom wajib dengan nilai yang valid.'))
      onSave({
        id,
        kode: k,
        lembar: q,
        hargaBeli: h,
        tanggal,
        transaksi: isEdit && aset && 'transaksi' in aset ? aset.transaksi : buatTrxAwal(q, h, tanggal),
        ...(isEdit && aset && 'penerimaan' in aset ? { penerimaan: aset.penerimaan } : {}),
      })
      return
    }

    if (kelas === 'ussaham') {
      const k = kode.trim().toUpperCase()
      const q = isEdit && aset && 'jumlah' in aset ? aset.jumlah : Number(jumlah)
      const h = isEdit && aset && 'hargaBeli' in aset ? aset.hargaBeli : Number(hargaBeli)
      const kb = Number(kursBeli) || kursSekarang || 16200
      if (!k || (!isEdit && (q <= 0 || h <= 0))) return setErr(t('Lengkapi seluruh kolom wajib dengan nilai yang valid.'))
      onSave({
        id,
        kode: k,
        jenis: jenisUs,
        jumlah: q,
        hargaBeli: h,
        kursBeli: isEdit && aset && 'kursBeli' in aset ? aset.kursBeli : kb,
        tanggal,
        transaksi: isEdit && aset && 'transaksi' in aset ? aset.transaksi : buatTrxAwal(q, h, tanggal, kb),
        ...(isEdit && aset && 'penerimaan' in aset ? { penerimaan: aset.penerimaan } : {}),
      })
      return
    }

    if (kelas === 'reksa') {
      const n = nama.trim()
      const q = isEdit && aset && 'unit' in aset ? aset.unit : Number(unit)
      const hb = isEdit && aset && 'navBeli' in aset ? aset.navBeli : Number(navBeli)
      const ht = Number(navTerbaru) || hb
      if (!n || (!isEdit && (q <= 0 || hb <= 0)) || ht <= 0) return setErr(t('Lengkapi seluruh kolom wajib dengan nilai yang valid.'))
      onSave({
        id,
        nama: n,
        jenis: jenisReksa,
        unit: q,
        navBeli: hb,
        tanggal,
        navTerbaru: ht,
        tglNav,
        transaksi: isEdit && aset && 'transaksi' in aset ? aset.transaksi : buatTrxAwal(q, hb, tanggal),
        ...(isEdit && aset && 'penerimaan' in aset ? { penerimaan: aset.penerimaan } : {}),
      })
      return
    }

    if (kelas === 'crypto') {
      const cid = (coinId || cariKoin).trim().toLowerCase()
      const sym = (simbol || cid).trim().toUpperCase()
      const q = isEdit && aset && 'jumlah' in aset ? aset.jumlah : Number(jumlah)
      const h = isEdit && aset && 'hargaBeli' in aset ? aset.hargaBeli : Number(hargaBeli)
      const kb = mataCrypto === 'USD' ? Number(kursBeli) || kursSekarang || 16200 : undefined
      if (!cid || !sym || (!isEdit && (q <= 0 || h <= 0))) return setErr(t('Lengkapi seluruh kolom wajib dengan nilai yang valid.'))
      onSave({
        id,
        coinId: cid,
        simbol: sym,
        jumlah: q,
        hargaBeli: h,
        mata: mataCrypto,
        ...(isEdit && aset && 'kursBeli' in aset && aset.kursBeli ? { kursBeli: aset.kursBeli } : kb ? { kursBeli: kb } : {}),
        tanggal,
        transaksi: isEdit && aset && 'transaksi' in aset ? aset.transaksi : buatTrxAwal(q, h, tanggal, kb),
        ...(isEdit && aset && 'penerimaan' in aset ? { penerimaan: aset.penerimaan } : {}),
      })
      return
    }

    if (kelas === 'forex') {
      const m = mataForex.trim().toUpperCase()
      const q = isEdit && aset && 'jumlah' in aset ? aset.jumlah : Number(jumlah)
      const h = isEdit && aset && 'kursBeli' in aset && typeof aset.kursBeli === 'number' ? aset.kursBeli : Number(hargaBeli)
      if (!m || (!isEdit && (q <= 0 || h <= 0))) return setErr(t('Lengkapi seluruh kolom wajib dengan nilai yang valid.'))
      onSave({
        id,
        mata: m,
        jumlah: q,
        kursBeli: h,
        tanggal,
        transaksi: isEdit && aset && 'transaksi' in aset ? aset.transaksi : buatTrxAwal(q, h, tanggal),
      })
      return
    }

    if (kelas === 'emas') {
      const q = isEdit && aset && 'gram' in aset ? aset.gram : Number(gram)
      const h = isEdit && aset && 'hargaBeli' in aset ? aset.hargaBeli : Number(hargaBeli)
      const hm = Math.max(0, Number(hargaManual) || 0)
      if (!isEdit && (q <= 0 || h <= 0)) return setErr(t('Lengkapi seluruh kolom wajib dengan nilai yang valid.'))
      onSave({
        id,
        jenis: jenisEmas,
        gram: q,
        hargaBeli: h,
        hargaManual: hm,
        tanggal,
        transaksi: isEdit && aset && 'transaksi' in aset ? aset.transaksi : buatTrxAwal(q, h, tanggal),
      })
      return
    }

    if (kelas === 'properti') {
      const n = nama.trim()
      const hb = Number(hargaBeli)
      const nk = Number(nilaiProp) || hb
      if (!n || hb <= 0 || nk <= 0) return setErr(t('Lengkapi seluruh kolom wajib dengan nilai yang valid.'))
      onSave({
        id,
        nama: n,
        jenis: jenisProp,
        ...(lokasi.trim() ? { lokasi: lokasi.trim() } : {}),
        hargaBeli: hb,
        nilai: nk,
        tglNilai,
        tanggal,
        ...(isEdit && aset && 'penerimaan' in aset ? { penerimaan: aset.penerimaan } : {}),
      })
      return
    }

    const b = bank.trim()
    const pk = Number(pokok)
    const bg = Number(bunga)
    const tn = Math.max(1, Math.round(Number(tenor) || 1))
    const pj = Math.min(100, Math.max(0, Number(pajak) || 0))
    if (!b || pk <= 0 || bg <= 0) return setErr(t('Lengkapi seluruh kolom wajib dengan nilai yang valid.'))
    onSave({ id, bank: b, pokok: pk, bunga: bg, tanggal, tenor: tn, pajak: pj, aro })
  }

  const sembunyiTrx = isEdit && punyaTrx(kelas)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h3 className="text-base font-bold">
            {isEdit ? t('Ubah') : t('Tambah')} {t(judulKelas)}
          </h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={submit} className="flex-1 space-y-3 overflow-y-auto p-5 text-sm">
          {sembunyiTrx && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
              {t('Jumlah, harga beli, dan tanggal dikelola melalui menu Transaksi.')}
            </p>
          )}

          {kelas === 'saham' && (
            <>
              <div>
                <label className="mb-1 block text-xs text-slate-500">{t('Kode Saham (IDX)')}</label>
                <input type="text" value={kode} onChange={e => setKode(e.target.value.toUpperCase())} placeholder="BBCA" className={inp} />
              </div>
              {!sembunyiTrx && (
                <>
                  <div>
                    <label className="mb-1 block text-xs text-slate-500">{t('Jumlah Lembar (1 lot = 100 lembar)')}</label>
                    <input type="number" step="1" min="1" value={lembar} onChange={e => setLembar(e.target.value)} className={inp} />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-500">{t('Harga Beli per Lembar (IDR)')}</label>
                    <input type="number" step="any" min="0" value={hargaBeli} onChange={e => setHargaBeli(e.target.value)} className={inp} />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-500">{t('Tanggal Beli')}</label>
                    <input type="date" max={today} value={tanggal} onChange={e => setTanggal(e.target.value)} className={inp} />
                  </div>
                </>
              )}
            </>
          )}

          {kelas === 'ussaham' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-500">{t('Kode Ticker (contoh: AAPL, VOO)')}</label>
                  <input type="text" value={kode} onChange={e => setKode(e.target.value.toUpperCase())} placeholder="VOO" className={inp} />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-500">{t('Jenis Instrumen')}</label>
                  <select value={jenisUs} onChange={e => setJenisUs(e.target.value === 'ETF' ? 'ETF' : 'Saham')} className={inp}>
                    <option value="Saham">{t('Saham')}</option>
                    <option value="ETF">{t('ETF')}</option>
                  </select>
                </div>
              </div>
              {!sembunyiTrx && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs text-slate-500">{t('Jumlah Lembar / Unit')}</label>
                      <input type="number" step="any" min="0" value={jumlah} onChange={e => setJumlah(e.target.value)} className={inp} />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-500">{t('Harga Beli (USD)')}</label>
                      <input type="number" step="any" min="0" value={hargaBeli} onChange={e => setHargaBeli(e.target.value)} className={inp} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs text-slate-500">{t('Kurs Beli (USD/IDR)')}</label>
                      <input type="number" step="any" min="0" value={kursBeli} onChange={e => setKursBeli(e.target.value)} className={inp} />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-500">{t('Tanggal Beli')}</label>
                      <input type="date" max={today} value={tanggal} onChange={e => setTanggal(e.target.value)} className={inp} />
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {kelas === 'reksa' && (
            <>
              <div>
                <label className="mb-1 block text-xs text-slate-500">{t('Nama Reksadana')}</label>
                <input type="text" value={nama} onChange={e => setNama(e.target.value)} className={inp} />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">{t('Jenis Reksadana')}</label>
                <select value={jenisReksa} onChange={e => setJenisReksa(e.target.value)} className={inp}>
                  {['Pasar Uang', 'Pendapatan Tetap', 'Campuran', 'Saham', 'Indeks'].map(j => (
                    <option key={j} value={j}>{t(j)}</option>
                  ))}
                </select>
              </div>
              {!sembunyiTrx && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs text-slate-500">{t('Jumlah Unit')}</label>
                    <input type="number" step="any" min="0" value={unit} onChange={e => setUnit(e.target.value)} className={inp} />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-500">{t('NAV Beli (IDR)')}</label>
                    <input type="number" step="any" min="0" value={navBeli} onChange={e => setNavBeli(e.target.value)} className={inp} />
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-500">{t('NAV Terbaru (IDR)')}</label>
                  <input type="number" step="any" min="0" value={navTerbaru} onChange={e => setNavTerbaru(e.target.value)} className={inp} />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-500">{t('Tanggal Update NAV')}</label>
                  <input type="date" max={today} value={tglNav} onChange={e => setTglNav(e.target.value)} className={inp} />
                </div>
              </div>
              {!sembunyiTrx && (
                <div>
                  <label className="mb-1 block text-xs text-slate-500">{t('Tanggal Beli')}</label>
                  <input type="date" max={today} value={tanggal} onChange={e => setTanggal(e.target.value)} className={inp} />
                </div>
              )}
            </>
          )}

          {kelas === 'crypto' && (
            <>
              {!isEdit && (
                <div>
                  <label className="mb-1 block text-xs text-slate-500">{t('Cari Koin (contoh: bitcoin, solana)')}</label>
                  <div className="flex gap-2">
                    <input type="text" value={cariKoin} onChange={e => setCariKoin(e.target.value)} placeholder="bitcoin" className={inp} />
                    <button type="button" onClick={cariCrypto} disabled={mencari} className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-white">
                      <Search className="h-3.5 w-3.5" />
                      {t('Cari')}
                    </button>
                  </div>
                  {hasilKoin.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {hasilKoin.map(c => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setCoinId(c.id)
                            setSimbol(c.symbol.toUpperCase())
                            setHasilKoin([])
                          }}
                          className="rounded-md border border-slate-300 bg-slate-100 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                        >
                          {c.name} ({c.symbol.toUpperCase()})
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-500">{t('Simbol Koin')}</label>
                  <input
                    type="text"
                    value={simbol}
                    onChange={e => {
                      setSimbol(e.target.value.toUpperCase())
                      if (!coinId) setCoinId(e.target.value.toLowerCase())
                    }}
                    placeholder="BTC"
                    className={inp}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-500">{t('Mata Uang Beli')}</label>
                  <select value={mataCrypto} disabled={isEdit} onChange={e => setMataCrypto(e.target.value === 'USD' ? 'USD' : 'IDR')} className={inp}>
                    <option value="IDR">IDR</option>
                    <option value="USD">USD</option>
                  </select>
                </div>
              </div>
              {!sembunyiTrx && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs text-slate-500">{t('Jumlah')}</label>
                      <input type="number" step="any" min="0" value={jumlah} onChange={e => setJumlah(e.target.value)} className={inp} />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-500">{t('Harga Beli per Koin')} ({mataCrypto})</label>
                      <input type="number" step="any" min="0" value={hargaBeli} onChange={e => setHargaBeli(e.target.value)} className={inp} />
                    </div>
                  </div>
                  <div className={`grid gap-3 ${mataCrypto === 'USD' ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    {mataCrypto === 'USD' && (
                      <div>
                        <label className="mb-1 block text-xs text-slate-500">{t('Kurs Beli (USD/IDR)')}</label>
                        <input type="number" step="any" min="0" value={kursBeli} onChange={e => setKursBeli(e.target.value)} className={inp} />
                      </div>
                    )}
                    <div>
                      <label className="mb-1 block text-xs text-slate-500">{t('Tanggal Beli')}</label>
                      <input type="date" max={today} value={tanggal} onChange={e => setTanggal(e.target.value)} className={inp} />
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {kelas === 'forex' && (
            <>
              <div>
                <label className="mb-1 block text-xs text-slate-500">{t('Mata Uang Asing')}</label>
                <select value={mataForex} onChange={e => setMataForex(e.target.value)} className={inp}>
                  {MATA_LIST.filter(m => m !== 'IDR').map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              {!sembunyiTrx && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs text-slate-500">{t('Jumlah Valas')}</label>
                      <input type="number" step="any" min="0" value={jumlah} onChange={e => setJumlah(e.target.value)} className={inp} />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-500">{t('Kurs Beli (IDR)')}</label>
                      <input type="number" step="any" min="0" value={hargaBeli} onChange={e => setHargaBeli(e.target.value)} className={inp} />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-500">{t('Tanggal Beli')}</label>
                    <input type="date" max={today} value={tanggal} onChange={e => setTanggal(e.target.value)} className={inp} />
                  </div>
                </>
              )}
            </>
          )}

          {kelas === 'emas' && (
            <>
              <div>
                <label className="mb-1 block text-xs text-slate-500">{t('Jenis Emas')}</label>
                <select value={jenisEmas} onChange={e => setJenisEmas(e.target.value)} className={inp}>
                  {['Emas fisik / Antam', 'Emas digital', 'Perhiasan'].map(j => (
                    <option key={j} value={j}>{t(j)}</option>
                  ))}
                </select>
              </div>
              {!sembunyiTrx && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs text-slate-500">{t('Berat (Gram)')}</label>
                    <input type="number" step="any" min="0" value={gram} onChange={e => setGram(e.target.value)} className={inp} />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-500">{t('Harga Beli per Gram (IDR)')}</label>
                    <input type="number" step="any" min="0" value={hargaBeli} onChange={e => setHargaBeli(e.target.value)} className={inp} />
                  </div>
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs text-slate-500">{t('Harga Manual per Gram (0 = ikuti harga dunia)')}</label>
                <input type="number" step="any" min="0" value={hargaManual} onChange={e => setHargaManual(e.target.value)} className={inp} />
              </div>
              {!sembunyiTrx && (
                <div>
                  <label className="mb-1 block text-xs text-slate-500">{t('Tanggal Beli')}</label>
                  <input type="date" max={today} value={tanggal} onChange={e => setTanggal(e.target.value)} className={inp} />
                </div>
              )}
            </>
          )}

          {kelas === 'properti' && (
            <>
              <div>
                <label className="mb-1 block text-xs text-slate-500">{t('Nama Properti')}</label>
                <input type="text" value={nama} onChange={e => setNama(e.target.value)} className={inp} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-500">{t('Jenis Properti')}</label>
                  <select value={jenisProp} onChange={e => setJenisProp(e.target.value)} className={inp}>
                    {['Rumah', 'Apartemen', 'Tanah', 'Ruko / Komersial'].map(j => (
                      <option key={j} value={j}>{t(j)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-500">{t('Lokasi (Opsional)')}</label>
                  <input type="text" value={lokasi} onChange={e => setLokasi(e.target.value)} className={inp} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-500">{t('Harga Beli (IDR)')}</label>
                  <input type="number" step="any" min="0" value={hargaBeli} onChange={e => setHargaBeli(e.target.value)} className={inp} />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-500">{t('Estimasi Nilai Kini (IDR)')}</label>
                  <input type="number" step="any" min="0" value={nilaiProp} onChange={e => setNilaiProp(e.target.value)} className={inp} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-500">{t('Tanggal Beli')}</label>
                  <input type="date" max={today} value={tanggal} onChange={e => setTanggal(e.target.value)} className={inp} />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-500">{t('Tanggal Estimasi Nilai')}</label>
                  <input type="date" max={today} value={tglNilai} onChange={e => setTglNilai(e.target.value)} className={inp} />
                </div>
              </div>
            </>
          )}

          {kelas === 'deposito' && (
            <>
              <div>
                <label className="mb-1 block text-xs text-slate-500">{t('Nama Bank')}</label>
                <input type="text" value={bank} onChange={e => setBank(e.target.value)} className={inp} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-500">{t('Pokok Deposito (IDR)')}</label>
                  <input type="number" step="any" min="0" value={pokok} onChange={e => setPokok(e.target.value)} className={inp} />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-500">{t('Bunga per Tahun (%)')}</label>
                  <input type="number" step="any" min="0" value={bunga} onChange={e => setBunga(e.target.value)} className={inp} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-500">{t('Tanggal Mulai')}</label>
                  <input type="date" max={today} value={tanggal} onChange={e => setTanggal(e.target.value)} className={inp} />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-500">{t('Tenor (Bulan)')}</label>
                  <input type="number" min="1" value={tenor} onChange={e => setTenor(e.target.value)} className={inp} />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-500">{t('Pajak Bunga (%)')}</label>
                  <input type="number" step="any" min="0" max="100" value={pajak} onChange={e => setPajak(e.target.value)} className={inp} />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={aro} onChange={e => setAro(e.target.checked)} />
                {t('Perpanjang Otomatis (ARO)')}
              </label>
            </>
          )}

          {err && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{err}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold dark:border-slate-700">
              {t('Batal')}
            </button>
            <button type="submit" style={{ backgroundColor: T.bg, color: T.emas }} className="rounded-lg px-5 py-2 text-xs font-bold">
              {t('Simpan')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

/* ============================================================================
   MODAL RIWAYAT TRANSAKSI BELI & JUAL
============================================================================ */
function ModalTrxForm({
  kelas,
  aset,
  namaAset,
  kursSekarang,
  fmtUang,
  t,
  onSave,
  onClose,
}: {
  kelas: TrxKelas
  aset: Aset
  namaAset: string
  kursSekarang: number
  fmtUang: (idr: number) => string
  t: (s: string) => string
  onSave: (asetBaru: Aset) => void
  onClose: () => void
}) {
  const isUsd = kelas === 'ussaham' || (kelas === 'crypto' && 'mata' in aset && aset.mata === 'USD')
  const [list, setList] = useState<Trx[]>(() => daftarTrx(kelas, aset))
  const [tipe, setTipe] = useState<TipeTrx>('beli')
  const [tanggal, setTanggal] = useState<string>(hariIni())
  const [jumlah, setJumlah] = useState<string>('')
  const [harga, setHarga] = useState<string>('')
  const [kurs, setKurs] = useState<string>(String(kursSekarang || 16200))
  const [err, setErr] = useState<string>('')

  const ringkasData = ringkasTrx(list, isUsd ? kursSekarang : 1)
  const fmtUnit = (n: number) => n.toLocaleString(t('id-ID'), { maximumFractionDigits: 8 })
  const fmtHarga = (n: number) =>
    isUsd ? `US$${n.toLocaleString(t('id-ID'), { maximumFractionDigits: 4 })}` : fmtUang(n)

  function tambah(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    if (!tanggal || tanggal > hariIni()) return setErr(t('Tanggal transaksi tidak boleh melebihi hari ini.'))
    const q = Number(jumlah)
    const h = Number(harga)
    const k = Number(kurs)
    if (!isFinite(q) || q <= 0 || !isFinite(h) || h <= 0) return setErr(t('Jumlah dan harga harus lebih dari 0.'))

    const itemBaru: Trx = {
      id: `trx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tipe,
      tanggal,
      jumlah: q,
      harga: h,
      ...(isUsd && isFinite(k) && k > 0 ? { kurs: k } : {}),
    }

    const kandidat = [...list, itemBaru]
    if (!validasiUrutanTrx(kandidat)) return setErr(t('Saldo unit tidak mencukupi pada tanggal tersebut.'))

    setList(kandidat)
    onSave(terapkan(kelas, aset, kandidat, isUsd ? kursSekarang : 1))
    setJumlah('')
    setHarga('')
  }

  function hapus(id: string) {
    setErr('')
    const kandidat = list.filter(x => x.id !== id)
    if (!validasiUrutanTrx(kandidat)) return setErr(t('Saldo unit tidak mencukupi pada tanggal tersebut.'))
    setList(kandidat)
    onSave(terapkan(kelas, aset, kandidat, isUsd ? kursSekarang : 1))
  }

  const inp =
    'w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h3 className="text-base font-bold">
            {t('Riwayat Transaksi')} — <span className="text-emerald-600 dark:text-emerald-400">{namaAset}</span>
          </h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
              <p className="text-[11px] text-slate-500">{t('Sisa unit')}</p>
              <p className="font-bold">{fmtUnit(ringkasData.jumlah)}</p>
            </div>
            <div className="rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
              <p className="text-[11px] text-slate-500">{t('Harga rata-rata')}</p>
              <p className="font-bold">{fmtHarga(ringkasData.rata)}</p>
              {isUsd && <p className="text-[10px] text-slate-500">{t('Kurs rata-rata')}: {rp(ringkasData.kursRata)}</p>}
            </div>
            <div className="rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
              <p className="text-[11px] text-slate-500">{t('Modal aktif')}</p>
              <p className="font-bold">{fmtUang(ringkasData.modalIdr)}</p>
            </div>
            <div className="rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
              <p className="text-[11px] text-slate-500">{t('Untung/rugi terealisasi')}</p>
              <p className={`font-bold ${ringkasData.realisasiIdr >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                {ringkasData.realisasiIdr >= 0 ? '+' : ''}
                {fmtUang(ringkasData.realisasiIdr)}
              </p>
            </div>
          </div>

          <form onSubmit={tambah} className="space-y-3 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setTipe('beli')}
                className={`flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold ${
                  tipe === 'beli' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <ArrowDownLeft className="h-3.5 w-3.5" />
                {t('Beli')}
              </button>
              <button
                type="button"
                onClick={() => setTipe('jual')}
                className={`flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold ${
                  tipe === 'jual' ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
                {t('Jual')}
              </button>
            </div>

            <div className={`grid grid-cols-1 gap-3 ${isUsd ? 'sm:grid-cols-4' : 'sm:grid-cols-3'}`}>
              <div>
                <label className="mb-1 block text-xs text-slate-500">{t('Tanggal')}</label>
                <input type="date" max={hariIni()} value={tanggal} onChange={e => setTanggal(e.target.value)} className={inp} />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-500">
                  <span>{t('Jumlah')}</span>
                  {tipe === 'jual' && ringkasData.jumlah > 0 && (
                    <button type="button" onClick={() => setJumlah(String(ringkasData.jumlah))} className="text-amber-600 hover:underline">
                      {t('Jual semua')}
                    </button>
                  )}
                </div>
                <input type="number" step="any" min="0" value={jumlah} onChange={e => setJumlah(e.target.value)} className={inp} />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">{t('Harga per satuan')} ({isUsd ? 'USD' : 'IDR'})</label>
                <input type="number" step="any" min="0" value={harga} onChange={e => setHarga(e.target.value)} className={inp} />
              </div>
              {isUsd && (
                <div>
                  <label className="mb-1 block text-xs text-slate-500">
                    {tipe === 'beli' ? t('Kurs beli (USD/IDR)') : t('Kurs jual (USD/IDR)')}
                  </label>
                  <input type="number" step="any" min="0" value={kurs} onChange={e => setKurs(e.target.value)} className={inp} />
                </div>
              )}
            </div>

            {err && <p className="text-xs text-rose-600 dark:text-rose-400">{err}</p>}

            <button type="submit" style={{ backgroundColor: T.bg, color: T.emas }} className="inline-flex items-center gap-1 rounded-lg px-4 py-2 text-xs font-bold">
              <Plus className="h-3.5 w-3.5" />
              {t('Tambah Transaksi')}
            </button>
          </form>

          <div className="space-y-1.5">
            {list.length === 0 ? (
              <p className="py-3 text-center text-xs text-slate-500">{t('Belum ada riwayat transaksi.')}</p>
            ) : (
              [...list]
                .sort((a, b) => (a.tanggal < b.tanggal ? 1 : -1))
                .map(x => (
                  <div key={x.id} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`rounded px-2 py-0.5 font-bold ${
                          x.tipe === 'jual'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        }`}
                      >
                        {x.tipe === 'jual' ? t('Jual') : t('Beli')}
                      </span>
                      <div>
                        <p className="font-semibold">
                          {fmtUnit(x.jumlah)} × {fmtHarga(x.harga)}{' '}
                          {isUsd && x.kurs ? <span className="text-slate-500">({t('kurs')} {rp(x.kurs)})</span> : null}
                        </p>
                        <p className="text-slate-500">{x.tanggal}</p>
                      </div>
                    </div>
                    <button type="button" onClick={() => hapus(x.id)} className="p-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ============================================================================
   MODAL PENERIMAAN PASIF (DIVIDEN, KUPON, SEWA, STAKING)
============================================================================ */
function ModalTerimaForm({
  kelas,
  aset,
  namaAset,
  kursSekarang,
  fmtUang,
  t,
  onSave,
  onClose,
}: {
  kelas: Kelas
  aset: Aset
  namaAset: string
  kursSekarang: number
  fmtUang: (idr: number) => string
  t: (s: string) => string
  onSave: (asetBaru: Aset) => void
  onClose: () => void
}) {
  const opsiJenis = JENIS_TERIMA[kelas] || ['Dividen']
  const mata = mataTerima(kelas, aset)
  const [curAset, setCurAset] = useState<Aset>(aset)
  const [jenis, setJenis] = useState<string>(opsiJenis[0])
  const [tanggal, setTanggal] = useState<string>(hariIni())
  const [jumlah, setJumlah] = useState<string>('')
  const [err, setErr] = useState<string>('')

  const list = daftarTerima(curAset)
  const total = totalTerima(curAset)
  const fmtNom = (n: number) =>
    mata === 'USD'
      ? `US$${n.toLocaleString(t('id-ID'), { maximumFractionDigits: 2 })} (${fmtUang(n * kursSekarang)})`
      : fmtUang(n)

  function tambah(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    if (!tanggal || tanggal > hariIni()) return setErr(t('Tanggal tidak boleh melebihi hari ini.'))
    const q = Number(jumlah)
    if (!isFinite(q) || q <= 0) return setErr(t('Lengkapi seluruh kolom wajib dengan nilai yang valid.'))
    const item: Terima = { id: `inc-${Date.now()}`, tanggal, jumlah: q, jenis }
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

  const inp =
    'w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h3 className="text-base font-bold">
            {t('Riwayat Penerimaan')} — <span className="text-emerald-600 dark:text-emerald-400">{namaAset}</span>
          </h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
            <p className="text-xs text-slate-500">{t('Total diterima')}</p>
            <p className="font-bold text-emerald-600 dark:text-emerald-400">{fmtNom(total)}</p>
          </div>

          <form onSubmit={tambah} className="space-y-3 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-slate-500">{t('Jenis Penerimaan')}</label>
                <select value={jenis} onChange={e => setJenis(e.target.value)} className={inp}>
                  {opsiJenis.map(j => (
                    <option key={j} value={j}>{t(j)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">{t('Tanggal')}</label>
                <input type="date" max={hariIni()} value={tanggal} onChange={e => setTanggal(e.target.value)} className={inp} />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">{t('Jumlah Diterima')} ({mata})</label>
                <input type="number" step="any" min="0" value={jumlah} onChange={e => setJumlah(e.target.value)} className={inp} />
              </div>
            </div>
            {err && <p className="text-xs text-rose-600 dark:text-rose-400">{err}</p>}
            <button type="submit" style={{ backgroundColor: T.bg, color: T.emas }} className="inline-flex items-center gap-1 rounded-lg px-4 py-2 text-xs font-bold">
              <Plus className="h-3.5 w-3.5" />
              {t('Tambah Penerimaan')}
            </button>
          </form>

          <div className="space-y-1.5">
            {list.length === 0 ? (
              <p className="py-3 text-center text-xs text-slate-500">{t('Belum ada catatan penerimaan.')}</p>
            ) : (
              list.map(x => (
                <div key={x.id} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-800">
                  <div>
                    <p className="font-semibold">{t(x.jenis)} · {fmtNom(x.jumlah)}</p>
                    <p className="text-slate-500">{x.tanggal}</p>
                  </div>
                  <button type="button" onClick={() => hapus(x.id)} className="p-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ============================================================================
   MODAL AKUN & KODE PEMULIHAN
============================================================================ */
function ModalAkun({
  user,
  t,
  onClose,
  onAuthSuccess,
}: {
  user: { id: string; email?: string } | null
  t: (s: string) => string
  onClose: () => void
  onAuthSuccess: () => void
}) {
  const [tab, setTab] = useState<'masuk' | 'daftar' | 'pulihkan'>('masuk')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [kodeInput, setKodeInput] = useState('')
  const [kodeBaru, setKodeBaru] = useState('')
  const [disalin, setDisalin] = useState(false)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')

  const inp =
    'w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800'

  async function mintaKodePulihkan(accessToken: string) {
    const res = await fetch('/api/pulihkan', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    const j = await res.json().catch(() => ({}))
    return res.ok && j.kode ? String(j.kode) : null
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!supabase) return
    setErr('')
    setInfo('')

    const u = username.trim().toLowerCase()
    if (tab === 'pulihkan') {
      if (!u || !kodeInput.trim() || !password) return setErr(t('Username, kode pemulihan, dan kata sandi baru wajib diisi.'))
      if (password.length < 6) return setErr(t('Kata sandi minimal 6 karakter.'))
      setLoading(true)
      try {
        const res = await fetch('/api/pulihkan', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: u, kode: kodeInput.trim(), sandiBaru: password }),
        })
        const j = await res.json().catch(() => ({}))
        if (!res.ok) setErr(j.error || 'Gagal memulihkan akun.')
        else {
          setInfo(t('Kata sandi berhasil diperbarui. Silakan masuk.'))
          setTab('masuk')
          setPassword('')
          setKodeInput('')
        }
      } catch {
        setErr('Gagal terhubung ke server.')
      } finally {
        setLoading(false)
      }
      return
    }

    if (!u || !password) return setErr(t('Username dan kata sandi wajib diisi.'))
    if (password.length < 6) return setErr(t('Kata sandi minimal 6 karakter.'))

    setLoading(true)
    try {
      const email = toEmail(u)
      if (tab === 'masuk') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) setErr(error.message)
        else {
          onAuthSuccess()
          onClose()
        }
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password })
        if (error) setErr(error.message)
        else {
          const token = data.session?.access_token
          if (token) {
            const kode = await mintaKodePulihkan(token)
            if (kode) {
              setKodeBaru(kode)
              onAuthSuccess()
            } else {
              setErr(t('Akun berhasil dibuat, namun gagal membuat kode pemulihan otomatis.'))
            }
          } else {
            onAuthSuccess()
            onClose()
          }
        }
      }
    } finally {
      setLoading(false)
    }
  }

  async function buatUlangKode() {
    if (!supabase) return
    setLoading(true)
    try {
      const { data } = await supabase.auth.getSession()
      const token = data.session?.access_token
      if (!token) return
      const kode = await mintaKodePulihkan(token)
      if (kode) setKodeBaru(kode)
    } finally {
      setLoading(false)
    }
  }

  async function keluar() {
    if (!supabase) return
    await supabase.auth.signOut()
    onAuthSuccess()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-bold">{t('Akun & Sinkronisasi Cloud')}</h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="h-5 w-5" />
          </button>
        </div>

        {!supabase ? (
          <p className="rounded-lg bg-slate-100 p-3 text-xs dark:bg-slate-800">
            {t('Supabase belum dikonfigurasi. Aplikasi berjalan dalam mode penyimpanan lokal.')}
          </p>
        ) : kodeBaru ? (
          <div className="space-y-3">
            <p className="text-xs text-amber-700 dark:text-amber-300">
              {t('Simpan kode pemulihan ini di tempat aman. Kode hanya ditampilkan sekali dan dibutuhkan jika Anda lupa kata sandi.')}
            </p>
            <div className="flex items-center justify-between rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2.5 font-mono text-sm font-bold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              <span>{kodeBaru}</span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(kodeBaru)
                  setDisalin(true)
                  setTimeout(() => setDisalin(false), 2000)
                }}
                className="inline-flex items-center gap-1 rounded bg-white px-2 py-1 font-sans text-xs shadow-xs dark:bg-slate-900"
              >
                {disalin ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {disalin ? t('Tersalin') : t('Salin Kode')}
              </button>
            </div>
            <button type="button" onClick={onClose} style={{ backgroundColor: T.bg, color: T.emas }} className="w-full rounded-lg py-2 text-xs font-bold">
              {t('Selesai')}
            </button>
          </div>
        ) : user ? (
          <div className="space-y-3">
            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <p className="text-xs text-slate-500">{t('Sinkronisasi cloud aktif untuk')}</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                @{namaSapaan(user.email)}
              </p>
            </div>
            <button
              type="button"
              onClick={buatUlangKode}
              disabled={loading}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 py-2 text-xs font-semibold dark:border-slate-700"
            >
              <KeyRound className="h-3.5 w-3.5 text-amber-500" />
              {t('Buat Kode Pemulihan Baru')}
            </button>
            <button
              type="button"
              onClick={keluar}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-rose-50 py-2 text-xs font-bold text-rose-600 dark:bg-rose-950/40 dark:text-rose-400"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t('Keluar')}
            </button>
          </div>
        ) : (
          <>
            <div className="mb-3 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 text-xs font-semibold dark:bg-slate-800">
              {(['masuk', 'daftar', 'pulihkan'] as const).map(k => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setTab(k)
                    setErr('')
                    setInfo('')
                  }}
                  style={tab === k ? { backgroundColor: T.bg, color: T.emas } : undefined}
                  className="rounded-md py-1.5 transition"
                >
                  {k === 'masuk' ? t('Masuk') : k === 'daftar' ? t('Daftar') : t('Pulihkan Akun')}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-slate-500">{t('Username')}</label>
                <input type="text" value={username} onChange={e => setUsername(e.target.value)} className={inp} />
              </div>
              {tab === 'pulihkan' && (
                <div>
                  <label className="mb-1 block text-xs text-slate-500">{t('Kode pemulihan')}</label>
                  <input type="text" value={kodeInput} onChange={e => setKodeInput(e.target.value.toUpperCase())} className={`${inp} font-mono`} />
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs text-slate-500">
                  {tab === 'pulihkan' ? t('Kata sandi baru') : t('Kata sandi')}
                </label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} className={inp} />
              </div>
              {err && <p className="text-xs text-rose-600 dark:text-rose-400">{err}</p>}
              {info && <p className="text-xs text-emerald-600 dark:text-emerald-400">{info}</p>}
              <button type="submit" disabled={loading} style={{ backgroundColor: T.bg, color: T.emas }} className="w-full rounded-lg py-2 text-xs font-bold">
                {loading
                  ? t('Memproses...')
                  : tab === 'masuk'
                    ? t('Masuk ke Akun')
                    : tab === 'daftar'
                      ? t('Buat Akun Baru')
                      : t('Reset Kata Sandi')}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
