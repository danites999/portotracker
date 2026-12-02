'use client'
import { useEffect, useMemo, useState } from 'react'
import { Aset, Kelas, Terima, Trx } from '@/lib/types'
import { KUNCI, daftarTrx, punyaTrx, ringkasTrx, terapkan } from '@/lib/transaksi'
import { mataTerima } from '@/lib/penerimaan'
import { hariIni } from '@/lib/seri'
import { rp } from '@/lib/calc'
import { InputAngka, parseAngka } from './InputAngka'

export const KELAS: Kelas[] = [
  'saham',
  'ussaham',
  'reksa',
  'crypto',
  'forex',
  'emas',
  'properti',
  'deposito',
]

export const NAMA: Record<Kelas, string> = {
  saham: 'Saham Indonesia',
  ussaham: 'Saham AS / ETF',
  reksa: 'Reksadana',
  crypto: 'Crypto',
  forex: 'Forex',
  emas: 'Emas',
  properti: 'Properti',
  deposito: 'Deposito',
}

export const WARNA: Record<Kelas, string> = {
  saham: '#059669',
  ussaham: '#2563eb',
  reksa: '#7c3aed',
  crypto: '#f59e0b',
  forex: '#0891b2',
  emas: '#eab308',
  properti: '#ec4899',
  deposito: '#64748b',
}

const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36)

export function labelJumlah(
  k: Kelas,
  jumlah: number,
  raw: Record<string, any> | undefined,
  loc: string,
  t: (s: string) => string,
): string {
  const n = Number(jumlah) || 0
  if (k === 'saham') {
    const lot = n / 100
    const lotFmt = Number.isInteger(lot)
      ? lot.toLocaleString(loc)
      : lot.toLocaleString(loc, { maximumFractionDigits: 2 })
    return `${lotFmt} lot · ${n.toLocaleString(loc)} ${t('lembar')}`
  }
  if (k === 'ussaham') {
    const sat = raw?.jenis === 'ETF' ? 'unit' : t('lembar')
    return `${n.toLocaleString(loc, { maximumFractionDigits: 6 })} ${sat}`
  }
  if (k === 'reksa') {
    return `${n.toLocaleString(loc, { maximumFractionDigits: 4 })} unit`
  }
  if (k === 'crypto') {
    const sym = String(raw?.simbol || raw?.coinId || 'koin').toUpperCase()
    return `${n.toLocaleString(loc, { maximumFractionDigits: 8 })} ${sym}`
  }
  if (k === 'forex') {
    const mt = String(raw?.mata || '').toUpperCase()
    return `${n.toLocaleString(loc, { maximumFractionDigits: 2 })} ${mt}`.trim()
  }
  if (k === 'emas') {
    return `${n.toLocaleString(loc, { maximumFractionDigits: 4 })} gram`
  }
  return n.toLocaleString(loc)
}

function tambahBulan(tgl: string, bulan: number): string {
  if (!tgl || !(bulan > 0)) return tgl
  const d = new Date(`${tgl}T00:00:00Z`)
  if (isNaN(d.getTime())) return tgl
  d.setUTCMonth(d.getUTCMonth() + Math.round(bulan))
  return d.toISOString().slice(0, 10)
}

export function Form({
  k,
  awal,
  t,
  onSave,
  onClose,
}: {
  k: Kelas
  awal?: any
  t: (s: string) => string
  onSave: (o: any) => void
  onClose: () => void
}) {
  const edit = Boolean(awal)
  const trxLama = useMemo(() => (awal && punyaTrx(k) ? daftarTrx(k, awal) : []), [awal, k])
  const multiTrx = edit && trxLama.length > 1

  const [satuanSaham, setSatuanSaham] = useState<'Lot' | 'Lembar'>('Lot')
  const [kode, setKode] = useState<string>(awal?.kode || '')
  const [nama, setNama] = useState<string>(awal?.nama || '')
  const [jenis, setJenis] = useState<string>(
    awal?.jenis ||
      (k === 'ussaham'
        ? 'Saham'
        : k === 'reksa'
          ? 'Pasar uang'
          : k === 'emas'
            ? 'Emas batangan'
            : k === 'properti'
              ? 'Rumah'
              : ''),
  )
  const [coinId, setCoinId] = useState<string>(awal?.coinId || '')
  const [simbol, setSimbol] = useState<string>(awal?.simbol || '')
  const [mata, setMata] = useState<string>(awal?.mata || (k === 'forex' ? 'USD' : 'IDR'))
  const [lokasi, setLokasi] = useState<string>(awal?.lokasi || '')
  const [bank, setBank] = useState<string>(awal?.bank || '')

  const qAwal = useMemo(() => {
    if (!awal) return ''
    const qKey = (KUNCI as Record<string, { q: string } | undefined>)[k]?.q
    const rawQ = qKey ? Number(awal[qKey] ?? 0) : 0
    if (k === 'saham') return rawQ ? String(rawQ / 100) : ''
    if (k === 'deposito') return awal.pokok ? String(awal.pokok) : ''
    return rawQ ? String(rawQ) : ''
  }, [awal, k])

  const hAwal = useMemo(() => {
    if (!awal) return ''
    const hKey = (KUNCI as Record<string, { h: string } | undefined>)[k]?.h
    const rawH = hKey ? Number(awal[hKey] ?? 0) : 0
    if (k === 'properti' || k === 'deposito') return awal.hargaBeli ? String(awal.hargaBeli) : ''
    return rawH ? String(rawH) : ''
  }, [awal, k])

  const [jumlah, setJumlah] = useState<string>(qAwal)
  const [harga, setHarga] = useState<string>(hAwal)
  const [kursBeli, setKursBeli] = useState<string>(awal?.kursBeli ? String(awal.kursBeli) : '')
  const [navTerbaru, setNavTerbaru] = useState<string>(awal?.navTerbaru ? String(awal.navTerbaru) : '')
  const [tglNav, setTglNav] = useState<string>(awal?.tglNav || hariIni())
  const [hargaManual, setHargaManual] = useState<string>(awal?.hargaManual ? String(awal.hargaManual) : '')
  const [nilaiSekarang, setNilaiSekarang] = useState<string>(awal?.nilaiSekarang ? String(awal.nilaiSekarang) : '')
  const [bunga, setBunga] = useState<string>(awal?.bunga != null ? String(awal.bunga) : '')
  const [tenor, setTenor] = useState<string>(awal?.tenor != null ? String(awal.tenor) : '1')
  const [tanggal, setTanggal] = useState<string>(awal?.tanggal || hariIni())
  const [jatuhTempo, setJatuhTempo] = useState<string>(
    awal?.jatuhTempo || tambahBulan(awal?.tanggal || hariIni(), Number(awal?.tenor || 1)),
  )
  const [aro, setAro] = useState<boolean>(Boolean(awal?.autoRollOver ?? awal?.aro))
  const [err, setErr] = useState<string>('')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const handleSimpan = (e: React.FormEvent) => {
    e.preventDefault()
    setErr('')

    const id = awal?.id || uid()
    const base: any = { ...(awal || {}), id, tanggal: tanggal || hariIni() }

    if (k === 'properti') {
      const beliNum = parseAngka(harga)
      const kiniNum = parseAngka(nilaiSekarang) || beliNum
      if (beliNum <= 0) {
        setErr('Harga beli harus lebih dari 0.')
        return
      }
      onSave({
        ...base,
        jenis: jenis || 'Rumah',
        lokasi: lokasi.trim() || nama.trim() || 'Properti',
        hargaBeli: beliNum,
        nilaiSekarang: kiniNum,
      })
      return
    }

    if (k === 'deposito') {
      const pokokNum = parseAngka(jumlah)
      const bungaNum = parseAngka(bunga)
      const tenorNum = Math.max(1, Math.round(parseAngka(tenor) || 1))
      if (!bank.trim() || pokokNum <= 0) {
        setErr('Nama bank dan nominal pokok wajib diisi.')
        return
      }
      onSave({
        ...base,
        bank: bank.trim(),
        pokok: pokokNum,
        bunga: bungaNum,
        tenor: tenorNum,
        jatuhTempo: jatuhTempo || tambahBulan(base.tanggal, tenorNum),
        autoRollOver: aro,
      })
      return
    }

    if (k === 'saham') {
      const kd = kode.trim().toUpperCase().replace(/\.JK$/i, '')
      if (!kd) {
        setErr('Kode saham wajib diisi.')
        return
      }
      base.kode = kd
    } else if (k === 'ussaham') {
      const kd = kode.trim().toUpperCase()
      if (!kd) {
        setErr('Kode ticker wajib diisi.')
        return
      }
      base.kode = kd
      base.jenis = jenis || 'Saham'
      const kb = parseAngka(kursBeli)
      if (kb > 0) base.kursBeli = kb
      else delete base.kursBeli
    } else if (k === 'reksa') {
      if (!nama.trim()) {
        setErr('Nama reksadana wajib diisi.')
        return
      }
      base.nama = nama.trim()
      base.jenis = jenis || 'Pasar uang'
      const navNow = parseAngka(navTerbaru)
      const hBeli = parseAngka(harga)
      base.navTerbaru = navNow > 0 ? navNow : hBeli
      base.tglNav = tglNav || base.tanggal
    } else if (k === 'crypto') {
      const cid = coinId.trim().toLowerCase()
      const sym = (simbol.trim() || cid).toUpperCase()
      if (!cid) {
        setErr('CoinGecko ID wajib diisi, misalnya bitcoin.')
        return
      }
      base.coinId = cid
      base.simbol = sym
      base.mata = mata === 'USD' ? 'USD' : 'IDR'
    } else if (k === 'forex') {
      const mt = mata.trim().toUpperCase()
      if (!mt) {
        setErr('Kode mata uang wajib diisi.')
        return
      }
      base.mata = mt
    } else if (k === 'emas') {
      base.jenis = jenis || 'Emas batangan'
      base.hargaManual = Math.max(0, parseAngka(hargaManual))
    }

    if (multiTrx) {
      onSave(terapkan(k, base, trxLama))
      return
    }

    const qRaw = parseAngka(jumlah)
    const qtyUnit = k === 'saham' && satuanSaham === 'Lot' ? qRaw * 100 : qRaw
    const hNum = parseAngka(harga)

    if (qtyUnit <= 0 || hNum < 0) {
      setErr('Jumlah kepemilikan harus lebih dari 0.')
      return
    }

    const trxTunggal: Trx = {
      id: trxLama[0]?.id || uid(),
      tanggal: base.tanggal,
      jenis: 'beli',
      jumlah: qtyUnit,
      harga: hNum,
    }

    onSave(terapkan(k, base, [trxTunggal]))
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="no-print animate-fade-in fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <form
        onSubmit={handleSimpan}
        onClick={e => e.stopPropagation()}
        className="animate-modal-pop max-h-[90vh] w-full max-w-md space-y-3.5 overflow-y-auto rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 dark:border-slate-800">
          <h2 className="text-base font-bold tracking-tight">
            {edit ? t('Ubah') : t('Tambah')} {t(NAMA[k])}
          </h2>
          <button type="button" onClick={onClose} className="btn !px-2.5 !py-1 text-xs">
            {t('Tutup')}
          </button>
        </div>

        {err && (
          <p className="rounded-xl bg-red-100/80 p-2.5 text-xs text-red-800 dark:bg-red-950/60 dark:text-red-200">
            {err}
          </p>
        )}

        {k === 'saham' && (
          <>
            <label className="block text-xs">
              <span className="mb-1 block font-medium text-slate-500">Kode Saham IDX *</span>
              <input
                required
                placeholder="Contoh: BBCA"
                value={kode}
                onChange={e => setKode(e.target.value.toUpperCase())}
              />
            </label>

            {!multiTrx && (
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-slate-500">Satuan Input</span>
                  <select
                    value={satuanSaham}
                    onChange={e => setSatuanSaham(e.target.value as 'Lot' | 'Lembar')}
                  >
                    <option value="Lot">Lot · 100 lembar</option>
                    <option value="Lembar">Lembar</option>
                  </select>
                </label>

                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-slate-500">Jumlah {satuanSaham} *</span>
                  <InputAngka
                    required
                    placeholder="10"
                    value={jumlah}
                    onChange={e => setJumlah(e.target.value)}
                  />
                </label>
              </div>
            )}

            {!multiTrx && (
              <label className="block text-xs">
                <span className="mb-1 block font-medium text-slate-500">Harga Beli per Lembar · IDR *</span>
                <InputAngka
                  required
                  placeholder="9500"
                  value={harga}
                  onChange={e => setHarga(e.target.value)}
                />
              </label>
            )}
          </>
        )}

        {k === 'ussaham' && (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block text-xs">
                <span className="mb-1 block font-medium text-slate-500">Kode Ticker *</span>
                <input
                  required
                  placeholder="Contoh: AAPL"
                  value={kode}
                  onChange={e => setKode(e.target.value.toUpperCase())}
                />
              </label>

              <label className="block text-xs">
                <span className="mb-1 block font-medium text-slate-500">Jenis</span>
                <select value={jenis} onChange={e => setJenis(e.target.value)}>
                  <option value="Saham">Saham</option>
                  <option value="ETF">ETF</option>
                </select>
              </label>
            </div>

            {!multiTrx && (
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-slate-500">Jumlah Lembar / Unit *</span>
                  <InputAngka
                    required
                    placeholder="2.5"
                    value={jumlah}
                    onChange={e => setJumlah(e.target.value)}
                  />
                </label>

                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-slate-500">Harga Beli · USD *</span>
                  <InputAngka
                    required
                    placeholder="185.5"
                    value={harga}
                    onChange={e => setHarga(e.target.value)}
                  />
                </label>
              </div>
            )}

            <label className="block text-xs">
              <span className="mb-1 block font-medium text-slate-500">Kurs Beli IDR per USD</span>
              <InputAngka
                placeholder="Kosongkan untuk pakai kurs terkini"
                value={kursBeli}
                onChange={e => setKursBeli(e.target.value)}
              />
            </label>
          </>
        )}

        {k === 'reksa' && (
          <>
            <label className="block text-xs">
              <span className="mb-1 block font-medium text-slate-500">Nama Reksadana *</span>
              <input
                required
                placeholder="Contoh: Sucorinvest Money Market Fund"
                value={nama}
                onChange={e => setNama(e.target.value)}
              />
            </label>

            <label className="block text-xs">
              <span className="mb-1 block font-medium text-slate-500">Kategori Reksadana</span>
              <select value={jenis} onChange={e => setJenis(e.target.value)}>
                <option value="Pasar uang">Pasar uang</option>
                <option value="Pendapatan tetap">Pendapatan tetap</option>
                <option value="Campuran">Campuran</option>
                <option value="Saham">Saham</option>
              </select>
            </label>

            {!multiTrx && (
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-slate-500">Jumlah Unit *</span>
                  <InputAngka
                    required
                    placeholder="1500.25"
                    value={jumlah}
                    onChange={e => setJumlah(e.target.value)}
                  />
                </label>

                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-slate-500">NAV Beli · IDR *</span>
                  <InputAngka
                    required
                    placeholder="1750.45"
                    value={harga}
                    onChange={e => setHarga(e.target.value)}
                  />
                </label>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block text-xs">
                <span className="mb-1 block font-medium text-slate-500">NAV Terbaru · IDR</span>
                <InputAngka
                  placeholder="Isi untuk update harga"
                  value={navTerbaru}
                  onChange={e => setNavTerbaru(e.target.value)}
                />
              </label>

              <label className="block text-xs">
                <span className="mb-1 block font-medium text-slate-500">Tanggal NAV</span>
                <input
                  type="date"
                  value={tglNav}
                  onChange={e => setTglNav(e.target.value)}
                />
              </label>
            </div>
          </>
        )}

        {k === 'crypto' && (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block text-xs">
                <span className="mb-1 block font-medium text-slate-500">CoinGecko ID *</span>
                <input
                  required
                  placeholder="bitcoin"
                  value={coinId}
                  onChange={e => setCoinId(e.target.value.toLowerCase())}
                />
              </label>

              <label className="block text-xs">
                <span className="mb-1 block font-medium text-slate-500">Simbol *</span>
                <input
                  required
                  placeholder="BTC"
                  value={simbol}
                  onChange={e => setSimbol(e.target.value.toUpperCase())}
                />
              </label>
            </div>

            <label className="block text-xs">
              <span className="mb-1 block font-medium text-slate-500">Mata Uang Harga Beli</span>
              <select value={mata} onChange={e => setMata(e.target.value)}>
                <option value="IDR">IDR</option>
                <option value="USD">USD</option>
              </select>
            </label>

            {!multiTrx && (
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-slate-500">Jumlah Koin *</span>
                  <InputAngka
                    required
                    placeholder="0.05"
                    value={jumlah}
                    onChange={e => setJumlah(e.target.value)}
                  />
                </label>

                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-slate-500">Harga Beli · {mata} *</span>
                  <InputAngka
                    required
                    placeholder={mata === 'USD' ? '65000' : '1050000000'}
                    value={harga}
                    onChange={e => setHarga(e.target.value)}
                  />
                </label>
              </div>
            )}
          </>
        )}

        {k === 'forex' && (
          <>
            <label className="block text-xs">
              <span className="mb-1 block font-medium text-slate-500">Kode Mata Uang *</span>
              <input
                required
                placeholder="USD"
                value={mata}
                onChange={e => setMata(e.target.value.toUpperCase())}
              />
            </label>

            {!multiTrx && (
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-slate-500">Jumlah Valas *</span>
                  <InputAngka
                    required
                    placeholder="500"
                    value={jumlah}
                    onChange={e => setJumlah(e.target.value)}
                  />
                </label>

                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-slate-500">Kurs Beli · IDR *</span>
                  <InputAngka
                    required
                    placeholder="16150"
                    value={harga}
                    onChange={e => setHarga(e.target.value)}
                  />
                </label>
              </div>
            )}
          </>
        )}

        {k === 'emas' && (
          <>
            <label className="block text-xs">
              <span className="mb-1 block font-medium text-slate-500">Jenis Emas</span>
              <select value={jenis} onChange={e => setJenis(e.target.value)}>
                <option value="Emas batangan">Emas batangan</option>
                <option value="Emas digital">Emas digital</option>
                <option value="Perhiasan">Perhiasan</option>
              </select>
            </label>

            {!multiTrx && (
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-slate-500">Berat · gram *</span>
                  <InputAngka
                    required
                    placeholder="5.5"
                    value={jumlah}
                    onChange={e => setJumlah(e.target.value)}
                  />
                </label>

                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-slate-500">Harga Beli per gram · IDR *</span>
                  <InputAngka
                    required
                    placeholder="1450000"
                    value={harga}
                    onChange={e => setHarga(e.target.value)}
                  />
                </label>
              </div>
            )}

            <label className="block text-xs">
              <span className="mb-1 block font-medium text-slate-500">Harga Jual Toko Manual per gram · IDR</span>
              <InputAngka
                placeholder="Isi 0 untuk memakai harga emas dunia"
                value={hargaManual}
                onChange={e => setHargaManual(e.target.value)}
              />
            </label>
          </>
        )}

        {k === 'properti' && (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block text-xs">
                <span className="mb-1 block font-medium text-slate-500">Jenis Properti</span>
                <select value={jenis} onChange={e => setJenis(e.target.value)}>
                  <option value="Rumah">Rumah</option>
                  <option value="Apartemen">Apartemen</option>
                  <option value="Tanah">Tanah</option>
                  <option value="Ruko">Ruko</option>
                </select>
              </label>

              <label className="block text-xs">
                <span className="mb-1 block font-medium text-slate-500">Lokasi / Nama *</span>
                <input
                  required
                  placeholder="Contoh: BSD Tangerang"
                  value={lokasi}
                  onChange={e => setLokasi(e.target.value)}
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block text-xs">
                <span className="mb-1 block font-medium text-slate-500">Harga Beli · IDR *</span>
                <InputAngka
                  required
                  placeholder="850000000"
                  value={harga}
                  onChange={e => setHarga(e.target.value)}
                />
              </label>

              <label className="block text-xs">
                <span className="mb-1 block font-medium text-slate-500">Estimasi Nilai Kini · IDR</span>
                <InputAngka
                  placeholder="950000000"
                  value={nilaiSekarang}
                  onChange={e => setNilaiSekarang(e.target.value)}
                />
              </label>
            </div>
          </>
        )}

        {k === 'deposito' && (
          <>
            <label className="block text-xs">
              <span className="mb-1 block font-medium text-slate-500">Nama Bank *</span>
              <input
                required
                placeholder="Contoh: SeaBank / BCA"
                value={bank}
                onChange={e => setBank(e.target.value)}
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block text-xs">
                <span className="mb-1 block font-medium text-slate-500">Nominal Pokok · IDR *</span>
                <InputAngka
                  required
                  placeholder="10000000"
                  value={jumlah}
                  onChange={e => setJumlah(e.target.value)}
                />
              </label>

              <label className="block text-xs">
                <span className="mb-1 block font-medium text-slate-500">Bunga per Tahun · %</span>
                <InputAngka
                  placeholder="5.5"
                  value={bunga}
                  onChange={e => setBunga(e.target.value)}
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block text-xs">
                <span className="mb-1 block font-medium text-slate-500">Tenor · bulan</span>
                <InputAngka
                  placeholder="3"
                  value={tenor}
                  onChange={e => {
                    const val = e.target.value
                    setTenor(val)
                    const bln = parseAngka(val)
                    if (bln > 0) setJatuhTempo(tambahBulan(tanggal, bln))
                  }}
                />
              </label>

              <label className="block text-xs">
                <span className="mb-1 block font-medium text-slate-500">Jatuh Tempo</span>
                <input
                  type="date"
                  value={jatuhTempo}
                  onChange={e => setJatuhTempo(e.target.value)}
                />
              </label>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={aro}
                onChange={e => setAro(e.target.checked)}
                className="h-4 w-4 accent-emerald-600"
              />
              <span>Perpanjang otomatis saat jatuh tempo</span>
            </label>
          </>
        )}

        {multiTrx ? (
          <p className="rounded-xl bg-slate-100 p-2.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            Jumlah unit dan harga rata-rata aset ini dihitung otomatis dari {trxLama.length} riwayat transaksi di kartu detail aset.
          </p>
        ) : (
          <label className="block text-xs">
            <span className="mb-1 block font-medium text-slate-500">{t('Tanggal beli')}</span>
            <input
              type="date"
              value={tanggal}
              onChange={e => {
                const tglBaru = e.target.value
                setTanggal(tglBaru)
                if (k === 'deposito') {
                  const bln = parseAngka(tenor)
                  if (bln > 0) setJatuhTempo(tambahBulan(tglBaru, bln))
                }
              }}
            />
          </label>
        )}

        <div className="flex justify-end gap-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
          <button type="button" className="btn text-xs" onClick={onClose}>
            {t('Batal')}
          </button>
          <button type="submit" className="btn-p text-xs">
            {t('Simpan')}
          </button>
        </div>
      </form>
    </div>
  )
}

export function FormTrx({
  k,
  a,
  awal,
  t,
  onSave,
  onClose,
}: {
  k: Kelas
  a: any
  awal?: Trx
  t: (s: string) => string
  onSave: (x: Trx) => void
  onClose: () => void
}) {
  const loc = t('id-ID')
  const usd = (k === 'crypto' && a.mata === 'USD') || k === 'ussaham'
  const [jenis, setJenis] = useState<'beli' | 'jual'>(awal?.jenis || 'beli')
  const [tanggal, setTanggal] = useState<string>(awal?.tanggal || hariIni())
  const [satuanSaham, setSatuanSaham] = useState<'Lot' | 'Lembar'>('Lot')
  const [jumlah, setJumlah] = useState<string>(() => {
    if (!awal) return ''
    return k === 'saham' ? String(awal.jumlah / 100) : String(awal.jumlah)
  })
  const [harga, setHarga] = useState<string>(awal ? String(awal.harga) : '')
  const [err, setErr] = useState<string>('')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const qIn = parseAngka(jumlah)
  const qtyUnit = k === 'saham' && satuanSaham === 'Lot' ? qIn * 100 : qIn
  const hNum = parseAngka(harga)
  const nilaiTotal = qtyUnit * hNum

  const sisaDimiliki = useMemo(() => {
    const semua = daftarTrx(k, a)
    const tanpaEdit = awal ? semua.filter(x => x.id !== awal.id) : semua
    return ringkasTrx(tanpaEdit).jumlah
  }, [k, a, awal])

  const namaAset = String(a.kode || a.simbol || a.nama || a.mata || a.jenis || t(NAMA[k]))

  const handleSimpan = (e: React.FormEvent) => {
    e.preventDefault()
    setErr('')

    if (qtyUnit <= 0 || hNum < 0) {
      setErr('Jumlah dan harga transaksi wajib diisi dengan benar.')
      return
    }
    if (jenis === 'jual' && qtyUnit > sisaDimiliki + 1e-9) {
      setErr(`Jumlah jual melebihi sisa kepemilikan (${labelJumlah(k, sisaDimiliki, a, loc, t)}).`)
      return
    }

    onSave({
      id: awal?.id || uid(),
      tanggal: tanggal || hariIni(),
      jenis,
      jumlah: qtyUnit,
      harga: hNum,
    })
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="no-print animate-fade-in fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <form
        onSubmit={handleSimpan}
        onClick={e => e.stopPropagation()}
        className="animate-modal-pop w-full max-w-md space-y-3.5 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold tracking-tight">
              {awal ? t('Ubah') : t('Tambah transaksi')} · {namaAset}
            </h2>
            <p className="text-[11px] text-slate-500">
              {t('Sisa kepemilikan')}: {labelJumlah(k, sisaDimiliki, a, loc, t)}
            </p>
          </div>
          <button type="button" onClick={onClose} className="btn !px-2.5 !py-1 text-xs">
            {t('Tutup')}
          </button>
        </div>

        {err && (
          <p className="rounded-xl bg-red-100/80 p-2.5 text-xs text-red-800 dark:bg-red-950/60 dark:text-red-200">
            {err}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <label className="block text-xs">
            <span className="mb-1 block font-medium text-slate-500">{t('Jenis transaksi')}</span>
            <select value={jenis} onChange={e => setJenis(e.target.value as 'beli' | 'jual')}>
              <option value="beli">{t('Beli')}</option>
              <option value="jual">{t('Jual')}</option>
            </select>
          </label>

          <label className="block text-xs">
            <span className="mb-1 block font-medium text-slate-500">Tanggal</span>
            <input
              type="date"
              value={tanggal}
              onChange={e => setTanggal(e.target.value)}
            />
          </label>
        </div>

        {k === 'saham' ? (
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block text-xs">
              <span className="mb-1 block font-medium text-slate-500">Satuan</span>
              <select
                value={satuanSaham}
                onChange={e => setSatuanSaham(e.target.value as 'Lot' | 'Lembar')}
              >
                <option value="Lot">Lot · 100 lembar</option>
                <option value="Lembar">Lembar</option>
              </select>
            </label>

            <label className="block text-xs">
              <span className="mb-1 block font-medium text-slate-500">Jumlah {satuanSaham} *</span>
              <InputAngka
                required
                placeholder="5"
                value={jumlah}
                onChange={e => setJumlah(e.target.value)}
              />
            </label>
          </div>
        ) : (
          <label className="block text-xs">
            <span className="mb-1 block font-medium text-slate-500">{t('Jumlah')} *</span>
            <InputAngka
              required
              placeholder="1.5"
              value={jumlah}
              onChange={e => setJumlah(e.target.value)}
            />
          </label>
        )}

        <label className="block text-xs">
          <span className="mb-1 block font-medium text-slate-500">
            {t('Harga')} · {usd ? 'USD' : 'IDR'} *
          </span>
          <InputAngka
            required
            placeholder="0"
            value={harga}
            onChange={e => setHarga(e.target.value)}
          />
        </label>

        {nilaiTotal > 0 && (
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs dark:bg-slate-800/60">
            <span className="text-slate-500">{t('Nilai transaksi')}</span>
            <span className="font-bold tabular-nums">
              {usd
                ? `US$${nilaiTotal.toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                : rp(nilaiTotal)}
            </span>
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
          <button type="button" className="btn text-xs" onClick={onClose}>
            {t('Batal')}
          </button>
          <button type="submit" className="btn-p text-xs">
            {t('Simpan')}
          </button>
        </div>
      </form>
    </div>
  )
}

export function FormTerima({
  k,
  a,
  awal,
  t,
  onSave,
  onClose,
}: {
  k: Kelas
  a: any
  awal?: Terima
  t: (s: string) => string
  onSave: (x: Terima) => void
  onClose: () => void
}) {
  const loc = t('id-ID')
  const usd = mataTerima(k, a) === 'USD'
  const defaultJenis =
    k === 'deposito'
      ? 'Bunga'
      : k === 'reksa'
        ? 'Kupon'
        : k === 'properti'
          ? 'Sewa'
          : 'Dividen'

  const [jenis, setJenis] = useState<string>(awal?.jenis || defaultJenis)
  const [tanggal, setTanggal] = useState<string>(awal?.tanggal || hariIni())
  const [jumlah, setJumlah] = useState<string>(awal ? String(awal.jumlah) : '')
  const [perUnit, setPerUnit] = useState<string>(awal?.perUnit ? String(awal.perUnit) : '')
  const [tglCatat, setTglCatat] = useState<string>(awal?.tglCatat || '')
  const [err, setErr] = useState<string>('')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const unitDimiliki = useMemo(() => {
    if (!punyaTrx(k)) return 0
    return ringkasTrx(daftarTrx(k, a)).jumlah
  }, [k, a])

  const namaAset = String(a.kode || a.simbol || a.nama || a.bank || a.jenis || t(NAMA[k]))

  const handleSimpan = (e: React.FormEvent) => {
    e.preventDefault()
    setErr('')

    const jmlNum = parseAngka(jumlah)
    const perUnitNum = parseAngka(perUnit)
    if (jmlNum <= 0) {
      setErr('Nominal penerimaan harus lebih dari 0.')
      return
    }

    onSave({
      id: awal?.id || uid(),
      tanggal: tanggal || hariIni(),
      jenis: jenis.trim() || defaultJenis,
      jumlah: jmlNum,
      ...(perUnitNum > 0 ? { perUnit: perUnitNum } : {}),
      ...(tglCatat ? { tglCatat } : {}),
    })
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="no-print animate-fade-in fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <form
        onSubmit={handleSimpan}
        onClick={e => e.stopPropagation()}
        className="animate-modal-pop w-full max-w-md space-y-3.5 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 dark:border-slate-800">
          <h2 className="text-base font-bold tracking-tight">
            {awal ? t('Ubah') : t('Catat penerimaan')} · {namaAset}
          </h2>
          <button type="button" onClick={onClose} className="btn !px-2.5 !py-1 text-xs">
            {t('Tutup')}
          </button>
        </div>

        {err && (
          <p className="rounded-xl bg-red-100/80 p-2.5 text-xs text-red-800 dark:bg-red-950/60 dark:text-red-200">
            {err}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <label className="block text-xs">
            <span className="mb-1 block font-medium text-slate-500">{t('Jenis penerimaan')}</span>
            <select value={jenis} onChange={e => setJenis(e.target.value)}>
              <option value="Dividen">Dividen</option>
              <option value="Bunga">Bunga</option>
              <option value="Kupon">Kupon</option>
              <option value="Sewa">Sewa</option>
              <option value="Lainnya">Lainnya</option>
            </select>
          </label>

          <label className="block text-xs">
            <span className="mb-1 block font-medium text-slate-500">{t('Tanggal diterima')}</span>
            <input
              type="date"
              value={tanggal}
              onChange={e => setTanggal(e.target.value)}
            />
          </label>
        </div>

        <label className="block text-xs">
          <span className="mb-1 block font-medium text-slate-500">
            Total Diterima Bersih · {usd ? 'USD' : 'IDR'} *
          </span>
          <InputAngka
            required
            placeholder="0"
            value={jumlah}
            onChange={e => setJumlah(e.target.value)}
          />
        </label>

        {punyaTrx(k) && (
          <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-slate-50/80 p-3 dark:bg-slate-800/40">
            <label className="block text-xs">
              <span className="mb-1 block font-medium text-slate-500">Dividen per Unit</span>
              <InputAngka
                placeholder="0"
                value={perUnit}
                onChange={e => {
                  const val = e.target.value
                  setPerUnit(val)
                  const pu = parseAngka(val)
                  if (pu > 0 && unitDimiliki > 0) {
                    setJumlah(String(Number((pu * unitDimiliki).toFixed(usd ? 2 : 0))))
                  }
                }}
              />
            </label>

            <label className="block text-xs">
              <span className="mb-1 block font-medium text-slate-500">Tanggal Catat</span>
              <input
                type="date"
                value={tglCatat}
                onChange={e => setTglCatat(e.target.value)}
              />
            </label>

            {unitDimiliki > 0 && (
              <p className="col-span-2 text-[11px] text-slate-500 tabular-nums">
                Dihitung dari {unitDimiliki.toLocaleString(loc)} unit dimiliki
              </p>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
          <button type="button" className="btn text-xs" onClick={onClose}>
            {t('Batal')}
          </button>
          <button type="submit" className="btn-p text-xs">
            {t('Simpan')}
          </button>
        </div>
      </form>
    </div>
  )
}
