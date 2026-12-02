'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, ComposedChart, Area, Line, Legend, XAxis, YAxis } from 'recharts'
import { Data, Kelas, Trx, Terima } from '@/lib/types'
import { muat, simpan, muatCloud, simpanCloud, kosong, ekspor, impor, contoh } from '@/lib/storage'
import { sb } from '@/lib/supabase'
import { tr, Lang } from '@/lib/i18n'
import { hitung, rp } from '@/lib/calc'
import { Awal } from './Awal'
import { Ticker } from './Ticker'
import { Kalender } from './Kalender'
import { Charts, Pil } from './Charts'
import { Rebalancing } from './Rebalancing'
import { Performa } from './Performa'
import { TemaToggle } from './tema'
import { PanelFitur, FiturId } from './PanelFitur'
import { Analisis } from './Analisis'
import { Perencanaan } from './Perencanaan'
import { KalkulatorForex } from './KalkulatorForex'
import { KasRdn } from './KasRdn'
import { Watchlist } from './Watchlist'
import { PendapatanPeringkat } from './PendapatanPeringkat'
import {
  AkunKas,
  DataEkstra,
  ItemWatchlist,
  KelasWatchlist,
  MutasiKas,
  ambilAutoSyncKas,
  ambilKas,
  ambilMutasiKas,
  ambilWatchlist,
  hargaWatchlist,
  hitungTotalKasIDR,
  targetWatchlistTercapai,
} from '@/lib/ekstra'
import { punyaTrx, daftarTrx, ringkasTrx, terapkan, KUNCI } from '@/lib/transaksi'
import { Cache, kunciSeri, dariApi, simbolApi, totalHarian, ringkas, hariIni } from '@/lib/seri'
import { namaDari, namaSapaan } from '@/lib/akun'
import { daftarTerima, penerimaanHarian } from '@/lib/penerimaan'
import { NAMA, WARNA, KELAS, Form, FormTrx, FormTerima } from './FormAset'
import { Berita, RingkasanAset, Daftar } from './AsetUI'
import { ModalKode, SandiBaru, Masuk } from './Auth'
import { ModalImporTrx } from './ImporTransaksi'
import { LaporanPdf } from './LaporanPdf'

const card = 'rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-900/[0.02] transition-all duration-200 dark:border-slate-800/80 dark:bg-slate-900'
const pct = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`
const warna = (n: number) => (n >= 0 ? 'text-emerald-600' : 'text-red-600')
const jam = (s: string | undefined, t: (x: string) => string) =>
  s ? new Date(s).toLocaleTimeString(t('id-ID'), { hour: '2-digit', minute: '2-digit' }) : t('belum pernah')

const topik = (k: Kelas, lang: Lang, a?: any): string => {
  const en = lang === 'en'
  if (!a) {
    return (
      en
        ? {
            saham: 'Indonesia stocks IDX',
            ussaham: 'US stock market Wall Street',
            reksa: 'Indonesia mutual funds',
            crypto: 'cryptocurrency price',
            forex: 'rupiah exchange rate',
            emas: 'gold price',
            properti: 'Indonesia property market',
            deposito: 'time deposit interest rates',
          }
        : {
            saham: 'saham IHSG',
            ussaham: 'saham Amerika Wall Street',
            reksa: 'reksadana',
            crypto: 'cryptocurrency harga',
            forex: 'kurs rupiah dolar',
            emas: 'harga emas',
            properti: 'harga properti',
            deposito: 'suku bunga deposito',
          }
    )[k]
  }
  if (k === 'saham') return `${a.kode} ${en ? 'stock' : 'saham'}`
  if (k === 'ussaham') return a.jenis === 'ETF' ? `${a.kode} ETF` : `${a.kode} ${en ? 'stock' : 'saham'}`
  if (k === 'reksa') return `${a.nama} ${en ? 'mutual fund' : 'reksadana'}`
  if (k === 'crypto') return `${a.coinId} crypto`
  if (k === 'forex') return en ? `${a.mata} IDR exchange rate` : `kurs ${a.mata} rupiah`
  if (k === 'emas') return en ? 'gold price' : 'harga emas'
  if (k === 'properti') return `${en ? 'property' : 'properti'} ${a.lokasi || a.jenis}`
  return `${en ? 'time deposit rate' : 'suku bunga deposito'} ${a.bank}`
}

export default function Home() {
  const [d, setD] = useState<Data>(kosong())
  const [ok, setOk] = useState(false)
  const [tab, setTab] = useState<'ringkasan' | FiturId | Kelas>('ringkasan')
  const [kelasAkhir, setKelasAkhir] = useState<Kelas>('saham')
  const [subTab, setSubTab] = useState<'dimiliki' | 'terjual'>('dimiliki')
  const [rail, setRail] = useState(true)
  const [mobileFitur, setMobileFitur] = useState(false)
  const [setelanBuka, setSetelanBuka] = useState(false)
  const [mataTampil, setMataTampil] = useState('IDR')
  const [kursMap, setKursMap] = useState<Record<string, number>>({})
  const [kursGagal, setKursGagal] = useState(false)
  const headerRef = useRef<HTMLElement>(null)
  const [layar, setLayar] = useState<'awal' | 'masuk'>('awal')
  const [daftarAwal, setDaftarAwal] = useState(false)
  const [formTrx, setFormTrx] = useState<{ k: Kelas; aid: string; tid?: string } | null>(null)
  const [formTerima, setFormTerima] = useState<{ k: Kelas; aid: string; tid?: string } | null>(null)
  const [imporModal, setImporModal] = useState<{ k?: Kelas; aid?: string } | null>(null)
  const [cetakPdf, setCetakPdf] = useState(false)
  const [kodeModal, setKodeModal] = useState<'tawar' | 'tampil' | null>(null)
  const [kodePulih, setKodePulih] = useState('')
  const [butuhKode, setButuhKode] = useState(false)
  const [errKode, setErrKode] = useState('')
  const [pulihEmail, setPulihEmail] = useState(false)
  const [fokus, setFokus] = useState<string | null>(null)
  const [cache, setCache] = useState<Cache>({})
  const sedang = useRef(new Set<string>())
  const [hide, setHide] = useState(false)
  const [form, setForm] = useState<{ k: Kelas; id?: string } | null>(null)
  const [load, setLoad] = useState(false)
  const [every, setEvery] = useState(0)
  const [msg, setMsg] = useState('')
  const ref = useRef(d)
  ref.current = d
  const fileRef = useRef<HTMLInputElement>(null)

  const [lang, setLang] = useState<Lang>('id')
  const [user, setUser] = useState<any>(null)
  const [cek, setCek] = useState(!!sb)
  const t = useMemo(() => tr(lang), [lang])
  const pilihBahasa = (l: Lang) => { setLang(l); localStorage.setItem('pt-lang', l) }
  const pilihMata = (m: string) => { setMataTampil(m); try { localStorage.setItem('pt-mata', m) } catch {} }
  const bukaRail = (b: boolean) => { setRail(b); try { localStorage.setItem('pt-rail', b ? '1' : '0') } catch {} }
  const uid = user?.id

  const asetTerjual = useCallback((k: Kelas, a: any) => {
    const qKey = (KUNCI as Record<string, { q: string } | undefined>)[k]?.q
    if (!qKey || !a) return false
    return Number(a[qKey] ?? 0) <= 1e-9
  }, [])

  useEffect(() => {
    setHide(localStorage.getItem('pt-hide') === '1')
    setRail(localStorage.getItem('pt-rail') !== '0')
    const mt = localStorage.getItem('pt-mata')
    if (mt) setMataTampil(mt)
    setLang(localStorage.getItem('pt-lang') === 'en' ? 'en' : 'id')
    if (!sb) { setD(muat()); setOk(true); return }
    sb.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setCek(false) })
    const { data: l } = sb.auth.onAuthStateChange((e, s) => {
      setUser(s?.user ?? null)
      if (e === 'PASSWORD_RECOVERY') setPulihEmail(true)
    })
    return () => l.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!setelanBuka) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSetelanBuka(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setelanBuka])

  useEffect(() => {
    if (!sb) return
    setOk(false)
    setD(kosong())
    if (uid) {
      muatCloud()
        .then(c => { setD(c || kosong()); setOk(true) })
        .catch((e: any) => { console.error(e); setMsg(`${t('Gagal membaca file')} [${e?.code || ''} ${e?.message || e}]`) })
    }
  }, [uid])

  useEffect(() => {
    if (!ok) return
    if (!sb) { simpan(d); return }
    const h = setTimeout(() => {
      if (uid) {
        simpanCloud(uid, d).catch((e: any) => {
          console.error(e)
          setMsg(`${t('Gagal menyimpan ke akun. Periksa koneksi.')} [${e?.code || ''} ${e?.message || e}]`)
        })
      }
    }, 800)
    return () => clearTimeout(h)
  }, [d, ok])

  const panggilPulih = useCallback(async (body: any) => {
    const tk = (await sb!.auth.getSession()).data.session?.access_token
    const r = await fetch('/api/pulihkan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tk}` },
      body: JSON.stringify(body),
    })
    return { ok: r.ok, j: (await r.json().catch(() => ({}))) as any }
  }, [])

  useEffect(() => {
    if (!sb || !uid) { setButuhKode(false); return }
    let on = true
    panggilPulih({ aksi: 'status' }).then(({ ok, j }) => {
      if (on && ok && j.ada === false) { setButuhKode(true); setKodeModal('tawar') }
    }).catch(() => {})
    return () => { on = false }
  }, [uid])

  const buatKode = async () => {
    setErrKode('')
    const { ok, j } = await panggilPulih({ aksi: 'buat' })
    if (ok && j.kode) { setKodePulih(j.kode); setKodeModal('tampil'); setButuhKode(false) }
    else {
      setErrKode(
        j.error === 'config'
          ? t('Fitur ini belum aktif: tambahkan SUPABASE_SERVICE_ROLE_KEY di Vercel dan jalankan SQL tabel recovery, lalu deploy ulang.')
          : `${t('Gagal membuat kode pemulihan')}${j.detail ? ` (${j.detail})` : ''}`,
      )
    }
  }

  const refresh = useCallback(async () => {
    setLoad(true)
    setCache(p => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== 'gagal')))
    const cur = ref.current
    const wl = ambilWatchlist(cur)
    const kode = Array.from(
      new Set([
        ...cur.saham.map(a => a.kode),
        ...wl.filter(w => w.kelas === 'saham').map(w => w.simbol.toUpperCase()),
      ]),
    ).join(',')
    const ids = Array.from(
      new Set([
        ...cur.crypto.map(a => a.coinId),
        ...wl.filter(w => w.kelas === 'crypto').map(w => w.simbol.toLowerCase()),
      ]),
    ).join(',')
    const kodeUs = Array.from(
      new Set([
        ...(cur.ussaham || []).map(a => a.kode),
        ...wl.filter(w => w.kelas === 'ussaham').map(w => w.simbol.toUpperCase()),
      ]),
    ).join(',')
    const mt = Array.from(
      new Set([
        ...cur.forex.map(a => a.mata),
        ...wl.filter(w => w.kelas === 'forex').map(w => w.simbol.toUpperCase()),
        ...((cur.ussaham || []).length || ambilKas(cur).some(k => k.mata === 'USD') ? ['USD'] : []),
      ]),
    ).join(',')
    const butuhEmas = cur.emas.length > 0 || wl.some(w => w.kelas === 'emas')

    const [s, c, f, u] = await Promise.all([
      kode ? fetch(`/api/saham?kode=${kode}`).then(r => r.json()).catch(() => null) : Promise.resolve(null),
      ids ? fetch(`/api/crypto?ids=${ids}`).then(r => r.json()).catch(() => null) : Promise.resolve(null),
      mt || butuhEmas ? fetch(`/api/forex?mata=${mt}${butuhEmas ? '&emas=1' : ''}`).then(r => r.json()).catch(() => null) : Promise.resolve(null),
      kodeUs ? fetch(`/api/ussaham?kode=${encodeURIComponent(kodeUs)}`).then(r => r.json()).catch(() => null) : Promise.resolve(null),
    ])
    const now = new Date().toISOString()
    const uOk = u?.harga && Object.keys(u.harga).length > 0
    const sOk = s?.harga && Object.keys(s.harga).length > 0
    const cOk = c?.harga && Object.keys(c.harga).length > 0
    const fOk = f?.harga && Object.keys(f.harga).length > 0
    setD(p => ({
      ...p,
      harga: {
        saham: { ...p.harga.saham, ...(s?.harga || {}) },
        us: { ...(p.harga.us || {}), ...(u?.harga || {}) },
        crypto: { ...p.harga.crypto, ...(c?.harga || {}) },
        forex: { ...p.harga.forex, ...(f?.harga || {}) },
        emas: f?.emas || p.harga.emas || 0,
        kurs: f?.harga?.USD || c?.kurs || p.harga.kurs,
        waktu: {
          saham: sOk ? now : p.harga.waktu.saham,
          us: uOk ? now : p.harga.waktu.us,
          crypto: cOk ? now : p.harga.waktu.crypto,
          forex: fOk ? now : p.harga.waktu.forex,
        },
      },
    }))
    const bad = [
      ...(s?.gagal || []),
      ...(u?.gagal || []),
      ...(kodeUs && !u ? ['saham AS'] : []),
      ...(f?.gagal || []),
      ...(mt && !f ? ['forex'] : []),
      ...(kode && !s ? ['saham'] : []),
      ...(ids && !cOk ? ['crypto'] : []),
    ]
    setMsg(bad.length ? `${t('Gagal mengambil harga')}: ${bad.join(', ')}. ${t('Memakai harga terakhir yang tersimpan.')}` : '')
    setLoad(false)
  }, [])

  const cekHargaWatchlistItem = useCallback(async (k: KelasWatchlist, sym: string) => {
    if (k === 'saham') {
      const r = await fetch(`/api/saham?kode=${encodeURIComponent(sym)}`).then(x => x.json()).catch(() => null)
      if (r?.harga) setD(p => ({ ...p, harga: { ...p.harga, saham: { ...p.harga.saham, ...r.harga } } }))
    } else if (k === 'ussaham') {
      const r = await fetch(`/api/ussaham?kode=${encodeURIComponent(sym)}`).then(x => x.json()).catch(() => null)
      if (r?.harga) setD(p => ({ ...p, harga: { ...p.harga, us: { ...(p.harga.us || {}), ...r.harga } } }))
    } else if (k === 'crypto') {
      const r = await fetch(`/api/crypto?ids=${encodeURIComponent(sym)}`).then(x => x.json()).catch(() => null)
      if (r?.harga) setD(p => ({ ...p, harga: { ...p.harga, crypto: { ...p.harga.crypto, ...r.harga } } }))
    } else if (k === 'forex') {
      const r = await fetch(`/api/forex?mata=${encodeURIComponent(sym)}`).then(x => x.json()).catch(() => null)
      if (r?.harga) setD(p => ({ ...p, harga: { ...p.harga, forex: { ...p.harga.forex, ...r.harga } } }))
    } else if (k === 'emas') {
      const r = await fetch('/api/forex?emas=1').then(x => x.json()).catch(() => null)
      if (r?.emas) setD(p => ({ ...p, harga: { ...p.harga, emas: r.emas } }))
    }
  }, [])

  useEffect(() => { if (ok) refresh() }, [ok, refresh])
  useEffect(() => { if (!ok || !every) return; const id = setInterval(refresh, every * 60000); return () => clearInterval(id) }, [ok, every, refresh])

  const rows = useMemo(() => hitung(d, t), [d, t])

  const butuh = useMemo(() => {
    const o: { key: string; k: Kelas; s: string; dari: string }[] = []
    KELAS.forEach(k => {
      if (!dariApi(k)) return
      d[k].forEach((a: any) => {
        if (!a.tanggal || (k === 'emas' && a.hargaManual > 0)) return
        const key = kunciSeri(k, a)
        if (!o.some(x => x.key === key)) o.push({ key, k, s: simbolApi(k, a), dari: a.tanggal })
      })
    })
    return o
  }, [d.saham, d.ussaham, d.crypto, d.forex, d.emas])

  useEffect(() => {
    if (!ok) return
    butuh.forEach(n => {
      if (cache[n.key] || sedang.current.has(n.key)) return
      sedang.current.add(n.key)
      fetch(`/api/riwayat?k=${n.k}&s=${encodeURIComponent(n.s)}&dari=${n.dari}`)
        .then(r => r.json())
        .then(j => setCache(p => ({ ...p, [n.key]: Array.isArray(j.seri) && j.seri.length ? { m: j.seri, potong: !!j.terpotong } : 'gagal' })))
        .catch(() => setCache(p => ({ ...p, [n.key]: 'gagal' })))
        .finally(() => sedang.current.delete(n.key))
    })
  }, [ok, butuh, cache])

  const sum = (k: Kelas, f: 'modal' | 'nilai' | 'terima' | 'realisasi') => rows[k].reduce((a, r) => a + (r[f] || 0), 0)
  const total = KELAS.reduce((a, k) => a + sum(k, 'nilai'), 0)
  const modal = KELAS.reduce((a, k) => a + sum(k, 'modal'), 0)
  const pl = total - modal
  const terimaTotal = KELAS.reduce((a, k) => a + sum(k, 'terima'), 0)
  const realisasiTotal = KELAS.reduce((a, k) => a + sum(k, 'realisasi'), 0)
  const hasil = pl + terimaTotal + realisasiTotal
  // Stiker muncul bila Total hasil >= +10% (angka yang sama dengan persen di kartu Total hasil)
  const stikerNaik = modal > 0 && Math.round((hasil / modal) * 10000) / 100 >= 10

  const kasList = useMemo(() => ambilKas(d), [d])
  const totalKasIdr = useMemo(() => hitungTotalKasIDR(kasList, d.harga.kurs), [kasList, d.harga.kurs])

  const hist = useMemo(() => totalHarian(d, rows, cache, d.harga.kurs), [d, rows, cache])
  const seriPenuh = useMemo(() => {
    if (hist.seri.length < 2) return []
    const x = hist.seri.slice()
    const today = hariIni()
    const p = { t: today, v: total, m: modal }
    if (total > 0) {
      if (x[x.length - 1].t === today) x[x.length - 1] = p
      else x.push(p)
    }
    return x
  }, [hist, total, modal])

  const grafik = useMemo<{ t: string; v: number; m?: number }[]>(() => (seriPenuh.length > 1 ? ringkas(seriPenuh) : d.riwayat), [seriPenuh, d.riwayat])
  const incomeHarian = useMemo(() => penerimaanHarian(d, d.harga.kurs), [d])
  const pakaiHist = hist.seri.length > 1
  const tickTotal = (x: string) =>
    new Date(x + 'T00:00:00Z').toLocaleDateString(t('id-ID'), grafik.length > 180 ? { month: 'short', year: '2-digit', timeZone: 'UTC' } : { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const pilih = (k: Kelas) => { setTab(k); setKelasAkhir(k); setSubTab('dimiliki'); setFokus(null) }

  const pengingat = useMemo(() => {
    const out: { k: Kelas | 'watchlist'; id: string; nama: string; ket: string }[] = []
    KELAS.forEach(k => {
      const mapAset = new Map((d[k] as any[]).map(a => [a.id, a]))
      rows[k].forEach(r => {
        if (asetTerjual(k, mapAset.get(r.id))) return
        if (r.warn && r.info) out.push({ k, id: r.id, nama: r.nama, ket: r.info })
        else if (k === 'deposito' && r.sisaHari != null && r.sisaHari <= 14) {
          out.push({
            k,
            id: r.id,
            nama: r.nama,
            ket: r.sisaHari === 0 ? t('Jatuh tempo hari ini') : `${t('Jatuh tempo')} (${r.sisaHari} ${t('hari lagi')})`,
          })
        }
      })
    })
    ambilWatchlist(d).forEach(w => {
      const kini = hargaWatchlist(w, d)
      if (targetWatchlistTercapai(w, kini)) {
        const fmt = w.kelas === 'ussaham' ? `US$${w.targetHarga}` : rp(w.targetHarga)
        out.push({
          k: 'watchlist',
          id: w.id,
          nama: `🎯 ${w.nama}`,
          ket: `Target harga ${fmt} tercapai`,
        })
      }
    })
    return out
  }, [d, rows, t, asetTerjual])

  useEffect(() => {
    if (!ok || !total) return
    const today = hariIni()
    setD(p => {
      const l = p.riwayat[p.riwayat.length - 1]
      if (l?.t === today && Math.round(l.v) === Math.round(total) && Math.round(l.m ?? -1) === Math.round(modal)) return p
      return { ...p, riwayat: [...(l?.t === today ? p.riwayat.slice(0, -1) : p.riwayat), { t: today, v: total, m: modal }].slice(-730) }
    })
  }, [total, modal, ok])

  const kursAktif = mataTampil === 'IDR' ? 1 : kursMap[mataTampil]
  const mataAktif = kursAktif ? mataTampil : 'IDR'
  const faktor = kursAktif ? 1 / kursAktif : 1
  const M = (n: number, asli = false) => {
    const idr = asli || mataAktif === 'IDR'
    return hide ? `${idr ? 'Rp' : mataAktif} ••••••` : idr ? rp(n) : new Intl.NumberFormat(t('id-ID'), { style: 'currency', currency: mataAktif }).format(n * faktor)
  }

  const sinkronKasDariTransaksi = (
    stateD: Data,
    k: Kelas,
    namaAset: string,
    jenisTrx: 'beli' | 'jual',
    nilaiTransaksi: number,
    mataTrx: 'IDR' | 'USD',
    tanggalTrx: string,
  ): Data => {
    if (!ambilAutoSyncKas(stateD) || !(nilaiTransaksi > 0)) return stateD
    const daftarAkun = ambilKas(stateD)
    if (!daftarAkun.length) return stateD
    const akunCocok = daftarAkun.find(a => a.mata === mataTrx) || daftarAkun[0]
    const jumlahKonversi =
      akunCocok.mata === mataTrx
        ? nilaiTransaksi
        : mataTrx === 'USD'
          ? nilaiTransaksi * (stateD.harga.kurs || 16000)
          : nilaiTransaksi / (stateD.harga.kurs || 16000)

    const saldoBaru =
      jenisTrx === 'beli'
        ? Math.max(0, akunCocok.saldo - jumlahKonversi)
        : akunCocok.saldo + jumlahKonversi

    const kasBerikut = daftarAkun.map(a =>
      a.id === akunCocok.id ? { ...a, saldo: saldoBaru } : a,
    )
    const mutasiBaru: MutasiKas = {
      id: Math.random().toString(36).slice(2) + Date.now().toString(36),
      akunId: akunCocok.id,
      akunNama: akunCocok.nama,
      tanggal: tanggalTrx || hariIni(),
      jenis: jenisTrx === 'beli' ? 'keluar' : 'masuk',
      jumlah: jumlahKonversi,
      mata: akunCocok.mata,
      keterangan: `${jenisTrx === 'beli' ? 'Beli' : 'Jual'} ${namaAset} (${t(NAMA[k])})`,
    }

    return {
      ...stateD,
      kas: kasBerikut,
      mutasiKas: [mutasiBaru, ...ambilMutasiKas(stateD)].slice(0, 200),
    } as DataEkstra
  }

  const simpanAset = (o: any) => {
    const k = form!.k
    const sudahAda = (d[k] as any[]).some(a => a.id === o.id)
    setD(p => {
      let berikut: Data = {
        ...p,
        [k]: sudahAda ? (p[k] as any[]).map(a => (a.id === o.id ? o : a)) : [...(p[k] as any[]), o],
      }
      if (!sudahAda && punyaTrx(k)) {
        const trxList = daftarTrx(k, o)
        const awal = trxList[0]
        if (awal) {
          const mataTrx: 'IDR' | 'USD' = k === 'ussaham' || (k === 'crypto' && o.mata === 'USD') ? 'USD' : 'IDR'
          const labelAset = String(o.kode || o.simbol || o.nama || o.mata || o.jenis || t(NAMA[k]))
          berikut = sinkronKasDariTransaksi(
            berikut,
            k,
            labelAset,
            awal.jenis || 'beli',
            awal.jumlah * awal.harga,
            mataTrx,
            awal.tanggal,
          )
        }
      }
      return berikut
    })
    if (asetTerjual(k, o)) setSubTab('terjual')
    else setSubTab('dimiliki')
    setForm(null)
    setTimeout(refresh, 0)
  }

  const simpanTrx = (x: Trx) => {
    if (!formTrx) return
    const { k, aid, tid } = formTrx
    let jadiTerjual = false
    setD(p => {
      let namaAset = ''
      let mataTrx: 'IDR' | 'USD' = 'IDR'
      let berikut: Data = {
        ...p,
        [k]: (p[k] as any[]).map(a => {
          if (a.id !== aid) return a
          namaAset = String(a.kode || a.simbol || a.nama || a.mata || a.jenis || t(NAMA[k]))
          if (k === 'ussaham' || (k === 'crypto' && a.mata === 'USD')) mataTrx = 'USD'
          const l = daftarTrx(k, a)
          const hasilAset = terapkan(k, a, tid ? l.map(y => (y.id === tid ? x : y)) : [...l, x])
          jadiTerjual = asetTerjual(k, hasilAset)
          return hasilAset
        }),
      }
      if (!tid && namaAset) {
        berikut = sinkronKasDariTransaksi(
          berikut,
          k,
          namaAset,
          x.jenis || 'beli',
          x.jumlah * x.harga,
          mataTrx,
          x.tanggal,
        )
      }
      return berikut
    })
    setSubTab(jadiTerjual ? 'terjual' : 'dimiliki')
    setFokus(aid)
    setFormTrx(null)
  }

  const simpanImporMassal = (k: Kelas, asetId: string | null, simbolBaru: string, transaksiBaru: Trx[]) => {
    setD(p => {
      const list = [...(p[k] as any[])]
      if (asetId) {
        return {
          ...p,
          [k]: list.map(a => (a.id === asetId ? terapkan(k, a, [...daftarTrx(k, a), ...transaksiBaru]) : a)),
        }
      }
      const idBaru = Math.random().toString(36).slice(2) + Date.now().toString(36)
      const awal = transaksiBaru[0]
      const base: any = { id: idBaru, tanggal: awal.tanggal, [KUNCI[k].q]: 0, [KUNCI[k].h]: 0 }
      if (k === 'saham') base.kode = simbolBaru
      else if (k === 'ussaham') { base.kode = simbolBaru; base.jenis = 'Saham' }
      else if (k === 'reksa') { base.nama = simbolBaru; base.jenis = 'Pasar uang'; base.navTerbaru = awal.harga; base.tglNav = awal.tanggal }
      else if (k === 'crypto') { base.coinId = simbolBaru.toLowerCase(); base.simbol = simbolBaru; base.mata = 'IDR' }
      else if (k === 'forex') base.mata = simbolBaru
      else if (k === 'emas') { base.jenis = 'Emas batangan'; base.hargaManual = 0 }
      return { ...p, [k]: [...list, terapkan(k, base, transaksiBaru)] }
    })
    setTimeout(refresh, 0)
  }

  const hapusTrx = (k: Kelas, aid: string, tid: string) =>
    setD(p => ({
      ...p,
      [k]: (p[k] as any[]).map(a => {
        if (a.id !== aid) return a
        const l = daftarTrx(k, a)
        if (l.length <= 1) return a
        const sisa = l.filter(y => y.id !== tid)
        return ringkasTrx(sisa).valid ? terapkan(k, a, sisa) : a
      }),
    }))

  const simpanTerima = (x: Terima) => {
    if (!formTerima) return
    const { k, aid, tid } = formTerima
    setD(p => ({
      ...p,
      [k]: (p[k] as any[]).map(a => {
        if (a.id !== aid) return a
        const l: Terima[] = Array.isArray(a.penerimaan) ? a.penerimaan : []
        return { ...a, penerimaan: tid ? l.map(y => (y.id === tid ? x : y)) : [...l, x] }
      }),
    }))
    setFokus(aid)
    setFormTerima(null)
  }

  const hapusTerima = (k: Kelas, aid: string, tid: string) =>
    setD(p => ({
      ...p,
      [k]: (p[k] as any[]).map(a => (a.id === aid ? { ...a, penerimaan: (a.penerimaan || []).filter((y: Terima) => y.id !== tid) } : a)),
    }))

  const hapus = (k: Kelas) => (id: string) => setD(p => ({ ...p, [k]: (p[k] as any[]).filter(a => a.id !== id) }))

  const ket: Record<Kelas, string> = {
    saham: `${t('harga diperbarui')} ${jam(d.harga.waktu.saham, t)}, ${t('tertunda ±10-15 menit')}`,
    reksa: t('NAV manual'),
    crypto: `${t('harga diperbarui')} ${jam(d.harga.waktu.crypto, t)}`,
    ussaham: `${t('harga diperbarui')} ${jam(d.harga.waktu.us, t)}, ${t('USD dikonversi dengan kurs terbaru')}`,
    forex: `${t('kurs diperbarui')} ${jam(d.harga.waktu.forex, t)}`,
    emas: t('harga emas dunia, bisa beda dari harga toko'),
    properti: t('estimasi manual'),
    deposito: t('dihitung harian'),
  }

  const donut = KELAS.map(k => ({ k, name: t(NAMA[k]), value: sum(k, 'nilai') })).filter(x => x.value > 0)
  const kelasTab: Kelas | null = KELAS.includes(tab as Kelas) ? (tab as Kelas) : null
  const fAset = kelasTab && fokus ? (d[kelasTab] as any[]).find(a => a.id === fokus) : undefined
  const fBaris = kelasTab && fAset ? rows[kelasTab].find(r => r.id === fAset.id) : undefined

  const { rowsDimiliki, rowsTerjual } = useMemo(() => {
    if (!kelasTab) return { rowsDimiliki: [], rowsTerjual: [] }
    const mapAset = new Map((d[kelasTab] as any[]).map(a => [a.id, a]))
    const dimiliki: typeof rows[Kelas] = []
    const terjual: typeof rows[Kelas] = []
    rows[kelasTab].forEach(r => {
      const a = mapAset.get(r.id)
      if (a && asetTerjual(kelasTab, a)) terjual.push(r)
      else dimiliki.push(r)
    })
    return { rowsDimiliki: dimiliki, rowsTerjual: terjual }
  }, [kelasTab, d, rows, asetTerjual])

  const realisasiKelasTerjual = useMemo(
    () => rowsTerjual.reduce((a, r) => a + (r.realisasi || 0), 0),
    [rowsTerjual],
  )

  const sahamTick = useMemo(() => Array.from(new Set([...d.saham.map(a => a.kode), 'BBCA', 'BBRI', 'BMRI', 'BBNI', 'TLKM', 'ASII', 'GOTO', 'ANTM'])).slice(0, 20), [d.saham])
  const usTick = useMemo(() => Array.from(new Set([...(d.ussaham || []).map(a => a.kode), 'AAPL', 'MSFT', 'NVDA', 'TSLA', 'VOO'])).slice(0, 10), [d.ussaham])
  const mataTick = useMemo(() => Array.from(new Set([...(d.forex || []).map(a => a.mata), 'USD', 'EUR', 'SGD', 'JPY'])).slice(0, 8), [d.forex])
  const punyaChart = useMemo((): Pil[] => {
    const l: Pil[] = [
      ...d.saham.map((a): Pil => ({ j: 'saham', s: a.kode, n: a.kode })),
      ...(d.ussaham || []).map((a): Pil => ({ j: 'ussaham', s: a.kode, n: a.kode })),
      ...d.crypto.map((a): Pil => ({ j: 'crypto', s: a.coinId, n: a.simbol })),
      ...(d.forex || []).map((a): Pil => ({ j: 'forex', s: a.mata, n: `${a.mata}/IDR` })),
      ...((d.emas || []).length ? [{ j: 'emas', s: '', n: 'Emas' } as Pil] : []),
    ]
    return l.filter((x, i) => l.findIndex(y => y.j === x.j && y.s === x.s) === i)
  }, [d.saham, d.ussaham, d.crypto, d.forex, d.emas])

  useEffect(() => {
    if (mataTampil === 'IDR') { setKursGagal(false); return }
    let batal = false
    const muatKurs = () =>
      fetch(`/api/forex?mata=${mataTampil}`)
        .then(r => r.json())
        .then(j => {
          if (batal) return
          const v = j?.harga?.[mataTampil]
          if (typeof v === 'number' && v > 0) { setKursMap(m => ({ ...m, [mataTampil]: v })); setKursGagal(false) }
          else setKursGagal(true)
        })
        .catch(() => { if (!batal) setKursGagal(true) })
    setKursGagal(false)
    muatKurs()
    const id = setInterval(muatKurs, 10 * 60 * 1000)
    return () => { batal = true; clearInterval(id) }
  }, [mataTampil])

  const asetDatar = useMemo(() => KELAS.flatMap(k => rows[k].map(r => ({ nama: r.nama, k, nilai: r.nilai }))), [rows])
  const sapaan = sb ? namaSapaan(user?.email) : ''

  if (sb && cek) return null
  if ((!sb || !user) && layar === 'awal') {
    return (
      <Awal
        t={t}
        lang={lang}
        setLang={pilihBahasa}
        lokal={!sb}
        onMasuk={() => { setDaftarAwal(false); setLayar('masuk') }}
        onDaftar={() => { setDaftarAwal(true); setLayar('masuk') }}
      />
    )
  }
  if (sb && !user) return <Masuk t={t} lang={lang} setLang={pilihBahasa} daftarAwal={daftarAwal} onKembali={() => setLayar('awal')} />

  return (
    <div className="mx-auto max-w-7xl px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pb-14">
      {/* Header Minimalis */}
      <header ref={headerRef} className="no-print sticky top-0 z-20 -mx-4 border-b border-slate-200/80 bg-stone-50/90 px-4 py-3 backdrop-blur-md transition-colors duration-200 dark:border-slate-800/80 dark:bg-slate-950/90">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <div>
              <h1 className="text-base font-bold tracking-tight sm:text-lg">
                Buat Masa Depan<sup className="text-[10px]">™</sup>
              </h1>
              {sapaan && <p className="text-[11px] text-slate-500">{t('Halo')}, {sapaan}</p>}
            </div>

            {/* Navigasi Utama Desktop */}
            <nav className="hidden items-center gap-1 rounded-xl bg-slate-200/60 p-1 dark:bg-slate-900 md:flex">
              <button
                onClick={() => { setTab('ringkasan'); setFokus(null) }}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                  tab === 'ringkasan'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {t('Ringkasan total')}
              </button>
              <button
                onClick={() => { setFokus(null); if (!kelasTab) pilih(kelasAkhir) }}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                  kelasTab
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {t('Investasi')}
              </button>
            </nav>
          </div>

          {/* Kontrol Ringkas */}
          <div className="relative flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              className="btn !px-2.5 !py-1.5 text-xs"
              title={hide ? t('Tampilkan nominal') : t('Sembunyikan nominal')}
              onClick={() => { setHide(!hide); localStorage.setItem('pt-hide', hide ? '0' : '1') }}
            >
              {hide ? '👁️‍🗨️' : '👁️'}
              <span className="hidden sm:inline">{hide ? t('Tampilkan nominal') : t('Sembunyikan nominal')}</span>
            </button>

            <button
              type="button"
              className="btn-p !px-3 !py-1.5 text-xs"
              onClick={refresh}
              disabled={load}
            >
              <span className={load ? 'animate-spin' : ''}>↻</span>
              <span className="hidden sm:inline">{load ? t('Memuat…') : t('Refresh sekarang')}</span>
            </button>

            <button
              type="button"
              className="btn !px-2.5 !py-1.5 text-xs"
              onClick={() => setSetelanBuka(!setelanBuka)}
              aria-expanded={setelanBuka}
            >
              ⚙️ <span className="hidden sm:inline">{t('Pengaturan')}</span>
            </button>
          </div>
        </div>

        {/* Pil Sub-kelas Aset */}
        {kelasTab && (
          <nav className="animate-fade-in mt-2.5 flex gap-1.5 overflow-x-auto border-t border-slate-200/70 pt-2.5 no-scrollbar dark:border-slate-800/70">
            {KELAS.map(k => {
              const jml = (d[k] || []).filter((a: any) => !asetTerjual(k, a)).length
              return (
                <button
                  key={k}
                  onClick={() => pilih(k)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all duration-200 active:scale-95 ${
                    tab === k
                      ? 'bg-slate-900 text-white shadow-sm dark:bg-slate-100 dark:text-slate-900'
                      : 'bg-slate-200/60 text-slate-600 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{t(NAMA[k])}</span>
                  {jml > 0 && <span className="opacity-75">({jml})</span>}
                </button>
              )
            })}
          </nav>
        )}
      </header>

      {msg && <p className="animate-fade-in mt-3 rounded-2xl bg-amber-100/80 p-3 text-sm text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">{msg}</p>}
      {sb && butuhKode && !kodeModal && (
        <p className="animate-fade-in mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-amber-100/80 p-3 text-sm text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
          {t('Akunmu belum punya kode pemulihan. Tanpa itu, kata sandi yang lupa tidak bisa dipulihkan.')}
          <button className="font-semibold underline" onClick={() => setKodeModal('tawar')}>{t('Buat sekarang')}</button>
        </p>
      )}

      {(tab === 'ringkasan' || tab === 'rebalancing' || tab === 'analisis' || tab === 'perencanaan' || tab === 'kas' || !!kelasTab) && mataTampil !== 'IDR' && (
        <p className={`animate-fade-in mt-3 text-xs ${kursAktif || !kursGagal ? 'text-slate-500' : 'text-amber-700 dark:text-amber-400'}`}>
          {kursAktif
            ? `${t('Nilai dikonversi dari rupiah dengan kurs')} 1 ${mataTampil} = ${rp(kursAktif)} (${t('kurs tengah')}).`
            : kursGagal
              ? `${t('Kurs')} ${mataTampil} ${t('gagal dimuat, nilai sementara ditampilkan dalam rupiah.')}`
              : t('Memuat kurs…')}
        </p>
      )}

      <div className={`mt-4 transition-all duration-300 ${kelasTab ? '' : `grid gap-4 ${rail ? 'lg:grid-cols-[minmax(0,1fr)_13rem]' : 'lg:grid-cols-[minmax(0,1fr)_3.5rem]'}`}`}>
        <div className="min-w-0">
          <div key={tab} className="animate-view-enter">
            {tab === 'ringkasan' ? (
              <main className="space-y-4">
                {pengingat.length > 0 && (
                  <div className="rounded-2xl border border-amber-300/80 bg-amber-50/80 p-3.5 text-sm text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
                    <p className="text-xs font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                      {t('Perhatian & pengingat')} ({pengingat.length} {t('perlu perhatian')})
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {pengingat.slice(0, 6).map(p => (
                        <button
                          key={`${p.k}-${p.id}`}
                          type="button"
                          onClick={() => {
                            if (p.k === 'watchlist') {
                              setTab('watchlist')
                              setFokus(null)
                            } else {
                              setTab(p.k)
                              setKelasAkhir(p.k)
                              setSubTab('dimiliki')
                              setFokus(p.id)
                            }
                          }}
                          className="rounded-xl border border-amber-400/60 bg-white/90 px-3 py-1.5 text-left text-xs shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow active:translate-y-0 dark:border-amber-700 dark:bg-slate-900/90"
                        >
                          <b>{p.nama}</b> · <span className="text-slate-600 dark:text-slate-400">{p.ket}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Kartu Metrik Utama */}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className={`${card} hover:-translate-y-0.5 hover:shadow-md`}>
                    <p className="text-xs font-medium text-slate-500">{t('Total nilai')} Investasi</p>
                    <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">{M(total)}</p>
                    {totalKasIdr > 0 && (
                      <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                        + Kas & RDN = <b className="text-slate-700 dark:text-slate-300">{M(total + totalKasIdr)}</b>
                      </p>
                    )}
                  </div>
                  <div className={`${card} hover:-translate-y-0.5 hover:shadow-md`}>
                    <p className="text-xs font-medium text-slate-500">{t('Total modal')}</p>
                    <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">{M(modal)}</p>
                  </div>
                  <div className={`${card} hover:-translate-y-0.5 hover:shadow-md`}>
                    <div className="flex items-baseline justify-between">
                      <p className="text-xs font-medium text-slate-500">{t('Total hasil')}</p>
                      <span className={`text-xs font-semibold tabular-nums ${warna(hasil)}`}>{pct(modal ? (hasil / modal) * 100 : 0)}</span>
                    </div>
                    <p className={`mt-1 text-2xl font-bold tracking-tight tabular-nums ${warna(hasil)}`}>{M(hasil)}</p>
                    <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                      {t('Selisih harga')} {M(pl)} · {t('Penerimaan')} {M(terimaTotal)}
                      {realisasiTotal !== 0 && ` · ${t('terealisasi')} ${M(realisasiTotal)}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('kas')}
                    className={`${card} text-left hover:-translate-y-0.5 hover:border-emerald-500/50 hover:shadow-md`}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-medium text-slate-500">Saldo Kas & RDN</p>
                      <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Kelola →</span>
                    </div>
                    <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">{M(totalKasIdr)}</p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {kasList.length > 0 ? `${kasList.length} akun RDN / dompet aktif` : 'Klik untuk mencatat saldo RDN'}
                    </p>
                  </button>
                </div>

                {/* Grafik Pertumbuhan Nilai */}
                <div className={card}>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-semibold">{t('Riwayat nilai total')}</h2>
                    <button type="button" className="btn !py-1 text-xs" onClick={() => setCetakPdf(true)}>
                      📄 {t('Ekspor Laporan PDF')}
                    </button>
                  </div>
                  {grafik.length > 1 ? (
                    <div className="h-72">
                      <ResponsiveContainer>
                        <ComposedChart data={grafik}>
                          <XAxis dataKey="t" tick={{ fontSize: 11 }} tickFormatter={tickTotal} minTickGap={40} />
                          <YAxis hide domain={['auto', 'auto']} />
                          <Tooltip
                            formatter={(v: number) => M(v)}
                            labelFormatter={(x: string) => new Date(x + 'T00:00:00Z').toLocaleDateString(t('id-ID'), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}
                          />
                          <Legend verticalAlign="top" height={28} iconType="plainline" />
                          <Area name={t('Total nilai')} dataKey="v" type="monotone" stroke="#059669" strokeWidth={2} fill="#05966926" />
                          <Line name={t('Total modal')} dataKey="m" type="stepAfter" stroke="#64748b" strokeWidth={2} strokeDasharray="5 4" dot={false} connectNulls />
                        </ComposedChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="py-10 text-center text-sm text-slate-500">{t('Grafik muncul setelah aplikasi dibuka di lebih dari satu hari.')}</p>
                  )}
                  {grafik.length > 1 && <p className="mt-2 text-xs text-slate-500">{t('Garis total nilai di atas garis total modal berarti untung; di bawahnya berarti rugi.')}</p>}
                  {pakaiHist && (
                    <p className="mt-1 text-xs text-slate-500">
                      {t('Dihitung dari tanggal beli tiap aset memakai harga historis.')}
                      {hist.tanpaData > 0 && ` ${t('Aset tanpa data harga historis dihitung sebesar modal.')}`}
                      {butuh.some(n => !cache[n.key]) && ` ${t('Memuat riwayat harga…')}`}
                    </p>
                  )}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className={card}>
                    <h2 className="mb-2 font-semibold">{t('Alokasi aset')}</h2>
                    {donut.length ? (
                      <>
                        <div className="h-52">
                          <ResponsiveContainer>
                            <PieChart>
                              <Pie data={donut} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
                                {donut.map(x => <Cell key={x.k} fill={WARNA[x.k]} />)}
                              </Pie>
                              <Tooltip formatter={(v: number) => M(v)} />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>
                        <ul className="mt-2 space-y-1.5 text-sm">
                          {donut.map(x => (
                            <li key={x.k} className="flex justify-between">
                              <span><i className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: WARNA[x.k] }} />{x.name}</span>
                              <span className="tabular-nums font-medium">{((x.value / total) * 100).toFixed(1)}%</span>
                            </li>
                          ))}
                        </ul>
                      </>
                    ) : (
                      <p className="py-10 text-center text-sm text-slate-500">{t('Belum ada data. Tambahkan aset atau muat data contoh di bawah.')}</p>
                    )}
                  </div>

                  <div className={card}>
                    <h2 className="mb-2 font-semibold">{t('Per kelas aset')}</h2>
                    <ul className="divide-y divide-slate-200/80 text-sm dark:divide-slate-800">
                      {KELAS.map(k => (
                        <li key={k} className="flex items-center justify-between py-2.5 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                          <div>
                            <button type="button" onClick={() => pilih(k)} className="font-medium transition-colors hover:text-emerald-600 hover:underline dark:hover:text-emerald-400">
                              {t(NAMA[k])}
                            </button>
                            <span className="block text-[11px] text-slate-500">{ket[k]}</span>
                          </div>
                          <span className="tabular-nums font-semibold">{M(sum(k, 'nilai'))}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Data, Impor & Backup */}
                <div className={card}>
                  <h2 className="mb-2.5 font-semibold">{t('Data dan backup')}</h2>
                  <div className="flex flex-wrap gap-2">
                    <button className="btn-p" onClick={() => setImporModal({})}>{t('Impor CSV / Excel')} / PDF</button>
                    <button className="btn" onClick={() => setCetakPdf(true)}>{t('Ekspor Laporan PDF')}</button>
                    <button className="btn" onClick={() => ekspor(d)}>{t('Ekspor JSON')}</button>
                    <button className="btn" onClick={() => fileRef.current?.click()}>{t('Impor JSON')}</button>
                    <button className="btn" onClick={() => confirm(t('Ganti semua data dengan data contoh?')) && setD(contoh())}>{t('Muat data contoh')}</button>
                    <button className="btn text-red-600" onClick={() => confirm(t('Hapus semua data portofolio? Ekspor dulu jika perlu.')) && setD(kosong())}>{t('Hapus semua data')}</button>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="application/json"
                      className="hidden"
                      onChange={async e => {
                        const f = e.target.files?.[0]
                        if (!f) return
                        try { setD(await impor(f)); setMsg('') } catch (x: any) { setMsg(x.message || t('Gagal membaca file')) }
                        e.target.value = ''
                      }}
                    />
                  </div>
                  <p className="mt-2.5 text-xs text-slate-500">
                    {t(sb ? 'Data tersimpan di akunmu. Ekspor JSON tetap berguna sebagai cadangan.' : 'Data tersimpan hanya di browser ini. Ekspor secara berkala sebagai cadangan.')}
                  </p>
                </div>
              </main>
            ) : tab === 'kas' ? (
              <main>
                <KasRdn
                  d={d}
                  kurs={d.harga.kurs}
                  M={M}
                  t={t}
                  onSimpanKas={(kas: AkunKas[], mutasiKas: MutasiKas[], autoSyncKas: boolean) =>
                    setD(p => ({ ...(p as DataEkstra), kas, mutasiKas, autoSyncKas }))
                  }
                />
              </main>
            ) : tab === 'watchlist' ? (
              <main>
                <Watchlist
                  d={d}
                  t={t}
                  onSimpanWatchlist={(watchlist: ItemWatchlist[]) =>
                    setD(p => ({ ...(p as DataEkstra), watchlist }))
                  }
                  onCekHarga={cekHargaWatchlistItem}
                  onTambahKePorto={(k: Kelas) => {
                    pilih(k)
                    setForm({ k })
                  }}
                />
              </main>
            ) : tab === 'pendapatan' ? (
              <main>
                <PendapatanPeringkat
                  d={d}
                  rows={rows}
                  M={M}
                  t={t}
                  onBukaAset={(k: Kelas, id: string) => {
                    setTab(k)
                    setKelasAkhir(k)
                    setSubTab('dimiliki')
                    setFokus(id)
                  }}
                />
              </main>
            ) : tab === 'charts' ? (
              <main><Charts t={t} punya={punyaChart} /></main>
            ) : tab === 'rebalancing' ? (
              <main>
                <Rebalancing
                  t={t}
                  M={M}
                  faktor={faktor}
                  kode={mataAktif}
                  nilai={Object.fromEntries(KELAS.map(k => [k, sum(k, 'nilai')])) as Record<Kelas, number>}
                  target={d.target || {}}
                  nama={NAMA}
                  warna={WARNA}
                  onTarget={(k, v) => setD(p => { const tg = { ...(p.target || {}) }; if (v == null) delete tg[k]; else tg[k] = v; return { ...p, target: tg } })}
                  onSemua={v => setD(p => ({ ...p, target: v }))}
                />
              </main>
            ) : tab === 'performa' ? (
              <main><Performa t={t} seri={seriPenuh} income={incomeHarian} memuat={butuh.some(n => !cache[n.key])} /></main>
            ) : tab === 'kalender' ? (
              <main><Kalender t={t} /></main>
            ) : tab === 'analisis' ? (
              <main>
                <Analisis
                  t={t}
                  M={M}
                  faktor={faktor}
                  kode={mataAktif}
                  nilai={Object.fromEntries(KELAS.map(k => [k, sum(k, 'nilai')])) as Record<Kelas, number>}
                  aset={asetDatar}
                  target={d.target || {}}
                  nama={NAMA}
                  warna={WARNA}
                  onKeRebalancing={() => { setFokus(null); setTab('rebalancing') }}
                />
              </main>
            ) : tab === 'perencanaan' ? (
              <main>
                <Perencanaan
                  t={t}
                  M={M}
                  faktor={faktor}
                  kode={mataAktif}
                  totalPorto={KELAS.reduce((a, k) => a + sum(k, 'nilai'), 0)}
                  nama={NAMA}
                  warna={WARNA}
                />
              </main>
            ) : tab === 'kalkulator' ? (
              <main><KalkulatorForex t={t} /></main>
            ) : (
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
                <main className="min-w-0 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold">{t(NAMA[tab])}</h2>
                      {subTab === 'dimiliki' ? (
                        <p className="text-xs text-slate-500 tabular-nums">{t('Nilai')} {M(sum(tab, 'nilai'))} · {t('Modal')} {M(sum(tab, 'modal'))}</p>
                      ) : (
                        <p className="text-xs text-slate-500 tabular-nums">
                          {t('Realisasi')}: <span className={`font-semibold ${warna(realisasiKelasTerjual)}`}>{M(realisasiKelasTerjual)}</span>
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {punyaTrx(tab) && (
                        <button className="btn text-xs" onClick={() => setImporModal({ k: tab })}>
                          {t('Impor CSV / Excel')} / PDF
                        </button>
                      )}
                      <button className="btn-p" onClick={() => setForm({ k: tab })}>{t('Tambah')}</button>
                    </div>
                  </div>

                  {/* Sub-tab: Dimiliki vs Sudah dijual */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-900">
                      <button
                        type="button"
                        onClick={() => { setSubTab('dimiliki'); setFokus(null) }}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                          subTab === 'dimiliki'
                            ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        <span>{t('Dimiliki')}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums ${
                            subTab === 'dimiliki'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                              : 'bg-slate-300/70 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {rowsDimiliki.length}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setSubTab('terjual'); setFokus(null) }}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                          subTab === 'terjual'
                            ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        <span>{t('Sudah dijual')}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums ${
                            subTab === 'terjual'
                              ? 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
                              : 'bg-slate-300/70 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {rowsTerjual.length}
                        </span>
                      </button>
                    </div>
                  </div>

                  {fAset && fBaris && (
                    <RingkasanAset
                      key={fAset.id}
                      k={tab}
                      a={fAset}
                      r={fBaris}
                      cache={cache}
                      M={M}
                      t={t}
                      kurs={d.harga.kurs}
                      saldoKasIdr={totalKasIdr}
                      onClose={() => setFokus(null)}
                      onTambahTrx={() => setFormTrx({ k: tab, aid: fAset.id })}
                      onImporTrx={() => setImporModal({ k: tab, aid: fAset.id })}
                      onUbahTrx={tid => setFormTrx({ k: tab, aid: fAset.id, tid })}
                      onHapusTrx={tid => hapusTrx(tab, fAset.id, tid)}
                      onTambahTerima={() => setFormTerima({ k: tab, aid: fAset.id })}
                      onUbahTerima={tid => setFormTerima({ k: tab, aid: fAset.id, tid })}
                      onHapusTerima={tid => hapusTerima(tab, fAset.id, tid)}
                    />
                  )}

                  <div key={`${tab}-${subTab}`} className="animate-view-enter">
                    {subTab === 'terjual' && rowsTerjual.length === 0 ? (
                      <div className={`${card} py-10 text-center text-sm text-slate-500`}>
                        Belum ada aset yang sudah dijual habis di kategori ini.
                      </div>
                    ) : (
                      <Daftar
                        t={t}
                        rows={subTab === 'dimiliki' ? rowsDimiliki : rowsTerjual}
                        M={M}
                        onEdit={id => setForm({ k: tab, id })}
                        onDel={hapus(tab)}
                        fokus={fAset ? fokus : null}
                        onFokus={id => setFokus(id)}
                        bisaBeli={punyaTrx(tab)}
                        onBeli={id => setFormTrx({ k: tab, aid: id })}
                      />
                    )}
                  </div>
                </main>
                <Berita
                  q={topik(tab, lang, fAset)}
                  label={fAset && fBaris ? `${fBaris.nama} (${t(NAMA[tab])})` : `${t(NAMA[tab])} · ${t('berita umum')}`}
                  lang={lang}
                  t={t}
                />
              </div>
            )}
          </div>
        </div>
        <div className={kelasTab ? 'lg:hidden' : 'contents'}>
          <PanelFitur
            t={t}
            aktif={tab}
            onPilih={(id: FiturId) => { setFokus(null); setTab(id) }}
            buka={rail}
            onBuka={bukaRail}
            mobileBuka={mobileFitur}
            onMobileBuka={setMobileFitur}
            headerRef={headerRef}
          />
        </div>
      </div>

      {/* Modal Pop-up Pengaturan Modern */}
      {setelanBuka && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('Pengaturan')}
          className="no-print animate-fade-in fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={() => setSetelanBuka(false)}
        >
          <div
            className="animate-modal-pop w-full max-w-sm space-y-4 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-base leading-none">⚙️</span>
                <h2 className="text-base font-bold tracking-tight">{t('Pengaturan')}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSetelanBuka(false)}
                className="btn !px-2.5 !py-1 text-xs"
              >
                {t('Tutup')}
              </button>
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/60">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Tema tampilan</span>
              <TemaToggle t={t} />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block text-xs">
                <span className="mb-1 block font-medium text-slate-500">{t('Bahasa')}</span>
                <select className="!py-2 text-xs" value={lang} onChange={e => pilihBahasa(e.target.value as Lang)}>
                  <option value="id">Indonesia</option>
                  <option value="en">English</option>
                </select>
              </label>
              <label className="block text-xs">
                <span className="mb-1 block font-medium text-slate-500">{t('Mata uang')}</span>
                <select className="!py-2 text-xs" value={mataTampil} onChange={e => pilihMata(e.target.value)}>
                  {['IDR', 'USD', 'EUR', 'GBP', 'JPY', 'SGD', 'AUD', 'CNY', 'MYR', 'SAR', 'HKD', 'KRW', 'THB', 'CHF', 'CAD', 'NZD', 'INR', 'AED', 'PHP', 'TWD'].map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block text-xs">
              <span className="mb-1 block font-medium text-slate-500">Auto-refresh</span>
              <select className="!py-2 text-xs" value={every} onChange={e => setEvery(Number(e.target.value))}>
                <option value={0}>{t('Auto-refresh mati')}</option>
                <option value={1}>{t('Tiap 1 menit')}</option>
                <option value={5}>{t('Tiap 5 menit')}</option>
                <option value={15}>{t('Tiap 15 menit')}</option>
              </select>
            </label>

            {sb && (
              <div className="flex flex-col gap-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                {namaDari(user?.email) && (
                  <button className="btn w-full justify-start text-xs" onClick={() => { setSetelanBuka(false); setKodeModal('tawar') }}>
                    🔑 {t('Kode pemulihan')}
                  </button>
                )}
                <button className="btn w-full justify-start text-xs text-red-600" onClick={() => { setSetelanBuka(false); sb.auth.signOut(); setLayar('awal') }}>
                  🚪 {t('Keluar')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Navigasi Bawah Khusus Mobile / PWA */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-20 flex min-h-[calc(3.5rem+env(safe-area-inset-bottom))] items-stretch justify-around border-t border-slate-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/95 md:hidden">
        <button
          type="button"
          onClick={() => { setTab('ringkasan'); setFokus(null); setMobileFitur(false) }}
          className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-all duration-200 active:scale-95 ${
            tab === 'ringkasan' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'
          }`}
        >
          <span className={`text-base leading-none transition-transform duration-200 ${tab === 'ringkasan' ? 'scale-110' : ''}`}>📊</span>
          <span>{t('Ringkasan')}</span>
        </button>
        <button
          type="button"
          onClick={() => { setFokus(null); setMobileFitur(false); if (!kelasTab) pilih(kelasAkhir) }}
          className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-all duration-200 active:scale-95 ${
            kelasTab ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'
          }`}
        >
          <span className={`text-base leading-none transition-transform duration-200 ${kelasTab ? 'scale-110' : ''}`}>💼</span>
          <span>{t('Investasi')}</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileFitur(true)}
          className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-all duration-200 active:scale-95 ${
            !kelasTab && tab !== 'ringkasan' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'
          }`}
        >
          <span className={`text-base leading-none transition-transform duration-200 ${!kelasTab && tab !== 'ringkasan' ? 'scale-110' : ''}`}>🧰</span>
          <span>{t('Fitur & alat')}</span>
        </button>
      </nav>

      {ok && tab === 'ringkasan' && stikerNaik && (
        <img
          src="/cat-sticker.gif"
          alt=""
          aria-hidden="true"
          draggable={false}
          className="no-print pointer-events-none fixed right-3 z-10 h-20 w-20 select-none object-contain bottom-[calc(3.5rem+env(safe-area-inset-bottom)+0.5rem)] md:bottom-4 md:right-5 md:h-28 md:w-28"
        />
      )}

      {imporModal && (
        <ModalImporTrx
          d={d}
          kelasAwal={imporModal.k}
          asetTarget={imporModal.k && imporModal.aid ? { k: imporModal.k, id: imporModal.aid } : undefined}
          t={t}
          onImpor={simpanImporMassal}
          onClose={() => setImporModal(null)}
        />
      )}

      {cetakPdf && (
        <LaporanPdf
          d={d}
          rows={rows}
          seri={seriPenuh}
          total={total}
          modal={modal}
          hasil={hasil}
          terimaTotal={terimaTotal}
          realisasiTotal={realisasiTotal}
          namaUser={sapaan}
          M={M}
          t={t}
          onClose={() => setCetakPdf(false)}
        />
      )}

      {kodeModal && (
        <ModalKode
          t={t}
          mode={kodeModal}
          kode={kodePulih}
          err={errKode}
          butuh={butuhKode}
          username={namaDari(user?.email)}
          onBuat={buatKode}
          onTutup={() => { setKodeModal(null); setKodePulih(''); setErrKode('') }}
        />
      )}
      {pulihEmail && <SandiBaru t={t} onSelesai={() => setPulihEmail(false)} />}
      {formTerima && (() => {
        const a = (d[formTerima.k] as any[]).find(x => x.id === formTerima.aid)
        return a ? (
          <FormTerima
            k={formTerima.k}
            a={a}
            awal={formTerima.tid ? daftarTerima(a).find(x => x.id === formTerima.tid) : undefined}
            t={t}
            onSave={simpanTerima}
            onClose={() => setFormTerima(null)}
          />
        ) : null
      })()}
      {formTrx && (() => {
        const a = (d[formTrx.k] as any[]).find(x => x.id === formTrx.aid)
        return a ? (
          <FormTrx
            k={formTrx.k}
            a={a}
            awal={formTrx.tid ? daftarTrx(formTrx.k, a).find(x => x.id === formTrx.tid) : undefined}
            t={t}
            onSave={simpanTrx}
            onClose={() => setFormTrx(null)}
          />
        ) : null
      })()}
      {form && <Form t={t} k={form.k} awal={form.id ? (d[form.k] as any[]).find(a => a.id === form.id) : undefined} onSave={simpanAset} onClose={() => setForm(null)} />}
      <Ticker saham={sahamTick} us={usTick} mata={mataTick} t={t} />
      <footer className="no-print mt-10 text-center text-xs text-slate-500">
        {t('Harga bukan saran investasi dan bisa tertunda. Saham ±10-15 menit, NAV reksadana hanya diperbarui harian.')}
        <p className="mt-2 font-medium">Buat Masa Depan™ · Created by Dani · © {new Date().getFullYear()} Dani</p>
      </footer>
    </div>
  )
}'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, ComposedChart, Area, Line, Legend, XAxis, YAxis } from 'recharts'
import { Data, Kelas, Trx, Terima } from '@/lib/types'
import { muat, simpan, muatCloud, simpanCloud, kosong, ekspor, impor, contoh } from '@/lib/storage'
import { sb } from '@/lib/supabase'
import { tr, Lang } from '@/lib/i18n'
import { hitung, rp } from '@/lib/calc'
import { Awal } from './Awal'
import { Ticker } from './Ticker'
import { Kalender } from './Kalender'
import { Charts, Pil } from './Charts'
import { Rebalancing } from './Rebalancing'
import { Performa } from './Performa'
import { TemaToggle } from './tema'
import { PanelFitur, FiturId } from './PanelFitur'
import { Analisis } from './Analisis'
import { Perencanaan } from './Perencanaan'
import { KalkulatorForex } from './KalkulatorForex'
import { KasRdn } from './KasRdn'
import { Watchlist } from './Watchlist'
import { PendapatanPeringkat } from './PendapatanPeringkat'
import {
  AkunKas,
  DataEkstra,
  ItemWatchlist,
  KelasWatchlist,
  MutasiKas,
  ambilAutoSyncKas,
  ambilKas,
  ambilMutasiKas,
  ambilWatchlist,
  hargaWatchlist,
  hitungTotalKasIDR,
  targetWatchlistTercapai,
} from '@/lib/ekstra'
import { punyaTrx, daftarTrx, ringkasTrx, terapkan, KUNCI } from '@/lib/transaksi'
import { Cache, kunciSeri, dariApi, simbolApi, totalHarian, ringkas, hariIni } from '@/lib/seri'
import { namaDari, namaSapaan } from '@/lib/akun'
import { daftarTerima, penerimaanHarian } from '@/lib/penerimaan'
import { NAMA, WARNA, KELAS, Form, FormTrx, FormTerima } from './FormAset'
import { Berita, RingkasanAset, Daftar } from './AsetUI'
import { ModalKode, SandiBaru, Masuk } from './Auth'
import { ModalImporTrx } from './ImporTransaksi'
import { LaporanPdf } from './LaporanPdf'

const card = 'rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-900/[0.02] transition-all duration-200 dark:border-slate-800/80 dark:bg-slate-900'
const pct = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`
const warna = (n: number) => (n >= 0 ? 'text-emerald-600' : 'text-red-600')
const jam = (s: string | undefined, t: (x: string) => string) =>
  s ? new Date(s).toLocaleTimeString(t('id-ID'), { hour: '2-digit', minute: '2-digit' }) : t('belum pernah')

const topik = (k: Kelas, lang: Lang, a?: any): string => {
  const en = lang === 'en'
  if (!a) {
    return (
      en
        ? {
            saham: 'Indonesia stocks IDX',
            ussaham: 'US stock market Wall Street',
            reksa: 'Indonesia mutual funds',
            crypto: 'cryptocurrency price',
            forex: 'rupiah exchange rate',
            emas: 'gold price',
            properti: 'Indonesia property market',
            deposito: 'time deposit interest rates',
          }
        : {
            saham: 'saham IHSG',
            ussaham: 'saham Amerika Wall Street',
            reksa: 'reksadana',
            crypto: 'cryptocurrency harga',
            forex: 'kurs rupiah dolar',
            emas: 'harga emas',
            properti: 'harga properti',
            deposito: 'suku bunga deposito',
          }
    )[k]
  }
  if (k === 'saham') return `${a.kode} ${en ? 'stock' : 'saham'}`
  if (k === 'ussaham') return a.jenis === 'ETF' ? `${a.kode} ETF` : `${a.kode} ${en ? 'stock' : 'saham'}`
  if (k === 'reksa') return `${a.nama} ${en ? 'mutual fund' : 'reksadana'}`
  if (k === 'crypto') return `${a.coinId} crypto`
  if (k === 'forex') return en ? `${a.mata} IDR exchange rate` : `kurs ${a.mata} rupiah`
  if (k === 'emas') return en ? 'gold price' : 'harga emas'
  if (k === 'properti') return `${en ? 'property' : 'properti'} ${a.lokasi || a.jenis}`
  return `${en ? 'time deposit rate' : 'suku bunga deposito'} ${a.bank}`
}

export default function Home() {
  const [d, setD] = useState<Data>(kosong())
  const [ok, setOk] = useState(false)
  const [tab, setTab] = useState<'ringkasan' | FiturId | Kelas>('ringkasan')
  const [kelasAkhir, setKelasAkhir] = useState<Kelas>('saham')
  const [subTab, setSubTab] = useState<'dimiliki' | 'terjual'>('dimiliki')
  const [rail, setRail] = useState(true)
  const [mobileFitur, setMobileFitur] = useState(false)
  const [setelanBuka, setSetelanBuka] = useState(false)
  const [mataTampil, setMataTampil] = useState('IDR')
  const [kursMap, setKursMap] = useState<Record<string, number>>({})
  const [kursGagal, setKursGagal] = useState(false)
  const headerRef = useRef<HTMLElement>(null)
  const [layar, setLayar] = useState<'awal' | 'masuk'>('awal')
  const [daftarAwal, setDaftarAwal] = useState(false)
  const [formTrx, setFormTrx] = useState<{ k: Kelas; aid: string; tid?: string } | null>(null)
  const [formTerima, setFormTerima] = useState<{ k: Kelas; aid: string; tid?: string } | null>(null)
  const [imporModal, setImporModal] = useState<{ k?: Kelas; aid?: string } | null>(null)
  const [cetakPdf, setCetakPdf] = useState(false)
  const [kodeModal, setKodeModal] = useState<'tawar' | 'tampil' | null>(null)
  const [kodePulih, setKodePulih] = useState('')
  const [butuhKode, setButuhKode] = useState(false)
  const [errKode, setErrKode] = useState('')
  const [pulihEmail, setPulihEmail] = useState(false)
  const [fokus, setFokus] = useState<string | null>(null)
  const [cache, setCache] = useState<Cache>({})
  const sedang = useRef(new Set<string>())
  const [hide, setHide] = useState(false)
  const [form, setForm] = useState<{ k: Kelas; id?: string } | null>(null)
  const [load, setLoad] = useState(false)
  const [every, setEvery] = useState(0)
  const [msg, setMsg] = useState('')
  const ref = useRef(d)
  ref.current = d
  const fileRef = useRef<HTMLInputElement>(null)

  const [lang, setLang] = useState<Lang>('id')
  const [user, setUser] = useState<any>(null)
  const [cek, setCek] = useState(!!sb)
  const t = useMemo(() => tr(lang), [lang])
  const pilihBahasa = (l: Lang) => { setLang(l); localStorage.setItem('pt-lang', l) }
  const pilihMata = (m: string) => { setMataTampil(m); try { localStorage.setItem('pt-mata', m) } catch {} }
  const bukaRail = (b: boolean) => { setRail(b); try { localStorage.setItem('pt-rail', b ? '1' : '0') } catch {} }
  const uid = user?.id

  const asetTerjual = useCallback((k: Kelas, a: any) => {
    const qKey = (KUNCI as Record<string, { q: string } | undefined>)[k]?.q
    if (!qKey || !a) return false
    return Number(a[qKey] ?? 0) <= 1e-9
  }, [])

  useEffect(() => {
    setHide(localStorage.getItem('pt-hide') === '1')
    setRail(localStorage.getItem('pt-rail') !== '0')
    const mt = localStorage.getItem('pt-mata')
    if (mt) setMataTampil(mt)
    setLang(localStorage.getItem('pt-lang') === 'en' ? 'en' : 'id')
    if (!sb) { setD(muat()); setOk(true); return }
    sb.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setCek(false) })
    const { data: l } = sb.auth.onAuthStateChange((e, s) => {
      setUser(s?.user ?? null)
      if (e === 'PASSWORD_RECOVERY') setPulihEmail(true)
    })
    return () => l.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!setelanBuka) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSetelanBuka(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setelanBuka])

  useEffect(() => {
    if (!sb) return
    setOk(false)
    setD(kosong())
    if (uid) {
      muatCloud()
        .then(c => { setD(c || kosong()); setOk(true) })
        .catch((e: any) => { console.error(e); setMsg(`${t('Gagal membaca file')} [${e?.code || ''} ${e?.message || e}]`) })
    }
  }, [uid])

  useEffect(() => {
    if (!ok) return
    if (!sb) { simpan(d); return }
    const h = setTimeout(() => {
      if (uid) {
        simpanCloud(uid, d).catch((e: any) => {
          console.error(e)
          setMsg(`${t('Gagal menyimpan ke akun. Periksa koneksi.')} [${e?.code || ''} ${e?.message || e}]`)
        })
      }
    }, 800)
    return () => clearTimeout(h)
  }, [d, ok])

  const panggilPulih = useCallback(async (body: any) => {
    const tk = (await sb!.auth.getSession()).data.session?.access_token
    const r = await fetch('/api/pulihkan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tk}` },
      body: JSON.stringify(body),
    })
    return { ok: r.ok, j: (await r.json().catch(() => ({}))) as any }
  }, [])

  useEffect(() => {
    if (!sb || !uid) { setButuhKode(false); return }
    let on = true
    panggilPulih({ aksi: 'status' }).then(({ ok, j }) => {
      if (on && ok && j.ada === false) { setButuhKode(true); setKodeModal('tawar') }
    }).catch(() => {})
    return () => { on = false }
  }, [uid])

  const buatKode = async () => {
    setErrKode('')
    const { ok, j } = await panggilPulih({ aksi: 'buat' })
    if (ok && j.kode) { setKodePulih(j.kode); setKodeModal('tampil'); setButuhKode(false) }
    else {
      setErrKode(
        j.error === 'config'
          ? t('Fitur ini belum aktif: tambahkan SUPABASE_SERVICE_ROLE_KEY di Vercel dan jalankan SQL tabel recovery, lalu deploy ulang.')
          : `${t('Gagal membuat kode pemulihan')}${j.detail ? ` (${j.detail})` : ''}`,
      )
    }
  }

  const refresh = useCallback(async () => {
    setLoad(true)
    setCache(p => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== 'gagal')))
    const cur = ref.current
    const wl = ambilWatchlist(cur)
    const kode = Array.from(
      new Set([
        ...cur.saham.map(a => a.kode),
        ...wl.filter(w => w.kelas === 'saham').map(w => w.simbol.toUpperCase()),
      ]),
    ).join(',')
    const ids = Array.from(
      new Set([
        ...cur.crypto.map(a => a.coinId),
        ...wl.filter(w => w.kelas === 'crypto').map(w => w.simbol.toLowerCase()),
      ]),
    ).join(',')
    const kodeUs = Array.from(
      new Set([
        ...(cur.ussaham || []).map(a => a.kode),
        ...wl.filter(w => w.kelas === 'ussaham').map(w => w.simbol.toUpperCase()),
      ]),
    ).join(',')
    const mt = Array.from(
      new Set([
        ...cur.forex.map(a => a.mata),
        ...wl.filter(w => w.kelas === 'forex').map(w => w.simbol.toUpperCase()),
        ...((cur.ussaham || []).length || ambilKas(cur).some(k => k.mata === 'USD') ? ['USD'] : []),
      ]),
    ).join(',')
    const butuhEmas = cur.emas.length > 0 || wl.some(w => w.kelas === 'emas')

    const [s, c, f, u] = await Promise.all([
      kode ? fetch(`/api/saham?kode=${kode}`).then(r => r.json()).catch(() => null) : Promise.resolve(null),
      ids ? fetch(`/api/crypto?ids=${ids}`).then(r => r.json()).catch(() => null) : Promise.resolve(null),
      mt || butuhEmas ? fetch(`/api/forex?mata=${mt}${butuhEmas ? '&emas=1' : ''}`).then(r => r.json()).catch(() => null) : Promise.resolve(null),
      kodeUs ? fetch(`/api/ussaham?kode=${encodeURIComponent(kodeUs)}`).then(r => r.json()).catch(() => null) : Promise.resolve(null),
    ])
    const now = new Date().toISOString()
    const uOk = u?.harga && Object.keys(u.harga).length > 0
    const sOk = s?.harga && Object.keys(s.harga).length > 0
    const cOk = c?.harga && Object.keys(c.harga).length > 0
    const fOk = f?.harga && Object.keys(f.harga).length > 0
    setD(p => ({
      ...p,
      harga: {
        saham: { ...p.harga.saham, ...(s?.harga || {}) },
        us: { ...(p.harga.us || {}), ...(u?.harga || {}) },
        crypto: { ...p.harga.crypto, ...(c?.harga || {}) },
        forex: { ...p.harga.forex, ...(f?.harga || {}) },
        emas: f?.emas || p.harga.emas || 0,
        kurs: f?.harga?.USD || c?.kurs || p.harga.kurs,
        waktu: {
          saham: sOk ? now : p.harga.waktu.saham,
          us: uOk ? now : p.harga.waktu.us,
          crypto: cOk ? now : p.harga.waktu.crypto,
          forex: fOk ? now : p.harga.waktu.forex,
        },
      },
    }))
    const bad = [
      ...(s?.gagal || []),
      ...(u?.gagal || []),
      ...(kodeUs && !u ? ['saham AS'] : []),
      ...(f?.gagal || []),
      ...(mt && !f ? ['forex'] : []),
      ...(kode && !s ? ['saham'] : []),
      ...(ids && !cOk ? ['crypto'] : []),
    ]
    setMsg(bad.length ? `${t('Gagal mengambil harga')}: ${bad.join(', ')}. ${t('Memakai harga terakhir yang tersimpan.')}` : '')
    setLoad(false)
  }, [])

  const cekHargaWatchlistItem = useCallback(async (k: KelasWatchlist, sym: string) => {
    if (k === 'saham') {
      const r = await fetch(`/api/saham?kode=${encodeURIComponent(sym)}`).then(x => x.json()).catch(() => null)
      if (r?.harga) setD(p => ({ ...p, harga: { ...p.harga, saham: { ...p.harga.saham, ...r.harga } } }))
    } else if (k === 'ussaham') {
      const r = await fetch(`/api/ussaham?kode=${encodeURIComponent(sym)}`).then(x => x.json()).catch(() => null)
      if (r?.harga) setD(p => ({ ...p, harga: { ...p.harga, us: { ...(p.harga.us || {}), ...r.harga } } }))
    } else if (k === 'crypto') {
      const r = await fetch(`/api/crypto?ids=${encodeURIComponent(sym)}`).then(x => x.json()).catch(() => null)
      if (r?.harga) setD(p => ({ ...p, harga: { ...p.harga, crypto: { ...p.harga.crypto, ...r.harga } } }))
    } else if (k === 'forex') {
      const r = await fetch(`/api/forex?mata=${encodeURIComponent(sym)}`).then(x => x.json()).catch(() => null)
      if (r?.harga) setD(p => ({ ...p, harga: { ...p.harga, forex: { ...p.harga.forex, ...r.harga } } }))
    } else if (k === 'emas') {
      const r = await fetch('/api/forex?emas=1').then(x => x.json()).catch(() => null)
      if (r?.emas) setD(p => ({ ...p, harga: { ...p.harga, emas: r.emas } }))
    }
  }, [])

  useEffect(() => { if (ok) refresh() }, [ok, refresh])
  useEffect(() => { if (!ok || !every) return; const id = setInterval(refresh, every * 60000); return () => clearInterval(id) }, [ok, every, refresh])

  const rows = useMemo(() => hitung(d, t), [d, t])

  const butuh = useMemo(() => {
    const o: { key: string; k: Kelas; s: string; dari: string }[] = []
    KELAS.forEach(k => {
      if (!dariApi(k)) return
      d[k].forEach((a: any) => {
        if (!a.tanggal || (k === 'emas' && a.hargaManual > 0)) return
        const key = kunciSeri(k, a)
        if (!o.some(x => x.key === key)) o.push({ key, k, s: simbolApi(k, a), dari: a.tanggal })
      })
    })
    return o
  }, [d.saham, d.ussaham, d.crypto, d.forex, d.emas])

  useEffect(() => {
    if (!ok) return
    butuh.forEach(n => {
      if (cache[n.key] || sedang.current.has(n.key)) return
      sedang.current.add(n.key)
      fetch(`/api/riwayat?k=${n.k}&s=${encodeURIComponent(n.s)}&dari=${n.dari}`)
        .then(r => r.json())
        .then(j => setCache(p => ({ ...p, [n.key]: Array.isArray(j.seri) && j.seri.length ? { m: j.seri, potong: !!j.terpotong } : 'gagal' })))
        .catch(() => setCache(p => ({ ...p, [n.key]: 'gagal' })))
        .finally(() => sedang.current.delete(n.key))
    })
  }, [ok, butuh, cache])

  const sum = (k: Kelas, f: 'modal' | 'nilai' | 'terima' | 'realisasi') => rows[k].reduce((a, r) => a + (r[f] || 0), 0)
  const total = KELAS.reduce((a, k) => a + sum(k, 'nilai'), 0)
  const modal = KELAS.reduce((a, k) => a + sum(k, 'modal'), 0)
  const pl = total - modal
  const terimaTotal = KELAS.reduce((a, k) => a + sum(k, 'terima'), 0)
  const realisasiTotal = KELAS.reduce((a, k) => a + sum(k, 'realisasi'), 0)
  const hasil = pl + terimaTotal + realisasiTotal
  // Stiker muncul bila Total hasil >= +10% (angka yang sama dengan persen di kartu Total hasil)
  const stikerNaik = modal > 0 && Math.round((hasil / modal) * 10000) / 100 >= 10

  const kasList = useMemo(() => ambilKas(d), [d])
  const totalKasIdr = useMemo(() => hitungTotalKasIDR(kasList, d.harga.kurs), [kasList, d.harga.kurs])

  const hist = useMemo(() => totalHarian(d, rows, cache, d.harga.kurs), [d, rows, cache])
  const seriPenuh = useMemo(() => {
    if (hist.seri.length < 2) return []
    const x = hist.seri.slice()
    const today = hariIni()
    const p = { t: today, v: total, m: modal }
    if (total > 0) {
      if (x[x.length - 1].t === today) x[x.length - 1] = p
      else x.push(p)
    }
    return x
  }, [hist, total, modal])

  const grafik = useMemo<{ t: string; v: number; m?: number }[]>(() => (seriPenuh.length > 1 ? ringkas(seriPenuh) : d.riwayat), [seriPenuh, d.riwayat])
  const incomeHarian = useMemo(() => penerimaanHarian(d, d.harga.kurs), [d])
  const pakaiHist = hist.seri.length > 1
  const tickTotal = (x: string) =>
    new Date(x + 'T00:00:00Z').toLocaleDateString(t('id-ID'), grafik.length > 180 ? { month: 'short', year: '2-digit', timeZone: 'UTC' } : { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const pilih = (k: Kelas) => { setTab(k); setKelasAkhir(k); setSubTab('dimiliki'); setFokus(null) }

  const pengingat = useMemo(() => {
    const out: { k: Kelas | 'watchlist'; id: string; nama: string; ket: string }[] = []
    KELAS.forEach(k => {
      const mapAset = new Map((d[k] as any[]).map(a => [a.id, a]))
      rows[k].forEach(r => {
        if (asetTerjual(k, mapAset.get(r.id))) return
        if (r.warn && r.info) out.push({ k, id: r.id, nama: r.nama, ket: r.info })
        else if (k === 'deposito' && r.sisaHari != null && r.sisaHari <= 14) {
          out.push({
            k,
            id: r.id,
            nama: r.nama,
            ket: r.sisaHari === 0 ? t('Jatuh tempo hari ini') : `${t('Jatuh tempo')} (${r.sisaHari} ${t('hari lagi')})`,
          })
        }
      })
    })
    ambilWatchlist(d).forEach(w => {
      const kini = hargaWatchlist(w, d)
      if (targetWatchlistTercapai(w, kini)) {
        const fmt = w.kelas === 'ussaham' ? `US$${w.targetHarga}` : rp(w.targetHarga)
        out.push({
          k: 'watchlist',
          id: w.id,
          nama: `🎯 ${w.nama}`,
          ket: `Target harga ${fmt} tercapai`,
        })
      }
    })
    return out
  }, [d, rows, t, asetTerjual])

  useEffect(() => {
    if (!ok || !total) return
    const today = hariIni()
    setD(p => {
      const l = p.riwayat[p.riwayat.length - 1]
      if (l?.t === today && Math.round(l.v) === Math.round(total) && Math.round(l.m ?? -1) === Math.round(modal)) return p
      return { ...p, riwayat: [...(l?.t === today ? p.riwayat.slice(0, -1) : p.riwayat), { t: today, v: total, m: modal }].slice(-730) }
    })
  }, [total, modal, ok])

  const kursAktif = mataTampil === 'IDR' ? 1 : kursMap[mataTampil]
  const mataAktif = kursAktif ? mataTampil : 'IDR'
  const faktor = kursAktif ? 1 / kursAktif : 1
  const M = (n: number, asli = false) => {
    const idr = asli || mataAktif === 'IDR'
    return hide ? `${idr ? 'Rp' : mataAktif} ••••••` : idr ? rp(n) : new Intl.NumberFormat(t('id-ID'), { style: 'currency', currency: mataAktif }).format(n * faktor)
  }

  const sinkronKasDariTransaksi = (
    stateD: Data,
    k: Kelas,
    namaAset: string,
    jenisTrx: 'beli' | 'jual',
    nilaiTransaksi: number,
    mataTrx: 'IDR' | 'USD',
    tanggalTrx: string,
  ): Data => {
    if (!ambilAutoSyncKas(stateD) || !(nilaiTransaksi > 0)) return stateD
    const daftarAkun = ambilKas(stateD)
    if (!daftarAkun.length) return stateD
    const akunCocok = daftarAkun.find(a => a.mata === mataTrx) || daftarAkun[0]
    const jumlahKonversi =
      akunCocok.mata === mataTrx
        ? nilaiTransaksi
        : mataTrx === 'USD'
          ? nilaiTransaksi * (stateD.harga.kurs || 16000)
          : nilaiTransaksi / (stateD.harga.kurs || 16000)

    const saldoBaru =
      jenisTrx === 'beli'
        ? Math.max(0, akunCocok.saldo - jumlahKonversi)
        : akunCocok.saldo + jumlahKonversi

    const kasBerikut = daftarAkun.map(a =>
      a.id === akunCocok.id ? { ...a, saldo: saldoBaru } : a,
    )
    const mutasiBaru: MutasiKas = {
      id: Math.random().toString(36).slice(2) + Date.now().toString(36),
      akunId: akunCocok.id,
      akunNama: akunCocok.nama,
      tanggal: tanggalTrx || hariIni(),
      jenis: jenisTrx === 'beli' ? 'keluar' : 'masuk',
      jumlah: jumlahKonversi,
      mata: akunCocok.mata,
      keterangan: `${jenisTrx === 'beli' ? 'Beli' : 'Jual'} ${namaAset} (${t(NAMA[k])})`,
    }

    return {
      ...stateD,
      kas: kasBerikut,
      mutasiKas: [mutasiBaru, ...ambilMutasiKas(stateD)].slice(0, 200),
    } as DataEkstra
  }

  const simpanAset = (o: any) => {
    const k = form!.k
    const sudahAda = (d[k] as any[]).some(a => a.id === o.id)
    setD(p => {
      let berikut: Data = {
        ...p,
        [k]: sudahAda ? (p[k] as any[]).map(a => (a.id === o.id ? o : a)) : [...(p[k] as any[]), o],
      }
      if (!sudahAda && punyaTrx(k)) {
        const trxList = daftarTrx(k, o)
        const awal = trxList[0]
        if (awal) {
          const mataTrx: 'IDR' | 'USD' = k === 'ussaham' || (k === 'crypto' && o.mata === 'USD') ? 'USD' : 'IDR'
          const labelAset = String(o.kode || o.simbol || o.nama || o.mata || o.jenis || t(NAMA[k]))
          berikut = sinkronKasDariTransaksi(
            berikut,
            k,
            labelAset,
            awal.jenis || 'beli',
            awal.jumlah * awal.harga,
            mataTrx,
            awal.tanggal,
          )
        }
      }
      return berikut
    })
    if (asetTerjual(k, o)) setSubTab('terjual')
    else setSubTab('dimiliki')
    setForm(null)
    setTimeout(refresh, 0)
  }

  const simpanTrx = (x: Trx) => {
    if (!formTrx) return
    const { k, aid, tid } = formTrx
    let jadiTerjual = false
    setD(p => {
      let namaAset = ''
      let mataTrx: 'IDR' | 'USD' = 'IDR'
      let berikut: Data = {
        ...p,
        [k]: (p[k] as any[]).map(a => {
          if (a.id !== aid) return a
          namaAset = String(a.kode || a.simbol || a.nama || a.mata || a.jenis || t(NAMA[k]))
          if (k === 'ussaham' || (k === 'crypto' && a.mata === 'USD')) mataTrx = 'USD'
          const l = daftarTrx(k, a)
          const hasilAset = terapkan(k, a, tid ? l.map(y => (y.id === tid ? x : y)) : [...l, x])
          jadiTerjual = asetTerjual(k, hasilAset)
          return hasilAset
        }),
      }
      if (!tid && namaAset) {
        berikut = sinkronKasDariTransaksi(
          berikut,
          k,
          namaAset,
          x.jenis || 'beli',
          x.jumlah * x.harga,
          mataTrx,
          x.tanggal,
        )
      }
      return berikut
    })
    setSubTab(jadiTerjual ? 'terjual' : 'dimiliki')
    setFokus(aid)
    setFormTrx(null)
  }

  const simpanImporMassal = (k: Kelas, asetId: string | null, simbolBaru: string, transaksiBaru: Trx[]) => {
    setD(p => {
      const list = [...(p[k] as any[])]
      if (asetId) {
        return {
          ...p,
          [k]: list.map(a => (a.id === asetId ? terapkan(k, a, [...daftarTrx(k, a), ...transaksiBaru]) : a)),
        }
      }
      const idBaru = Math.random().toString(36).slice(2) + Date.now().toString(36)
      const awal = transaksiBaru[0]
      const base: any = { id: idBaru, tanggal: awal.tanggal, [KUNCI[k].q]: 0, [KUNCI[k].h]: 0 }
      if (k === 'saham') base.kode = simbolBaru
      else if (k === 'ussaham') { base.kode = simbolBaru; base.jenis = 'Saham' }
      else if (k === 'reksa') { base.nama = simbolBaru; base.jenis = 'Pasar uang'; base.navTerbaru = awal.harga; base.tglNav = awal.tanggal }
      else if (k === 'crypto') { base.coinId = simbolBaru.toLowerCase(); base.simbol = simbolBaru; base.mata = 'IDR' }
      else if (k === 'forex') base.mata = simbolBaru
      else if (k === 'emas') { base.jenis = 'Emas batangan'; base.hargaManual = 0 }
      return { ...p, [k]: [...list, terapkan(k, base, transaksiBaru)] }
    })
    setTimeout(refresh, 0)
  }

  const hapusTrx = (k: Kelas, aid: string, tid: string) =>
    setD(p => ({
      ...p,
      [k]: (p[k] as any[]).map(a => {
        if (a.id !== aid) return a
        const l = daftarTrx(k, a)
        if (l.length <= 1) return a
        const sisa = l.filter(y => y.id !== tid)
        return ringkasTrx(sisa).valid ? terapkan(k, a, sisa) : a
      }),
    }))

  const simpanTerima = (x: Terima) => {
    if (!formTerima) return
    const { k, aid, tid } = formTerima
    setD(p => ({
      ...p,
      [k]: (p[k] as any[]).map(a => {
        if (a.id !== aid) return a
        const l: Terima[] = Array.isArray(a.penerimaan) ? a.penerimaan : []
        return { ...a, penerimaan: tid ? l.map(y => (y.id === tid ? x : y)) : [...l, x] }
      }),
    }))
    setFokus(aid)
    setFormTerima(null)
  }

  const hapusTerima = (k: Kelas, aid: string, tid: string) =>
    setD(p => ({
      ...p,
      [k]: (p[k] as any[]).map(a => (a.id === aid ? { ...a, penerimaan: (a.penerimaan || []).filter((y: Terima) => y.id !== tid) } : a)),
    }))

  const hapus = (k: Kelas) => (id: string) => setD(p => ({ ...p, [k]: (p[k] as any[]).filter(a => a.id !== id) }))

  const ket: Record<Kelas, string> = {
    saham: `${t('harga diperbarui')} ${jam(d.harga.waktu.saham, t)}, ${t('tertunda ±10-15 menit')}`,
    reksa: t('NAV manual'),
    crypto: `${t('harga diperbarui')} ${jam(d.harga.waktu.crypto, t)}`,
    ussaham: `${t('harga diperbarui')} ${jam(d.harga.waktu.us, t)}, ${t('USD dikonversi dengan kurs terbaru')}`,
    forex: `${t('kurs diperbarui')} ${jam(d.harga.waktu.forex, t)}`,
    emas: t('harga emas dunia, bisa beda dari harga toko'),
    properti: t('estimasi manual'),
    deposito: t('dihitung harian'),
  }

  const donut = KELAS.map(k => ({ k, name: t(NAMA[k]), value: sum(k, 'nilai') })).filter(x => x.value > 0)
  const kelasTab: Kelas | null = KELAS.includes(tab as Kelas) ? (tab as Kelas) : null
  const fAset = kelasTab && fokus ? (d[kelasTab] as any[]).find(a => a.id === fokus) : undefined
  const fBaris = kelasTab && fAset ? rows[kelasTab].find(r => r.id === fAset.id) : undefined

  const { rowsDimiliki, rowsTerjual } = useMemo(() => {
    if (!kelasTab) return { rowsDimiliki: [], rowsTerjual: [] }
    const mapAset = new Map((d[kelasTab] as any[]).map(a => [a.id, a]))
    const dimiliki: typeof rows[Kelas] = []
    const terjual: typeof rows[Kelas] = []
    rows[kelasTab].forEach(r => {
      const a = mapAset.get(r.id)
      if (a && asetTerjual(kelasTab, a)) terjual.push(r)
      else dimiliki.push(r)
    })
    return { rowsDimiliki: dimiliki, rowsTerjual: terjual }
  }, [kelasTab, d, rows, asetTerjual])

  const realisasiKelasTerjual = useMemo(
    () => rowsTerjual.reduce((a, r) => a + (r.realisasi || 0), 0),
    [rowsTerjual],
  )

  const sahamTick = useMemo(() => Array.from(new Set([...d.saham.map(a => a.kode), 'BBCA', 'BBRI', 'BMRI', 'BBNI', 'TLKM', 'ASII', 'GOTO', 'ANTM'])).slice(0, 20), [d.saham])
  const usTick = useMemo(() => Array.from(new Set([...(d.ussaham || []).map(a => a.kode), 'AAPL', 'MSFT', 'NVDA', 'TSLA', 'VOO'])).slice(0, 10), [d.ussaham])
  const mataTick = useMemo(() => Array.from(new Set([...(d.forex || []).map(a => a.mata), 'USD', 'EUR', 'SGD', 'JPY'])).slice(0, 8), [d.forex])
  const punyaChart = useMemo((): Pil[] => {
    const l: Pil[] = [
      ...d.saham.map((a): Pil => ({ j: 'saham', s: a.kode, n: a.kode })),
      ...(d.ussaham || []).map((a): Pil => ({ j: 'ussaham', s: a.kode, n: a.kode })),
      ...d.crypto.map((a): Pil => ({ j: 'crypto', s: a.coinId, n: a.simbol })),
      ...(d.forex || []).map((a): Pil => ({ j: 'forex', s: a.mata, n: `${a.mata}/IDR` })),
      ...((d.emas || []).length ? [{ j: 'emas', s: '', n: 'Emas' } as Pil] : []),
    ]
    return l.filter((x, i) => l.findIndex(y => y.j === x.j && y.s === x.s) === i)
  }, [d.saham, d.ussaham, d.crypto, d.forex, d.emas])

  useEffect(() => {
    if (mataTampil === 'IDR') { setKursGagal(false); return }
    let batal = false
    const muatKurs = () =>
      fetch(`/api/forex?mata=${mataTampil}`)
        .then(r => r.json())
        .then(j => {
          if (batal) return
          const v = j?.harga?.[mataTampil]
          if (typeof v === 'number' && v > 0) { setKursMap(m => ({ ...m, [mataTampil]: v })); setKursGagal(false) }
          else setKursGagal(true)
        })
        .catch(() => { if (!batal) setKursGagal(true) })
    setKursGagal(false)
    muatKurs()
    const id = setInterval(muatKurs, 10 * 60 * 1000)
    return () => { batal = true; clearInterval(id) }
  }, [mataTampil])

  const asetDatar = useMemo(() => KELAS.flatMap(k => rows[k].map(r => ({ nama: r.nama, k, nilai: r.nilai }))), [rows])
  const sapaan = sb ? namaSapaan(user?.email) : ''

  if (sb && cek) return null
  if ((!sb || !user) && layar === 'awal') {
    return (
      <Awal
        t={t}
        lang={lang}
        setLang={pilihBahasa}
        lokal={!sb}
        onMasuk={() => { setDaftarAwal(false); setLayar('masuk') }}
        onDaftar={() => { setDaftarAwal(true); setLayar('masuk') }}
      />
    )
  }
  if (sb && !user) return <Masuk t={t} lang={lang} setLang={pilihBahasa} daftarAwal={daftarAwal} onKembali={() => setLayar('awal')} />

  return (
    <div className="mx-auto max-w-7xl px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pb-14">
      {/* Header Minimalis */}
      <header ref={headerRef} className="no-print sticky top-0 z-20 -mx-4 border-b border-slate-200/80 bg-stone-50/90 px-4 py-3 backdrop-blur-md transition-colors duration-200 dark:border-slate-800/80 dark:bg-slate-950/90">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <div>
              <h1 className="text-base font-bold tracking-tight sm:text-lg">
                Buat Masa Depan<sup className="text-[10px]">™</sup>
              </h1>
              {sapaan && <p className="text-[11px] text-slate-500">{t('Halo')}, {sapaan}</p>}
            </div>

            {/* Navigasi Utama Desktop */}
            <nav className="hidden items-center gap-1 rounded-xl bg-slate-200/60 p-1 dark:bg-slate-900 md:flex">
              <button
                onClick={() => { setTab('ringkasan'); setFokus(null) }}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                  tab === 'ringkasan'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {t('Ringkasan total')}
              </button>
              <button
                onClick={() => { setFokus(null); if (!kelasTab) pilih(kelasAkhir) }}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                  kelasTab
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {t('Investasi')}
              </button>
            </nav>
          </div>

          {/* Kontrol Ringkas */}
          <div className="relative flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              className="btn !px-2.5 !py-1.5 text-xs"
              title={hide ? t('Tampilkan nominal') : t('Sembunyikan nominal')}
              onClick={() => { setHide(!hide); localStorage.setItem('pt-hide', hide ? '0' : '1') }}
            >
              {hide ? '👁️‍🗨️' : '👁️'}
              <span className="hidden sm:inline">{hide ? t('Tampilkan nominal') : t('Sembunyikan nominal')}</span>
            </button>

            <button
              type="button"
              className="btn-p !px-3 !py-1.5 text-xs"
              onClick={refresh}
              disabled={load}
            >
              <span className={load ? 'animate-spin' : ''}>↻</span>
              <span className="hidden sm:inline">{load ? t('Memuat…') : t('Refresh sekarang')}</span>
            </button>

            <button
              type="button"
              className="btn !px-2.5 !py-1.5 text-xs"
              onClick={() => setSetelanBuka(!setelanBuka)}
              aria-expanded={setelanBuka}
            >
              ⚙️ <span className="hidden sm:inline">{t('Pengaturan')}</span>
            </button>
          </div>
        </div>

        {/* Pil Sub-kelas Aset */}
        {kelasTab && (
          <nav className="animate-fade-in mt-2.5 flex gap-1.5 overflow-x-auto border-t border-slate-200/70 pt-2.5 no-scrollbar dark:border-slate-800/70">
            {KELAS.map(k => {
              const jml = (d[k] || []).filter((a: any) => !asetTerjual(k, a)).length
              return (
                <button
                  key={k}
                  onClick={() => pilih(k)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all duration-200 active:scale-95 ${
                    tab === k
                      ? 'bg-slate-900 text-white shadow-sm dark:bg-slate-100 dark:text-slate-900'
                      : 'bg-slate-200/60 text-slate-600 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{t(NAMA[k])}</span>
                  {jml > 0 && <span className="opacity-75">({jml})</span>}
                </button>
              )
            })}
          </nav>
        )}
      </header>

      {msg && <p className="animate-fade-in mt-3 rounded-2xl bg-amber-100/80 p-3 text-sm text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">{msg}</p>}
      {sb && butuhKode && !kodeModal && (
        <p className="animate-fade-in mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-amber-100/80 p-3 text-sm text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
          {t('Akunmu belum punya kode pemulihan. Tanpa itu, kata sandi yang lupa tidak bisa dipulihkan.')}
          <button className="font-semibold underline" onClick={() => setKodeModal('tawar')}>{t('Buat sekarang')}</button>
        </p>
      )}

      {(tab === 'ringkasan' || tab === 'rebalancing' || tab === 'analisis' || tab === 'perencanaan' || tab === 'kas' || !!kelasTab) && mataTampil !== 'IDR' && (
        <p className={`animate-fade-in mt-3 text-xs ${kursAktif || !kursGagal ? 'text-slate-500' : 'text-amber-700 dark:text-amber-400'}`}>
          {kursAktif
            ? `${t('Nilai dikonversi dari rupiah dengan kurs')} 1 ${mataTampil} = ${rp(kursAktif)} (${t('kurs tengah')}).`
            : kursGagal
              ? `${t('Kurs')} ${mataTampil} ${t('gagal dimuat, nilai sementara ditampilkan dalam rupiah.')}`
              : t('Memuat kurs…')}
        </p>
      )}

      <div className={`mt-4 transition-all duration-300 ${kelasTab ? '' : `grid gap-4 ${rail ? 'lg:grid-cols-[minmax(0,1fr)_13rem]' : 'lg:grid-cols-[minmax(0,1fr)_3.5rem]'}`}`}>
        <div className="min-w-0">
          <div key={tab} className="animate-view-enter">
            {tab === 'ringkasan' ? (
              <main className="space-y-4">
                {pengingat.length > 0 && (
                  <div className="rounded-2xl border border-amber-300/80 bg-amber-50/80 p-3.5 text-sm text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
                    <p className="text-xs font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                      {t('Perhatian & pengingat')} ({pengingat.length} {t('perlu perhatian')})
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {pengingat.slice(0, 6).map(p => (
                        <button
                          key={`${p.k}-${p.id}`}
                          type="button"
                          onClick={() => {
                            if (p.k === 'watchlist') {
                              setTab('watchlist')
                              setFokus(null)
                            } else {
                              setTab(p.k)
                              setKelasAkhir(p.k)
                              setSubTab('dimiliki')
                              setFokus(p.id)
                            }
                          }}
                          className="rounded-xl border border-amber-400/60 bg-white/90 px-3 py-1.5 text-left text-xs shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow active:translate-y-0 dark:border-amber-700 dark:bg-slate-900/90"
                        >
                          <b>{p.nama}</b> · <span className="text-slate-600 dark:text-slate-400">{p.ket}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Kartu Metrik Utama */}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className={`${card} hover:-translate-y-0.5 hover:shadow-md`}>
                    <p className="text-xs font-medium text-slate-500">{t('Total nilai')} Investasi</p>
                    <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">{M(total)}</p>
                    {totalKasIdr > 0 && (
                      <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                        + Kas & RDN = <b className="text-slate-700 dark:text-slate-300">{M(total + totalKasIdr)}</b>
                      </p>
                    )}
                  </div>
                  <div className={`${card} hover:-translate-y-0.5 hover:shadow-md`}>
                    <p className="text-xs font-medium text-slate-500">{t('Total modal')}</p>
                    <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">{M(modal)}</p>
                  </div>
                  <div className={`${card} hover:-translate-y-0.5 hover:shadow-md`}>
                    <div className="flex items-baseline justify-between">
                      <p className="text-xs font-medium text-slate-500">{t('Total hasil')}</p>
                      <span className={`text-xs font-semibold tabular-nums ${warna(hasil)}`}>{pct(modal ? (hasil / modal) * 100 : 0)}</span>
                    </div>
                    <p className={`mt-1 text-2xl font-bold tracking-tight tabular-nums ${warna(hasil)}`}>{M(hasil)}</p>
                    <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                      {t('Selisih harga')} {M(pl)} · {t('Penerimaan')} {M(terimaTotal)}
                      {realisasiTotal !== 0 && ` · ${t('terealisasi')} ${M(realisasiTotal)}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('kas')}
                    className={`${card} text-left hover:-translate-y-0.5 hover:border-emerald-500/50 hover:shadow-md`}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-medium text-slate-500">Saldo Kas & RDN</p>
                      <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Kelola →</span>
                    </div>
                    <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">{M(totalKasIdr)}</p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {kasList.length > 0 ? `${kasList.length} akun RDN / dompet aktif` : 'Klik untuk mencatat saldo RDN'}
                    </p>
                  </button>
                </div>

                {/* Grafik Pertumbuhan Nilai */}
                <div className={card}>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-semibold">{t('Riwayat nilai total')}</h2>
                    <button type="button" className="btn !py-1 text-xs" onClick={() => setCetakPdf(true)}>
                      📄 {t('Ekspor Laporan PDF')}
                    </button>
                  </div>
                  {grafik.length > 1 ? (
                    <div className="h-72">
                      <ResponsiveContainer>
                        <ComposedChart data={grafik}>
                          <XAxis dataKey="t" tick={{ fontSize: 11 }} tickFormatter={tickTotal} minTickGap={40} />
                          <YAxis hide domain={['auto', 'auto']} />
                          <Tooltip
                            formatter={(v: number) => M(v)}
                            labelFormatter={(x: string) => new Date(x + 'T00:00:00Z').toLocaleDateString(t('id-ID'), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}
                          />
                          <Legend verticalAlign="top" height={28} iconType="plainline" />
                          <Area name={t('Total nilai')} dataKey="v" type="monotone" stroke="#059669" strokeWidth={2} fill="#05966926" />
                          <Line name={t('Total modal')} dataKey="m" type="stepAfter" stroke="#64748b" strokeWidth={2} strokeDasharray="5 4" dot={false} connectNulls />
                        </ComposedChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="py-10 text-center text-sm text-slate-500">{t('Grafik muncul setelah aplikasi dibuka di lebih dari satu hari.')}</p>
                  )}
                  {grafik.length > 1 && <p className="mt-2 text-xs text-slate-500">{t('Garis total nilai di atas garis total modal berarti untung; di bawahnya berarti rugi.')}</p>}
                  {pakaiHist && (
                    <p className="mt-1 text-xs text-slate-500">
                      {t('Dihitung dari tanggal beli tiap aset memakai harga historis.')}
                      {hist.tanpaData > 0 && ` ${t('Aset tanpa data harga historis dihitung sebesar modal.')}`}
                      {butuh.some(n => !cache[n.key]) && ` ${t('Memuat riwayat harga…')}`}
                    </p>
                  )}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className={card}>
                    <h2 className="mb-2 font-semibold">{t('Alokasi aset')}</h2>
                    {donut.length ? (
                      <>
                        <div className="h-52">
                          <ResponsiveContainer>
                            <PieChart>
                              <Pie data={donut} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
                                {donut.map(x => <Cell key={x.k} fill={WARNA[x.k]} />)}
                              </Pie>
                              <Tooltip formatter={(v: number) => M(v)} />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>
                        <ul className="mt-2 space-y-1.5 text-sm">
                          {donut.map(x => (
                            <li key={x.k} className="flex justify-between">
                              <span><i className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: WARNA[x.k] }} />{x.name}</span>
                              <span className="tabular-nums font-medium">{((x.value / total) * 100).toFixed(1)}%</span>
                            </li>
                          ))}
                        </ul>
                      </>
                    ) : (
                      <p className="py-10 text-center text-sm text-slate-500">{t('Belum ada data. Tambahkan aset atau muat data contoh di bawah.')}</p>
                    )}
                  </div>

                  <div className={card}>
                    <h2 className="mb-2 font-semibold">{t('Per kelas aset')}</h2>
                    <ul className="divide-y divide-slate-200/80 text-sm dark:divide-slate-800">
                      {KELAS.map(k => (
                        <li key={k} className="flex items-center justify-between py-2.5 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                          <div>
                            <button type="button" onClick={() => pilih(k)} className="font-medium transition-colors hover:text-emerald-600 hover:underline dark:hover:text-emerald-400">
                              {t(NAMA[k])}
                            </button>
                            <span className="block text-[11px] text-slate-500">{ket[k]}</span>
                          </div>
                          <span className="tabular-nums font-semibold">{M(sum(k, 'nilai'))}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Data, Impor & Backup */}
                <div className={card}>
                  <h2 className="mb-2.5 font-semibold">{t('Data dan backup')}</h2>
                  <div className="flex flex-wrap gap-2">
                    <button className="btn-p" onClick={() => setImporModal({})}>{t('Impor CSV / Excel')} / PDF</button>
                    <button className="btn" onClick={() => setCetakPdf(true)}>{t('Ekspor Laporan PDF')}</button>
                    <button className="btn" onClick={() => ekspor(d)}>{t('Ekspor JSON')}</button>
                    <button className="btn" onClick={() => fileRef.current?.click()}>{t('Impor JSON')}</button>
                    <button className="btn" onClick={() => confirm(t('Ganti semua data dengan data contoh?')) && setD(contoh())}>{t('Muat data contoh')}</button>
                    <button className="btn text-red-600" onClick={() => confirm(t('Hapus semua data portofolio? Ekspor dulu jika perlu.')) && setD(kosong())}>{t('Hapus semua data')}</button>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="application/json"
                      className="hidden"
                      onChange={async e => {
                        const f = e.target.files?.[0]
                        if (!f) return
                        try { setD(await impor(f)); setMsg('') } catch (x: any) { setMsg(x.message || t('Gagal membaca file')) }
                        e.target.value = ''
                      }}
                    />
                  </div>
                  <p className="mt-2.5 text-xs text-slate-500">
                    {t(sb ? 'Data tersimpan di akunmu. Ekspor JSON tetap berguna sebagai cadangan.' : 'Data tersimpan hanya di browser ini. Ekspor secara berkala sebagai cadangan.')}
                  </p>
                </div>
              </main>
            ) : tab === 'kas' ? (
              <main>
                <KasRdn
                  d={d}
                  kurs={d.harga.kurs}
                  M={M}
                  t={t}
                  onSimpanKas={(kas: AkunKas[], mutasiKas: MutasiKas[], autoSyncKas: boolean) =>
                    setD(p => ({ ...(p as DataEkstra), kas, mutasiKas, autoSyncKas }))
                  }
                />
              </main>
            ) : tab === 'watchlist' ? (
              <main>
                <Watchlist
                  d={d}
                  t={t}
                  onSimpanWatchlist={(watchlist: ItemWatchlist[]) =>
                    setD(p => ({ ...(p as DataEkstra), watchlist }))
                  }
                  onCekHarga={cekHargaWatchlistItem}
                  onTambahKePorto={(k: Kelas) => {
                    pilih(k)
                    setForm({ k })
                  }}
                />
              </main>
            ) : tab === 'pendapatan' ? (
              <main>
                <PendapatanPeringkat
                  d={d}
                  rows={rows}
                  M={M}
                  t={t}
                  onBukaAset={(k: Kelas, id: string) => {
                    setTab(k)
                    setKelasAkhir(k)
                    setSubTab('dimiliki')
                    setFokus(id)
                  }}
                />
              </main>
            ) : tab === 'charts' ? (
              <main><Charts t={t} punya={punyaChart} /></main>
            ) : tab === 'rebalancing' ? (
              <main>
                <Rebalancing
                  t={t}
                  M={M}
                  faktor={faktor}
                  kode={mataAktif}
                  nilai={Object.fromEntries(KELAS.map(k => [k, sum(k, 'nilai')])) as Record<Kelas, number>}
                  target={d.target || {}}
                  nama={NAMA}
                  warna={WARNA}
                  onTarget={(k, v) => setD(p => { const tg = { ...(p.target || {}) }; if (v == null) delete tg[k]; else tg[k] = v; return { ...p, target: tg } })}
                  onSemua={v => setD(p => ({ ...p, target: v }))}
                />
              </main>
            ) : tab === 'performa' ? (
              <main><Performa t={t} seri={seriPenuh} income={incomeHarian} memuat={butuh.some(n => !cache[n.key])} /></main>
            ) : tab === 'kalender' ? (
              <main><Kalender t={t} /></main>
            ) : tab === 'analisis' ? (
              <main>
                <Analisis
                  t={t}
                  M={M}
                  faktor={faktor}
                  kode={mataAktif}
                  nilai={Object.fromEntries(KELAS.map(k => [k, sum(k, 'nilai')])) as Record<Kelas, number>}
                  aset={asetDatar}
                  target={d.target || {}}
                  nama={NAMA}
                  warna={WARNA}
                  onKeRebalancing={() => { setFokus(null); setTab('rebalancing') }}
                />
              </main>
            ) : tab === 'perencanaan' ? (
              <main>
                <Perencanaan
                  t={t}
                  M={M}
                  faktor={faktor}
                  kode={mataAktif}
                  totalPorto={KELAS.reduce((a, k) => a + sum(k, 'nilai'), 0)}
                  nama={NAMA}
                  warna={WARNA}
                />
              </main>
            ) : tab === 'kalkulator' ? (
              <main><KalkulatorForex t={t} /></main>
            ) : (
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
                <main className="min-w-0 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold">{t(NAMA[tab])}</h2>
                      {subTab === 'dimiliki' ? (
                        <p className="text-xs text-slate-500 tabular-nums">{t('Nilai')} {M(sum(tab, 'nilai'))} · {t('Modal')} {M(sum(tab, 'modal'))}</p>
                      ) : (
                        <p className="text-xs text-slate-500 tabular-nums">
                          {t('Realisasi')}: <span className={`font-semibold ${warna(realisasiKelasTerjual)}`}>{M(realisasiKelasTerjual)}</span>
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {punyaTrx(tab) && (
                        <button className="btn text-xs" onClick={() => setImporModal({ k: tab })}>
                          {t('Impor CSV / Excel')} / PDF
                        </button>
                      )}
                      <button className="btn-p" onClick={() => setForm({ k: tab })}>{t('Tambah')}</button>
                    </div>
                  </div>

                  {/* Sub-tab: Dimiliki vs Sudah dijual */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-900">
                      <button
                        type="button"
                        onClick={() => { setSubTab('dimiliki'); setFokus(null) }}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                          subTab === 'dimiliki'
                            ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        <span>{t('Dimiliki')}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums ${
                            subTab === 'dimiliki'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                              : 'bg-slate-300/70 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {rowsDimiliki.length}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setSubTab('terjual'); setFokus(null) }}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                          subTab === 'terjual'
                            ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        <span>{t('Sudah dijual')}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums ${
                            subTab === 'terjual'
                              ? 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
                              : 'bg-slate-300/70 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {rowsTerjual.length}
                        </span>
                      </button>
                    </div>
                  </div>

                  {fAset && fBaris && (
                    <RingkasanAset
                      key={fAset.id}
                      k={tab}
                      a={fAset}
                      r={fBaris}
                      cache={cache}
                      M={M}
                      t={t}
                      kurs={d.harga.kurs}
                      saldoKasIdr={totalKasIdr}
                      onClose={() => setFokus(null)}
                      onTambahTrx={() => setFormTrx({ k: tab, aid: fAset.id })}
                      onImporTrx={() => setImporModal({ k: tab, aid: fAset.id })}
                      onUbahTrx={tid => setFormTrx({ k: tab, aid: fAset.id, tid })}
                      onHapusTrx={tid => hapusTrx(tab, fAset.id, tid)}
                      onTambahTerima={() => setFormTerima({ k: tab, aid: fAset.id })}
                      onUbahTerima={tid => setFormTerima({ k: tab, aid: fAset.id, tid })}
                      onHapusTerima={tid => hapusTerima(tab, fAset.id, tid)}
                    />
                  )}

                  <div key={`${tab}-${subTab}`} className="animate-view-enter">
                    {subTab === 'terjual' && rowsTerjual.length === 0 ? (
                      <div className={`${card} py-10 text-center text-sm text-slate-500`}>
                        Belum ada aset yang sudah dijual habis di kategori ini.
                      </div>
                    ) : (
                      <Daftar
                        t={t}
                        rows={subTab === 'dimiliki' ? rowsDimiliki : rowsTerjual}
                        M={M}
                        onEdit={id => setForm({ k: tab, id })}
                        onDel={hapus(tab)}
                        fokus={fAset ? fokus : null}
                        onFokus={id => setFokus(id)}
                        bisaBeli={punyaTrx(tab)}
                        onBeli={id => setFormTrx({ k: tab, aid: id })}
                      />
                    )}
                  </div>
                </main>
                <Berita
                  q={topik(tab, lang, fAset)}
                  label={fAset && fBaris ? `${fBaris.nama} (${t(NAMA[tab])})` : `${t(NAMA[tab])} · ${t('berita umum')}`}
                  lang={lang}
                  t={t}
                />
              </div>
            )}
          </div>
        </div>
        <div className={kelasTab ? 'lg:hidden' : 'contents'}>
          <PanelFitur
            t={t}
            aktif={tab}
            onPilih={(id: FiturId) => { setFokus(null); setTab(id) }}
            buka={rail}
            onBuka={bukaRail}
            mobileBuka={mobileFitur}
            onMobileBuka={setMobileFitur}
            headerRef={headerRef}
          />
        </div>
      </div>

      {/* Modal Pop-up Pengaturan Modern */}
      {setelanBuka && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('Pengaturan')}
          className="no-print animate-fade-in fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={() => setSetelanBuka(false)}
        >
          <div
            className="animate-modal-pop w-full max-w-sm space-y-4 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-base leading-none">⚙️</span>
                <h2 className="text-base font-bold tracking-tight">{t('Pengaturan')}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSetelanBuka(false)}
                className="btn !px-2.5 !py-1 text-xs"
              >
                {t('Tutup')}
              </button>
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/60">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Tema tampilan</span>
              <TemaToggle t={t} />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block text-xs">
                <span className="mb-1 block font-medium text-slate-500">{t('Bahasa')}</span>
                <select className="!py-2 text-xs" value={lang} onChange={e => pilihBahasa(e.target.value as Lang)}>
                  <option value="id">Indonesia</option>
                  <option value="en">English</option>
                </select>
              </label>
              <label className="block text-xs">
                <span className="mb-1 block font-medium text-slate-500">{t('Mata uang')}</span>
                <select className="!py-2 text-xs" value={mataTampil} onChange={e => pilihMata(e.target.value)}>
                  {['IDR', 'USD', 'EUR', 'GBP', 'JPY', 'SGD', 'AUD', 'CNY', 'MYR', 'SAR', 'HKD', 'KRW', 'THB', 'CHF', 'CAD', 'NZD', 'INR', 'AED', 'PHP', 'TWD'].map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block text-xs">
              <span className="mb-1 block font-medium text-slate-500">Auto-refresh</span>
              <select className="!py-2 text-xs" value={every} onChange={e => setEvery(Number(e.target.value))}>
                <option value={0}>{t('Auto-refresh mati')}</option>
                <option value={1}>{t('Tiap 1 menit')}</option>
                <option value={5}>{t('Tiap 5 menit')}</option>
                <option value={15}>{t('Tiap 15 menit')}</option>
              </select>
            </label>

            {sb && (
              <div className="flex flex-col gap-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                {namaDari(user?.email) && (
                  <button className="btn w-full justify-start text-xs" onClick={() => { setSetelanBuka(false); setKodeModal('tawar') }}>
                    🔑 {t('Kode pemulihan')}
                  </button>
                )}
                <button className="btn w-full justify-start text-xs text-red-600" onClick={() => { setSetelanBuka(false); sb.auth.signOut(); setLayar('awal') }}>
                  🚪 {t('Keluar')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Navigasi Bawah Khusus Mobile / PWA */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-20 flex min-h-[calc(3.5rem+env(safe-area-inset-bottom))] items-stretch justify-around border-t border-slate-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/95 md:hidden">
        <button
          type="button"
          onClick={() => { setTab('ringkasan'); setFokus(null); setMobileFitur(false) }}
          className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-all duration-200 active:scale-95 ${
            tab === 'ringkasan' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'
          }`}
        >
          <span className={`text-base leading-none transition-transform duration-200 ${tab === 'ringkasan' ? 'scale-110' : ''}`}>📊</span>
          <span>{t('Ringkasan')}</span>
        </button>
        <button
          type="button"
          onClick={() => { setFokus(null); setMobileFitur(false); if (!kelasTab) pilih(kelasAkhir) }}
          className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-all duration-200 active:scale-95 ${
            kelasTab ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'
          }`}
        >
          <span className={`text-base leading-none transition-transform duration-200 ${kelasTab ? 'scale-110' : ''}`}>💼</span>
          <span>{t('Investasi')}</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileFitur(true)}
          className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-all duration-200 active:scale-95 ${
            !kelasTab && tab !== 'ringkasan' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'
          }`}
        >
          <span className={`text-base leading-none transition-transform duration-200 ${!kelasTab && tab !== 'ringkasan' ? 'scale-110' : ''}`}>🧰</span>
          <span>{t('Fitur & alat')}</span>
        </button>
      </nav>

      {ok && tab === 'ringkasan' && stikerNaik && (
        <img
          src="/cat-sticker.gif"
          alt=""
          aria-hidden="true"
          draggable={false}
          className="no-print pointer-events-none fixed right-3 z-10 h-20 w-20 select-none object-contain bottom-[calc(3.5rem+env(safe-area-inset-bottom)+0.5rem)] md:bottom-4 md:right-5 md:h-28 md:w-28"
        />
      )}

      {imporModal && (
        <ModalImporTrx
          d={d}
          kelasAwal={imporModal.k}
          asetTarget={imporModal.k && imporModal.aid ? { k: imporModal.k, id: imporModal.aid } : undefined}
          t={t}
          onImpor={simpanImporMassal}
          onClose={() => setImporModal(null)}
        />
      )}

      {cetakPdf && (
        <LaporanPdf
          d={d}
          rows={rows}
          seri={seriPenuh}
          total={total}
          modal={modal}
          hasil={hasil}
          terimaTotal={terimaTotal}
          realisasiTotal={realisasiTotal}
          namaUser={sapaan}
          M={M}
          t={t}
          onClose={() => setCetakPdf(false)}
        />
      )}

      {kodeModal && (
        <ModalKode
          t={t}
          mode={kodeModal}
          kode={kodePulih}
          err={errKode}
          butuh={butuhKode}
          username={namaDari(user?.email)}
          onBuat={buatKode}
          onTutup={() => { setKodeModal(null); setKodePulih(''); setErrKode('') }}
        />
      )}
      {pulihEmail && <SandiBaru t={t} onSelesai={() => setPulihEmail(false)} />}
      {formTerima && (() => {
        const a = (d[formTerima.k] as any[]).find(x => x.id === formTerima.aid)
        return a ? (
          <FormTerima
            k={formTerima.k}
            a={a}
            awal={formTerima.tid ? daftarTerima(a).find(x => x.id === formTerima.tid) : undefined}
            t={t}
            onSave={simpanTerima}
            onClose={() => setFormTerima(null)}
          />
        ) : null
      })()}
      {formTrx && (() => {
        const a = (d[formTrx.k] as any[]).find(x => x.id === formTrx.aid)
        return a ? (
          <FormTrx
            k={formTrx.k}
            a={a}
            awal={formTrx.tid ? daftarTrx(formTrx.k, a).find(x => x.id === formTrx.tid) : undefined}
            t={t}
            onSave={simpanTrx}
            onClose={() => setFormTrx(null)}
          />
        ) : null
      })()}
      {form && <Form t={t} k={form.k} awal={form.id ? (d[form.k] as any[]).find(a => a.id === form.id) : undefined} onSave={simpanAset} onClose={() => setForm(null)} />}
      <Ticker saham={sahamTick} us={usTick} mata={mataTick} t={t} />
      <footer className="no-print mt-10 text-center text-xs text-slate-500">
        {t('Harga bukan saran investasi dan bisa tertunda. Saham ±10-15 menit, NAV reksadana hanya diperbarui harian.')}
        <p className="mt-2 font-medium">Buat Masa Depan™ · Created by Dani · © {new Date().getFullYear()} Dani</p>
      </footer>
    </div>
  )
}'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, ComposedChart, Area, Line, Legend, XAxis, YAxis } from 'recharts'
import { Data, Kelas, Trx, Terima } from '@/lib/types'
import { muat, simpan, muatCloud, simpanCloud, kosong, ekspor, impor, contoh } from '@/lib/storage'
import { sb } from '@/lib/supabase'
import { tr, Lang } from '@/lib/i18n'
import { hitung, rp } from '@/lib/calc'
import { Awal } from './Awal'
import { Ticker } from './Ticker'
import { Kalender } from './Kalender'
import { Charts, Pil } from './Charts'
import { Rebalancing } from './Rebalancing'
import { Performa } from './Performa'
import { TemaToggle } from './tema'
import { PanelFitur, FiturId } from './PanelFitur'
import { Analisis } from './Analisis'
import { Perencanaan } from './Perencanaan'
import { KalkulatorForex } from './KalkulatorForex'
import { KasRdn } from './KasRdn'
import { Watchlist } from './Watchlist'
import { PendapatanPeringkat } from './PendapatanPeringkat'
import {
  AkunKas,
  DataEkstra,
  ItemWatchlist,
  KelasWatchlist,
  MutasiKas,
  ambilAutoSyncKas,
  ambilKas,
  ambilMutasiKas,
  ambilWatchlist,
  hargaWatchlist,
  hitungTotalKasIDR,
  targetWatchlistTercapai,
} from '@/lib/ekstra'
import { punyaTrx, daftarTrx, ringkasTrx, terapkan, KUNCI } from '@/lib/transaksi'
import { Cache, kunciSeri, dariApi, simbolApi, totalHarian, ringkas, hariIni } from '@/lib/seri'
import { namaDari, namaSapaan } from '@/lib/akun'
import { daftarTerima, penerimaanHarian } from '@/lib/penerimaan'
import { NAMA, WARNA, KELAS, Form, FormTrx, FormTerima } from './FormAset'
import { Berita, RingkasanAset, Daftar } from './AsetUI'
import { ModalKode, SandiBaru, Masuk } from './Auth'
import { ModalImporTrx } from './ImporTransaksi'
import { LaporanPdf } from './LaporanPdf'

const card = 'rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-900/[0.02] transition-all duration-200 dark:border-slate-800/80 dark:bg-slate-900'
const pct = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`
const warna = (n: number) => (n >= 0 ? 'text-emerald-600' : 'text-red-600')
const jam = (s: string | undefined, t: (x: string) => string) =>
  s ? new Date(s).toLocaleTimeString(t('id-ID'), { hour: '2-digit', minute: '2-digit' }) : t('belum pernah')

const topik = (k: Kelas, lang: Lang, a?: any): string => {
  const en = lang === 'en'
  if (!a) {
    return (
      en
        ? {
            saham: 'Indonesia stocks IDX',
            ussaham: 'US stock market Wall Street',
            reksa: 'Indonesia mutual funds',
            crypto: 'cryptocurrency price',
            forex: 'rupiah exchange rate',
            emas: 'gold price',
            properti: 'Indonesia property market',
            deposito: 'time deposit interest rates',
          }
        : {
            saham: 'saham IHSG',
            ussaham: 'saham Amerika Wall Street',
            reksa: 'reksadana',
            crypto: 'cryptocurrency harga',
            forex: 'kurs rupiah dolar',
            emas: 'harga emas',
            properti: 'harga properti',
            deposito: 'suku bunga deposito',
          }
    )[k]
  }
  if (k === 'saham') return `${a.kode} ${en ? 'stock' : 'saham'}`
  if (k === 'ussaham') return a.jenis === 'ETF' ? `${a.kode} ETF` : `${a.kode} ${en ? 'stock' : 'saham'}`
  if (k === 'reksa') return `${a.nama} ${en ? 'mutual fund' : 'reksadana'}`
  if (k === 'crypto') return `${a.coinId} crypto`
  if (k === 'forex') return en ? `${a.mata} IDR exchange rate` : `kurs ${a.mata} rupiah`
  if (k === 'emas') return en ? 'gold price' : 'harga emas'
  if (k === 'properti') return `${en ? 'property' : 'properti'} ${a.lokasi || a.jenis}`
  return `${en ? 'time deposit rate' : 'suku bunga deposito'} ${a.bank}`
}

export default function Home() {
  const [d, setD] = useState<Data>(kosong())
  const [ok, setOk] = useState(false)
  const [tab, setTab] = useState<'ringkasan' | FiturId | Kelas>('ringkasan')
  const [kelasAkhir, setKelasAkhir] = useState<Kelas>('saham')
  const [subTab, setSubTab] = useState<'dimiliki' | 'terjual'>('dimiliki')
  const [rail, setRail] = useState(true)
  const [mobileFitur, setMobileFitur] = useState(false)
  const [setelanBuka, setSetelanBuka] = useState(false)
  const [mataTampil, setMataTampil] = useState('IDR')
  const [kursMap, setKursMap] = useState<Record<string, number>>({})
  const [kursGagal, setKursGagal] = useState(false)
  const headerRef = useRef<HTMLElement>(null)
  const [layar, setLayar] = useState<'awal' | 'masuk'>('awal')
  const [daftarAwal, setDaftarAwal] = useState(false)
  const [formTrx, setFormTrx] = useState<{ k: Kelas; aid: string; tid?: string } | null>(null)
  const [formTerima, setFormTerima] = useState<{ k: Kelas; aid: string; tid?: string } | null>(null)
  const [imporModal, setImporModal] = useState<{ k?: Kelas; aid?: string } | null>(null)
  const [cetakPdf, setCetakPdf] = useState(false)
  const [kodeModal, setKodeModal] = useState<'tawar' | 'tampil' | null>(null)
  const [kodePulih, setKodePulih] = useState('')
  const [butuhKode, setButuhKode] = useState(false)
  const [errKode, setErrKode] = useState('')
  const [pulihEmail, setPulihEmail] = useState(false)
  const [fokus, setFokus] = useState<string | null>(null)
  const [cache, setCache] = useState<Cache>({})
  const sedang = useRef(new Set<string>())
  const [hide, setHide] = useState(false)
  const [form, setForm] = useState<{ k: Kelas; id?: string } | null>(null)
  const [load, setLoad] = useState(false)
  const [every, setEvery] = useState(0)
  const [msg, setMsg] = useState('')
  const ref = useRef(d)
  ref.current = d
  const fileRef = useRef<HTMLInputElement>(null)

  const [lang, setLang] = useState<Lang>('id')
  const [user, setUser] = useState<any>(null)
  const [cek, setCek] = useState(!!sb)
  const t = useMemo(() => tr(lang), [lang])
  const pilihBahasa = (l: Lang) => { setLang(l); localStorage.setItem('pt-lang', l) }
  const pilihMata = (m: string) => { setMataTampil(m); try { localStorage.setItem('pt-mata', m) } catch {} }
  const bukaRail = (b: boolean) => { setRail(b); try { localStorage.setItem('pt-rail', b ? '1' : '0') } catch {} }
  const uid = user?.id

  const asetTerjual = useCallback((k: Kelas, a: any) => {
    const qKey = (KUNCI as Record<string, { q: string } | undefined>)[k]?.q
    if (!qKey || !a) return false
    return Number(a[qKey] ?? 0) <= 1e-9
  }, [])

  useEffect(() => {
    setHide(localStorage.getItem('pt-hide') === '1')
    setRail(localStorage.getItem('pt-rail') !== '0')
    const mt = localStorage.getItem('pt-mata')
    if (mt) setMataTampil(mt)
    setLang(localStorage.getItem('pt-lang') === 'en' ? 'en' : 'id')
    if (!sb) { setD(muat()); setOk(true); return }
    sb.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setCek(false) })
    const { data: l } = sb.auth.onAuthStateChange((e, s) => {
      setUser(s?.user ?? null)
      if (e === 'PASSWORD_RECOVERY') setPulihEmail(true)
    })
    return () => l.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!setelanBuka) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSetelanBuka(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setelanBuka])

  useEffect(() => {
    if (!sb) return
    setOk(false)
    setD(kosong())
    if (uid) {
      muatCloud()
        .then(c => { setD(c || kosong()); setOk(true) })
        .catch((e: any) => { console.error(e); setMsg(`${t('Gagal membaca file')} [${e?.code || ''} ${e?.message || e}]`) })
    }
  }, [uid])

  useEffect(() => {
    if (!ok) return
    if (!sb) { simpan(d); return }
    const h = setTimeout(() => {
      if (uid) {
        simpanCloud(uid, d).catch((e: any) => {
          console.error(e)
          setMsg(`${t('Gagal menyimpan ke akun. Periksa koneksi.')} [${e?.code || ''} ${e?.message || e}]`)
        })
      }
    }, 800)
    return () => clearTimeout(h)
  }, [d, ok])

  const panggilPulih = useCallback(async (body: any) => {
    const tk = (await sb!.auth.getSession()).data.session?.access_token
    const r = await fetch('/api/pulihkan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tk}` },
      body: JSON.stringify(body),
    })
    return { ok: r.ok, j: (await r.json().catch(() => ({}))) as any }
  }, [])

  useEffect(() => {
    if (!sb || !uid) { setButuhKode(false); return }
    let on = true
    panggilPulih({ aksi: 'status' }).then(({ ok, j }) => {
      if (on && ok && j.ada === false) { setButuhKode(true); setKodeModal('tawar') }
    }).catch(() => {})
    return () => { on = false }
  }, [uid])

  const buatKode = async () => {
    setErrKode('')
    const { ok, j } = await panggilPulih({ aksi: 'buat' })
    if (ok && j.kode) { setKodePulih(j.kode); setKodeModal('tampil'); setButuhKode(false) }
    else {
      setErrKode(
        j.error === 'config'
          ? t('Fitur ini belum aktif: tambahkan SUPABASE_SERVICE_ROLE_KEY di Vercel dan jalankan SQL tabel recovery, lalu deploy ulang.')
          : `${t('Gagal membuat kode pemulihan')}${j.detail ? ` (${j.detail})` : ''}`,
      )
    }
  }

  const refresh = useCallback(async () => {
    setLoad(true)
    setCache(p => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== 'gagal')))
    const cur = ref.current
    const wl = ambilWatchlist(cur)
    const kode = Array.from(
      new Set([
        ...cur.saham.map(a => a.kode),
        ...wl.filter(w => w.kelas === 'saham').map(w => w.simbol.toUpperCase()),
      ]),
    ).join(',')
    const ids = Array.from(
      new Set([
        ...cur.crypto.map(a => a.coinId),
        ...wl.filter(w => w.kelas === 'crypto').map(w => w.simbol.toLowerCase()),
      ]),
    ).join(',')
    const kodeUs = Array.from(
      new Set([
        ...(cur.ussaham || []).map(a => a.kode),
        ...wl.filter(w => w.kelas === 'ussaham').map(w => w.simbol.toUpperCase()),
      ]),
    ).join(',')
    const mt = Array.from(
      new Set([
        ...cur.forex.map(a => a.mata),
        ...wl.filter(w => w.kelas === 'forex').map(w => w.simbol.toUpperCase()),
        ...((cur.ussaham || []).length || ambilKas(cur).some(k => k.mata === 'USD') ? ['USD'] : []),
      ]),
    ).join(',')
    const butuhEmas = cur.emas.length > 0 || wl.some(w => w.kelas === 'emas')

    const [s, c, f, u] = await Promise.all([
      kode ? fetch(`/api/saham?kode=${kode}`).then(r => r.json()).catch(() => null) : Promise.resolve(null),
      ids ? fetch(`/api/crypto?ids=${ids}`).then(r => r.json()).catch(() => null) : Promise.resolve(null),
      mt || butuhEmas ? fetch(`/api/forex?mata=${mt}${butuhEmas ? '&emas=1' : ''}`).then(r => r.json()).catch(() => null) : Promise.resolve(null),
      kodeUs ? fetch(`/api/ussaham?kode=${encodeURIComponent(kodeUs)}`).then(r => r.json()).catch(() => null) : Promise.resolve(null),
    ])
    const now = new Date().toISOString()
    const uOk = u?.harga && Object.keys(u.harga).length > 0
    const sOk = s?.harga && Object.keys(s.harga).length > 0
    const cOk = c?.harga && Object.keys(c.harga).length > 0
    const fOk = f?.harga && Object.keys(f.harga).length > 0
    setD(p => ({
      ...p,
      harga: {
        saham: { ...p.harga.saham, ...(s?.harga || {}) },
        us: { ...(p.harga.us || {}), ...(u?.harga || {}) },
        crypto: { ...p.harga.crypto, ...(c?.harga || {}) },
        forex: { ...p.harga.forex, ...(f?.harga || {}) },
        emas: f?.emas || p.harga.emas || 0,
        kurs: f?.harga?.USD || c?.kurs || p.harga.kurs,
        waktu: {
          saham: sOk ? now : p.harga.waktu.saham,
          us: uOk ? now : p.harga.waktu.us,
          crypto: cOk ? now : p.harga.waktu.crypto,
          forex: fOk ? now : p.harga.waktu.forex,
        },
      },
    }))
    const bad = [
      ...(s?.gagal || []),
      ...(u?.gagal || []),
      ...(kodeUs && !u ? ['saham AS'] : []),
      ...(f?.gagal || []),
      ...(mt && !f ? ['forex'] : []),
      ...(kode && !s ? ['saham'] : []),
      ...(ids && !cOk ? ['crypto'] : []),
    ]
    setMsg(bad.length ? `${t('Gagal mengambil harga')}: ${bad.join(', ')}. ${t('Memakai harga terakhir yang tersimpan.')}` : '')
    setLoad(false)
  }, [])

  const cekHargaWatchlistItem = useCallback(async (k: KelasWatchlist, sym: string) => {
    if (k === 'saham') {
      const r = await fetch(`/api/saham?kode=${encodeURIComponent(sym)}`).then(x => x.json()).catch(() => null)
      if (r?.harga) setD(p => ({ ...p, harga: { ...p.harga, saham: { ...p.harga.saham, ...r.harga } } }))
    } else if (k === 'ussaham') {
      const r = await fetch(`/api/ussaham?kode=${encodeURIComponent(sym)}`).then(x => x.json()).catch(() => null)
      if (r?.harga) setD(p => ({ ...p, harga: { ...p.harga, us: { ...(p.harga.us || {}), ...r.harga } } }))
    } else if (k === 'crypto') {
      const r = await fetch(`/api/crypto?ids=${encodeURIComponent(sym)}`).then(x => x.json()).catch(() => null)
      if (r?.harga) setD(p => ({ ...p, harga: { ...p.harga, crypto: { ...p.harga.crypto, ...r.harga } } }))
    } else if (k === 'forex') {
      const r = await fetch(`/api/forex?mata=${encodeURIComponent(sym)}`).then(x => x.json()).catch(() => null)
      if (r?.harga) setD(p => ({ ...p, harga: { ...p.harga, forex: { ...p.harga.forex, ...r.harga } } }))
    } else if (k === 'emas') {
      const r = await fetch('/api/forex?emas=1').then(x => x.json()).catch(() => null)
      if (r?.emas) setD(p => ({ ...p, harga: { ...p.harga, emas: r.emas } }))
    }
  }, [])

  useEffect(() => { if (ok) refresh() }, [ok, refresh])
  useEffect(() => { if (!ok || !every) return; const id = setInterval(refresh, every * 60000); return () => clearInterval(id) }, [ok, every, refresh])

  const rows = useMemo(() => hitung(d, t), [d, t])

  const butuh = useMemo(() => {
    const o: { key: string; k: Kelas; s: string; dari: string }[] = []
    KELAS.forEach(k => {
      if (!dariApi(k)) return
      d[k].forEach((a: any) => {
        if (!a.tanggal || (k === 'emas' && a.hargaManual > 0)) return
        const key = kunciSeri(k, a)
        if (!o.some(x => x.key === key)) o.push({ key, k, s: simbolApi(k, a), dari: a.tanggal })
      })
    })
    return o
  }, [d.saham, d.ussaham, d.crypto, d.forex, d.emas])

  useEffect(() => {
    if (!ok) return
    butuh.forEach(n => {
      if (cache[n.key] || sedang.current.has(n.key)) return
      sedang.current.add(n.key)
      fetch(`/api/riwayat?k=${n.k}&s=${encodeURIComponent(n.s)}&dari=${n.dari}`)
        .then(r => r.json())
        .then(j => setCache(p => ({ ...p, [n.key]: Array.isArray(j.seri) && j.seri.length ? { m: j.seri, potong: !!j.terpotong } : 'gagal' })))
        .catch(() => setCache(p => ({ ...p, [n.key]: 'gagal' })))
        .finally(() => sedang.current.delete(n.key))
    })
  }, [ok, butuh, cache])

  const sum = (k: Kelas, f: 'modal' | 'nilai' | 'terima' | 'realisasi') => rows[k].reduce((a, r) => a + (r[f] || 0), 0)
  const total = KELAS.reduce((a, k) => a + sum(k, 'nilai'), 0)
  const modal = KELAS.reduce((a, k) => a + sum(k, 'modal'), 0)
  const pl = total - modal
  const terimaTotal = KELAS.reduce((a, k) => a + sum(k, 'terima'), 0)
  const realisasiTotal = KELAS.reduce((a, k) => a + sum(k, 'realisasi'), 0)
  const hasil = pl + terimaTotal + realisasiTotal
  // Stiker muncul bila Total hasil >= +10% (angka yang sama dengan persen di kartu Total hasil)
  const stikerNaik = modal > 0 && Math.round((hasil / modal) * 10000) / 100 >= 10

  const kasList = useMemo(() => ambilKas(d), [d])
  const totalKasIdr = useMemo(() => hitungTotalKasIDR(kasList, d.harga.kurs), [kasList, d.harga.kurs])

  const hist = useMemo(() => totalHarian(d, rows, cache, d.harga.kurs), [d, rows, cache])
  const seriPenuh = useMemo(() => {
    if (hist.seri.length < 2) return []
    const x = hist.seri.slice()
    const today = hariIni()
    const p = { t: today, v: total, m: modal }
    if (total > 0) {
      if (x[x.length - 1].t === today) x[x.length - 1] = p
      else x.push(p)
    }
    return x
  }, [hist, total, modal])

  const grafik = useMemo<{ t: string; v: number; m?: number }[]>(() => (seriPenuh.length > 1 ? ringkas(seriPenuh) : d.riwayat), [seriPenuh, d.riwayat])
  const incomeHarian = useMemo(() => penerimaanHarian(d, d.harga.kurs), [d])
  const pakaiHist = hist.seri.length > 1
  const tickTotal = (x: string) =>
    new Date(x + 'T00:00:00Z').toLocaleDateString(t('id-ID'), grafik.length > 180 ? { month: 'short', year: '2-digit', timeZone: 'UTC' } : { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const pilih = (k: Kelas) => { setTab(k); setKelasAkhir(k); setSubTab('dimiliki'); setFokus(null) }

  const pengingat = useMemo(() => {
    const out: { k: Kelas | 'watchlist'; id: string; nama: string; ket: string }[] = []
    KELAS.forEach(k => {
      const mapAset = new Map((d[k] as any[]).map(a => [a.id, a]))
      rows[k].forEach(r => {
        if (asetTerjual(k, mapAset.get(r.id))) return
        if (r.warn && r.info) out.push({ k, id: r.id, nama: r.nama, ket: r.info })
        else if (k === 'deposito' && r.sisaHari != null && r.sisaHari <= 14) {
          out.push({
            k,
            id: r.id,
            nama: r.nama,
            ket: r.sisaHari === 0 ? t('Jatuh tempo hari ini') : `${t('Jatuh tempo')} (${r.sisaHari} ${t('hari lagi')})`,
          })
        }
      })
    })
    ambilWatchlist(d).forEach(w => {
      const kini = hargaWatchlist(w, d)
      if (targetWatchlistTercapai(w, kini)) {
        const fmt = w.kelas === 'ussaham' ? `US$${w.targetHarga}` : rp(w.targetHarga)
        out.push({
          k: 'watchlist',
          id: w.id,
          nama: `🎯 ${w.nama}`,
          ket: `Target harga ${fmt} tercapai`,
        })
      }
    })
    return out
  }, [d, rows, t, asetTerjual])

  useEffect(() => {
    if (!ok || !total) return
    const today = hariIni()
    setD(p => {
      const l = p.riwayat[p.riwayat.length - 1]
      if (l?.t === today && Math.round(l.v) === Math.round(total) && Math.round(l.m ?? -1) === Math.round(modal)) return p
      return { ...p, riwayat: [...(l?.t === today ? p.riwayat.slice(0, -1) : p.riwayat), { t: today, v: total, m: modal }].slice(-730) }
    })
  }, [total, modal, ok])

  const kursAktif = mataTampil === 'IDR' ? 1 : kursMap[mataTampil]
  const mataAktif = kursAktif ? mataTampil : 'IDR'
  const faktor = kursAktif ? 1 / kursAktif : 1
  const M = (n: number, asli = false) => {
    const idr = asli || mataAktif === 'IDR'
    return hide ? `${idr ? 'Rp' : mataAktif} ••••••` : idr ? rp(n) : new Intl.NumberFormat(t('id-ID'), { style: 'currency', currency: mataAktif }).format(n * faktor)
  }

  const sinkronKasDariTransaksi = (
    stateD: Data,
    k: Kelas,
    namaAset: string,
    jenisTrx: 'beli' | 'jual',
    nilaiTransaksi: number,
    mataTrx: 'IDR' | 'USD',
    tanggalTrx: string,
  ): Data => {
    if (!ambilAutoSyncKas(stateD) || !(nilaiTransaksi > 0)) return stateD
    const daftarAkun = ambilKas(stateD)
    if (!daftarAkun.length) return stateD
    const akunCocok = daftarAkun.find(a => a.mata === mataTrx) || daftarAkun[0]
    const jumlahKonversi =
      akunCocok.mata === mataTrx
        ? nilaiTransaksi
        : mataTrx === 'USD'
          ? nilaiTransaksi * (stateD.harga.kurs || 16000)
          : nilaiTransaksi / (stateD.harga.kurs || 16000)

    const saldoBaru =
      jenisTrx === 'beli'
        ? Math.max(0, akunCocok.saldo - jumlahKonversi)
        : akunCocok.saldo + jumlahKonversi

    const kasBerikut = daftarAkun.map(a =>
      a.id === akunCocok.id ? { ...a, saldo: saldoBaru } : a,
    )
    const mutasiBaru: MutasiKas = {
      id: Math.random().toString(36).slice(2) + Date.now().toString(36),
      akunId: akunCocok.id,
      akunNama: akunCocok.nama,
      tanggal: tanggalTrx || hariIni(),
      jenis: jenisTrx === 'beli' ? 'keluar' : 'masuk',
      jumlah: jumlahKonversi,
      mata: akunCocok.mata,
      keterangan: `${jenisTrx === 'beli' ? 'Beli' : 'Jual'} ${namaAset} (${t(NAMA[k])})`,
    }

    return {
      ...stateD,
      kas: kasBerikut,
      mutasiKas: [mutasiBaru, ...ambilMutasiKas(stateD)].slice(0, 200),
    } as DataEkstra
  }

  const simpanAset = (o: any) => {
    const k = form!.k
    const sudahAda = (d[k] as any[]).some(a => a.id === o.id)
    setD(p => {
      let berikut: Data = {
        ...p,
        [k]: sudahAda ? (p[k] as any[]).map(a => (a.id === o.id ? o : a)) : [...(p[k] as any[]), o],
      }
      if (!sudahAda && punyaTrx(k)) {
        const trxList = daftarTrx(k, o)
        const awal = trxList[0]
        if (awal) {
          const mataTrx: 'IDR' | 'USD' = k === 'ussaham' || (k === 'crypto' && o.mata === 'USD') ? 'USD' : 'IDR'
          const labelAset = String(o.kode || o.simbol || o.nama || o.mata || o.jenis || t(NAMA[k]))
          berikut = sinkronKasDariTransaksi(
            berikut,
            k,
            labelAset,
            awal.jenis || 'beli',
            awal.jumlah * awal.harga,
            mataTrx,
            awal.tanggal,
          )
        }
      }
      return berikut
    })
    if (asetTerjual(k, o)) setSubTab('terjual')
    else setSubTab('dimiliki')
    setForm(null)
    setTimeout(refresh, 0)
  }

  const simpanTrx = (x: Trx) => {
    if (!formTrx) return
    const { k, aid, tid } = formTrx
    let jadiTerjual = false
    setD(p => {
      let namaAset = ''
      let mataTrx: 'IDR' | 'USD' = 'IDR'
      let berikut: Data = {
        ...p,
        [k]: (p[k] as any[]).map(a => {
          if (a.id !== aid) return a
          namaAset = String(a.kode || a.simbol || a.nama || a.mata || a.jenis || t(NAMA[k]))
          if (k === 'ussaham' || (k === 'crypto' && a.mata === 'USD')) mataTrx = 'USD'
          const l = daftarTrx(k, a)
          const hasilAset = terapkan(k, a, tid ? l.map(y => (y.id === tid ? x : y)) : [...l, x])
          jadiTerjual = asetTerjual(k, hasilAset)
          return hasilAset
        }),
      }
      if (!tid && namaAset) {
        berikut = sinkronKasDariTransaksi(
          berikut,
          k,
          namaAset,
          x.jenis || 'beli',
          x.jumlah * x.harga,
          mataTrx,
          x.tanggal,
        )
      }
      return berikut
    })
    setSubTab(jadiTerjual ? 'terjual' : 'dimiliki')
    setFokus(aid)
    setFormTrx(null)
  }

  const simpanImporMassal = (k: Kelas, asetId: string | null, simbolBaru: string, transaksiBaru: Trx[]) => {
    setD(p => {
      const list = [...(p[k] as any[])]
      if (asetId) {
        return {
          ...p,
          [k]: list.map(a => (a.id === asetId ? terapkan(k, a, [...daftarTrx(k, a), ...transaksiBaru]) : a)),
        }
      }
      const idBaru = Math.random().toString(36).slice(2) + Date.now().toString(36)
      const awal = transaksiBaru[0]
      const base: any = { id: idBaru, tanggal: awal.tanggal, [KUNCI[k].q]: 0, [KUNCI[k].h]: 0 }
      if (k === 'saham') base.kode = simbolBaru
      else if (k === 'ussaham') { base.kode = simbolBaru; base.jenis = 'Saham' }
      else if (k === 'reksa') { base.nama = simbolBaru; base.jenis = 'Pasar uang'; base.navTerbaru = awal.harga; base.tglNav = awal.tanggal }
      else if (k === 'crypto') { base.coinId = simbolBaru.toLowerCase(); base.simbol = simbolBaru; base.mata = 'IDR' }
      else if (k === 'forex') base.mata = simbolBaru
      else if (k === 'emas') { base.jenis = 'Emas batangan'; base.hargaManual = 0 }
      return { ...p, [k]: [...list, terapkan(k, base, transaksiBaru)] }
    })
    setTimeout(refresh, 0)
  }

  const hapusTrx = (k: Kelas, aid: string, tid: string) =>
    setD(p => ({
      ...p,
      [k]: (p[k] as any[]).map(a => {
        if (a.id !== aid) return a
        const l = daftarTrx(k, a)
        if (l.length <= 1) return a
        const sisa = l.filter(y => y.id !== tid)
        return ringkasTrx(sisa).valid ? terapkan(k, a, sisa) : a
      }),
    }))

  const simpanTerima = (x: Terima) => {
    if (!formTerima) return
    const { k, aid, tid } = formTerima
    setD(p => ({
      ...p,
      [k]: (p[k] as any[]).map(a => {
        if (a.id !== aid) return a
        const l: Terima[] = Array.isArray(a.penerimaan) ? a.penerimaan : []
        return { ...a, penerimaan: tid ? l.map(y => (y.id === tid ? x : y)) : [...l, x] }
      }),
    }))
    setFokus(aid)
    setFormTerima(null)
  }

  const hapusTerima = (k: Kelas, aid: string, tid: string) =>
    setD(p => ({
      ...p,
      [k]: (p[k] as any[]).map(a => (a.id === aid ? { ...a, penerimaan: (a.penerimaan || []).filter((y: Terima) => y.id !== tid) } : a)),
    }))

  const hapus = (k: Kelas) => (id: string) => setD(p => ({ ...p, [k]: (p[k] as any[]).filter(a => a.id !== id) }))

  const ket: Record<Kelas, string> = {
    saham: `${t('harga diperbarui')} ${jam(d.harga.waktu.saham, t)}, ${t('tertunda ±10-15 menit')}`,
    reksa: t('NAV manual'),
    crypto: `${t('harga diperbarui')} ${jam(d.harga.waktu.crypto, t)}`,
    ussaham: `${t('harga diperbarui')} ${jam(d.harga.waktu.us, t)}, ${t('USD dikonversi dengan kurs terbaru')}`,
    forex: `${t('kurs diperbarui')} ${jam(d.harga.waktu.forex, t)}`,
    emas: t('harga emas dunia, bisa beda dari harga toko'),
    properti: t('estimasi manual'),
    deposito: t('dihitung harian'),
  }

  const donut = KELAS.map(k => ({ k, name: t(NAMA[k]), value: sum(k, 'nilai') })).filter(x => x.value > 0)
  const kelasTab: Kelas | null = KELAS.includes(tab as Kelas) ? (tab as Kelas) : null
  const fAset = kelasTab && fokus ? (d[kelasTab] as any[]).find(a => a.id === fokus) : undefined
  const fBaris = kelasTab && fAset ? rows[kelasTab].find(r => r.id === fAset.id) : undefined

  const { rowsDimiliki, rowsTerjual } = useMemo(() => {
    if (!kelasTab) return { rowsDimiliki: [], rowsTerjual: [] }
    const mapAset = new Map((d[kelasTab] as any[]).map(a => [a.id, a]))
    const dimiliki: typeof rows[Kelas] = []
    const terjual: typeof rows[Kelas] = []
    rows[kelasTab].forEach(r => {
      const a = mapAset.get(r.id)
      if (a && asetTerjual(kelasTab, a)) terjual.push(r)
      else dimiliki.push(r)
    })
    return { rowsDimiliki: dimiliki, rowsTerjual: terjual }
  }, [kelasTab, d, rows, asetTerjual])

  const realisasiKelasTerjual = useMemo(
    () => rowsTerjual.reduce((a, r) => a + (r.realisasi || 0), 0),
    [rowsTerjual],
  )

  const sahamTick = useMemo(() => Array.from(new Set([...d.saham.map(a => a.kode), 'BBCA', 'BBRI', 'BMRI', 'BBNI', 'TLKM', 'ASII', 'GOTO', 'ANTM'])).slice(0, 20), [d.saham])
  const usTick = useMemo(() => Array.from(new Set([...(d.ussaham || []).map(a => a.kode), 'AAPL', 'MSFT', 'NVDA', 'TSLA', 'VOO'])).slice(0, 10), [d.ussaham])
  const mataTick = useMemo(() => Array.from(new Set([...(d.forex || []).map(a => a.mata), 'USD', 'EUR', 'SGD', 'JPY'])).slice(0, 8), [d.forex])
  const punyaChart = useMemo((): Pil[] => {
    const l: Pil[] = [
      ...d.saham.map((a): Pil => ({ j: 'saham', s: a.kode, n: a.kode })),
      ...(d.ussaham || []).map((a): Pil => ({ j: 'ussaham', s: a.kode, n: a.kode })),
      ...d.crypto.map((a): Pil => ({ j: 'crypto', s: a.coinId, n: a.simbol })),
      ...(d.forex || []).map((a): Pil => ({ j: 'forex', s: a.mata, n: `${a.mata}/IDR` })),
      ...((d.emas || []).length ? [{ j: 'emas', s: '', n: 'Emas' } as Pil] : []),
    ]
    return l.filter((x, i) => l.findIndex(y => y.j === x.j && y.s === x.s) === i)
  }, [d.saham, d.ussaham, d.crypto, d.forex, d.emas])

  useEffect(() => {
    if (mataTampil === 'IDR') { setKursGagal(false); return }
    let batal = false
    const muatKurs = () =>
      fetch(`/api/forex?mata=${mataTampil}`)
        .then(r => r.json())
        .then(j => {
          if (batal) return
          const v = j?.harga?.[mataTampil]
          if (typeof v === 'number' && v > 0) { setKursMap(m => ({ ...m, [mataTampil]: v })); setKursGagal(false) }
          else setKursGagal(true)
        })
        .catch(() => { if (!batal) setKursGagal(true) })
    setKursGagal(false)
    muatKurs()
    const id = setInterval(muatKurs, 10 * 60 * 1000)
    return () => { batal = true; clearInterval(id) }
  }, [mataTampil])

  const asetDatar = useMemo(() => KELAS.flatMap(k => rows[k].map(r => ({ nama: r.nama, k, nilai: r.nilai }))), [rows])
  const sapaan = sb ? namaSapaan(user?.email) : ''

  if (sb && cek) return null
  if ((!sb || !user) && layar === 'awal') {
    return (
      <Awal
        t={t}
        lang={lang}
        setLang={pilihBahasa}
        lokal={!sb}
        onMasuk={() => { setDaftarAwal(false); setLayar('masuk') }}
        onDaftar={() => { setDaftarAwal(true); setLayar('masuk') }}
      />
    )
  }
  if (sb && !user) return <Masuk t={t} lang={lang} setLang={pilihBahasa} daftarAwal={daftarAwal} onKembali={() => setLayar('awal')} />

  return (
    <div className="mx-auto max-w-7xl px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pb-14">
      {/* Header Minimalis */}
      <header ref={headerRef} className="no-print sticky top-0 z-20 -mx-4 border-b border-slate-200/80 bg-stone-50/90 px-4 py-3 backdrop-blur-md transition-colors duration-200 dark:border-slate-800/80 dark:bg-slate-950/90">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <div>
              <h1 className="text-base font-bold tracking-tight sm:text-lg">
                Buat Masa Depan<sup className="text-[10px]">™</sup>
              </h1>
              {sapaan && <p className="text-[11px] text-slate-500">{t('Halo')}, {sapaan}</p>}
            </div>

            {/* Navigasi Utama Desktop */}
            <nav className="hidden items-center gap-1 rounded-xl bg-slate-200/60 p-1 dark:bg-slate-900 md:flex">
              <button
                onClick={() => { setTab('ringkasan'); setFokus(null) }}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                  tab === 'ringkasan'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {t('Ringkasan total')}
              </button>
              <button
                onClick={() => { setFokus(null); if (!kelasTab) pilih(kelasAkhir) }}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                  kelasTab
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {t('Investasi')}
              </button>
            </nav>
          </div>

          {/* Kontrol Ringkas */}
          <div className="relative flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              className="btn !px-2.5 !py-1.5 text-xs"
              title={hide ? t('Tampilkan nominal') : t('Sembunyikan nominal')}
              onClick={() => { setHide(!hide); localStorage.setItem('pt-hide', hide ? '0' : '1') }}
            >
              {hide ? '👁️‍🗨️' : '👁️'}
              <span className="hidden sm:inline">{hide ? t('Tampilkan nominal') : t('Sembunyikan nominal')}</span>
            </button>

            <button
              type="button"
              className="btn-p !px-3 !py-1.5 text-xs"
              onClick={refresh}
              disabled={load}
            >
              <span className={load ? 'animate-spin' : ''}>↻</span>
              <span className="hidden sm:inline">{load ? t('Memuat…') : t('Refresh sekarang')}</span>
            </button>

            <button
              type="button"
              className="btn !px-2.5 !py-1.5 text-xs"
              onClick={() => setSetelanBuka(!setelanBuka)}
              aria-expanded={setelanBuka}
            >
              ⚙️ <span className="hidden sm:inline">{t('Pengaturan')}</span>
            </button>
          </div>
        </div>

        {/* Pil Sub-kelas Aset */}
        {kelasTab && (
          <nav className="animate-fade-in mt-2.5 flex gap-1.5 overflow-x-auto border-t border-slate-200/70 pt-2.5 no-scrollbar dark:border-slate-800/70">
            {KELAS.map(k => {
              const jml = (d[k] || []).filter((a: any) => !asetTerjual(k, a)).length
              return (
                <button
                  key={k}
                  onClick={() => pilih(k)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all duration-200 active:scale-95 ${
                    tab === k
                      ? 'bg-slate-900 text-white shadow-sm dark:bg-slate-100 dark:text-slate-900'
                      : 'bg-slate-200/60 text-slate-600 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{t(NAMA[k])}</span>
                  {jml > 0 && <span className="opacity-75">({jml})</span>}
                </button>
              )
            })}
          </nav>
        )}
      </header>

      {msg && <p className="animate-fade-in mt-3 rounded-2xl bg-amber-100/80 p-3 text-sm text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">{msg}</p>}
      {sb && butuhKode && !kodeModal && (
        <p className="animate-fade-in mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-amber-100/80 p-3 text-sm text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
          {t('Akunmu belum punya kode pemulihan. Tanpa itu, kata sandi yang lupa tidak bisa dipulihkan.')}
          <button className="font-semibold underline" onClick={() => setKodeModal('tawar')}>{t('Buat sekarang')}</button>
        </p>
      )}

      {(tab === 'ringkasan' || tab === 'rebalancing' || tab === 'analisis' || tab === 'perencanaan' || tab === 'kas' || !!kelasTab) && mataTampil !== 'IDR' && (
        <p className={`animate-fade-in mt-3 text-xs ${kursAktif || !kursGagal ? 'text-slate-500' : 'text-amber-700 dark:text-amber-400'}`}>
          {kursAktif
            ? `${t('Nilai dikonversi dari rupiah dengan kurs')} 1 ${mataTampil} = ${rp(kursAktif)} (${t('kurs tengah')}).`
            : kursGagal
              ? `${t('Kurs')} ${mataTampil} ${t('gagal dimuat, nilai sementara ditampilkan dalam rupiah.')}`
              : t('Memuat kurs…')}
        </p>
      )}

      <div className={`mt-4 transition-all duration-300 ${kelasTab ? '' : `grid gap-4 ${rail ? 'lg:grid-cols-[minmax(0,1fr)_13rem]' : 'lg:grid-cols-[minmax(0,1fr)_3.5rem]'}`}`}>
        <div className="min-w-0">
          <div key={tab} className="animate-view-enter">
            {tab === 'ringkasan' ? (
              <main className="space-y-4">
                {pengingat.length > 0 && (
                  <div className="rounded-2xl border border-amber-300/80 bg-amber-50/80 p-3.5 text-sm text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
                    <p className="text-xs font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                      {t('Perhatian & pengingat')} ({pengingat.length} {t('perlu perhatian')})
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {pengingat.slice(0, 6).map(p => (
                        <button
                          key={`${p.k}-${p.id}`}
                          type="button"
                          onClick={() => {
                            if (p.k === 'watchlist') {
                              setTab('watchlist')
                              setFokus(null)
                            } else {
                              setTab(p.k)
                              setKelasAkhir(p.k)
                              setSubTab('dimiliki')
                              setFokus(p.id)
                            }
                          }}
                          className="rounded-xl border border-amber-400/60 bg-white/90 px-3 py-1.5 text-left text-xs shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow active:translate-y-0 dark:border-amber-700 dark:bg-slate-900/90"
                        >
                          <b>{p.nama}</b> · <span className="text-slate-600 dark:text-slate-400">{p.ket}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Kartu Metrik Utama */}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className={`${card} hover:-translate-y-0.5 hover:shadow-md`}>
                    <p className="text-xs font-medium text-slate-500">{t('Total nilai')} Investasi</p>
                    <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">{M(total)}</p>
                    {totalKasIdr > 0 && (
                      <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                        + Kas & RDN = <b className="text-slate-700 dark:text-slate-300">{M(total + totalKasIdr)}</b>
                      </p>
                    )}
                  </div>
                  <div className={`${card} hover:-translate-y-0.5 hover:shadow-md`}>
                    <p className="text-xs font-medium text-slate-500">{t('Total modal')}</p>
                    <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">{M(modal)}</p>
                  </div>
                  <div className={`${card} hover:-translate-y-0.5 hover:shadow-md`}>
                    <div className="flex items-baseline justify-between">
                      <p className="text-xs font-medium text-slate-500">{t('Total hasil')}</p>
                      <span className={`text-xs font-semibold tabular-nums ${warna(hasil)}`}>{pct(modal ? (hasil / modal) * 100 : 0)}</span>
                    </div>
                    <p className={`mt-1 text-2xl font-bold tracking-tight tabular-nums ${warna(hasil)}`}>{M(hasil)}</p>
                    <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                      {t('Selisih harga')} {M(pl)} · {t('Penerimaan')} {M(terimaTotal)}
                      {realisasiTotal !== 0 && ` · ${t('terealisasi')} ${M(realisasiTotal)}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('kas')}
                    className={`${card} text-left hover:-translate-y-0.5 hover:border-emerald-500/50 hover:shadow-md`}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-medium text-slate-500">Saldo Kas & RDN</p>
                      <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Kelola →</span>
                    </div>
                    <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">{M(totalKasIdr)}</p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {kasList.length > 0 ? `${kasList.length} akun RDN / dompet aktif` : 'Klik untuk mencatat saldo RDN'}
                    </p>
                  </button>
                </div>

                {/* Grafik Pertumbuhan Nilai */}
                <div className={card}>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-semibold">{t('Riwayat nilai total')}</h2>
                    <button type="button" className="btn !py-1 text-xs" onClick={() => setCetakPdf(true)}>
                      📄 {t('Ekspor Laporan PDF')}
                    </button>
                  </div>
                  {grafik.length > 1 ? (
                    <div className="h-72">
                      <ResponsiveContainer>
                        <ComposedChart data={grafik}>
                          <XAxis dataKey="t" tick={{ fontSize: 11 }} tickFormatter={tickTotal} minTickGap={40} />
                          <YAxis hide domain={['auto', 'auto']} />
                          <Tooltip
                            formatter={(v: number) => M(v)}
                            labelFormatter={(x: string) => new Date(x + 'T00:00:00Z').toLocaleDateString(t('id-ID'), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}
                          />
                          <Legend verticalAlign="top" height={28} iconType="plainline" />
                          <Area name={t('Total nilai')} dataKey="v" type="monotone" stroke="#059669" strokeWidth={2} fill="#05966926" />
                          <Line name={t('Total modal')} dataKey="m" type="stepAfter" stroke="#64748b" strokeWidth={2} strokeDasharray="5 4" dot={false} connectNulls />
                        </ComposedChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="py-10 text-center text-sm text-slate-500">{t('Grafik muncul setelah aplikasi dibuka di lebih dari satu hari.')}</p>
                  )}
                  {grafik.length > 1 && <p className="mt-2 text-xs text-slate-500">{t('Garis total nilai di atas garis total modal berarti untung; di bawahnya berarti rugi.')}</p>}
                  {pakaiHist && (
                    <p className="mt-1 text-xs text-slate-500">
                      {t('Dihitung dari tanggal beli tiap aset memakai harga historis.')}
                      {hist.tanpaData > 0 && ` ${t('Aset tanpa data harga historis dihitung sebesar modal.')}`}
                      {butuh.some(n => !cache[n.key]) && ` ${t('Memuat riwayat harga…')}`}
                    </p>
                  )}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className={card}>
                    <h2 className="mb-2 font-semibold">{t('Alokasi aset')}</h2>
                    {donut.length ? (
                      <>
                        <div className="h-52">
                          <ResponsiveContainer>
                            <PieChart>
                              <Pie data={donut} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
                                {donut.map(x => <Cell key={x.k} fill={WARNA[x.k]} />)}
                              </Pie>
                              <Tooltip formatter={(v: number) => M(v)} />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>
                        <ul className="mt-2 space-y-1.5 text-sm">
                          {donut.map(x => (
                            <li key={x.k} className="flex justify-between">
                              <span><i className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: WARNA[x.k] }} />{x.name}</span>
                              <span className="tabular-nums font-medium">{((x.value / total) * 100).toFixed(1)}%</span>
                            </li>
                          ))}
                        </ul>
                      </>
                    ) : (
                      <p className="py-10 text-center text-sm text-slate-500">{t('Belum ada data. Tambahkan aset atau muat data contoh di bawah.')}</p>
                    )}
                  </div>

                  <div className={card}>
                    <h2 className="mb-2 font-semibold">{t('Per kelas aset')}</h2>
                    <ul className="divide-y divide-slate-200/80 text-sm dark:divide-slate-800">
                      {KELAS.map(k => (
                        <li key={k} className="flex items-center justify-between py-2.5 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                          <div>
                            <button type="button" onClick={() => pilih(k)} className="font-medium transition-colors hover:text-emerald-600 hover:underline dark:hover:text-emerald-400">
                              {t(NAMA[k])}
                            </button>
                            <span className="block text-[11px] text-slate-500">{ket[k]}</span>
                          </div>
                          <span className="tabular-nums font-semibold">{M(sum(k, 'nilai'))}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Data, Impor & Backup */}
                <div className={card}>
                  <h2 className="mb-2.5 font-semibold">{t('Data dan backup')}</h2>
                  <div className="flex flex-wrap gap-2">
                    <button className="btn-p" onClick={() => setImporModal({})}>{t('Impor CSV / Excel')} / PDF</button>
                    <button className="btn" onClick={() => setCetakPdf(true)}>{t('Ekspor Laporan PDF')}</button>
                    <button className="btn" onClick={() => ekspor(d)}>{t('Ekspor JSON')}</button>
                    <button className="btn" onClick={() => fileRef.current?.click()}>{t('Impor JSON')}</button>
                    <button className="btn" onClick={() => confirm(t('Ganti semua data dengan data contoh?')) && setD(contoh())}>{t('Muat data contoh')}</button>
                    <button className="btn text-red-600" onClick={() => confirm(t('Hapus semua data portofolio? Ekspor dulu jika perlu.')) && setD(kosong())}>{t('Hapus semua data')}</button>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="application/json"
                      className="hidden"
                      onChange={async e => {
                        const f = e.target.files?.[0]
                        if (!f) return
                        try { setD(await impor(f)); setMsg('') } catch (x: any) { setMsg(x.message || t('Gagal membaca file')) }
                        e.target.value = ''
                      }}
                    />
                  </div>
                  <p className="mt-2.5 text-xs text-slate-500">
                    {t(sb ? 'Data tersimpan di akunmu. Ekspor JSON tetap berguna sebagai cadangan.' : 'Data tersimpan hanya di browser ini. Ekspor secara berkala sebagai cadangan.')}
                  </p>
                </div>
              </main>
            ) : tab === 'kas' ? (
              <main>
                <KasRdn
                  d={d}
                  kurs={d.harga.kurs}
                  M={M}
                  t={t}
                  onSimpanKas={(kas: AkunKas[], mutasiKas: MutasiKas[], autoSyncKas: boolean) =>
                    setD(p => ({ ...(p as DataEkstra), kas, mutasiKas, autoSyncKas }))
                  }
                />
              </main>
            ) : tab === 'watchlist' ? (
              <main>
                <Watchlist
                  d={d}
                  t={t}
                  onSimpanWatchlist={(watchlist: ItemWatchlist[]) =>
                    setD(p => ({ ...(p as DataEkstra), watchlist }))
                  }
                  onCekHarga={cekHargaWatchlistItem}
                  onTambahKePorto={(k: Kelas) => {
                    pilih(k)
                    setForm({ k })
                  }}
                />
              </main>
            ) : tab === 'pendapatan' ? (
              <main>
                <PendapatanPeringkat
                  d={d}
                  rows={rows}
                  M={M}
                  t={t}
                  onBukaAset={(k: Kelas, id: string) => {
                    setTab(k)
                    setKelasAkhir(k)
                    setSubTab('dimiliki')
                    setFokus(id)
                  }}
                />
              </main>
            ) : tab === 'charts' ? (
              <main><Charts t={t} punya={punyaChart} /></main>
            ) : tab === 'rebalancing' ? (
              <main>
                <Rebalancing
                  t={t}
                  M={M}
                  faktor={faktor}
                  kode={mataAktif}
                  nilai={Object.fromEntries(KELAS.map(k => [k, sum(k, 'nilai')])) as Record<Kelas, number>}
                  target={d.target || {}}
                  nama={NAMA}
                  warna={WARNA}
                  onTarget={(k, v) => setD(p => { const tg = { ...(p.target || {}) }; if (v == null) delete tg[k]; else tg[k] = v; return { ...p, target: tg } })}
                  onSemua={v => setD(p => ({ ...p, target: v }))}
                />
              </main>
            ) : tab === 'performa' ? (
              <main><Performa t={t} seri={seriPenuh} income={incomeHarian} memuat={butuh.some(n => !cache[n.key])} /></main>
            ) : tab === 'kalender' ? (
              <main><Kalender t={t} /></main>
            ) : tab === 'analisis' ? (
              <main>
                <Analisis
                  t={t}
                  M={M}
                  faktor={faktor}
                  kode={mataAktif}
                  nilai={Object.fromEntries(KELAS.map(k => [k, sum(k, 'nilai')])) as Record<Kelas, number>}
                  aset={asetDatar}
                  target={d.target || {}}
                  nama={NAMA}
                  warna={WARNA}
                  onKeRebalancing={() => { setFokus(null); setTab('rebalancing') }}
                />
              </main>
            ) : tab === 'perencanaan' ? (
              <main>
                <Perencanaan
                  t={t}
                  M={M}
                  faktor={faktor}
                  kode={mataAktif}
                  totalPorto={KELAS.reduce((a, k) => a + sum(k, 'nilai'), 0)}
                  nama={NAMA}
                  warna={WARNA}
                />
              </main>
            ) : tab === 'kalkulator' ? (
              <main><KalkulatorForex t={t} /></main>
            ) : (
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
                <main className="min-w-0 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold">{t(NAMA[tab])}</h2>
                      {subTab === 'dimiliki' ? (
                        <p className="text-xs text-slate-500 tabular-nums">{t('Nilai')} {M(sum(tab, 'nilai'))} · {t('Modal')} {M(sum(tab, 'modal'))}</p>
                      ) : (
                        <p className="text-xs text-slate-500 tabular-nums">
                          {t('Realisasi')}: <span className={`font-semibold ${warna(realisasiKelasTerjual)}`}>{M(realisasiKelasTerjual)}</span>
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {punyaTrx(tab) && (
                        <button className="btn text-xs" onClick={() => setImporModal({ k: tab })}>
                          {t('Impor CSV / Excel')} / PDF
                        </button>
                      )}
                      <button className="btn-p" onClick={() => setForm({ k: tab })}>{t('Tambah')}</button>
                    </div>
                  </div>

                  {/* Sub-tab: Dimiliki vs Sudah dijual */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-900">
                      <button
                        type="button"
                        onClick={() => { setSubTab('dimiliki'); setFokus(null) }}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                          subTab === 'dimiliki'
                            ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        <span>{t('Dimiliki')}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums ${
                            subTab === 'dimiliki'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                              : 'bg-slate-300/70 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {rowsDimiliki.length}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setSubTab('terjual'); setFokus(null) }}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                          subTab === 'terjual'
                            ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        <span>{t('Sudah dijual')}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums ${
                            subTab === 'terjual'
                              ? 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
                              : 'bg-slate-300/70 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {rowsTerjual.length}
                        </span>
                      </button>
                    </div>
                  </div>

                  {fAset && fBaris && (
                    <RingkasanAset
                      key={fAset.id}
                      k={tab}
                      a={fAset}
                      r={fBaris}
                      cache={cache}
                      M={M}
                      t={t}
                      kurs={d.harga.kurs}
                      saldoKasIdr={totalKasIdr}
                      onClose={() => setFokus(null)}
                      onTambahTrx={() => setFormTrx({ k: tab, aid: fAset.id })}
                      onImporTrx={() => setImporModal({ k: tab, aid: fAset.id })}
                      onUbahTrx={tid => setFormTrx({ k: tab, aid: fAset.id, tid })}
                      onHapusTrx={tid => hapusTrx(tab, fAset.id, tid)}
                      onTambahTerima={() => setFormTerima({ k: tab, aid: fAset.id })}
                      onUbahTerima={tid => setFormTerima({ k: tab, aid: fAset.id, tid })}
                      onHapusTerima={tid => hapusTerima(tab, fAset.id, tid)}
                    />
                  )}

                  <div key={`${tab}-${subTab}`} className="animate-view-enter">
                    {subTab === 'terjual' && rowsTerjual.length === 0 ? (
                      <div className={`${card} py-10 text-center text-sm text-slate-500`}>
                        Belum ada aset yang sudah dijual habis di kategori ini.
                      </div>
                    ) : (
                      <Daftar
                        t={t}
                        rows={subTab === 'dimiliki' ? rowsDimiliki : rowsTerjual}
                        M={M}
                        onEdit={id => setForm({ k: tab, id })}
                        onDel={hapus(tab)}
                        fokus={fAset ? fokus : null}
                        onFokus={id => setFokus(id)}
                        bisaBeli={punyaTrx(tab)}
                        onBeli={id => setFormTrx({ k: tab, aid: id })}
                      />
                    )}
                  </div>
                </main>
                <Berita
                  q={topik(tab, lang, fAset)}
                  label={fAset && fBaris ? `${fBaris.nama} (${t(NAMA[tab])})` : `${t(NAMA[tab])} · ${t('berita umum')}`}
                  lang={lang}
                  t={t}
                />
              </div>
            )}
          </div>
        </div>
        <div className={kelasTab ? 'lg:hidden' : 'contents'}>
          <PanelFitur
            t={t}
            aktif={tab}
            onPilih={(id: FiturId) => { setFokus(null); setTab(id) }}
            buka={rail}
            onBuka={bukaRail}
            mobileBuka={mobileFitur}
            onMobileBuka={setMobileFitur}
            headerRef={headerRef}
          />
        </div>
      </div>

      {/* Modal Pop-up Pengaturan Modern */}
      {setelanBuka && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('Pengaturan')}
          className="no-print animate-fade-in fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={() => setSetelanBuka(false)}
        >
          <div
            className="animate-modal-pop w-full max-w-sm space-y-4 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-base leading-none">⚙️</span>
                <h2 className="text-base font-bold tracking-tight">{t('Pengaturan')}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSetelanBuka(false)}
                className="btn !px-2.5 !py-1 text-xs"
              >
                {t('Tutup')}
              </button>
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/60">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Tema tampilan</span>
              <TemaToggle t={t} />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block text-xs">
                <span className="mb-1 block font-medium text-slate-500">{t('Bahasa')}</span>
                <select className="!py-2 text-xs" value={lang} onChange={e => pilihBahasa(e.target.value as Lang)}>
                  <option value="id">Indonesia</option>
                  <option value="en">English</option>
                </select>
              </label>
              <label className="block text-xs">
                <span className="mb-1 block font-medium text-slate-500">{t('Mata uang')}</span>
                <select className="!py-2 text-xs" value={mataTampil} onChange={e => pilihMata(e.target.value)}>
                  {['IDR', 'USD', 'EUR', 'GBP', 'JPY', 'SGD', 'AUD', 'CNY', 'MYR', 'SAR', 'HKD', 'KRW', 'THB', 'CHF', 'CAD', 'NZD', 'INR', 'AED', 'PHP', 'TWD'].map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block text-xs">
              <span className="mb-1 block font-medium text-slate-500">Auto-refresh</span>
              <select className="!py-2 text-xs" value={every} onChange={e => setEvery(Number(e.target.value))}>
                <option value={0}>{t('Auto-refresh mati')}</option>
                <option value={1}>{t('Tiap 1 menit')}</option>
                <option value={5}>{t('Tiap 5 menit')}</option>
                <option value={15}>{t('Tiap 15 menit')}</option>
              </select>
            </label>

            {sb && (
              <div className="flex flex-col gap-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                {namaDari(user?.email) && (
                  <button className="btn w-full justify-start text-xs" onClick={() => { setSetelanBuka(false); setKodeModal('tawar') }}>
                    🔑 {t('Kode pemulihan')}
                  </button>
                )}
                <button className="btn w-full justify-start text-xs text-red-600" onClick={() => { setSetelanBuka(false); sb.auth.signOut(); setLayar('awal') }}>
                  🚪 {t('Keluar')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Navigasi Bawah Khusus Mobile / PWA */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-20 flex min-h-[calc(3.5rem+env(safe-area-inset-bottom))] items-stretch justify-around border-t border-slate-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/95 md:hidden">
        <button
          type="button"
          onClick={() => { setTab('ringkasan'); setFokus(null); setMobileFitur(false) }}
          className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-all duration-200 active:scale-95 ${
            tab === 'ringkasan' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'
          }`}
        >
          <span className={`text-base leading-none transition-transform duration-200 ${tab === 'ringkasan' ? 'scale-110' : ''}`}>📊</span>
          <span>{t('Ringkasan')}</span>
        </button>
        <button
          type="button"
          onClick={() => { setFokus(null); setMobileFitur(false); if (!kelasTab) pilih(kelasAkhir) }}
          className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-all duration-200 active:scale-95 ${
            kelasTab ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'
          }`}
        >
          <span className={`text-base leading-none transition-transform duration-200 ${kelasTab ? 'scale-110' : ''}`}>💼</span>
          <span>{t('Investasi')}</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileFitur(true)}
          className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-all duration-200 active:scale-95 ${
            !kelasTab && tab !== 'ringkasan' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'
          }`}
        >
          <span className={`text-base leading-none transition-transform duration-200 ${!kelasTab && tab !== 'ringkasan' ? 'scale-110' : ''}`}>🧰</span>
          <span>{t('Fitur & alat')}</span>
        </button>
      </nav>

      {ok && tab === 'ringkasan' && stikerNaik && (
        <img
          src="/cat-sticker.gif"
          alt=""
          aria-hidden="true"
          draggable={false}
          className="no-print pointer-events-none fixed right-3 z-10 h-20 w-20 select-none object-contain bottom-[calc(3.5rem+env(safe-area-inset-bottom)+0.5rem)] md:bottom-4 md:right-5 md:h-28 md:w-28"
        />
      )}

      {imporModal && (
        <ModalImporTrx
          d={d}
          kelasAwal={imporModal.k}
          asetTarget={imporModal.k && imporModal.aid ? { k: imporModal.k, id: imporModal.aid } : undefined}
          t={t}
          onImpor={simpanImporMassal}
          onClose={() => setImporModal(null)}
        />
      )}

      {cetakPdf && (
        <LaporanPdf
          d={d}
          rows={rows}
          seri={seriPenuh}
          total={total}
          modal={modal}
          hasil={hasil}
          terimaTotal={terimaTotal}
          realisasiTotal={realisasiTotal}
          namaUser={sapaan}
          M={M}
          t={t}
          onClose={() => setCetakPdf(false)}
        />
      )}

      {kodeModal && (
        <ModalKode
          t={t}
          mode={kodeModal}
          kode={kodePulih}
          err={errKode}
          butuh={butuhKode}
          username={namaDari(user?.email)}
          onBuat={buatKode}
          onTutup={() => { setKodeModal(null); setKodePulih(''); setErrKode('') }}
        />
      )}
      {pulihEmail && <SandiBaru t={t} onSelesai={() => setPulihEmail(false)} />}
      {formTerima && (() => {
        const a = (d[formTerima.k] as any[]).find(x => x.id === formTerima.aid)
        return a ? (
          <FormTerima
            k={formTerima.k}
            a={a}
            awal={formTerima.tid ? daftarTerima(a).find(x => x.id === formTerima.tid) : undefined}
            t={t}
            onSave={simpanTerima}
            onClose={() => setFormTerima(null)}
          />
        ) : null
      })()}
      {formTrx && (() => {
        const a = (d[formTrx.k] as any[]).find(x => x.id === formTrx.aid)
        return a ? (
          <FormTrx
            k={formTrx.k}
            a={a}
            awal={formTrx.tid ? daftarTrx(formTrx.k, a).find(x => x.id === formTrx.tid) : undefined}
            t={t}
            onSave={simpanTrx}
            onClose={() => setFormTrx(null)}
          />
        ) : null
      })()}
      {form && <Form t={t} k={form.k} awal={form.id ? (d[form.k] as any[]).find(a => a.id === form.id) : undefined} onSave={simpanAset} onClose={() => setForm(null)} />}
      <Ticker saham={sahamTick} us={usTick} mata={mataTick} t={t} />
      <footer className="no-print mt-10 text-center text-xs text-slate-500">
        {t('Harga bukan saran investasi dan bisa tertunda. Saham ±10-15 menit, NAV reksadana hanya diperbarui harian.')}
        <p className="mt-2 font-medium">Buat Masa Depan™ · Created by Dani · © {new Date().getFullYear()} Dani</p>
      </footer>
    </div>
  )
}
