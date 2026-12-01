'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts'
import { Aset, Data, Kelas, Terima, Trx } from '@/lib/types'
import { Baris, rp } from '@/lib/calc'
import { Lang, buatT } from '@/lib/i18n'
import { Cache, hariIni, kunciSeri, selisihHari } from '@/lib/seri'
import { daftarTrx, punyaTrx, ringkasTrx, terapkan } from '@/lib/transaksi'
import { daftarTerima, mataTerima, punyaTerima, totalTerima } from '@/lib/penerimaan'
import {
  AkunKas,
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
import { Berita, Daftar, RingkasanAset } from './AsetUI'
import { Form, FormTerima, FormTrx, KELAS, NAMA, WARNA, labelJumlah } from './FormAset'
import { KasRdn } from './KasRdn'
import { Watchlist } from './Watchlist'
import { InputAngka, parseAngka } from './InputAngka'

type TabUtama = 'ringkasan' | 'investasi' | 'kas' | 'watchlist' | 'pendapatan' | 'impor'

const STORAGE_DATA = 'porto_tracker_data_v1'
const STORAGE_LANG = 'porto_tracker_lang_v1'
const STORAGE_TEMA = 'porto_tracker_tema_v1'
const STORAGE_PRIVASI = 'porto_tracker_privasi_v1'

const card =
  'rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-900/[0.02] transition-all duration-200 dark:border-slate-800/80 dark:bg-slate-900'

const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36)
const pct = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`
const warnaAngka = (n: number) =>
  n >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'

function dataKosong(): Data {
  return {
    saham: [],
    ussaham: [],
    reksa: [],
    crypto: [],
    forex: [],
    emas: [],
    properti: [],
    deposito: [],
    kurs: 16200,
    harga: {},
    kas: [],
    mutasiKas: [],
    autoSyncKas: true,
    watchlist: [],
  } as unknown as Data
}

function dataContoh(): Data {
  const tglLalu = (hari: number) => {
    const d = new Date()
    d.setDate(d.getDate() - hari)
    return d.toISOString().slice(0, 10)
  }
  const tglDepan = (hari: number) => {
    const d = new Date()
    d.setDate(d.getDate() + hari)
    return d.toISOString().slice(0, 10)
  }

  return {
    saham: [
      {
        id: 'demo-bbca',
        kode: 'BBCA',
        jumlah: 1500,
        hargaBeli: 9250,
        tanggal: tglLalu(240),
        trx: [
          { id: 't1', tanggal: tglLalu(240), jenis: 'beli', jumlah: 1000, harga: 9100 },
          { id: 't2', tanggal: tglLalu(90), jenis: 'beli', jumlah: 500, harga: 9550 },
        ],
        terima: [
          { id: 'd1', tanggal: tglLalu(60), jenis: 'Dividen', jumlah: 345000, perUnit: 230 },
        ],
      },
      {
        id: 'demo-bmri',
        kode: 'BMRI',
        jumlah: 2000,
        hargaBeli: 6150,
        tanggal: tglLalu(180),
        trx: [{ id: 't3', tanggal: tglLalu(180), jenis: 'beli', jumlah: 2000, harga: 6150 }],
      },
    ],
    ussaham: [
      {
        id: 'demo-voo',
        kode: 'VOO',
        jenis: 'ETF',
        jumlah: 4,
        hargaBeli: 485,
        kursBeli: 15900,
        tanggal: tglLalu(210),
        trx: [{ id: 't4', tanggal: tglLalu(210), jenis: 'beli', jumlah: 4, harga: 485 }],
      },
    ],
    reksa: [
      {
        id: 'demo-rdpu',
        nama: 'Sucorinvest Money Market Fund',
        jenis: 'Pasar uang',
        unit: 12500,
        navBeli: 1760,
        navTerbaru: 1835,
        tglNav: tglLalu(1),
        tanggal: tglLalu(300),
        trx: [{ id: 't5', tanggal: tglLalu(300), jenis: 'beli', jumlah: 12500, harga: 1760 }],
      },
    ],
    crypto: [
      {
        id: 'demo-btc',
        coinId: 'bitcoin',
        simbol: 'BTC',
        mata: 'IDR',
        jumlah: 0.035,
        hargaBeli: 1080000000,
        tanggal: tglLalu(150),
        trx: [{ id: 't6', tanggal: tglLalu(150), jenis: 'beli', jumlah: 0.035, harga: 1080000000 }],
      },
    ],
    forex: [
      {
        id: 'demo-usd',
        mata: 'USD',
        jumlah: 1200,
        kursBeli: 15850,
        tanggal: tglLalu(120),
        trx: [{ id: 't7', tanggal: tglLalu(120), jenis: 'beli', jumlah: 1200, harga: 15850 }],
      },
    ],
    emas: [
      {
        id: 'demo-emas',
        jenis: 'Emas batangan',
        gram: 15,
        hargaBeli: 1380000,
        hargaManual: 0,
        tanggal: tglLalu(200),
        trx: [{ id: 't8', tanggal: tglLalu(200), jenis: 'beli', jumlah: 15, harga: 1380000 }],
      },
    ],
    properti: [],
    deposito: [
      {
        id: 'demo-dep',
        bank: 'SeaBank',
        pokok: 25000000,
        bunga: 5.5,
        tenor: 3,
        tanggal: tglLalu(45),
        jatuhTempo: tglDepan(45),
        autoRollOver: true,
      },
    ],
    kurs: 16250,
    harga: {
      'saham:BBCA': 9850,
      'saham:BMRI': 6425,
      'ussaham:VOO': 532,
      'crypto:bitcoin': 1420000000,
      'forex:USD': 16250,
      'emas:EMAS': 1565000,
    },
    kas: [
      {
        id: 'kas-1',
        nama: 'RDN BCA - Stockbit',
        tipe: 'RDN',
        mata: 'IDR',
        saldo: 8500000,
        catatan: 'Dana siap beli saat koreksi',
      },
    ],
    mutasiKas: [
      {
        id: 'mk-1',
        akunId: 'kas-1',
        akunNama: 'RDN BCA - Stockbit',
        tanggal: tglLalu(30),
        jenis: 'masuk',
        jumlah: 8500000,
        mata: 'IDR',
        keterangan: 'Saldo awal akun',
      },
    ],
    autoSyncKas: true,
    watchlist: [
      {
        id: 'wl-1',
        kelas: 'saham',
        simbol: 'BBRI',
        nama: 'Bank Rakyat Indonesia',
        kondisi: 'dibawah',
        targetHarga: 4600,
        catatan: 'Cicil bertahap untuk dividen',
        dibuat: tglLalu(10),
      },
    ],
  } as unknown as Data
}

function jumlahAsetTotal(d: Data): number {
  const raw = d as Record<string, any>
  return KELAS.reduce((acc, k) => acc + (Array.isArray(raw[k]) ? raw[k].length : 0), 0)
}

export default function Page() {
  const [data, setData] = useState<Data>(() => dataKosong())
  const [siap, setSiap] = useState(false)
  const [lang, setLang] = useState<Lang>('id')
  const [gelap, setGelap] = useState(false)
  const [sembunyi, setSembunyi] = useState(false)
  const [tampilLanding, setTampilLanding] = useState(true)

  const [tab, setTab] = useState<TabUtama>('ringkasan')
  const [filterKelas, setFilterKelas] = useState<'semua' | Kelas>('semua')
  const [menuAlatBuka, setMenuAlatBuka] = useState(false)
  const menuAlatRef = useRef<HTMLDivElement>(null)

  const [fokusId, setFokusId] = useState<string | null>(null)
  const [cache, setCache] = useState<Cache>({})
  const [memuatHarga, setMemuatHarga] = useState(false)

  // Modal Form & Pengaturan
  const [modalPengaturan, setModalPengaturan] = useState(false)
  const [kursManual, setKursManual] = useState('')
  const [modalAset, setModalAset] = useState<{ k: Kelas; awal?: any } | null>(null)
  const [modalTrx, setModalTrx] = useState<{ k: Kelas; a: any; awal?: Trx } | null>(null)
  const [modalTerima, setModalTerima] = useState<{ k: Kelas; a: any; awal?: Terima } | null>(null)
  const [modalImporTrx, setModalImporTrx] = useState<{ k: Kelas; a: any } | null>(null)
  const [teksCsvTrx, setTeksCsvTrx] = useState('')

  const t = useMemo(() => buatT(lang), [lang])
  const loc = t('id-ID')

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem(STORAGE_LANG)
      if (savedLang === 'en' || savedLang === 'id') setLang(savedLang)

      const savedTema = localStorage.getItem(STORAGE_TEMA)
      if (savedTema === 'dark') {
        setGelap(true)
        document.documentElement.classList.add('dark')
      }

      const savedPriv = localStorage.getItem(STORAGE_PRIVASI)
      if (savedPriv === '1') setSembunyi(true)

      const rawData = localStorage.getItem(STORAGE_DATA)
      if (rawData) {
        const parsed = JSON.parse(rawData)
        if (parsed && typeof parsed === 'object') {
          const merged = { ...dataKosong(), ...parsed } as Data
          setData(merged)
          if (
            jumlahAsetTotal(merged) > 0 ||
            ambilKas(merged).length > 0 ||
            ambilWatchlist(merged).length > 0
          ) {
            setTampilLanding(false)
          }
        }
      }
    } catch {
      // Abaikan jika localStorage tidak tersedia
    } finally {
      setSiap(true)
    }
  }, [])

  useEffect(() => {
    if (!siap) return
    try {
      localStorage.setItem(STORAGE_DATA, JSON.stringify(data))
    } catch {}
  }, [data, siap])

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuAlatRef.current && !menuAlatRef.current.contains(e.target as Node)) {
        setMenuAlatBuka(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const ubahBahasa = (next: Lang) => {
    setLang(next)
    try {
      localStorage.setItem(STORAGE_LANG, next)
    } catch {}
  }

  const toggleGelap = () => {
    const next = !gelap
    setGelap(next)
    document.documentElement.classList.toggle('dark', next)
    try {
      localStorage.setItem(STORAGE_TEMA, next ? 'dark' : 'light')
    } catch {}
  }

  const toggleSembunyi = () => {
    const next = !sembunyi
    setSembunyi(next)
    try {
      localStorage.setItem(STORAGE_PRIVASI, next ? '1' : '0')
    } catch {}
  }

  const M = useCallback(
    (n: number, asli = false): string => {
      if (sembunyi && !asli) return '••••••••'
      return rp(n)
    },
    [sembunyi],
  )

  const kurs = useMemo(() => {
    const kVal = Number((data as Record<string, any>).kurs)
    return kVal > 0 ? kVal : 16200
  }, [data])

  const refreshHarga = useCallback(
    async (targetData?: Data) => {
      const sumber = targetData || data
      const raw = sumber as Record<string, any>
      setMemuatHarga(true)
      try {
        const res = await fetch('/api/harga', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            saham: (raw.saham || []).map((x: any) => x.kode),
            ussaham: (raw.ussaham || []).map((x: any) => x.kode),
            crypto: (raw.crypto || []).map((x: any) => x.coinId),
            forex: (raw.forex || []).map((x: any) => x.mata),
            emas: (raw.emas || []).length > 0,
            watchlist: ambilWatchlist(sumber),
          }),
        })
        if (!res.ok) return
        const json = await res.json()
        setData(prev => {
          const p = prev as Record<string, any>
          return {
            ...prev,
            kurs: Number(json.kurs) > 0 ? Number(json.kurs) : p.kurs,
            harga: {
              ...(p.harga || {}),
              ...(json.harga && typeof json.harga === 'object' ? json.harga : {}),
            },
          } as Data
        })
        if (json.seri && typeof json.seri === 'object') {
          setCache(prev => ({ ...prev, ...json.seri }))
        }
      } catch {
        // Tetap gunakan harga tersimpan saat offline
      } finally {
        setMemuatHarga(false)
      }
    },
    [data],
  )

  const cekHargaWatchlist = useCallback(
    async (kelas: KelasWatchlist, simbol: string) => {
      try {
        const res = await fetch('/api/harga', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            saham: kelas === 'saham' ? [simbol] : [],
            ussaham: kelas === 'ussaham' ? [simbol] : [],
            crypto: kelas === 'crypto' ? [simbol] : [],
            forex: kelas === 'forex' ? [simbol] : [],
            emas: kelas === 'emas',
          }),
        })
        if (!res.ok) return
        const json = await res.json()
        setData(prev => {
          const p = prev as Record<string, any>
          return {
            ...prev,
            kurs: Number(json.kurs) > 0 ? Number(json.kurs) : p.kurs,
            harga: {
              ...(p.harga || {}),
              ...(json.harga && typeof json.harga === 'object' ? json.harga : {}),
            },
          } as Data
        })
      } catch {}
    },
    [],
  )

  const { barisPerKelas, semuaBaris } = useMemo(() => {
    const raw = data as Record<string, any>
    const petaHarga: Record<string, number> = raw.harga || {}
    const perKelas = {} as Record<Kelas, (Baris & { kelas: Kelas; aset: Aset })[]>
    const gabungan: (Baris & { kelas: Kelas; aset: Aset })[] = []

    for (const k of KELAS) {
      const list: any[] = Array.isArray(raw[k]) ? raw[k] : []
      const hasilKelas: (Baris & { kelas: Kelas; aset: Aset })[] = list.map(a => {
        const terima = punyaTerima(k) ? totalTerima(a) : 0

        if (k === 'properti') {
          const modal = Number(a.hargaBeli) || 0
          const nilai = Number(a.nilaiSekarang) > 0 ? Number(a.nilaiSekarang) : modal
          return {
            id: a.id,
            kelas: k,
            aset: a,
            nama: a.lokasi || t('Properti'),
            sub: t(a.jenis || 'Rumah'),
            info: a.tanggal ? `${t('Tanggal beli')}: ${a.tanggal}` : '',
            beli: modal,
            kini: nilai,
            modal,
            nilai,
            terima,
            realisasi: 0,
          }
        }

        if (k === 'deposito') {
          const pokok = Number(a.pokok) || 0
          const bungaPct = Number(a.bunga) || 0
          const tenorBln = Number(a.tenor) || 1
          const estBunga = pokok * (bungaPct / 100) * (tenorBln / 12) * 0.8
          const sisaHari = a.jatuhTempo ? selisihHari(hariIni(), a.jatuhTempo) : 0
          const jatuhSegera = a.jatuhTempo && sisaHari <= 7
          return {
            id: a.id,
            kelas: k,
            aset: a,
            nama: a.bank || t('Deposito'),
            sub: `${bungaPct}% / yr · ${tenorBln} bulan`,
            info: a.jatuhTempo ? `Jatuh Tempo: ${a.jatuhTempo}` : '',
            warn: Boolean(jatuhSegera),
            est: pokok + estBunga,
            beli: pokok,
            kini: pokok,
            modal: pokok,
            nilai: pokok,
            terima,
            realisasi: 0,
          }
        }

        const rt = ringkasTrx(daftarTrx(k, a))
        const usd = (k === 'crypto' && a.mata === 'USD') || k === 'ussaham'
        const kursBeliAset = k === 'ussaham' && Number(a.kursBeli) > 0 ? Number(a.kursBeli) : kurs
        const keyHarga = kunciSeri(k, a)
        const hargaPasarRaw =
          k === 'reksa'
            ? Number(a.navTerbaru) > 0
              ? Number(a.navTerbaru)
              : rt.rata
            : k === 'emas' && Number(a.hargaManual) > 0
              ? Number(a.hargaManual)
              : Number(petaHarga[keyHarga]) > 0
                ? Number(petaHarga[keyHarga])
                : Number(petaHarga[`${k}:${a.kode || a.coinId || a.mata || 'EMAS'}`]) > 0
                  ? Number(petaHarga[`${k}:${a.kode || a.coinId || a.mata || 'EMAS'}`])
                  : rt.rata

        const beliIdr = usd ? rt.rata * kursBeliAset : rt.rata
        const kiniIdr = usd ? hargaPasarRaw * kurs : hargaPasarRaw
        const modalIdr = usd ? rt.modal * kursBeliAset : rt.modal
        const nilaiIdr = rt.jumlah * kiniIdr
        const realisasiRaw = (rt as any).realisasi || 0
        const realisasiIdr = usd ? realisasiRaw * kurs : realisasiRaw
        const terimaIdr = mataTerima(k, a) === 'USD' ? terima * kurs : terima

        const namaAset =
          k === 'saham' || k === 'ussaham'
            ? String(a.kode || '')
            : k === 'reksa'
              ? String(a.nama || '')
              : k === 'crypto'
                ? String(a.simbol || a.coinId || '').toUpperCase()
                : k === 'forex'
                  ? String(a.mata || '').toUpperCase()
                  : t(a.jenis || 'Emas')

        const subAset =
          k === 'ussaham'
            ? `${t(a.jenis || 'Saham')} · US$${hargaPasarRaw.toLocaleString(loc, { maximumFractionDigits: 2 })}`
            : k === 'reksa'
              ? t(a.jenis || 'Pasar uang')
              : k === 'crypto'
                ? String(a.coinId || '')
                : k === 'forex'
                  ? `Kurs Beli: ${rp(rt.rata)}`
                  : t(NAMA[k])

        return {
          id: a.id,
          kelas: k,
          aset: a,
          nama: namaAset,
          sub: subAset,
          info: labelJumlah(k, rt.jumlah, a, loc, t),
          beli: beliIdr,
          kini: kiniIdr,
          modal: modalIdr,
          nilai: nilaiIdr,
          terima: terimaIdr,
          realisasi: realisasiIdr,
        }
      })

      perKelas[k] = hasilKelas
      gabungan.push(...hasilKelas)
    }

    return { barisPerKelas: perKelas, semuaBaris: gabungan }
  }, [data, kurs, loc, t])

  const kasList = useMemo(() => ambilKas(data), [data])
  const totalKasIdr = useMemo(() => hitungTotalKasIDR(kasList, kurs), [kasList, kurs])
  const watchlistItems = useMemo(() => ambilWatchlist(data), [data])
  const jumlahWatchlistTercapai = useMemo(
    () => watchlistItems.filter(it => targetWatchlistTercapai(it, hargaWatchlist(it, data))).length,
    [watchlistItems, data],
  )

  const ringkasanTotal = useMemo(() => {
    const modal = semuaBaris.reduce((acc, r) => acc + r.modal, 0)
    const nilaiInvestasi = semuaBaris.reduce((acc, r) => acc + r.nilai, 0)
    const terima = semuaBaris.reduce((acc, r) => acc + (r.terima || 0), 0)
    const realisasi = semuaBaris.reduce((acc, r) => acc + (r.realisasi || 0), 0)
    const untung = nilaiInvestasi - modal + terima + realisasi
    const untungPct = modal > 0 ? (untung / modal) * 100 : 0
    const kekayaanBersih = nilaiInvestasi + totalKasIdr

    const denganPct = semuaBaris
      .filter(r => r.modal > 0)
      .map(r => {
        const pl = r.nilai - r.modal + (r.terima || 0) + (r.realisasi || 0)
        return { ...r, pl, pct: (pl / r.modal) * 100 }
      })
      .sort((a, b) => b.pct - a.pct)

    const alokasi = KELAS.map(k => {
      const nilai = barisPerKelas[k].reduce((acc, r) => acc + r.nilai, 0)
      return {
        kelas: k,
        nama: t(NAMA[k]),
        nilai,
        warna: WARNA[k],
        persen: nilaiInvestasi > 0 ? (nilai / nilaiInvestasi) * 100 : 0,
      }
    }).filter(x => x.nilai > 0)

    return {
      modal,
      nilaiInvestasi,
      kekayaanBersih,
      terima,
      realisasi,
      untung,
      untungPct,
      terbaik: denganPct[0] || null,
      terlemah: denganPct.length > 1 ? denganPct[denganPct.length - 1] : null,
      alokasi,
    }
  }, [semuaBaris, totalKasIdr, barisPerKelas, t])

  // Item running text harga pasar di bagian bawah layar
  const tickerItems = useMemo(() => {
    const list: { label: string; harga: string; perubahan?: number }[] = [
      { label: 'USD/IDR', harga: rp(kurs) },
    ]
    for (const r of semuaBaris) {
      if (r.kini && r.kini > 0 && r.kelas !== 'deposito' && r.kelas !== 'properti') {
        const ubah = r.beli && r.beli > 0 ? ((r.kini - r.beli) / r.beli) * 100 : undefined
        list.push({
          label: r.nama,
          harga: rp(r.kini),
          perubahan: ubah,
        })
      }
    }
    return list
  }, [kurs, semuaBaris])

  const simpanAset = (k: Kelas, obj: any) => {
    setData(prev => {
      const raw = prev as Record<string, any>
      const list: any[] = Array.isArray(raw[k]) ? raw[k] : []
      const ada = list.some(x => x.id === obj.id)
      const listBaru = ada ? list.map(x => (x.id === obj.id ? obj : x)) : [obj, ...list]
      return { ...prev, [k]: listBaru } as Data
    })
    setModalAset(null)
  }

  const hapusAset = (k: Kelas, id: string) => {
    setData(prev => {
      const raw = prev as Record<string, any>
      const list: any[] = Array.isArray(raw[k]) ? raw[k] : []
      return { ...prev, [k]: list.filter(x => x.id !== id) } as Data
    })
    if (fokusId === id) setFokusId(null)
  }

  const simpanTrx = (k: Kelas, asetObj: any, trxBaru: Trx, isBaru: boolean) => {
    setData(prev => {
      const raw = prev as Record<string, any>
      const listLama = daftarTrx(k, asetObj)
      const ada = listLama.some(x => x.id === trxBaru.id)
      const listTrxBerikut = ada
        ? listLama.map(x => (x.id === trxBaru.id ? trxBaru : x))
        : [...listLama, trxBaru]
      const asetUpdate = terapkan(k, asetObj, listTrxBerikut)

      const listAset: any[] = Array.isArray(raw[k]) ? raw[k] : []
      const nextState: any = {
        ...prev,
        [k]: listAset.map(x => (x.id === asetObj.id ? asetUpdate : x)),
      }

      if (isBaru && ambilAutoSyncKas(prev)) {
        const kasSekarang = ambilKas(prev)
        const usd = (k === 'crypto' && asetObj.mata === 'USD') || k === 'ussaham'
        const targetMata: 'IDR' | 'USD' = usd ? 'USD' : 'IDR'
        const akunCocok =
          kasSekarang.find(a => a.mata === targetMata && a.tipe === 'RDN') ||
          kasSekarang.find(a => a.mata === targetMata)

        if (akunCocok) {
          const nilai = trxBaru.jumlah * trxBaru.harga
          const saldoBaru =
            trxBaru.jenis === 'beli'
              ? Math.max(0, akunCocok.saldo - nilai)
              : akunCocok.saldo + nilai
          nextState.kas = kasSekarang.map(a =>
            a.id === akunCocok.id ? { ...a, saldo: saldoBaru } : a,
          )
          const mutasiBaru: MutasiKas = {
            id: uid(),
            akunId: akunCocok.id,
            akunNama: akunCocok.nama,
            tanggal: trxBaru.tanggal,
            jenis: trxBaru.jenis === 'beli' ? 'keluar' : 'masuk',
            jumlah: nilai,
            mata: akunCocok.mata,
            keterangan: `${trxBaru.jenis === 'beli' ? 'Beli' : 'Jual'} ${asetObj.kode || asetObj.simbol || asetObj.nama || ''}`.trim(),
          }
          nextState.mutasiKas = [mutasiBaru, ...ambilMutasiKas(prev)].slice(0, 200)
        }
      }

      return nextState as Data
    })
    setModalTrx(null)
  }

  const hapusTrx = (k: Kelas, asetObj: any, trxId: string) => {
    setData(prev => {
      const raw = prev as Record<string, any>
      const sisa = daftarTrx(k, asetObj).filter(x => x.id !== trxId)
      if (!sisa.length) return prev
      const asetUpdate = terapkan(k, asetObj, sisa)
      const listAset: any[] = Array.isArray(raw[k]) ? raw[k] : []
      return {
        ...prev,
        [k]: listAset.map(x => (x.id === asetObj.id ? asetUpdate : x)),
      } as Data
    })
  }

  const prosesImporCsvTrx = (e: React.FormEvent) => {
    e.preventDefault()
    if (!modalImporTrx || !teksCsvTrx.trim()) return
    const { k, a } = modalImporTrx
    const baris = teksCsvTrx
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(Boolean)

    const tambahan: Trx[] = []
    for (const line of baris) {
      const cols = line.split(/[,;\t]/).map(c => c.trim())
      if (cols.length < 3) continue
      const [col0, col1, col2, col3] = cols
      if (/tanggal|date/i.test(col0)) continue

      const tanggal = /^\d{4}-\d{2}-\d{2}$/.test(col0) ? col0 : hariIni()
      const hasJenis = cols.length >= 4 && /^(beli|jual|buy|sell)$/i.test(col1)
      const jenis: 'beli' | 'jual' =
        hasJenis && /^(jual|sell)$/i.test(col1) ? 'jual' : 'beli'
      const qtyRaw = Number((hasJenis ? col2 : col1).replace(/[^0-9.-]/g, ''))
      const hargaRaw = Number((hasJenis ? col3 : col2).replace(/[^0-9.-]/g, ''))

      if (qtyRaw > 0 && hargaRaw >= 0) {
        tambahan.push({
          id: uid(),
          tanggal,
          jenis,
          jumlah: qtyRaw,
          harga: hargaRaw,
        })
      }
    }

    if (tambahan.length > 0) {
      setData(prev => {
        const raw = prev as Record<string, any>
        const gabung = [...daftarTrx(k, a), ...tambahan]
        const asetUpdate = terapkan(k, a, gabung)
        const listAset: any[] = Array.isArray(raw[k]) ? raw[k] : []
        return {
          ...prev,
          [k]: listAset.map(x => (x.id === a.id ? asetUpdate : x)),
        } as Data
      })
    }

    setTeksCsvTrx('')
    setModalImporTrx(null)
  }

  const simpanTerima = (k: Kelas, asetObj: any, item: Terima) => {
    setData(prev => {
      const raw = prev as Record<string, any>
      const lama = daftarTerima(asetObj)
      const ada = lama.some(x => x.id === item.id)
      const baru = ada ? lama.map(x => (x.id === item.id ? item : x)) : [item, ...lama]
      const asetUpdate = { ...asetObj, terima: baru }
      const listAset: any[] = Array.isArray(raw[k]) ? raw[k] : []
      return {
        ...prev,
        [k]: listAset.map(x => (x.id === asetObj.id ? asetUpdate : x)),
      } as Data
    })
    setModalTerima(null)
  }

  const hapusTerima = (k: Kelas, asetObj: any, terimaId: string) => {
    setData(prev => {
      const raw = prev as Record<string, any>
      const baru = daftarTerima(asetObj).filter(x => x.id !== terimaId)
      const asetUpdate = { ...asetObj, terima: baru }
      const listAset: any[] = Array.isArray(raw[k]) ? raw[k] : []
      return {
        ...prev,
        [k]: listAset.map(x => (x.id === asetObj.id ? asetUpdate : x)),
      } as Data
    })
  }

  const eksporJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `portofolio-${hariIni()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const eksporCsv = () => {
    const header = ['Kelas', 'Aset', 'Sub', 'Info', 'Modal_IDR', 'Nilai_IDR', 'Untung_Rugi_IDR']
    const lines = [
      header.join(','),
      ...semuaBaris.map(r =>
        [
          `"${t(NAMA[r.kelas])}"`,
          `"${r.nama.replace(/"/g, '""')}"`,
          `"${r.sub.replace(/"/g, '""')}"`,
          `"${r.info.replace(/"/g, '""')}"`,
          Math.round(r.modal),
          Math.round(r.nilai),
          Math.round(r.nilai - r.modal + (r.terima || 0) + (r.realisasi || 0)),
        ].join(','),
      ),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `portofolio-${hariIni()}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const imporJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'))
        if (parsed && typeof parsed === 'object') {
          setData({ ...dataKosong(), ...parsed } as Data)
          setTab('ringkasan')
        }
      } catch {}
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const barisTampil = useMemo(
    () => (filterKelas === 'semua' ? semuaBaris : barisPerKelas[filterKelas]),
    [filterKelas, semuaBaris, barisPerKelas],
  )

  const itemFokus = useMemo(
    () => semuaBaris.find(r => r.id === fokusId) || null,
    [semuaBaris, fokusId],
  )

  const beritaMeta = useMemo(() => {
    if (itemFokus) {
      return {
        q: `${itemFokus.nama} ${t(NAMA[itemFokus.kelas])}`,
        label: itemFokus.nama,
      }
    }
    if (filterKelas !== 'semua') {
      return {
        q: `${t(NAMA[filterKelas])} investasi`,
        label: t(NAMA[filterKelas]),
      }
    }
    return {
      q: lang === 'en' ? 'stock market crypto gold economy' : 'investasi saham IHSG emas crypto',
      label: t('Semua'),
    }
  }, [itemFokus, filterKelas, lang, t])

  const semuaPenerimaan = useMemo(() => {
    const list: {
      id: string
      tanggal: string
      aset: string
      kelas: Kelas
      jenis: string
      jumlahIdr: number
    }[] = []
    const raw = data as Record<string, any>
    for (const k of KELAS) {
      if (!punyaTerima(k)) continue
      for (const a of raw[k] || []) {
        const usd = mataTerima(k, a) === 'USD'
        const namaAset = a.kode || a.simbol || a.nama || a.bank || a.lokasi || t(NAMA[k])
        for (const trm of daftarTerima(a)) {
          list.push({
            id: trm.id,
            tanggal: trm.tanggal,
            aset: namaAset,
            kelas: k,
            jenis: trm.jenis,
            jumlahIdr: usd ? trm.jumlah * kurs : trm.jumlah,
          })
        }
      }
    }
    return list.sort((a, b) => b.tanggal.localeCompare(a.tanggal))
  }, [data, kurs, t])

  const peringkatAset = useMemo(() => {
    return [...semuaBaris]
      .map(r => {
        const pl = r.nilai - r.modal + (r.terima || 0) + (r.realisasi || 0)
        const returnPct = r.modal > 0 ? (pl / r.modal) * 100 : 0
        return { ...r, pl, returnPct }
      })
      .sort((a, b) => b.returnPct - a.returnPct)
  }, [semuaBaris])

  const fiturAktif = tab === 'kas' || tab === 'watchlist' || tab === 'pendapatan' || tab === 'impor'

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* Header Global */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/85">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setTampilLanding(true)}
              className="flex items-center gap-2 text-left font-bold tracking-tight text-slate-900 hover:opacity-80 dark:text-white"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-sm font-extrabold text-white shadow-sm">
                P
              </span>
              <span className="text-base">PortoTracker</span>
            </button>

            {!tampilLanding && (
              <nav className="hidden items-center gap-1 rounded-xl bg-slate-100 p-1 md:flex dark:bg-slate-800/80">
                <button
                  type="button"
                  onClick={() => setTab('ringkasan')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    tab === 'ringkasan'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {t('Ringkasan')}
                </button>

                <button
                  type="button"
                  onClick={() => setTab('investasi')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    tab === 'investasi'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {t('Investasi')}
                </button>

                {/* Dropdown Fitur & Alat (termasuk Pengaturan) */}
                <div className="relative" ref={menuAlatRef}>
                  <button
                    type="button"
                    onClick={() => setMenuAlatBuka(v => !v)}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      fiturAktif
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    <span>{t('Fitur & Alat')}</span>
                    {jumlahWatchlistTercapai > 0 && (
                      <span className="rounded-full bg-emerald-600 px-1.5 py-0.2 text-[10px] font-bold text-white">
                        {jumlahWatchlistTercapai}
                      </span>
                    )}
                    <span className="text-[10px]">▾</span>
                  </button>

                  {menuAlatBuka && (
                    <div className="animate-modal-pop absolute left-0 mt-1.5 w-56 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
                      <button
                        type="button"
                        onClick={() => {
                          setTab('kas')
                          setMenuAlatBuka(false)
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                          tab === 'kas'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span>{t('Kas & RDN')}</span>
                        {kasList.length > 0 && (
                          <span className="text-[11px] text-slate-400">{kasList.length}</span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setTab('watchlist')
                          setMenuAlatBuka(false)
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                          tab === 'watchlist'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span>{t('Watchlist')}</span>
                        {jumlahWatchlistTercapai > 0 && (
                          <span className="rounded-full bg-emerald-600 px-1.5 text-[10px] font-bold text-white">
                            {jumlahWatchlistTercapai}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setTab('pendapatan')
                          setMenuAlatBuka(false)
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                          tab === 'pendapatan'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span>{t('Pendapatan & Peringkat')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setTab('impor')
                          setMenuAlatBuka(false)
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                          tab === 'impor'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span>{t('Impor / Ekspor')}</span>
                      </button>

                      <div className="my-1 border-t border-slate-200/80 dark:border-slate-800" />

                      <button
                        type="button"
                        onClick={() => {
                          setKursManual(String(kurs))
                          setModalPengaturan(true)
                          setMenuAlatBuka(false)
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <span>{t('Pengaturan')}</span>
                      </button>
                    </div>
                  )}
                </div>
              </nav>
            )}
          </div>

          {/* Kontrol Kanan */}
          <div className="flex items-center gap-1.5">
            {!tampilLanding && (
              <>
                <button
                  type="button"
                  onClick={() => refreshHarga()}
                  disabled={memuatHarga}
                  className="btn !px-2.5 !py-1.5 text-xs"
                >
                  {memuatHarga ? t('Memperbarui…') : t('Refresh')}
                </button>

                <button
                  type="button"
                  onClick={toggleSembunyi}
                  className="btn !px-2.5 !py-1.5 text-xs"
                  title={sembunyi ? 'Tampilkan nominal' : 'Sembunyikan nominal'}
                >
                  {sembunyi ? '👁‍🗨' : '👁'}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={toggleGelap}
              className="btn !px-2.5 !py-1.5 text-xs"
              title={gelap ? 'Mode terang' : 'Mode gelap'}
            >
              {gelap ? '☀' : '☾'}
            </button>

            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => ubahBahasa('id')}
                className={`rounded-lg px-2 py-1 transition ${
                  lang === 'id'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => ubahBahasa('en')}
                className={`rounded-lg px-2 py-1 transition ${
                  lang === 'en'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Landing Page */}
      {tampilLanding ? (
        <main className="mx-auto max-w-5xl px-4 py-12 sm:py-16">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
              Portfolio Tracker · Multi-Asset
            </span>

            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
              Pantau Seluruh Portofolio Investasi dalam Satu Layar
            </h1>

            <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
              {lang === 'en'
                ? 'Track Indonesian stocks, US stocks, mutual funds, crypto, forex, gold, property, and time deposits in real time.'
                : 'Pantau saham Indonesia, saham AS, reksadana, crypto, forex, emas, properti, hingga deposito secara real-time.'}
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setTampilLanding(false)
                  setTab('ringkasan')
                }}
                className="btn-p !px-5 !py-2.5 text-sm"
              >
                {lang === 'en' ? 'Open Portfolio' : 'Buka Portofolio'}
              </button>

              <button
                type="button"
                onClick={() => {
                  const demo = dataContoh()
                  setData(demo)
                  setTampilLanding(false)
                  setTab('ringkasan')
                }}
                className="btn !px-5 !py-2.5 text-sm"
              >
                {lang === 'en' ? 'Load Sample Data' : 'Isi Data Contoh'}
              </button>
            </div>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                judul: lang === 'en' ? 'Multi-Asset Class' : 'Multi-Kelas Aset',
                desc:
                  lang === 'en'
                    ? 'IDX Stocks, US Stocks / ETF, Mutual Funds, Crypto, Forex, Gold, Property, Time Deposits'
                    : 'Saham Indonesia, Saham AS / ETF, Reksadana, Crypto, Forex, Emas, Properti, Deposito',
              },
              {
                judul: lang === 'en' ? 'Live Market Prices' : 'Harga Pasar Otomatis',
                desc:
                  lang === 'en'
                    ? 'Automatic USD/IDR conversion and real-time market valuation'
                    : 'Konversi kurs USD/IDR otomatis dan valuasi harga pasar terkini',
              },
              {
                judul: lang === 'en' ? 'Average Simulator' : 'Simulasi Average',
                desc:
                  lang === 'en'
                    ? 'Simulate Average Down & Average Up before adding new positions'
                    : 'Simulasi Average Down & Average Up sebelum menambah pembelian',
              },
              {
                judul: lang === 'en' ? 'Income & Cash Flow' : 'Analisis Pendapatan',
                desc:
                  lang === 'en'
                    ? 'Track dividends, interest, coupons, rent, and RDN cash balance'
                    : 'Catat dividen, bunga, kupon, sewa, serta saldo Kas & RDN',
              },
            ].map(f => (
              <div key={f.judul} className={card}>
                <h2 className="text-sm font-bold">{f.judul}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{f.desc}</p>
              </div>
            ))}
          </div>
        </main>
      ) : (
        /* Konten Utama Aplikasi */
        <main className="mx-auto max-w-6xl space-y-5 px-4 pb-24 pt-5 md:pb-12">
          {tab === 'ringkasan' && (
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className={card}>
                  <p className="text-xs font-medium text-slate-500">Total Nilai Portofolio</p>
                  <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">
                    {M(ringkasanTotal.nilaiInvestasi)}
                  </p>
                  {totalKasIdr > 0 && (
                    <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                      Kekayaan Bersih: {M(ringkasanTotal.kekayaanBersih)}
                    </p>
                  )}
                </div>

                <div className={card}>
                  <p className="text-xs font-medium text-slate-500">Total Modal</p>
                  <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">
                    {M(ringkasanTotal.modal)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                    Kurs USD/IDR: {rp(kurs)}
                  </p>
                </div>

                <div className={card}>
                  <p className="text-xs font-medium text-slate-500">Total Untung/Rugi</p>
                  <p
                    className={`mt-1 text-2xl font-bold tracking-tight tabular-nums ${warnaAngka(ringkasanTotal.untung)}`}
                  >
                    {M(ringkasanTotal.untung)}
                  </p>
                  <p
                    className={`mt-1 text-xs font-semibold tabular-nums ${warnaAngka(ringkasanTotal.untung)}`}
                  >
                    {pct(ringkasanTotal.untungPct)}
                  </p>
                </div>

                <div className={card}>
                  <p className="text-xs font-medium text-slate-500">Total Penerimaan</p>
                  <p className="mt-1 text-2xl font-bold tracking-tight text-emerald-600 tabular-nums dark:text-emerald-400">
                    {M(ringkasanTotal.terima)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                    Saldo Kas & RDN: {M(totalKasIdr)}
                  </p>
                </div>
              </div>

              {semuaBaris.length === 0 ? (
                <div className={`${card} py-12 text-center`}>
                  <p className="text-sm text-slate-500">
                    {t('Belum ada aset di sini. Tekan Tambah untuk memasukkan yang pertama.')}
                  </p>
                  <div className="mt-4 flex justify-center gap-2">
                    <button
                      type="button"
                      className="btn-p text-xs"
                      onClick={() => setModalAset({ k: 'saham' })}
                    >
                      + {t('Tambah')} {t('Saham Indonesia')}
                    </button>
                    <button
                      type="button"
                      className="btn text-xs"
                      onClick={() => setData(dataContoh())}
                    >
                      Isi Data Contoh
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid gap-4 lg:grid-cols-5">
                  <div className={`${card} lg:col-span-2`}>
                    <h2 className="mb-3 text-sm font-bold">Alokasi Aset</h2>
                    <div className="h-52">
                      <ResponsiveContainer>
                        <PieChart>
                          <Pie
                            data={ringkasanTotal.alokasi}
                            dataKey="nilai"
                            nameKey="nama"
                            innerRadius={52}
                            outerRadius={80}
                            paddingAngle={2}
                          >
                            {ringkasanTotal.alokasi.map(entry => (
                              <Cell key={entry.kelas} fill={entry.warna} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(val: number) => M(val)} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="mt-2 space-y-2">
                      {ringkasanTotal.alokasi.map(al => (
                        <div key={al.kelas} className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: al.warna }}
                            />
                            <span className="font-medium">{al.nama}</span>
                          </div>
                          <div className="text-right tabular-nums">
                            <span className="font-semibold">{al.persen.toFixed(1)}%</span>
                            <span className="ml-2 text-slate-500">{M(al.nilai)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className={`${card} lg:col-span-3`}>
                    <div className="mb-3 flex items-center justify-between">
                      <h2 className="text-sm font-bold">Performa per Kelas Aset</h2>
                      <button
                        type="button"
                        onClick={() => setTab('investasi')}
                        className="text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
                      >
                        {t('Investasi')} →
                      </button>
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
                      <table className="w-full text-xs">
                        <thead className="bg-slate-50 text-left text-slate-500 dark:bg-slate-800/60">
                          <tr>
                            <th className="px-3 py-2 font-medium">Kelas Aset</th>
                            <th className="px-3 py-2 text-right font-medium">{t('Modal')}</th>
                            <th className="px-3 py-2 text-right font-medium">{t('Nilai')}</th>
                            <th className="px-3 py-2 text-right font-medium">{t('Untung/rugi')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                          {KELAS.map(k => {
                            const items = barisPerKelas[k]
                            if (!items.length) return null
                            const mod = items.reduce((s, x) => s + x.modal, 0)
                            const nil = items.reduce((s, x) => s + x.nilai, 0)
                            const pl = items.reduce(
                              (s, x) =>
                                s + (x.nilai - x.modal + (x.terima || 0) + (x.realisasi || 0)),
                              0,
                            )
                            const pp = mod > 0 ? (pl / mod) * 100 : 0
                            return (
                              <tr
                                key={k}
                                onClick={() => {
                                  setFilterKelas(k)
                                  setTab('investasi')
                                }}
                                className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                              >
                                <td className="px-3 py-2.5 font-semibold">
                                  {t(NAMA[k])}{' '}
                                  <span className="font-normal text-slate-400">
                                    ({items.length})
                                  </span>
                                </td>
                                <td className="px-3 py-2.5 text-right tabular-nums">{M(mod)}</td>
                                <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                                  {M(nil)}
                                </td>
                                <td
                                  className={`px-3 py-2.5 text-right font-semibold tabular-nums ${warnaAngka(pl)}`}
                                >
                                  {M(pl)} ({pct(pp)})
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>

                    {(ringkasanTotal.terbaik || ringkasanTotal.terlemah) && (
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        {ringkasanTotal.terbaik && (
                          <div className="rounded-xl bg-emerald-50/70 p-3 dark:bg-emerald-950/30">
                            <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                              Aset Terbaik
                            </p>
                            <div className="mt-1 flex items-baseline justify-between">
                              <span className="text-sm font-bold">
                                {ringkasanTotal.terbaik.nama}
                              </span>
                              <span className="text-xs font-bold text-emerald-600 tabular-nums">
                                {pct(ringkasanTotal.terbaik.pct)}
                              </span>
                            </div>
                          </div>
                        )}

                        {ringkasanTotal.terlemah && (
                          <div className="rounded-xl bg-slate-100/80 p-3 dark:bg-slate-800/60">
                            <p className="text-[11px] font-medium text-slate-500">
                              Aset Terlemah
                            </p>
                            <div className="mt-1 flex items-baseline justify-between">
                              <span className="text-sm font-bold">
                                {ringkasanTotal.terlemah.nama}
                              </span>
                              <span
                                className={`text-xs font-bold tabular-nums ${warnaAngka(ringkasanTotal.terlemah.pct)}`}
                              >
                                {pct(ringkasanTotal.terlemah.pct)}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'investasi' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setFilterKelas('semua')
                      setFokusId(null)
                    }}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      filterKelas === 'semua'
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-400'
                    }`}
                  >
                    {t('Semua')} · {semuaBaris.length}
                  </button>

                  {KELAS.map(k => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        setFilterKelas(k)
                        setFokusId(null)
                      }}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        filterKelas === k
                          ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                          : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-400'
                      }`}
                    >
                      {t(NAMA[k])} · {barisPerKelas[k].length}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className="btn-p text-xs"
                  onClick={() =>
                    setModalAset({ k: filterKelas === 'semua' ? 'saham' : filterKelas })
                  }
                >
                  + {t('Tambah')} {filterKelas === 'semua' ? t('Aset') : t(NAMA[filterKelas])}
                </button>
              </div>

              <div className="grid gap-4 lg:grid-cols-3">
                <div className="space-y-4 lg:col-span-2">
                  {itemFokus && (
                    <RingkasanAset
                      k={itemFokus.kelas}
                      a={itemFokus.aset}
                      r={itemFokus}
                      cache={cache}
                      M={M}
                      t={t}
                      kurs={kurs}
                      saldoKasIdr={totalKasIdr}
                      onClose={() => setFokusId(null)}
                      onTambahTrx={() =>
                        setModalTrx({ k: itemFokus.kelas, a: itemFokus.aset })
                      }
                      onImporTrx={() =>
                        setModalImporTrx({ k: itemFokus.kelas, a: itemFokus.aset })
                      }
                      onUbahTrx={trxId => {
                        const found = daftarTrx(itemFokus.kelas, itemFokus.aset).find(
                          x => x.id === trxId,
                        )
                        if (found) {
                          setModalTrx({ k: itemFokus.kelas, a: itemFokus.aset, awal: found })
                        }
                      }}
                      onHapusTrx={trxId =>
                        hapusTrx(itemFokus.kelas, itemFokus.aset, trxId)
                      }
                      onTambahTerima={() =>
                        setModalTerima({ k: itemFokus.kelas, a: itemFokus.aset })
                      }
                      onUbahTerima={trmId => {
                        const found = daftarTerima(itemFokus.aset).find(x => x.id === trmId)
                        if (found) {
                          setModalTerima({ k: itemFokus.kelas, a: itemFokus.aset, awal: found })
                        }
                      }}
                      onHapusTerima={trmId =>
                        hapusTerima(itemFokus.kelas, itemFokus.aset, trmId)
                      }
                    />
                  )}

                  <Daftar
                    rows={barisTampil}
                    M={M}
                    t={t}
                    fokus={fokusId}
                    onFokus={id => setFokusId(prev => (prev === id ? null : id))}
                    bisaBeli={filterKelas === 'semua' ? true : punyaTrx(filterKelas)}
                    onBeli={id => {
                      const target = semuaBaris.find(r => r.id === id)
                      if (target && punyaTrx(target.kelas)) {
                        setModalTrx({ k: target.kelas, a: target.aset })
                      }
                    }}
                    onEdit={id => {
                      const target = semuaBaris.find(r => r.id === id)
                      if (target) setModalAset({ k: target.kelas, awal: target.aset })
                    }}
                    onDel={id => {
                      const target = semuaBaris.find(r => r.id === id)
                      if (target) hapusAset(target.kelas, id)
                    }}
                  />
                </div>

                <div>
                  <Berita
                    q={beritaMeta.q}
                    label={beritaMeta.label}
                    lang={lang}
                    t={t}
                  />
                </div>
              </div>
            </div>
          )}

          {tab === 'kas' && (
            <KasRdn
              d={data}
              kurs={kurs}
              M={M}
              t={t}
              onSimpanKas={(kasBaru: AkunKas[], mutasiBaru: MutasiKas[], autoSyncBaru: boolean) =>
                setData(
                  prev =>
                    ({
                      ...prev,
                      kas: kasBaru,
                      mutasiKas: mutasiBaru,
                      autoSyncKas: autoSyncBaru,
                    }) as Data,
                )
              }
            />
          )}

          {tab === 'watchlist' && (
            <Watchlist
              d={data}
              t={t}
              onSimpanWatchlist={(items: ItemWatchlist[]) =>
                setData(prev => ({ ...prev, watchlist: items }) as Data)
              }
              onCekHarga={cekHargaWatchlist}
              onTambahKePorto={(k: Kelas) => {
                setFilterKelas(k)
                setTab('investasi')
                setModalAset({ k })
              }}
            />
          )}

          {tab === 'pendapatan' && (
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className={card}>
                  <p className="text-xs font-medium text-slate-500">Total Penerimaan</p>
                  <p className="mt-1 text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                    {M(ringkasanTotal.terima)}
                  </p>
                </div>
                <div className={card}>
                  <p className="text-xs font-medium text-slate-500">
                    {t('Untung/rugi terealisasi')}
                  </p>
                  <p
                    className={`mt-1 text-2xl font-bold tabular-nums ${warnaAngka(ringkasanTotal.realisasi)}`}
                  >
                    {M(ringkasanTotal.realisasi)}
                  </p>
                </div>
                <div className={card}>
                  <p className="text-xs font-medium text-slate-500">{t('Yield penerimaan')}</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums">
                    {ringkasanTotal.modal > 0
                      ? `${((ringkasanTotal.terima / ringkasanTotal.modal) * 100).toFixed(2)}%`
                      : '0.00%'}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <div className={card}>
                  <h2 className="mb-3 text-sm font-bold">Peringkat Performa Aset</h2>
                  {peringkatAset.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-500">
                      {t('Belum ada aset di sini. Tekan Tambah untuk memasukkan yang pertama.')}
                    </p>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
                      <table className="w-full text-xs">
                        <thead className="bg-slate-50 text-left text-slate-500 dark:bg-slate-800/60">
                          <tr>
                            <th className="px-3 py-2 font-medium">#</th>
                            <th className="px-3 py-2 font-medium">{t('Aset')}</th>
                            <th className="px-3 py-2 text-right font-medium">
                              {t('Untung/rugi')}
                            </th>
                            <th className="px-3 py-2 text-right font-medium">%</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                          {peringkatAset.map((r, idx) => (
                            <tr key={r.id}>
                              <td className="px-3 py-2 font-semibold text-slate-400">
                                {idx + 1}
                              </td>
                              <td className="px-3 py-2">
                                <p className="font-semibold">{r.nama}</p>
                                <p className="text-[11px] text-slate-500">{t(NAMA[r.kelas])}</p>
                              </td>
                              <td
                                className={`px-3 py-2 text-right font-semibold tabular-nums ${warnaAngka(r.pl)}`}
                              >
                                {M(r.pl)}
                              </td>
                              <td
                                className={`px-3 py-2 text-right font-bold tabular-nums ${warnaAngka(r.returnPct)}`}
                              >
                                {pct(r.returnPct)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className={card}>
                  <h2 className="mb-3 text-sm font-bold">{t('Riwayat penerimaan')}</h2>
                  {semuaPenerimaan.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-500">
                      {t(
                        'Belum ada penerimaan. Catat dividen, kupon, atau sewa yang sudah kamu terima agar ikut dihitung di hasil investasi.',
                      )}
                    </p>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
                      <table className="w-full text-xs">
                        <thead className="bg-slate-50 text-left text-slate-500 dark:bg-slate-800/60">
                          <tr>
                            <th className="px-3 py-2 font-medium">{t('Tanggal')}</th>
                            <th className="px-3 py-2 font-medium">{t('Aset')}</th>
                            <th className="px-3 py-2 font-medium">{t('Jenis')}</th>
                            <th className="px-3 py-2 text-right font-medium">{t('Jumlah')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                          {semuaPenerimaan.map(item => (
                            <tr key={item.id}>
                              <td className="whitespace-nowrap px-3 py-2 tabular-nums">
                                {item.tanggal}
                              </td>
                              <td className="px-3 py-2 font-semibold">{item.aset}</td>
                              <td className="px-3 py-2">{item.jenis}</td>
                              <td className="px-3 py-2 text-right font-semibold text-emerald-600 tabular-nums">
                                {M(item.jumlahIdr)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'impor' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className={`${card} space-y-3`}>
                <h2 className="text-base font-bold">Cadangkan Portofolio</h2>
                <p className="text-xs text-slate-500">
                  Ekspor seluruh data portofolio dalam format JSON, CSV, atau cetak PDF.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button type="button" onClick={eksporJson} className="btn-p text-xs">
                    Ekspor JSON
                  </button>
                  <button type="button" onClick={eksporCsv} className="btn text-xs">
                    Ekspor CSV
                  </button>
                  <button type="button" onClick={() => window.print()} className="btn text-xs">
                    Cetak / Simpan PDF
                  </button>
                </div>
              </div>

              <div className={`${card} space-y-3`}>
                <h2 className="text-base font-bold">Pulihkan Data</h2>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <label className="btn cursor-pointer text-xs">
                    <span>Impor JSON</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      onChange={imporJsonFile}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    className="btn text-xs"
                    onClick={() => {
                      setData(dataContoh())
                      setTab('ringkasan')
                    }}
                  >
                    Isi Data Contoh
                  </button>

                  <button
                    type="button"
                    className="btn text-xs text-red-600"
                    onClick={() => {
                      if (confirm('Reset Data?')) {
                        setData(dataKosong())
                        setFokusId(null)
                      }
                    }}
                  >
                    Reset Data
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      )}

      {/* Running Text Harga Pasar (di atas navigasi PWA mobile) */}
      {!tampilLanding && tickerItems.length > 0 && (
        <div className="no-print fixed inset-x-0 bottom-14 z-20 overflow-hidden border-t border-slate-200/80 bg-white/90 py-1.5 backdrop-blur-md md:bottom-0 dark:border-slate-800/80 dark:bg-slate-900/90">
          <div className="flex w-max animate-[marquee_28s_linear_infinite] gap-6 px-4 text-xs">
            {[...tickerItems, ...tickerItems].map((item, idx) => (
              <span key={idx} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {item.label}
                </span>
                <span className="tabular-nums text-slate-600 dark:text-slate-400">
                  {item.harga}
                </span>
                {item.perubahan !== undefined && (
                  <span className={`font-semibold tabular-nums ${warnaAngka(item.perubahan)}`}>
                    {pct(item.perubahan)}
                  </span>
                )}
              </span>
            ))}
          </div>
          <style jsx>{`
            @keyframes marquee {
              0% {
                transform: translateX(0%);
              }
              100% {
                transform: translateX(-50%);
              }
            }
          `}</style>
        </div>
      )}

      {/* Navigasi Bawah PWA Mobile */}
      {!tampilLanding && (
        <nav className="no-print fixed inset-x-0 bottom-0 z-30 flex h-14 items-center justify-around border-t border-slate-200/80 bg-white/95 backdrop-blur-md md:hidden dark:border-slate-800/80 dark:bg-slate-900/95">
          {[
            { id: 'ringkasan' as TabUtama, label: t('Ringkasan') },
            { id: 'investasi' as TabUtama, label: t('Investasi') },
            { id: 'kas' as TabUtama, label: t('Kas & RDN') },
            { id: 'watchlist' as TabUtama, label: t('Watchlist') },
            { id: 'impor' as TabUtama, label: t('Impor / Ekspor') },
          ].map(navItem => (
            <button
              key={navItem.id}
              type="button"
              onClick={() => setTab(navItem.id)}
              className={`flex flex-1 flex-col items-center justify-center py-1 text-[11px] font-semibold transition ${
                tab === navItem.id
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <span>{navItem.label}</span>
            </button>
          ))}
        </nav>
      )}

      {/* Modal Pengaturan */}
      {modalPengaturan && (
        <div
          role="dialog"
          aria-modal="true"
          className="no-print animate-fade-in fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={() => setModalPengaturan(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="animate-modal-pop w-full max-w-md space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 dark:border-slate-800">
              <h2 className="text-base font-bold">{t('Pengaturan')}</h2>
              <button
                type="button"
                onClick={() => setModalPengaturan(false)}
                className="btn !px-2.5 !py-1 text-xs"
              >
                {t('Tutup')}
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <span className="font-medium">Mode Gelap</span>
                <button type="button" onClick={toggleGelap} className="btn !py-1 text-xs">
                  {gelap ? 'Aktif (☀)' : 'Nonaktif (☾)'}
                </button>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <span className="font-medium">Sembunyikan Nominal</span>
                <button type="button" onClick={toggleSembunyi} className="btn !py-1 text-xs">
                  {sembunyi ? 'Disembunyikan' : 'Ditampilkan'}
                </button>
              </div>

              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <span className="mb-1.5 block font-medium">Kurs USD/IDR Manual</span>
                <div className="flex gap-2">
                  <InputAngka
                    value={kursManual}
                    onChange={e => setKursManual(e.target.value)}
                    placeholder="16200"
                  />
                  <button
                    type="button"
                    className="btn-p !px-3 text-xs"
                    onClick={() => {
                      const val = parseAngka(kursManual)
                      if (val > 0) {
                        setData(prev => ({ ...prev, kurs: val }) as Data)
                        setModalPengaturan(false)
                      }
                    }}
                  >
                    {t('Simpan')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tambah / Ubah Aset */}
      {modalAset && (
        <Form
          k={modalAset.k}
          awal={modalAset.awal}
          t={t}
          onSave={obj => simpanAset(modalAset.k, obj)}
          onClose={() => setModalAset(null)}
        />
      )}

      {/* Modal Tambah / Ubah Transaksi */}
      {modalTrx && (
        <FormTrx
          k={modalTrx.k}
          a={modalTrx.a}
          awal={modalTrx.awal}
          t={t}
          onSave={x => simpanTrx(modalTrx.k, modalTrx.a, x, !modalTrx.awal)}
          onClose={() => setModalTrx(null)}
        />
      )}

      {/* Modal Tambah / Ubah Penerimaan */}
      {modalTerima && (
        <FormTerima
          k={modalTerima.k}
          a={modalTerima.a}
          awal={modalTerima.awal}
          t={t}
          onSave={x => simpanTerima(modalTerima.k, modalTerima.a, x)}
          onClose={() => setModalTerima(null)}
        />
      )}

      {/* Modal Impor CSV / Excel / PDF Transaksi */}
      {modalImporTrx && (
        <div
          role="dialog"
          aria-modal="true"
          className="no-print animate-fade-in fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={() => setModalImporTrx(null)}
        >
          <form
            onSubmit={prosesImporCsvTrx}
            onClick={e => e.stopPropagation()}
            className="animate-modal-pop w-full max-w-md space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 dark:border-slate-800">
              <h2 className="text-base font-bold">{t('Impor CSV / Excel')} / PDF</h2>
              <button
                type="button"
                onClick={() => setModalImporTrx(null)}
                className="btn !px-2.5 !py-1 text-xs"
              >
                {t('Tutup')}
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Format: <code>2026-01-15, beli, 500, 9200</code>
            </p>

            <textarea
              rows={6}
              required
              value={teksCsvTrx}
              onChange={e => setTeksCsvTrx(e.target.value)}
              placeholder={'2026-01-15, beli, 500, 9200\n2026-02-20, jual, 200, 9800'}
              className="w-full rounded-xl border border-slate-200 p-2.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="btn text-xs"
                onClick={() => setModalImporTrx(null)}
              >
                {t('Batal')}
              </button>
              <button type="submit" className="btn-p text-xs">
                {t('Simpan')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
