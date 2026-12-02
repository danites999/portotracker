'use client'

import { useState } from 'react'
import { X, Search } from 'lucide-react'
import { Aset, Kelas, Trx, hariIni } from '@/lib/types'
import { punyaTrx } from '@/lib/transaksi'

type Props = {
  kelas: Kelas
  aset: Aset | null
  kursSekarang: number
  t: (s: string) => string
  onSave: (item: Aset) => void
  onClose: () => void
}

const LABEL_KELAS: Record<Kelas, string> = {
  saham: 'Saham IDX',
  ussaham: 'Saham AS & ETF',
  reksa: 'Reksadana',
  crypto: 'Crypto',
  forex: 'Valas',
  emas: 'Emas',
  properti: 'Properti',
  deposito: 'Deposito',
}

type CoinHasil = { id: string; symbol: string; name: string }

export default function ModalAset({ kelas, aset, kursSekarang, t, onSave, onClose }: Props) {
  const isEdit = aset !== null
  const today = hariIni()

  // Saham IDX
  const [kode, setKode] = useState<string>(
    aset && 'kode' in aset && aset.kode ? aset.kode : '',
  )
  const [lembar, setLembar] = useState<string>(
    aset && 'lembar' in aset ? String(aset.lembar) : '',
  )

  // Saham AS & ETF
  const [jenisUs, setJenisUs] = useState<'Saham' | 'ETF'>(
    aset && 'jenis' in aset && aset.jenis === 'ETF' ? 'ETF' : 'Saham',
  )
  const [kursBeli, setKursBeli] = useState<string>(
    aset && 'kursBeli' in aset && typeof aset.kursBeli === 'number'
      ? String(aset.kursBeli)
      : String(kursSekarang || 16200),
  )

  // Reksadana & Properti
  const [nama, setNama] = useState<string>(
    aset && 'nama' in aset && aset.nama ? aset.nama : '',
  )
  const [jenisReksa, setJenisReksa] = useState<string>(
    aset && 'jenis' in aset && kelas === 'reksa' && aset.jenis ? aset.jenis : 'Pasar Uang',
  )
  const [unit, setUnit] = useState<string>(
    aset && 'unit' in aset ? String(aset.unit) : '',
  )
  const [navBeli, setNavBeli] = useState<string>(
    aset && 'navBeli' in aset ? String(aset.navBeli) : '',
  )
  const [navTerbaru, setNavTerbaru] = useState<string>(
    aset && 'navTerbaru' in aset ? String(aset.navTerbaru) : '',
  )
  const [tglNav, setTglNav] = useState<string>(
    aset && 'tglNav' in aset && aset.tglNav ? aset.tglNav : today,
  )

  // Crypto
  const [cariKoin, setCariKoin] = useState<string>('')
  const [hasilKoin, setHasilKoin] = useState<CoinHasil[]>([])
  const [mencari, setMencari] = useState(false)
  const [coinId, setCoinId] = useState<string>(
    aset && 'coinId' in aset && aset.coinId ? aset.coinId : '',
  )
  const [simbol, setSimbol] = useState<string>(
    aset && 'simbol' in aset && aset.simbol ? aset.simbol : '',
  )
  const [mataCrypto, setMataCrypto] = useState<'IDR' | 'USD'>(
    aset && 'mata' in aset && kelas === 'crypto' && aset.mata === 'USD' ? 'USD' : 'IDR',
  )

  // Valas
  const [mataForex, setMataForex] = useState<string>(
    aset && 'mata' in aset && kelas === 'forex' && aset.mata ? aset.mata : 'USD',
  )

  // Emas
  const [jenisEmas, setJenisEmas] = useState<string>(
    aset && 'jenis' in aset && kelas === 'emas' && aset.jenis ? aset.jenis : 'Emas fisik / Antam',
  )
  const [gram, setGram] = useState<string>(
    aset && 'gram' in aset ? String(aset.gram) : '',
  )
  const [hargaManual, setHargaManual] = useState<string>(
    aset && 'hargaManual' in aset ? String(aset.hargaManual) : '0',
  )

  // Properti
  const [jenisProp, setJenisProp] = useState<string>(
    aset && 'jenis' in aset && kelas === 'properti' && aset.jenis ? aset.jenis : 'Rumah',
  )
  const [lokasi, setLokasi] = useState<string>(
    aset && 'lokasi' in aset && aset.lokasi ? aset.lokasi : '',
  )
  const [nilaiProp, setNilaiProp] = useState<string>(
    aset && 'nilai' in aset ? String(aset.nilai) : '',
  )
  const [tglNilai, setTglNilai] = useState<string>(
    aset && 'tglNilai' in aset && aset.tglNilai ? aset.tglNilai : today,
  )

  // Deposito
  const [bank, setBank] = useState<string>(
    aset && 'bank' in aset && aset.bank ? aset.bank : '',
  )
  const [pokok, setPokok] = useState<string>(
    aset && 'pokok' in aset ? String(aset.pokok) : '',
  )
  const [bunga, setBunga] = useState<string>(
    aset && 'bunga' in aset ? String(aset.bunga) : '',
  )
  const [tenor, setTenor] = useState<string>(
    aset && 'tenor' in aset ? String(aset.tenor) : '6',
  )
  const [pajak, setPajak] = useState<string>(
    aset && 'pajak' in aset ? String(aset.pajak) : '20',
  )
  const [aro, setAro] = useState<boolean>(
    aset && 'aro' in aset ? Boolean(aset.aro) : false,
  )

  // Field umum jumlah, hargaBeli, tanggal
  const [jumlah, setJumlah] = useState<string>(
    aset && 'jumlah' in aset ? String(aset.jumlah) : '',
  )
  const [hargaBeli, setHargaBeli] = useState<string>(
    aset && 'hargaBeli' in aset
      ? String(aset.hargaBeli)
      : aset && 'kursBeli' in aset && typeof aset.kursBeli === 'number'
        ? String(aset.kursBeli)
        : '',
  )
  const [tanggal, setTanggal] = useState<string>(aset ? aset.tanggal : today)
  const [err, setErr] = useState<string>('')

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
    return [
      {
        id: `trx-${Date.now()}`,
        tipe: 'beli',
        tanggal: tgl,
        jumlah: q,
        harga: h,
        ...(kurs && kurs > 0 ? { kurs } : {}),
      },
    ]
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
      if (!k || (!isEdit && (q <= 0 || h <= 0))) {
        setErr(t('Lengkapi seluruh kolom wajib dengan nilai yang valid.'))
        return
      }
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
      if (!k || (!isEdit && (q <= 0 || h <= 0))) {
        setErr(t('Lengkapi seluruh kolom wajib dengan nilai yang valid.'))
        return
      }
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
      if (!n || (!isEdit && (q <= 0 || hb <= 0)) || ht <= 0) {
        setErr(t('Lengkapi seluruh kolom wajib dengan nilai yang valid.'))
        return
      }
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
      if (!cid || !sym || (!isEdit && (q <= 0 || h <= 0))) {
        setErr(t('Lengkapi seluruh kolom wajib dengan nilai yang valid.'))
        return
      }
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
      const h =
        isEdit && aset && 'kursBeli' in aset && typeof aset.kursBeli === 'number'
          ? aset.kursBeli
          : Number(hargaBeli)
      if (!m || (!isEdit && (q <= 0 || h <= 0))) {
        setErr(t('Lengkapi seluruh kolom wajib dengan nilai yang valid.'))
        return
      }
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
      if (!isEdit && (q <= 0 || h <= 0)) {
        setErr(t('Lengkapi seluruh kolom wajib dengan nilai yang valid.'))
        return
      }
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
      if (!n || hb <= 0 || nk <= 0) {
        setErr(t('Lengkapi seluruh kolom wajib dengan nilai yang valid.'))
        return
      }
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

    // Deposito
    const b = bank.trim()
    const pk = Number(pokok)
    const bg = Number(bunga)
    const tn = Math.max(1, Math.round(Number(tenor) || 1))
    const pj = Math.min(100, Math.max(0, Number(pajak) || 0))
    if (!b || pk <= 0 || bg <= 0) {
      setErr(t('Lengkapi seluruh kolom wajib dengan nilai yang valid.'))
      return
    }
    onSave({
      id,
      bank: b,
      pokok: pk,
      bunga: bg,
      tanggal,
      tenor: tn,
      pajak: pj,
      aro,
    })
  }

  const sembunyiTrx = isEdit && punyaTrx(kelas)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl border border-slate-800 bg-slate-900 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <h2 className="text-lg font-semibold">
            {isEdit ? t('Ubah') : t('Tambah')} {t(LABEL_KELAS[kelas])}
          </h2>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={submit} className="flex-1 space-y-4 overflow-y-auto p-6 text-sm">
          {sembunyiTrx && (
            <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
              {t('Jumlah, harga beli, dan tanggal dikelola melalui menu Transaksi.')}
            </p>
          )}

          {kelas === 'saham' && (
            <>
              <div>
                <label className="mb-1 block text-xs text-slate-400">{t('Kode Saham (IDX)')}</label>
                <input
                  type="text"
                  value={kode}
                  onChange={e => setKode(e.target.value.toUpperCase())}
                  placeholder="BBCA"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
              </div>
              {!sembunyiTrx && (
                <>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">{t('Jumlah Lembar (1 lot = 100 lembar)')}</label>
                    <input
                      type="number"
                      step="1"
                      min="1"
                      value={lembar}
                      onChange={e => setLembar(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">{t('Harga Beli per Lembar (IDR)')}</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={hargaBeli}
                      onChange={e => setHargaBeli(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">{t('Tanggal Beli')}</label>
                    <input
                      type="date"
                      max={today}
                      value={tanggal}
                      onChange={e => setTanggal(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                    />
                  </div>
                </>
              )}
            </>
          )}

          {kelas === 'ussaham' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">{t('Kode Ticker (contoh: AAPL, VOO)')}</label>
                  <input
                    type="text"
                    value={kode}
                    onChange={e => setKode(e.target.value.toUpperCase())}
                    placeholder="VOO"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">{t('Jenis Instrumen')}</label>
                  <select
                    value={jenisUs}
                    onChange={e => setJenisUs(e.target.value === 'ETF' ? 'ETF' : 'Saham')}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  >
                    <option value="Saham">{t('Saham')}</option>
                    <option value="ETF">{t('ETF')}</option>
                  </select>
                </div>
              </div>
              {!sembunyiTrx && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs text-slate-400">{t('Jumlah Lembar / Unit')}</label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={jumlah}
                        onChange={e => setJumlah(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-400">{t('Harga Beli (USD)')}</label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={hargaBeli}
                        onChange={e => setHargaBeli(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs text-slate-400">{t('Kurs Beli (USD/IDR)')}</label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={kursBeli}
                        onChange={e => setKursBeli(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-400">{t('Tanggal Beli')}</label>
                      <input
                        type="date"
                        max={today}
                        value={tanggal}
                        onChange={e => setTanggal(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                      />
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {kelas === 'reksa' && (
            <>
              <div>
                <label className="mb-1 block text-xs text-slate-400">{t('Nama Reksadana')}</label>
                <input
                  type="text"
                  value={nama}
                  onChange={e => setNama(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">{t('Jenis Reksadana')}</label>
                <select
                  value={jenisReksa}
                  onChange={e => setJenisReksa(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                >
                  {['Pasar Uang', 'Pendapatan Tetap', 'Campuran', 'Saham', 'Indeks'].map(j => (
                    <option key={j} value={j}>
                      {t(j)}
                    </option>
                  ))}
                </select>
              </div>
              {!sembunyiTrx && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">{t('Jumlah Unit')}</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={unit}
                      onChange={e => setUnit(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">{t('NAV Beli (IDR)')}</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={navBeli}
                      onChange={e => setNavBeli(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                    />
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">{t('NAV Terbaru (IDR)')}</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={navTerbaru}
                    onChange={e => setNavTerbaru(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">{t('Tanggal Update NAV')}</label>
                  <input
                    type="date"
                    max={today}
                    value={tglNav}
                    onChange={e => setTglNav(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  />
                </div>
              </div>
              {!sembunyiTrx && (
                <div>
                  <label className="mb-1 block text-xs text-slate-400">{t('Tanggal Beli')}</label>
                  <input
                    type="date"
                    max={today}
                    value={tanggal}
                    onChange={e => setTanggal(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  />
                </div>
              )}
            </>
          )}

          {kelas === 'crypto' && (
            <>
              {!isEdit && (
                <div>
                  <label className="mb-1 block text-xs text-slate-400">{t('Cari Koin (contoh: bitcoin, solana)')}</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={cariKoin}
                      onChange={e => setCariKoin(e.target.value)}
                      placeholder="bitcoin"
                      className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                    />
                    <button
                      type="button"
                      onClick={cariCrypto}
                      disabled={mencari}
                      className="flex items-center gap-1 rounded-xl bg-slate-800 px-3 py-2 text-xs font-medium text-white hover:bg-slate-700"
                    >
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
                          className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200 hover:border-emerald-500"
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
                  <label className="mb-1 block text-xs text-slate-400">{t('Simbol Koin')}</label>
                  <input
                    type="text"
                    value={simbol}
                    onChange={e => {
                      setSimbol(e.target.value.toUpperCase())
                      if (!coinId) setCoinId(e.target.value.toLowerCase())
                    }}
                    placeholder="BTC"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">{t('Mata Uang Beli')}</label>
                  <select
                    value={mataCrypto}
                    disabled={isEdit}
                    onChange={e => setMataCrypto(e.target.value === 'USD' ? 'USD' : 'IDR')}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white disabled:opacity-60"
                  >
                    <option value="IDR">IDR</option>
                    <option value="USD">USD</option>
                  </select>
                </div>
              </div>

              {isEdit && (
                <p className="text-[11px] text-slate-400">
                  {t('Mata uang dikunci karena aset sudah memiliki riwayat transaksi.')}
                </p>
              )}

              {!sembunyiTrx && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs text-slate-400">{t('Jumlah')}</label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={jumlah}
                        onChange={e => setJumlah(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-400">
                        {t('Harga Beli per Koin')} ({mataCrypto})
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={hargaBeli}
                        onChange={e => setHargaBeli(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                      />
                    </div>
                  </div>
                  <div className={`grid gap-3 ${mataCrypto === 'USD' ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    {mataCrypto === 'USD' && (
                      <div>
                        <label className="mb-1 block text-xs text-slate-400">{t('Kurs Beli (USD/IDR)')}</label>
                        <input
                          type="number"
                          step="any"
                          min="0"
                          value={kursBeli}
                          onChange={e => setKursBeli(e.target.value)}
                          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                        />
                      </div>
                    )}
                    <div>
                      <label className="mb-1 block text-xs text-slate-400">{t('Tanggal Beli')}</label>
                      <input
                        type="date"
                        max={today}
                        value={tanggal}
                        onChange={e => setTanggal(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                      />
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {kelas === 'forex' && (
            <>
              <div>
                <label className="mb-1 block text-xs text-slate-400">{t('Mata Uang Asing')}</label>
                <select
                  value={mataForex}
                  onChange={e => setMataForex(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                >
                  {['USD', 'SGD', 'EUR', 'JPY', 'AUD', 'GBP', 'CNY', 'SAR', 'MYR'].map(m => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              {!sembunyiTrx && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs text-slate-400">{t('Jumlah Valas')}</label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={jumlah}
                        onChange={e => setJumlah(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-400">{t('Kurs Beli (IDR)')}</label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={hargaBeli}
                        onChange={e => setHargaBeli(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">{t('Tanggal Beli')}</label>
                    <input
                      type="date"
                      max={today}
                      value={tanggal}
                      onChange={e => setTanggal(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                    />
                  </div>
                </>
              )}
            </>
          )}

          {kelas === 'emas' && (
            <>
              <div>
                <label className="mb-1 block text-xs text-slate-400">{t('Jenis Emas')}</label>
                <select
                  value={jenisEmas}
                  onChange={e => setJenisEmas(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                >
                  {['Emas fisik / Antam', 'Emas digital', 'Perhiasan'].map(j => (
                    <option key={j} value={j}>
                      {t(j)}
                    </option>
                  ))}
                </select>
              </div>
              {!sembunyiTrx && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">{t('Berat (Gram)')}</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={gram}
                      onChange={e => setGram(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">{t('Harga Beli per Gram (IDR)')}</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={hargaBeli}
                      onChange={e => setHargaBeli(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                    />
                  </div>
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  {t('Harga Manual per Gram (0 = ikuti harga dunia)')}
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={hargaManual}
                  onChange={e => setHargaManual(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
              </div>
              {!sembunyiTrx && (
                <div>
                  <label className="mb-1 block text-xs text-slate-400">{t('Tanggal Beli')}</label>
                  <input
                    type="date"
                    max={today}
                    value={tanggal}
                    onChange={e => setTanggal(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  />
                </div>
              )}
            </>
          )}

          {kelas === 'properti' && (
            <>
              <div>
                <label className="mb-1 block text-xs text-slate-400">{t('Nama Properti')}</label>
                <input
                  type="text"
                  value={nama}
                  onChange={e => setNama(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">{t('Jenis Properti')}</label>
                  <select
                    value={jenisProp}
                    onChange={e => setJenisProp(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  >
                    {['Rumah', 'Apartemen', 'Tanah', 'Ruko / Komersial'].map(j => (
                      <option key={j} value={j}>
                        {t(j)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">{t('Lokasi (Opsional)')}</label>
                  <input
                    type="text"
                    value={lokasi}
                    onChange={e => setLokasi(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">{t('Harga Beli (IDR)')}</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={hargaBeli}
                    onChange={e => setHargaBeli(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">{t('Estimasi Nilai Kini (IDR)')}</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={nilaiProp}
                    onChange={e => setNilaiProp(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">{t('Tanggal Beli')}</label>
                  <input
                    type="date"
                    max={today}
                    value={tanggal}
                    onChange={e => setTanggal(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">{t('Tanggal Estimasi Nilai')}</label>
                  <input
                    type="date"
                    max={today}
                    value={tglNilai}
                    onChange={e => setTglNilai(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  />
                </div>
              </div>
            </>
          )}

          {kelas === 'deposito' && (
            <>
              <div>
                <label className="mb-1 block text-xs text-slate-400">{t('Nama Bank')}</label>
                <input
                  type="text"
                  value={bank}
                  onChange={e => setBank(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">{t('Pokok Deposito (IDR)')}</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={pokok}
                    onChange={e => setPokok(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">{t('Bunga per Tahun (%)')}</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={bunga}
                    onChange={e => setBunga(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">{t('Tanggal Mulai')}</label>
                  <input
                    type="date"
                    max={today}
                    value={tanggal}
                    onChange={e => setTanggal(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">{t('Tenor (Bulan)')}</label>
                  <input
                    type="number"
                    min="1"
                    value={tenor}
                    onChange={e => setTenor(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">{t('Pajak Bunga (%)')}</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    max="100"
                    value={pajak}
                    onChange={e => setPajak(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={aro}
                  onChange={e => setAro(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-700 bg-slate-950 text-emerald-600"
                />
                {t('Perpanjang Otomatis (ARO)')}
              </label>
            </>
          )}

          {err && <p className="rounded-lg bg-rose-500/10 p-2.5 text-xs text-rose-300">{err}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-700"
            >
              {t('Batal')}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
            >
              {t('Simpan')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
