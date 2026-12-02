'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Aset, Data, Kelas, Terima, Trx } from '@/lib/types'
import { Baris, rp } from '@/lib/calc'
import { daftarTrx, punyaTrx, ringkasTrx, terapkan } from '@/lib/transaksi'
import { daftarTerima, mataTerima, punyaTerima, totalTerima } from '@/lib/penerimaan'
import { Cache, dariApi, hariIni, kunciSeri, selisihHari } from '@/lib/seri'
import { Lang, buatT } from '@/lib/i18n'
import {
  AkunKas,
  ItemWatchlist,
  KelasWatchlist,
  MutasiKas,
  ambilKas,
  ambilWatchlist,
  hargaWatchlist,
  hitungTotalKasIDR,
  sinkronTrxKas,
  targetWatchlistTercapai,
} from '@/lib/ekstra'
import { Form, FormTerima, FormTrx, KELAS, NAMA, WARNA, labelJumlah } from './FormAset'
import { Berita, Daftar, RingkasanAset } from './AsetUI'
import { KasRdn } from './KasRdn'
import { Watchlist } from './Watchlist'

const STORAGE_KEY = 'portfolio_tracker_data_v1'
const PREF_KEY = 'portfolio_tracker_pref_v1'
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36)

const DATA_AWAL: Data = {
  saham: [],
  ussaham: [],
  reksa: [],
  crypto: [],
  forex: [],
  emas: [],
  properti: [],
  deposito: [],
  kurs: 16000,
  harga: {},
  kas: [],
  mutasiKas: [],
  autoSyncKas: true,
  watchlist: [],
}

type TabAktif = 'semua' | Kelas | 'kas' | 'watchlist'

const QUERY_BERITA: Record<string, string> = {
  semua: 'investasi pasar saham IHSG ekonomi',
  saham: 'saham IHSG IDX emiten',
  ussaham: 'US stock market S&P 500 Nasdaq',
  reksa: 'reksadana obligasi pasar uang',
  crypto: 'cryptocurrency bitcoin ethereum',
  forex: 'kurs rupiah dolar USD IDR forex',
  emas: 'harga emas antam dunia',
  properti: 'investasi properti KPR rumah',
  deposito: 'suku bunga deposito bank BI rate',
}

function buatBaris(k: Kelas, a: any, d: Data, loc: string, t: (s: string) => string): Baris {
  const kurs = d.kurs > 0 ? d.kurs : 16000
  const hargaMap = d.harga || {}
  const terimaAsli = punyaTerima(k) ? totalTerima(a) : 0
  const usdTerima = mataTerima(k, a) === 'USD'
  const terimaIdr = usdTerima ? terimaAsli * kurs : terimaAsli

  if (k === 'saham') {
    const kd = String(a.kode || '').toUpperCase()
    const rt = ringkasTrx(daftarTrx(k, a))
    const qty = rt.jumlah
    const avg = rt.rata
    const modal = rt.modal
    const hrgKini = Number(hargaMap[`saham:${kd}`]) || avg
    const nilai = qty * hrgKini
    return {
      id: a.id,
      nama: kd,
      sub: labelJumlah(k, qty, a, loc, t),
      info: `IDX · Avg ${rp(avg)}`,
      beli: avg,
      kini: hrgKini,
      modal,
      nilai,
      terima: terimaIdr,
      realisasi: rt.realisasi,
    }
  }

  if (k === 'ussaham') {
    const kd = String(a.kode || '').toUpperCase()
    const rt = ringkasTrx(daftarTrx(k, a))
    const qty = rt.jumlah
    const avgUsd = rt.rata
    const kursBeli = Number(a.kursBeli) > 0 ? Number(a.kursBeli) : kurs
    const modalIdr = rt.modal * kursBeli
    const hrgKiniUsd = Number(hargaMap[`ussaham:${kd}`]) || avgUsd
    const nilaiIdr = qty * hrgKiniUsd * kurs
    return {
      id: a.id,
      nama: kd,
      sub: `${a.jenis || 'Saham'} · ${labelJumlah(k, qty, a, loc, t)}`,
      info: `US$${avgUsd.toFixed(2)} → US$${hrgKiniUsd.toFixed(2)}`,
      beli: avgUsd * kursBeli,
      kini: hrgKiniUsd * kurs,
      modal: modalIdr,
      nilai: nilaiIdr,
      terima: terimaIdr,
      realisasi: rt.realisasi * kurs,
    }
  }

  if (k === 'reksa') {
    const rt = ringkasTrx(daftarTrx(k, a))
    const qty = rt.jumlah
    const navBeli = rt.rata
    const navNow = Number(a.navTerbaru) > 0 ? Number(a.navTerbaru) : navBeli
    return {
      id: a.id,
      nama: a.nama || 'Reksadana',
      sub: `${a.jenis || 'Pasar uang'} · ${labelJumlah(k, qty, a, loc, t)}`,
      info: a.tglNav ? `NAV per ${a.tglNav}` : 'NAV manual',
      beli: navBeli,
      kini: navNow,
      modal: rt.modal,
      nilai: qty * navNow,
      terima: terimaIdr,
      realisasi: rt.realisasi,
    }
  }

  if (k === 'crypto') {
    const cid = String(a.coinId || '').toLowerCase()
    const sym = String(a.simbol || cid).toUpperCase()
    const isUsd = a.mata === 'USD'
    const rt = ringkasTrx(daftarTrx(k, a))
    const qty = rt.jumlah
    const avg = rt.rata
    const modalIdr = isUsd ? rt.modal * kurs : rt.modal
    const hrgKiniIdr = isUsd
      ? (Number(hargaMap[`crypto:${cid}:USD`]) || avg) * kurs
      : Number(hargaMap[`crypto:${cid}:IDR`]) || Number(hargaMap[`crypto:${cid}`]) || avg
    return {
      id: a.id,
      nama: sym,
      sub: `${cid} · ${labelJumlah(k, qty, a, loc, t)}`,
      info: `CoinGecko · ${a.mata || 'IDR'}`,
      beli: isUsd ? avg * kurs : avg,
      kini: hrgKiniIdr,
      modal: modalIdr,
      nilai: qty * hrgKiniIdr,
      terima: terimaIdr,
      realisasi: isUsd ? rt.realisasi * kurs : rt.realisasi,
    }
  }

  if (k === 'forex') {
    const mt = String(a.mata || 'USD').toUpperCase()
    const rt = ringkasTrx(daftarTrx(k, a))
    const qty = rt.jumlah
    const avg = rt.rata
    const hrgKini = mt === 'USD' ? kurs : Number(hargaMap[`forex:${mt}`]) || avg
    return {
      id: a.id,
      nama: mt,
      sub: labelJumlah(k, qty, a, loc, t),
      info: `Kurs beli ${rp(avg)}`,
      beli: avg,
      kini: hrgKini,
      modal: rt.modal,
      nilai: qty * hrgKini,
      realisasi: rt.realisasi,
    }
  }

  if (k === 'emas') {
    const rt = ringkasTrx(daftarTrx(k, a))
    const qty = rt.jumlah
    const avg = rt.rata
    const manual = Number(a.hargaManual) || 0
    const hrgKini = manual > 0 ? manual : Number(hargaMap['emas:IDR']) || Number(hargaMap['emas']) || avg
    return {
      id: a.id,
      nama: a.jenis || 'Emas',
      sub: labelJumlah(k, qty, a, loc, t),
      info: manual > 0 ? 'Harga toko manual' : 'Harga emas dunia',
      beli: avg,
      kini: hrgKini,
      modal: rt.modal,
      nilai: qty * hrgKini,
      realisasi: rt.realisasi,
    }
  }

  if (k === 'properti') {
    const beli = Number(a.hargaBeli) || 0
    const kini = Number(a.nilaiSekarang) || beli
    return {
      id: a.id,
      nama: a.lokasi || a.jenis || 'Properti',
      sub: a.jenis || 'Properti',
      info: `Beli ${a.tanggal || '-'}`,
      beli,
      kini,
      modal: beli,
      nilai: kini,
      terima: terimaIdr,
    }
  }

  // deposito
  const pokok = Number(a.pokok) || 0
  const bunga = Number(a.bunga) || 0
  const tenor = Number(a.tenor) || 1
  const hariBerjalan = a.tanggal ? selisihHari(a.tanggal, hariIni()) : 0
  const bungaBerjalan = pokok * (bunga / 100) * (hariBerjalan / 365) * 0.8
  const estJatuhTempo = pokok + pokok * (bunga / 100) * (tenor / 12) * 0.8
  const sisaHari = a.jatuhTempo ? selisihHari(hariIni(), a.jatuhTempo) : 0
  const sudahLewat = a.jatuhTempo ? a.jatuhTempo < hariIni() : false

  return {
    id: a.id,
    nama: a.bank || 'Deposito',
    sub: `${bunga}% p.a · ${tenor} bulan${a.autoRollOver ? ' · ARO' : ''}`,
    info: a.jatuhTempo
      ? sudahLewat
        ? `Jatuh tempo terlewat (${a.jatuhTempo})`
        : `Jatuh tempo ${a.jatuhTempo} (${sisaHari} hari lagi)`
      : 'Deposito berjangka',
    warn: sudahLewat || sisaHari <= 7,
    est: estJatuhTempo,
    beli: pokok,
    kini: pokok + bungaBerjalan,
    modal: pokok,
    nilai: pokok + bungaBerjalan,
    terima: terimaIdr,
  }
}

export default function HomePage() {
  const [d, setD] = useState<Data>(DATA_AWAL)
  const [siap, setSiap] = useState(false)
  const [tab, setTab] = useState<TabAktif>('semua')
  const [fokus, setFokus] = useState<{ k: Kelas; id: string } | null>(null)

  const [dark, setDark] = useState(false)
  const [lang, setLang] = useState<Lang>('id')
  const [mataTampil, setMataTampil] = useState<'IDR' | 'USD'>('IDR')
  const [loadingHarga, setLoadingHarga] = useState(false)
  const [cacheSeri, setCacheSeri] = useState<Cache>({})

  // Modals
  const [modalAset, setModalAset] = useState<{ k: Kelas; awal?: any } | null>(null)
  const [modalTrx, setModalTrx] = useState<{ k: Kelas; a: any; awal?: Trx } | null>(null)
  const [modalTerima, setModalTerima] = useState<{ k: Kelas; a: any; awal?: Terima } | null>(null)
  const [modalImpor, setModalImpor] = useState<{ k: Kelas; a: any } | null>(null)
  const [teksImpor, setTeksImpor] = useState('')
  const [bukaSetting, setBukaSetting] = useState(false)

  const t = useMemo(() => buatT(lang), [lang])
  const loc = t('id-ID')
  const fileImportRef = useRef<HTMLInputElement | null>(null)

  // Muat dari localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        setD({ ...DATA_AWAL, ...parsed })
      }
      const prefRaw = localStorage.getItem(PREF_KEY)
      if (prefRaw) {
        const pref = JSON.parse(prefRaw)
        if (typeof pref.dark === 'boolean') setDark(pref.dark)
        if (pref.lang === 'en' || pref.lang === 'id') setLang(pref.lang)
        if (pref.mataTampil === 'USD' || pref.mataTampil === 'IDR') setMataTampil(pref.mataTampil)
      }
    } catch {
      // Abaikan jika storage corrupt
    } finally {
      setSiap(true)
    }
  }, [])

  // Simpan data ke localStorage
  useEffect(() => {
    if (!siap) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(d))
    } catch {
      // Abaikan quota error
    }
  }, [d, siap])

  // Simpan preferensi & sinkron class dark mode
  useEffect(() => {
    if (!siap) return
    document.documentElement.classList.toggle('dark', dark)
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify({ dark, lang, mataTampil }))
    } catch {
      // Abaikan
    }
  }, [dark, lang, mataTampil, siap])

  const M = useCallback(
    (n: number, asli = false): string => {
      const val = Number(n) || 0
      if (!asli && mataTampil === 'USD') {
        const rate = d.kurs > 0 ? d.kurs : 16000
        const usd = val / rate
        return `US$${usd.toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      }
      return rp(val)
    },
    [mataTampil, d.kurs, loc],
  )

  const refreshHarga = useCallback(
    async (extraSeri: string[] = []) => {
      setLoadingHarga(true)
      try {
        const wl = ambilWatchlist(d)
        const sahamSet = new Set<string>([
          ...d.saham.map(s => s.kode.toUpperCase()),
          ...wl.filter(w => w.kelas === 'saham').map(w => w.simbol.toUpperCase()),
        ])
        const usSet = new Set<string>([
          ...d.ussaham.map(s => s.kode.toUpperCase()),
          ...wl.filter(w => w.kelas === 'ussaham').map(w => w.simbol.toUpperCase()),
        ])
        const cryptoSet = new Set<string>([
          ...d.crypto.map(c => c.coinId.toLowerCase()),
          ...wl.filter(w => w.kelas === 'crypto').map(w => w.simbol.toLowerCase()),
        ])
        const forexSet = new Set<string>([
          'USD',
          ...d.forex.map(f => f.mata.toUpperCase()),
          ...wl.filter(w => w.kelas === 'forex').map(w => w.simbol.toUpperCase()),
        ])
        const butuhEmas =
          d.emas.some(e => !(Number(e.hargaManual) > 0)) ||
          wl.some(w => w.kelas === 'emas')

        const res = await fetch('/api/harga', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            saham: Array.from(sahamSet),
            ussaham: Array.from(usSet),
            crypto: Array.from(cryptoSet),
            forex: Array.from(forexSet),
            emas: butuhEmas,
            seri: extraSeri,
          }),
        })
        if (!res.ok) return
        const json = await res.json()
        setD(prev => ({
          ...prev,
          kurs: Number(json.kurs) > 0 ? Number(json.kurs) : prev.kurs,
          harga: { ...(prev.harga || {}), ...(json.harga || {}) },
        }))
        if (json.seri && typeof json.seri === 'object') {
          setCacheSeri(prev => {
            const next = { ...prev }
            for (const k of extraSeri) {
              next[k] = json.seri[k] || 'gagal'
            }
            return next
          })
        }
      } catch {
        // Tetap gunakan harga terakhir
      } finally {
        setLoadingHarga(false)
      }
    },
    [d],
  )

  // Fetch harga pertama kali setelah data dimuat
  const sudahInitFetch = useRef(false)
  useEffect(() => {
    if (!siap || sudahInitFetch.current) return
    sudahInitFetch.current = true
    refreshHarga()
  }, [siap, refreshHarga])

  // Fetch seri historis saat aset difokuskan
  useEffect(() => {
    if (!fokus) return
    const { k, id } = fokus
    if (!dariApi(k)) return
    const item = (d[k] as any[]).find(x => x.id === id)
    if (!item) return
    if (k === 'emas' && Number(item.hargaManual) > 0) return
    const key = kunciSeri(k, item)
    if (cacheSeri[key]) return

    fetch(`/api/harga?seri=${encodeURIComponent(key)}`)
      .then(r => r.json())
      .then(j => {
        setCacheSeri(prev => ({
          ...prev,
          [key]: j?.seri?.[key] || 'gagal',
        }))
      })
      .catch(() => {
        setCacheSeri(prev => ({ ...prev, [key]: 'gagal' }))
      })
  }, [fokus, d, cacheSeri])

  const onCekHargaWatchlist = useCallback(
    async (kelas: KelasWatchlist, simbol: string) => {
      const sym = simbol.trim()
      if (!sym) return
      const keyCek =
        kelas === 'saham'
          ? `saham:${sym.toUpperCase()}`
          : kelas === 'ussaham'
            ? `ussaham:${sym.toUpperCase()}`
            : kelas === 'crypto'
              ? `crypto:${sym.toLowerCase()}:IDR`
              : kelas === 'forex'
                ? `forex:${sym.toUpperCase()}`
                : 'emas:IDR'

      if (d.harga?.[keyCek] && d.harga[keyCek] > 0) return

      try {
        const res = await fetch('/api/harga', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            saham: kelas === 'saham' ? [sym.toUpperCase()] : [],
            ussaham: kelas === 'ussaham' ? [sym.toUpperCase()] : [],
            crypto: kelas === 'crypto' ? [sym.toLowerCase()] : [],
            forex: kelas === 'forex' ? [sym.toUpperCase()] : [],
            emas: kelas === 'emas',
            seri: [],
          }),
        })
        if (!res.ok) return
        const json = await res.json()
        if (json?.harga) {
          setD(prev => ({
            ...prev,
            kurs: Number(json.kurs) > 0 ? Number(json.kurs) : prev.kurs,
            harga: { ...(prev.harga || {}), ...json.harga },
          }))
        }
      } catch {
        // Abaikan error sementara
      }
    },
    [d.harga],
  )

  // Simpan aset baru / ubah aset
  const handleSimpanAset = (k: Kelas, obj: any) => {
    setD(prev => {
      const list = prev[k] as any[]
      const ada = list.some(x => x.id === obj.id)
      const nextList = ada ? list.map(x => (x.id === obj.id ? obj : x)) : [obj, ...list]
      let nextData: Data = { ...prev, [k]: nextList }

      if (!ada) {
        const b = buatBaris(k, obj, nextData, loc, t)
        const isUsd = k === 'ussaham' || (k === 'crypto' && obj.mata === 'USD')
        const nominal = isUsd ? b.modal / (prev.kurs || 16000) : b.modal
        const sync = sinkronTrxKas(
          nextData,
          'beli',
          nominal,
          isUsd ? 'USD' : 'IDR',
          `Beli ${b.nama}`,
          obj.tanggal || hariIni(),
        )
        nextData = { ...nextData, ...sync }
      }
      return nextData
    })
    setModalAset(null)
    setTimeout(() => refreshHarga(), 150)
  }

  const handleHapusAset = (k: Kelas, id: string) => {
    setD(prev => ({
      ...prev,
      [k]: (prev[k] as any[]).filter(x => x.id !== id),
    }))
    if (fokus?.k === k && fokus.id === id) setFokus(null)
  }

  // Simpan / ubah / hapus transaksi
  const handleSimpanTrx = (k: Kelas, asetId: string, trxBaru: Trx) => {
    setD(prev => {
      const list = prev[k] as any[]
      const target = list.find(x => x.id === asetId)
      if (!target) return prev

      const lama = daftarTrx(k, target)
      const ada = lama.some(x => x.id === trxBaru.id)
      const nextTrx = ada ? lama.map(x => (x.id === trxBaru.id ? trxBaru : x)) : [...lama, trxBaru]
      const updated = terapkan(k, target, nextTrx)

      let nextData: Data = {
        ...prev,
        [k]: list.map(x => (x.id === asetId ? updated : x)),
      }

      if (!ada) {
        const isUsd = k === 'ussaham' || (k === 'crypto' && target.mata === 'USD')
        const nominal = trxBaru.jumlah * trxBaru.harga
        const namaAset = String(target.kode || target.simbol || target.nama || target.mata || NAMA[k])
        const sync = sinkronTrxKas(
          nextData,
          trxBaru.jenis,
          nominal,
          isUsd ? 'USD' : 'IDR',
          `${trxBaru.jenis === 'beli' ? 'Beli' : 'Jual'} ${namaAset}`,
          trxBaru.tanggal,
        )
        nextData = { ...nextData, ...sync }
      }

      return nextData
    })
    setModalTrx(null)
  }

  const handleHapusTrx = (k: Kelas, asetId: string, trxId: string) => {
    setD(prev => {
      const list = prev[k] as any[]
      const target = list.find(x => x.id === asetId)
      if (!target) return prev
      const nextTrx = daftarTrx(k, target).filter(x => x.id !== trxId)
      if (!nextTrx.length) return prev
      const updated = terapkan(k, target, nextTrx)
      return {
        ...prev,
        [k]: list.map(x => (x.id === asetId ? updated : x)),
      }
    })
  }

  // Simpan / ubah / hapus penerimaan
  const handleSimpanTerima = (k: Kelas, asetId: string, itemBaru: Terima) => {
    setD(prev => {
      const list = prev[k] as any[]
      const target = list.find(x => x.id === asetId)
      if (!target) return prev

      const lama = daftarTerima(target)
      const ada = lama.some(x => x.id === itemBaru.id)
      const nextTerima = ada
        ? lama.map(x => (x.id === itemBaru.id ? itemBaru : x))
        : [itemBaru, ...lama]

      let nextData: Data = {
        ...prev,
        [k]: list.map(x => (x.id === asetId ? { ...target, terima: nextTerima } : x)),
      }

      if (!ada) {
        const usd = mataTerima(k, target) === 'USD'
        const namaAset = String(target.kode || target.simbol || target.nama || target.bank || NAMA[k])
        const sync = sinkronTrxKas(
          nextData,
          'jual',
          itemBaru.jumlah,
          usd ? 'USD' : 'IDR',
          `${itemBaru.jenis} ${namaAset}`,
          itemBaru.tanggal,
        )
        nextData = { ...nextData, ...sync }
      }

      return nextData
    })
    setModalTerima(null)
  }

  const handleHapusTerima = (k: Kelas, asetId: string, terimaId: string) => {
    setD(prev => {
      const list = prev[k] as any[]
      const target = list.find(x => x.id === asetId)
      if (!target) return prev
      const nextTerima = daftarTerima(target).filter(x => x.id !== terimaId)
      return {
        ...prev,
        [k]: list.map(x => (x.id === asetId ? { ...target, terima: nextTerima } : x)),
      }
    })
  }

  // Impor CSV / Paste baris transaksi
  const prosesImporTeks = (e: React.FormEvent) => {
    e.preventDefault()
    if (!modalImpor) return
    const { k, a } = modalImpor
    const baris = teksImpor
      .split(/\r?\n/)
      .map(s => s.trim())
      .filter(Boolean)

    const hasilBaru: Trx[] = []
    for (const line of baris) {
      const cols = line.split(/[,;\t]+/).map(c => c.trim())
      if (cols.length < 3) continue
      const tgl = /^\d{4}-\d{2}-\d{2}$/.test(cols[0]) ? cols[0] : hariIni()
      const jenisRaw = cols[1].toLowerCase()
      const jenis: 'beli' | 'jual' = jenisRaw.includes('jual') || jenisRaw === 'sell' ? 'jual' : 'beli'
      const qtyRaw = parseFloat(cols[2].replace(/[^0-9.-]/g, ''))
      const hrgRaw = parseFloat((cols[3] || '0').replace(/[^0-9.-]/g, ''))
      if (!(qtyRaw > 0) || !(hrgRaw >= 0)) continue
      const qtyUnit = k === 'saham' ? qtyRaw * 100 : qtyRaw
      hasilBaru.push({
        id: uid(),
        tanggal: tgl,
        jenis,
        jumlah: qtyUnit,
        harga: hrgRaw,
      })
    }

    if (hasilBaru.length > 0) {
      setD(prev => {
        const list = prev[k] as any[]
        const target = list.find(x => x.id === a.id)
        if (!target) return prev
        const gabungan = [...daftarTrx(k, target), ...hasilBaru]
        const updated = terapkan(k, target, gabungan)
        return {
          ...prev,
          [k]: list.map(x => (x.id === a.id ? updated : x)),
        }
      })
    }

    setTeksImpor('')
    setModalImpor(null)
  }

  // Kalkulasi baris tiap kelas aset & agregat portofolio
  const semuaBaris = useMemo(() => {
    const out: Record<Kelas, Baris[]> = {
      saham: [],
      ussaham: [],
      reksa: [],
      crypto: [],
      forex: [],
      emas: [],
      properti: [],
      deposito: [],
    }
    for (const k of KELAS) {
      out[k] = (d[k] as any[]).map(a => buatBaris(k, a, d, loc, t))
    }
    return out
  }, [d, loc, t])

  const ringkasanTotal = useMemo(() => {
    let modal = 0
    let nilai = 0
    let terima = 0
    let realisasi = 0
    const perKelas: { k: Kelas; nilai: number; modal: number; count: number }[] = []

    for (const k of KELAS) {
      const list = semuaBaris[k]
      const mK = list.reduce((s, r) => s + r.modal, 0)
      const nK = list.reduce((s, r) => s + r.nilai, 0)
      const tK = list.reduce((s, r) => s + (r.terima || 0), 0)
      const rK = list.reduce((s, r) => s + (r.realisasi || 0), 0)
      modal += mK
      nilai += nK
      terima += tK
      realisasi += rK
      if (list.length > 0) {
        perKelas.push({ k, nilai: nK, modal: mK, count: list.length })
      }
    }

    perKelas.sort((a, b) => b.nilai - a.nilai)
    const plTotal = nilai - modal + terima + realisasi
    const plPct = modal > 0 ? (plTotal / modal) * 100 : 0
    return { modal, nilai, terima, realisasi, plTotal, plPct, perKelas }
  }, [semuaBaris])

  const saldoKasIdr = useMemo(
    () => hitungTotalKasIDR(ambilKas(d), d.kurs),
    [d],
  )

  const targetWatchlistHit = useMemo(() => {
    const wl = ambilWatchlist(d)
    return wl.filter(it => targetWatchlistTercapai(it, hargaWatchlist(it, d))).length
  }, [d])

  const asetFokus = useMemo(() => {
    if (!fokus) return null
    const a = (d[fokus.k] as any[]).find(x => x.id === fokus.id)
    const r = semuaBaris[fokus.k].find(x => x.id === fokus.id)
    if (!a || !r) return null
    return { k: fokus.k, a, r }
  }, [fokus, d, semuaBaris])

  if (!siap) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Memuat portofolio…
      </div>
    )
  }

  const card =
    'rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-900/[0.02] transition-all duration-200 dark:border-slate-800/80 dark:bg-slate-900'

  return (
    <div className="min-h-screen pb-16">
      {/* Header */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 font-extrabold text-white shadow-sm shadow-emerald-600/30">
              P
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight">Portfolio Tracker</h1>
              <p className="text-[11px] text-slate-500 tabular-nums">
                1 USD = {rp(d.kurs)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMataTampil(m => (m === 'IDR' ? 'USD' : 'IDR'))}
              className="btn !px-2.5 !py-1.5 text-xs tabular-nums"
              title="Ubah mata uang tampilan"
            >
              {mataTampil}
            </button>

            <button
              type="button"
              disabled={loadingHarga}
              onClick={() => refreshHarga()}
              className="btn !px-3 !py-1.5 text-xs"
            >
              {loadingHarga ? 'Memperbarui…' : 'Refresh'}
            </button>

            <button
              type="button"
              onClick={() => setBukaSetting(true)}
              className="btn !px-3 !py-1.5 text-xs"
            >
              {t('Pengaturan')}
            </button>
          </div>
        </div>

        {/* Navigasi Tab */}
        <nav className="no-scrollbar mx-auto flex max-w-7xl gap-1.5 overflow-x-auto px-4 pb-2.5">
          <button
            type="button"
            onClick={() => {
              setTab('semua')
              setFokus(null)
            }}
            className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === 'semua'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {t('Semua')}
          </button>

          {KELAS.map(k => {
            const count = d[k].length
            const aktif = tab === k
            return (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setTab(k)
                  setFokus(null)
                }}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  aktif
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: aktif ? '#ffffff' : WARNA[k] }}
                />
                <span>{t(NAMA[k])}</span>
                {count > 0 && (
                  <span
                    className={`rounded-md px-1.5 py-0.2 text-[10px] tabular-nums ${
                      aktif
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            )
          })}

          <button
            type="button"
            onClick={() => {
              setTab('kas')
              setFokus(null)
            }}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === 'kas'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <span>Kas & RDN</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('watchlist')
              setFokus(null)
            }}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === 'watchlist'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <span>Watchlist</span>
            {targetWatchlistHit > 0 && (
              <span className="rounded-full bg-amber-500 px-1.5 py-0.2 text-[10px] font-bold text-white tabular-nums">
                {targetWatchlistHit}
              </span>
            )}
          </button>
        </nav>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 pt-5">
        {tab === 'kas' ? (
          <KasRdn
            d={d}
            kurs={d.kurs}
            M={M}
            t={t}
            onSimpanKas={(kas: AkunKas[], mutasiKas: MutasiKas[], autoSyncKas: boolean) =>
              setD(prev => ({ ...prev, kas, mutasiKas, autoSyncKas }))
            }
          />
        ) : tab === 'watchlist' ? (
          <Watchlist
            d={d}
            t={t}
            onSimpanWatchlist={(watchlist: ItemWatchlist[]) =>
              setD(prev => ({ ...prev, watchlist }))
            }
            onCekHarga={onCekHargaWatchlist}
            onTambahKePorto={(k: Kelas) => setModalAset({ k })}
          />
        ) : (
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Kolom Kiri / Utama */}
            <div className="space-y-4 lg:col-span-8">
              {tab === 'semua' ? (
                <>
                  {/* Kartu Metrik Utama */}
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className={card}>
                      <p className="text-xs font-medium text-slate-500">Total Nilai Portofolio</p>
                      <p className="mt-1 text-xl font-extrabold tracking-tight tabular-nums">
                        {M(ringkasanTotal.nilai)}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                        + Kas/RDN: {M(ringkasanTotal.nilai + saldoKasIdr)}
                      </p>
                    </div>

                    <div className={card}>
                      <p className="text-xs font-medium text-slate-500">Total Modal Investasi</p>
                      <p className="mt-1 text-xl font-bold tracking-tight tabular-nums">
                        {M(ringkasanTotal.modal)}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                        Kas & RDN: {M(saldoKasIdr)}
                      </p>
                    </div>

                    <div className={card}>
                      <p className="text-xs font-medium text-slate-500">Total Untung / Rugi</p>
                      <p
                        className={`mt-1 text-xl font-extrabold tracking-tight tabular-nums ${
                          ringkasanTotal.plTotal >= 0 ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {M(ringkasanTotal.plTotal)}
                      </p>
                      <p
                        className={`mt-1 text-[11px] font-semibold tabular-nums ${
                          ringkasanTotal.plTotal >= 0 ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {ringkasanTotal.plPct >= 0 ? '+' : ''}
                        {ringkasanTotal.plPct.toFixed(2)}%
                      </p>
                    </div>

                    <div className={card}>
                      <p className="text-xs font-medium text-slate-500">Pendapatan Pasif</p>
                      <p className="mt-1 text-xl font-bold tracking-tight text-emerald-600 tabular-nums dark:text-emerald-400">
                        {M(ringkasanTotal.terima)}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                        Realisasi: {M(ringkasanTotal.realisasi)}
                      </p>
                    </div>
                  </div>

                  {/* Alokasi Aset */}
                  {ringkasanTotal.perKelas.length > 0 && (
                    <div className={card}>
                      <div className="mb-2.5 flex items-center justify-between">
                        <h2 className="text-sm font-bold">Alokasi Portofolio</h2>
                        <span className="text-xs text-slate-500 tabular-nums">
                          {ringkasanTotal.perKelas.length} kelas aset
                        </span>
                      </div>

                      <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        {ringkasanTotal.perKelas.map(item => {
                          const porsi =
                            ringkasanTotal.nilai > 0 ? (item.nilai / ringkasanTotal.nilai) * 100 : 0
                          if (porsi <= 0) return null
                          return (
                            <div
                              key={item.k}
                              style={{ width: `${porsi}%`, backgroundColor: WARNA[item.k] }}
                              title={`${t(NAMA[item.k])}: ${porsi.toFixed(1)}%`}
                            />
                          )
                        })}
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {ringkasanTotal.perKelas.map(item => {
                          const porsi =
                            ringkasanTotal.nilai > 0 ? (item.nilai / ringkasanTotal.nilai) * 100 : 0
                          return (
                            <button
                              key={item.k}
                              type="button"
                              onClick={() => setTab(item.k)}
                              className="flex items-center justify-between rounded-xl bg-slate-50/80 px-2.5 py-2 text-left text-xs transition hover:bg-slate-100 dark:bg-slate-800/40 dark:hover:bg-slate-800"
                            >
                              <span className="flex items-center gap-1.5 font-medium">
                                <span
                                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                                  style={{ backgroundColor: WARNA[item.k] }}
                                />
                                <span className="truncate">{t(NAMA[item.k])}</span>
                              </span>
                              <span className="font-bold tabular-nums">{porsi.toFixed(1)}%</span>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  {/* Kartu Detail Aset Terpilih */}
                  {asetFokus && (
                    <RingkasanAset
                      k={asetFokus.k}
                      a={asetFokus.a}
                      r={asetFokus.r}
                      cache={cacheSeri}
                      M={M}
                      t={t}
                      kurs={d.kurs}
                      saldoKasIdr={saldoKasIdr}
                      onClose={() => setFokus(null)}
                      onTambahTrx={() => setModalTrx({ k: asetFokus.k, a: asetFokus.a })}
                      onImporTrx={() => setModalImpor({ k: asetFokus.k, a: asetFokus.a })}
                      onUbahTrx={trxId => {
                        const awal = daftarTrx(asetFokus.k, asetFokus.a).find(x => x.id === trxId)
                        if (awal) setModalTrx({ k: asetFokus.k, a: asetFokus.a, awal })
                      }}
                      onHapusTrx={trxId => handleHapusTrx(asetFokus.k, asetFokus.a.id, trxId)}
                      onTambahTerima={() => setModalTerima({ k: asetFokus.k, a: asetFokus.a })}
                      onUbahTerima={terimaId => {
                        const awal = daftarTerima(asetFokus.a).find(x => x.id === terimaId)
                        if (awal) setModalTerima({ k: asetFokus.k, a: asetFokus.a, awal })
                      }}
                      onHapusTerima={terimaId =>
                        handleHapusTerima(asetFokus.k, asetFokus.a.id, terimaId)
                      }
                    />
                  )}

                  {/* Daftar Semua Aset per Kelas */}
                  {ringkasanTotal.perKelas.length === 0 ? (
                    <div className={`${card} space-y-3 py-12 text-center`}>
                      <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                        Portofolio kamu masih kosong. Mulai catat aset pertamamu sekarang.
                      </p>
                      <div className="flex flex-wrap justify-center gap-2">
                        {KELAS.slice(0, 4).map(k => (
                          <button
                            key={k}
                            type="button"
                            className="btn-p text-xs"
                            onClick={() => setModalAset({ k })}
                          >
                            + {t(NAMA[k])}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    ringkasanTotal.perKelas.map(({ k }) => (
                      <section key={k} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <h3 className="flex items-center gap-2 text-sm font-bold">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: WARNA[k] }}
                            />
                            {t(NAMA[k])}
                          </h3>
                          <button
                            type="button"
                            className="btn !px-2.5 !py-1 text-xs"
                            onClick={() => setModalAset({ k })}
                          >
                            + {t('Tambah')}
                          </button>
                        </div>
                        <Daftar
                          rows={semuaBaris[k]}
                          M={M}
                          t={t}
                          fokus={fokus?.k === k ? fokus.id : null}
                          onFokus={id => setFokus({ k, id })}
                          onEdit={id => {
                            const awal = (d[k] as any[]).find(x => x.id === id)
                            if (awal) setModalAset({ k, awal })
                          }}
                          onDel={id => handleHapusAset(k, id)}
                          bisaBeli={punyaTrx(k)}
                          onBeli={id => {
                            const a = (d[k] as any[]).find(x => x.id === id)
                            if (a) setModalTrx({ k, a })
                          }}
                        />
                      </section>
                    ))
                  )}
                </>
              ) : (
                <>
                  {/* Header Kelas Aset Spesifik */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold">{t(NAMA[tab])}</h2>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {semuaBaris[tab].length} aset · Total Nilai{' '}
                        {M(semuaBaris[tab].reduce((s, r) => s + r.nilai, 0))}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn-p text-xs"
                      onClick={() => setModalAset({ k: tab })}
                    >
                      + {t('Tambah')} {t(NAMA[tab])}
                    </button>
                  </div>

                  {asetFokus && asetFokus.k === tab && (
                    <RingkasanAset
                      k={asetFokus.k}
                      a={asetFokus.a}
                      r={asetFokus.r}
                      cache={cacheSeri}
                      M={M}
                      t={t}
                      kurs={d.kurs}
                      saldoKasIdr={saldoKasIdr}
                      onClose={() => setFokus(null)}
                      onTambahTrx={() => setModalTrx({ k: asetFokus.k, a: asetFokus.a })}
                      onImporTrx={() => setModalImpor({ k: asetFokus.k, a: asetFokus.a })}
                      onUbahTrx={trxId => {
                        const awal = daftarTrx(asetFokus.k, asetFokus.a).find(x => x.id === trxId)
                        if (awal) setModalTrx({ k: asetFokus.k, a: asetFokus.a, awal })
                      }}
                      onHapusTrx={trxId => handleHapusTrx(asetFokus.k, asetFokus.a.id, trxId)}
                      onTambahTerima={() => setModalTerima({ k: asetFokus.k, a: asetFokus.a })}
                      onUbahTerima={terimaId => {
                        const awal = daftarTerima(asetFokus.a).find(x => x.id === terimaId)
                        if (awal) setModalTerima({ k: asetFokus.k, a: asetFokus.a, awal })
                      }}
                      onHapusTerima={terimaId =>
                        handleHapusTerima(asetFokus.k, asetFokus.a.id, terimaId)
                      }
                    />
                  )}

                  <Daftar
                    rows={semuaBaris[tab]}
                    M={M}
                    t={t}
                    fokus={fokus?.k === tab ? fokus.id : null}
                    onFokus={id => setFokus({ k: tab, id })}
                    onEdit={id => {
                      const awal = (d[tab] as any[]).find(x => x.id === id)
                      if (awal) setModalAset({ k: tab, awal })
                    }}
                    onDel={id => handleHapusAset(tab, id)}
                    bisaBeli={punyaTrx(tab)}
                    onBeli={id => {
                      const a = (d[tab] as any[]).find(x => x.id === id)
                      if (a) setModalTrx({ k: tab, a })
                    }}
                  />
                </>
              )}
            </div>

            {/* Kolom Kanan: Berita */}
            <div className="lg:col-span-4">
              <Berita
                q={QUERY_BERITA[tab] || QUERY_BERITA.semua}
                label={tab === 'semua' ? 'Pasar & Ekonomi Global' : t(NAMA[tab])}
                lang={lang}
                t={t}
              />
            </div>
          </div>
        )}
      </main>

      {/* Modal Tambah/Ubah Aset */}
      {modalAset && (
        <Form
          k={modalAset.k}
          awal={modalAset.awal}
          t={t}
          onClose={() => setModalAset(null)}
          onSave={obj => handleSimpanAset(modalAset.k, obj)}
        />
      )}

      {/* Modal Tambah/Ubah Transaksi */}
      {modalTrx && (
        <FormTrx
          k={modalTrx.k}
          a={modalTrx.a}
          awal={modalTrx.awal}
          t={t}
          onClose={() => setModalTrx(null)}
          onSave={trx => handleSimpanTrx(modalTrx.k, modalTrx.a.id, trx)}
        />
      )}

      {/* Modal Tambah/Ubah Penerimaan */}
      {modalTerima && (
        <FormTerima
          k={modalTerima.k}
          a={modalTerima.a}
          awal={modalTerima.awal}
          t={t}
          onClose={() => setModalTerima(null)}
          onSave={item => handleSimpanTerima(modalTerima.k, modalTerima.a.id, item)}
        />
      )}

      {/* Modal Impor Transaksi Massal */}
      {modalImpor && (
        <div
          role="dialog"
          aria-modal="true"
          className="no-print animate-fade-in fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={() => setModalImpor(null)}
        >
          <form
            onSubmit={prosesImporTeks}
            onClick={e => e.stopPropagation()}
            className="animate-modal-pop w-full max-w-md space-y-3.5 rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 dark:border-slate-800">
              <h3 className="text-base font-bold">Impor Riwayat Transaksi</h3>
              <button
                type="button"
                className="btn !px-2.5 !py-1 text-xs"
                onClick={() => setModalImpor(null)}
              >
                {t('Tutup')}
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Tempel baris data CSV dengan format:{' '}
              <code className="rounded bg-slate-100 px-1 py-0.5 dark:bg-slate-800">
                YYYY-MM-DD, beli/jual, jumlah{modalImpor.k === 'saham' ? '_lot' : ''}, harga
              </code>
            </p>
            <textarea
              rows={6}
              required
              placeholder={'2026-01-15, beli, 10, 9500\n2026-02-20, beli, 5, 9200'}
              value={teksImpor}
              onChange={e => setTeksImpor(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <button type="button" className="btn text-xs" onClick={() => setModalImpor(null)}>
                {t('Batal')}
              </button>
              <button type="submit" className="btn-p text-xs">
                Impor Sekarang
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Pengaturan */}
      {bukaSetting && (
        <div
          role="dialog"
          aria-modal="true"
          className="no-print animate-fade-in fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={() => setBukaSetting(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="animate-modal-pop w-full max-w-md space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 dark:border-slate-800">
              <h3 className="text-base font-bold">{t('Pengaturan')}</h3>
              <button
                type="button"
                className="btn !px-2.5 !py-1 text-xs"
                onClick={() => setBukaSetting(false)}
              >
                {t('Tutup')}
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
                <span className="font-medium">Tema Tampilan</span>
                <button
                  type="button"
                  className="btn !px-3 !py-1 text-xs"
                  onClick={() => setDark(v => !v)}
                >
                  {dark ? 'Gelap (Dark)' : 'Terang (Light)'}
                </button>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
                <span className="font-medium">Bahasa</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setLang('id')}
                    className={`rounded-lg px-2.5 py-1 font-semibold ${
                      lang === 'id'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                    }`}
                  >
                    Indonesia
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang('en')}
                    className={`rounded-lg px-2.5 py-1 font-semibold ${
                      lang === 'en'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
                <span className="font-medium">Cadangkan & Pulihkan Data (JSON)</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    className="btn !px-2.5 !py-1 text-xs"
                    onClick={() => {
                      const blob = new Blob([JSON.stringify(d, null, 2)], {
                        type: 'application/json',
                      })
                      const url = URL.createObjectURL(blob)
                      const a = document.createElement('a')
                      a.href = url
                      a.download = `portfolio-backup-${hariIni()}.json`
                      a.click()
                      URL.revokeObjectURL(url)
                    }}
                  >
                    Ekspor
                  </button>
                  <button
                    type="button"
                    className="btn !px-2.5 !py-1 text-xs"
                    onClick={() => fileImportRef.current?.click()}
                  >
                    Impor
                  </button>
                  <input
                    ref={fileImportRef}
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={e => {
                      const file = e.target.files?.[0]
                      if (!file) return
                      const reader = new FileReader()
                      reader.onload = () => {
                        try {
                          const parsed = JSON.parse(String(reader.result))
                          setD({ ...DATA_AWAL, ...parsed })
                          setBukaSetting(false)
                        } catch {
                          alert('File JSON tidak valid.')
                        }
                      }
                      reader.readAsText(file)
                      e.target.value = ''
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
