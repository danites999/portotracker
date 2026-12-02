'use client'
import { useMemo, useState } from 'react'
import { Data } from '@/lib/types'
import { rp } from '@/lib/calc'
import { hariIni } from '@/lib/seri'
import { InputAngka, parseAngka } from './InputAngka'
import {
  AkunKas,
  MutasiKas,
  ambilAutoSyncKas,
  ambilKas,
  ambilMutasiKas,
  hitungTotalKasIDR,
} from '@/lib/ekstra'

const card =
  'rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-900/[0.02] transition-all duration-200 dark:border-slate-800/80 dark:bg-slate-900'
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36)

export function KasRdn({
  d,
  kurs,
  M,
  t,
  onSimpanKas,
}: {
  d: Data
  kurs: number
  M: (n: number, asli?: boolean) => string
  t: (s: string) => string
  onSimpanKas: (kas: AkunKas[], mutasi: MutasiKas[], autoSync: boolean) => void
}) {
  const kasList = useMemo(() => ambilKas(d), [d])
  const mutasiList = useMemo(() => ambilMutasiKas(d), [d])
  const autoSync = useMemo(() => ambilAutoSyncKas(d), [d])

  const [bukaFormAkun, setBukaFormAkun] = useState(false)
  const [editAkunId, setEditAkunId] = useState<string | null>(null)
  const [namaAkun, setNamaAkun] = useState('')
  const [tipeAkun, setTipeAkun] = useState<AkunKas['tipe']>('RDN')
  const [mataAkun, setMataAkun] = useState<'IDR' | 'USD'>('IDR')
  const [saldoAwal, setSaldoAwal] = useState('')
  const [catatanAkun, setCatatanAkun] = useState('')

  const [modalMutasi, setModalMutasi] = useState<{
    akun: AkunKas
    jenis: 'masuk' | 'keluar'
  } | null>(null)
  const [nominalMutasi, setNominalMutasi] = useState('')
  const [tanggalMutasi, setTanggalMutasi] = useState(hariIni())
  const [ketMutasi, setKetMutasi] = useState('')

  const loc = t('id-ID')
  const totalIdr = useMemo(() => hitungTotalKasIDR(kasList, kurs), [kasList, kurs])
  const totalRdnIdr = useMemo(
    () =>
      hitungTotalKasIDR(
        kasList.filter(a => a.tipe === 'RDN'),
        kurs,
      ),
    [kasList, kurs],
  )

  const formatSaldo = (saldo: number, mata: 'IDR' | 'USD') =>
    mata === 'USD'
      ? `US$${saldo.toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : M(saldo)

  const tutupFormAkun = () => {
    setBukaFormAkun(false)
    setEditAkunId(null)
    setNamaAkun('')
    setTipeAkun('RDN')
    setMataAkun('IDR')
    setSaldoAwal('')
    setCatatanAkun('')
  }

  const simpanAkun = (e: React.FormEvent) => {
    e.preventDefault()
    if (!namaAkun.trim()) return
    const saldoNum = Math.max(0, parseAngka(saldoAwal))

    if (editAkunId) {
      const nextKas = kasList.map(a =>
        a.id === editAkunId
          ? {
              ...a,
              nama: namaAkun.trim(),
              tipe: tipeAkun,
              mata: mataAkun,
              saldo: saldoNum,
              catatan: catatanAkun.trim() || undefined,
            }
          : a,
      )
      onSimpanKas(nextKas, mutasiList, autoSync)
    } else {
      const baru: AkunKas = {
        id: uid(),
        nama: namaAkun.trim(),
        tipe: tipeAkun,
        mata: mataAkun,
        saldo: saldoNum,
        catatan: catatanAkun.trim() || undefined,
      }
      const nextMutasi =
        saldoNum > 0
          ? [
              {
                id: uid(),
                akunId: baru.id,
                akunNama: baru.nama,
                tanggal: hariIni(),
                jenis: 'masuk' as const,
                jumlah: saldoNum,
                mata: mataAkun,
                keterangan: 'Saldo awal akun',
              },
              ...mutasiList,
            ].slice(0, 200)
          : mutasiList

      onSimpanKas([baru, ...kasList], nextMutasi, autoSync)
    }

    tutupFormAkun()
  }

  const editAkun = (a: AkunKas) => {
    setEditAkunId(a.id)
    setNamaAkun(a.nama)
    setTipeAkun(a.tipe)
    setMataAkun(a.mata)
    setSaldoAwal(String(a.saldo))
    setCatatanAkun(a.catatan || '')
    setBukaFormAkun(true)
  }

  const hapusAkun = (id: string) => {
    if (!confirm('Hapus akun kas ini?')) return
    onSimpanKas(
      kasList.filter(a => a.id !== id),
      mutasiList,
      autoSync,
    )
  }

  const simpanMutasi = (e: React.FormEvent) => {
    e.preventDefault()
    if (!modalMutasi) return
    const jml = parseAngka(nominalMutasi)
    if (jml <= 0) return

    const { akun, jenis } = modalMutasi
    const saldoBaru =
      jenis === 'masuk' ? akun.saldo + jml : Math.max(0, akun.saldo - jml)

    const nextKas = kasList.map(a =>
      a.id === akun.id ? { ...a, saldo: saldoBaru } : a,
    )
    const itemMutasi: MutasiKas = {
      id: uid(),
      akunId: akun.id,
      akunNama: akun.nama,
      tanggal: tanggalMutasi || hariIni(),
      jenis,
      jumlah: jml,
      mata: akun.mata,
      keterangan:
        ketMutasi.trim() || (jenis === 'masuk' ? 'Setor dana' : 'Tarik dana'),
    }

    onSimpanKas(nextKas, [itemMutasi, ...mutasiList].slice(0, 200), autoSync)
    setModalMutasi(null)
    setNominalMutasi('')
    setKetMutasi('')
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">Kas & Rekening Dana Nasabah (RDN)</h2>
          <p className="text-xs text-slate-500">
            Kelola dana tunai siap investasi dan mutasi keluar-masuk RDN secara terpusat.
          </p>
        </div>

        <button
          type="button"
          className="btn-p text-xs"
          onClick={() => {
            tutupFormAkun()
            setBukaFormAkun(true)
          }}
        >
          + Tambah Akun Kas / RDN
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className={card}>
          <p className="text-xs font-medium text-slate-500">Total Kas & RDN (IDR)</p>
          <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">
            {M(totalIdr)}
          </p>
        </div>

        <div className={card}>
          <p className="text-xs font-medium text-slate-500">Dana Siap Beli (RDN)</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-emerald-600 tabular-nums dark:text-emerald-400">
            {M(totalRdnIdr)}
          </p>
        </div>

        <div className={card}>
          <p className="text-xs font-medium text-slate-500">Sinkronisasi Transaksi Otomatis</p>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-xs text-slate-600 dark:text-slate-300">
              {autoSync ? 'Aktif (potong/tambah RDN)' : 'Nonaktif'}
            </span>
            <button
              type="button"
              onClick={() => onSimpanKas(kasList, mutasiList, !autoSync)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                autoSync
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {autoSync ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      </div>

      {bukaFormAkun && (
        <form
          onSubmit={simpanAkun}
          className={`animate-expand-card ${card} space-y-3.5 border-emerald-500/40`}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">
              {editAkunId ? 'Ubah Akun Kas / RDN' : 'Tambah Akun Kas / RDN'}
            </h3>
            <button
              type="button"
              className="btn !px-2 !py-1 text-xs"
              onClick={tutupFormAkun}
            >
              ✕
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">Nama Akun *</span>
              <input
                required
                placeholder="Contoh: RDN BCA - Stockbit"
                value={namaAkun}
                onChange={e => setNamaAkun(e.target.value)}
              />
            </label>

            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">Tipe Akun</span>
              <select
                value={tipeAkun}
                onChange={e => setTipeAkun(e.target.value as AkunKas['tipe'])}
              >
                <option value="RDN">RDN (Rekening Dana Nasabah)</option>
                <option value="Tabungan">Tabungan Bank</option>
                <option value="E-Wallet">E-Wallet / Sekuritas</option>
                <option value="Valas">Rekening Valas</option>
              </select>
            </label>

            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">Mata Uang</span>
              <select
                value={mataAkun}
                onChange={e => setMataAkun(e.target.value as 'IDR' | 'USD')}
              >
                <option value="IDR">IDR</option>
                <option value="USD">USD</option>
              </select>
            </label>

            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">Saldo ({mataAkun}) *</span>
              <InputAngka
                required
                placeholder="0"
                value={saldoAwal}
                onChange={e => setSaldoAwal(e.target.value)}
              />
            </label>
          </div>

          <label className="block text-xs">
            <span className="mb-1 block text-slate-500">Catatan</span>
            <input
              placeholder="Contoh: Dana dingin untuk swing trading"
              value={catatanAkun}
              onChange={e => setCatatanAkun(e.target.value)}
            />
          </label>

          <div className="flex justify-end gap-2">
            <button type="button" className="btn text-xs" onClick={tutupFormAkun}>
              {t('Batal')}
            </button>
            <button type="submit" className="btn-p text-xs">
              {t('Simpan')}
            </button>
          </div>
        </form>
      )}

      {kasList.length === 0 ? (
        <div className={`${card} py-12 text-center text-sm text-slate-500`}>
          Belum ada akun Kas atau RDN. Tambahkan akun untuk melacak saldo tunai investasimu.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {kasList.map(a => (
            <div key={a.id} className={`${card} flex flex-col justify-between`}>
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {a.tipe} · {a.mata}
                    </span>
                    <h3 className="mt-1.5 text-base font-bold">{a.nama}</h3>
                  </div>
                  <div className="flex gap-2 text-xs">
                    <button
                      type="button"
                      className="text-blue-600 hover:underline"
                      onClick={() => editAkun(a)}
                    >
                      {t('Ubah')}
                    </button>
                    <button
                      type="button"
                      className="text-red-600 hover:underline"
                      onClick={() => hapusAkun(a.id)}
                    >
                      {t('Hapus')}
                    </button>
                  </div>
                </div>

                <p className="mt-3 text-xl font-bold tabular-nums">
                  {formatSaldo(a.saldo, a.mata)}
                </p>
                {a.mata === 'USD' && (
                  <p className="text-xs text-slate-500 tabular-nums">
                    ≈ {M(a.saldo * kurs)}
                  </p>
                )}
                {a.catatan && (
                  <p className="mt-1.5 text-xs text-slate-500">{a.catatan}</p>
                )}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-200/70 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  className="btn !py-1 text-xs text-emerald-600 dark:text-emerald-400"
                  onClick={() => {
                    setTanggalMutasi(hariIni())
                    setNominalMutasi('')
                    setKetMutasi('')
                    setModalMutasi({ akun: a, jenis: 'masuk' })
                  }}
                >
                  + Top Up
                </button>
                <button
                  type="button"
                  className="btn !py-1 text-xs text-amber-600 dark:text-amber-400"
                  onClick={() => {
                    setTanggalMutasi(hariIni())
                    setNominalMutasi('')
                    setKetMutasi('')
                    setModalMutasi({ akun: a, jenis: 'keluar' })
                  }}
                >
                  - Tarik
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {mutasiList.length > 0 && (
        <div className={card}>
          <h3 className="mb-3 text-sm font-bold">Riwayat Mutasi Kas & RDN</h3>
          <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-left text-slate-500 dark:bg-slate-800/60">
                <tr>
                  <th className="px-3 py-2 font-medium">{t('Tanggal')}</th>
                  <th className="px-3 py-2 font-medium">Akun</th>
                  <th className="px-3 py-2 font-medium">{t('Keterangan')}</th>
                  <th className="px-3 py-2 text-right font-medium">{t('Jumlah')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {mutasiList.slice(0, 30).map(m => (
                  <tr key={m.id}>
                    <td className="whitespace-nowrap px-3 py-2 tabular-nums">
                      {m.tanggal}
                    </td>
                    <td className="px-3 py-2 font-medium">{m.akunNama}</td>
                    <td className="px-3 py-2 text-slate-500">{m.keterangan || '-'}</td>
                    <td
                      className={`whitespace-nowrap px-3 py-2 text-right font-semibold tabular-nums ${
                        m.jenis === 'masuk' ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {m.jenis === 'masuk' ? '+' : '-'}
                      {m.mata === 'USD'
                        ? `US$${m.jumlah.toLocaleString(loc, { maximumFractionDigits: 2 })}`
                        : rp(m.jumlah)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalMutasi && (
        <div
          role="dialog"
          aria-modal="true"
          className="no-print animate-fade-in fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={() => setModalMutasi(null)}
        >
          <form
            onSubmit={simpanMutasi}
            onClick={e => e.stopPropagation()}
            className="animate-modal-pop w-full max-w-sm space-y-3.5 rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 dark:border-slate-800">
              <h3 className="text-base font-bold">
                {modalMutasi.jenis === 'masuk' ? 'Setor / Top Up Dana' : 'Tarik Dana'} ·{' '}
                {modalMutasi.akun.nama}
              </h3>
              <button
                type="button"
                className="btn !px-2.5 !py-1 text-xs"
                onClick={() => setModalMutasi(null)}
              >
                {t('Tutup')}
              </button>
            </div>

            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">
                Nominal ({modalMutasi.akun.mata}) *
              </span>
              <InputAngka
                required
                placeholder="1000000"
                value={nominalMutasi}
                onChange={e => setNominalMutasi(e.target.value)}
              />
            </label>

            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">{t('Tanggal')}</span>
              <input
                type="date"
                value={tanggalMutasi}
                onChange={e => setTanggalMutasi(e.target.value)}
              />
            </label>

            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">{t('Keterangan')}</span>
              <input
                placeholder="Contoh: Transfer dari rekening utama"
                value={ketMutasi}
                onChange={e => setKetMutasi(e.target.value)}
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className="btn text-xs"
                onClick={() => setModalMutasi(null)}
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
