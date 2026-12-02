'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  RefreshCw,
  Download,
  Upload,
  Sparkles,
  Trash2,
  User,
  Globe,
  TrendingUp,
} from 'lucide-react'
import { Aset, Data, Kelas } from '@/lib/types'
import {
  CONTOH,
  KOSONG,
  ekspor,
  impor,
  muat,
  muatCloud,
  simpan,
  simpanCloud,
} from '@/lib/storage'
import { hitung } from '@/lib/calc'
import { Bahasa, buatT } from '@/lib/i18n'
import { Cache, dariApi, kunciSeri, simbolApi, totalHarian } from '@/lib/seri'
import { TrxKelas } from '@/lib/transaksi'
import { supabase } from '@/lib/supabase'
import PanelRingkasan from './components/PanelRingkasan'
import TabelAset from './components/TabelAset'
import PanelPerforma from './components/PanelPerforma'
import ModalAset from './components/ModalAset'
import ModalTrx from './components/ModalTrx'
import ModalTerima from './components/ModalTerima'
import ModalAkun from './components/ModalAkun'

type Tab = 'ringkasan' | Kelas | 'performa'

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
]

const MATA_LIST = ['IDR', 'USD', 'SGD', 'EUR', 'JPY', 'AUD', 'GBP', 'MYR', 'CNY', 'SAR']

type TickerBar = { simbol: string; nama: string; harga: number; chg: number }

export default function HomePage() {
  const [data, setData] = useState<Data>(KOSONG)
  const [siap, setSiap] = useState(false)
  const [tab, setTab] = useState<Tab>('ringkasan')
  const [lang, setLang] = useState<Bahasa>('id')
  const [mata, setMata] = useState<string>('IDR')
  const [refreshing, setRefreshing] = useState(false)
  const [savingCloud, setSavingCloud] = useState(false)
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null)
  const [ticker, setTicker] = useState<TickerBar[]>([])
  const [cacheSeri, setCacheSeri] = useState<Cache>({})

  // State modal
  const [modalAset, setModalAset] = useState<{ kelas: Kelas; aset: Aset | null } | null>(null)
  const [modalTrx, setModalTrx] = useState<{ kelas: TrxKelas; aset: Aset; nama: string } | null>(null)
  const [modalTerima, setModalTerima] = useState<{ kelas: Kelas; aset: Aset; nama: string } | null>(null)
  const [modalAkun, setModalAkun] = useState(false)

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const t = useMemo(() => buatT(lang), [lang])

  // Konversi tampilan mata uang dari IDR
  const M = useCallback(
    (idr: number): string => {
      let val = idr
      let cur = 'IDR'
      if (mata !== 'IDR') {
        const rate = mata === 'USD' ? data.harga.kurs : data.harga.forex[mata]
        if (rate && rate > 0) {
          val = idr / rate
          cur = mata
        }
      }
      const noDec = cur === 'IDR' || cur === 'JPY'
      return new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'id-ID', {
        style: 'currency',
        currency: cur,
        maximumFractionDigits: noDec && Math.abs(val) >= 100 ? 0 : 2,
      }).format(val)
    },
    [mata, data.harga.kurs, data.harga.forex, lang],
  )

  // Muat data awal dari localStorage & cek sesi Supabase
  useEffect(() => {
    const lokal = muat()
    setData(lokal)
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

  // Simpan perubahan ke localStorage dan cloud (jika masuk)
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

  // Perbarui harga pasar (memanggil /api/crypto hanya jika ada aset crypto atau kurs USD kosong)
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

  // Muat deret harga historis untuk grafik portofolio & performa
  useEffect(() => {
    if (!siap) return
    const kelasList: Kelas[] = ['saham', 'ussaham', 'crypto', 'forex', 'emas']
    for (const k of kelasList) {
      if (!dariApi(k)) continue
      for (const a of data[k]) {
        if (k === 'emas' && 'hargaManual' in a && a.hargaManual > 0) continue
        const key = kunciSeri(k, a)
        if (cacheSeri[key]) continue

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
      }
    }
  }, [siap, data, cacheSeri])

  const rows = useMemo(() => hitung(data, t), [data, t])
  const { seri } = useMemo(() => totalHarian(data, rows, cacheSeri, data.harga.kurs), [data, rows, cacheSeri])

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
      } else {
        await simpanCloud(u.id, data)
      }
    } else {
      setUser(null)
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Pita Ticker Pasar */}
      {ticker.length > 0 && (
        <div className="border-b border-slate-900 bg-slate-950/90 px-4 py-1.5 text-xs">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-1">
            {ticker.map(item => (
              <span key={item.simbol} className="inline-flex items-center gap-1.5">
                <span className="font-semibold text-slate-300">{item.nama}</span>
                <span className="text-slate-400">{item.harga.toLocaleString('id-ID', { maximumFractionDigits: 2 })}</span>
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
      <header className="border-b border-slate-800/80 bg-slate-900/60 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600/20 text-emerald-400">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">{t('Buat Masa Depan')}</h1>
              <p className="text-xs text-slate-400">
                {t('Pelacak Portofolio Investasi')} ·{' '}
                <span className="text-emerald-400">
                  {savingCloud ? t('Menyimpan...') : user ? t('Tersinkron cloud') : t('Tersimpan lokal')}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Pemilih Mata Uang */}
            <select
              value={mata}
              onChange={e => setMata(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs font-semibold text-slate-200"
            >
              {MATA_LIST.map(m => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            {/* Pemilih Bahasa */}
            <button
              type="button"
              onClick={() => setLang(prev => (prev === 'id' ? 'en' : 'id'))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            >
              <Globe className="h-3.5 w-3.5 text-emerald-400" />
              {lang.toUpperCase()}
            </button>

            <button
              type="button"
              onClick={refreshHarga}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? t('Memperbarui...') : t('Perbarui Harga')}
            </button>

            <button
              type="button"
              onClick={() => ekspor(data)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              {t('Ekspor')}
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              <Upload className="h-3.5 w-3.5" />
              {t('Impor')}
            </button>
            <input ref={fileInputRef} type="file" accept=".json,application/json" onChange={handleImpor} className="hidden" />

            <button
              type="button"
              onClick={() => perbaruiData(() => CONTOH)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              {t('Data Contoh')}
            </button>

            <button
              type="button"
              onClick={() => {
                if (window.confirm(t('Yakin ingin mengosongkan semua data portofolio?'))) {
                  perbaruiData(() => KOSONG)
                }
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t('Kosongkan')}
            </button>

            <button
              type="button"
              onClick={() => setModalAkun(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
            >
              <User className="h-3.5 w-3.5" />
              {user?.email ? `@${user.email.split('@')[0]}` : t('Akun')}
            </button>
          </div>
        </div>

        {/* Navigasi Tab */}
        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-3">
          {TABS.map(item => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                tab === item.id
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:bg-slate-800/70 hover:text-white'
              }`}
            >
              {t(item.label)}
            </button>
          ))}
        </nav>
      </header>

      {/* Konten Utama */}
      <main className="mx-auto max-w-7xl px-4 py-6">
        {tab === 'ringkasan' && (
          <PanelRingkasan
            data={data}
            rows={rows}
            seri={seri}
            M={M}
            t={t}
            onPilihKelas={k => setTab(k)}
            onMuatContoh={() => perbaruiData(() => CONTOH)}
          />
        )}

        {tab === 'performa' && <PanelPerforma data={data} seri={seri} t={t} />}

        {tab !== 'ringkasan' && tab !== 'performa' && (
          <TabelAset
            kelas={tab}
            judul={TABS.find(x => x.id === tab)?.label || tab}
            items={data[tab]}
            rows={rows[tab]}
            M={M}
            t={t}
            onTambah={() => setModalAset({ kelas: tab, aset: null })}
            onUbah={aset => setModalAset({ kelas: tab, aset })}
            onTrx={(aset, nama) => setModalTrx({ kelas: tab as TrxKelas, aset, nama })}
            onTerima={(aset, nama) => setModalTerima({ kelas: tab, aset, nama })}
            onHapus={id => hapusItemAset(tab, id)}
          />
        )}
      </main>

      {/* Modal Tambah / Ubah Aset */}
      {modalAset && (
        <ModalAset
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

      {/* Modal Riwayat Transaksi Beli & Jual */}
      {modalTrx && (
        <ModalTrx
          kelas={modalTrx.kelas}
          aset={modalTrx.aset}
          namaAset={modalTrx.nama}
          kursSekarang={data.harga.kurs}
          M={M}
          t={t}
          onSave={asetBaru => {
            simpanItemAset(modalTrx.kelas, asetBaru)
            setModalTrx(prev => (prev ? { ...prev, aset: asetBaru } : null))
          }}
          onClose={() => setModalTrx(null)}
        />
      )}

      {/* Modal Penerimaan Pasif */}
      {modalTerima && (
        <ModalTerima
          kelas={modalTerima.kelas}
          aset={modalTerima.aset}
          namaAset={modalTerima.nama}
          kursSekarang={data.harga.kurs}
          M={M}
          t={t}
          onSave={asetBaru => {
            simpanItemAset(modalTerima.kelas, asetBaru)
            setModalTerima(prev => (prev ? { ...prev, aset: asetBaru } : null))
          }}
          onClose={() => setModalTerima(null)}
        />
      )}

      {/* Modal Akun & Pemulihan */}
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
