'use client'
import { useMemo, useState } from 'react'
import { Data } from '@/lib/types'
import { rp } from '@/lib/calc'
import { hariIni } from '@/lib/seri'
import {
  AkunKas,
  MutasiKas,
  TipeKas,
  ambilAutoSyncKas,
  ambilKas,
  ambilMutasiKas,
  hitungTotalKasIDR,
} from '@/lib/ekstra'

const card = 'rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-900/[0.02] transition-all duration-200 dark:border-slate-800/80 dark:bg-slate-900'
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36)

const TIPE_LIST: TipeKas[] = ['RDN', 'Dompet Kripto', 'Kas USD', 'Rekening Kas']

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
  const kas = useMemo(() => ambilKas(d), [d])
  const mutasi = useMemo(() => ambilMutasiKas(d), [d])
  const autoSync = useMemo(() => ambilAutoSyncKas(d), [d])

  const [formAkun, setFormAkun] = useState<{
    id?: string
    nama: string
    tipe: TipeKas
    mata: 'IDR' | 'USD'
    saldo: string
    catatan: string
  } | null>(null)

  const [formMutasi, setFormMutasi] = useState<{
    akunId: string
    jenis: 'masuk' | 'keluar'
    jumlah: string
    tanggal: string
    keterangan: string
  } | null>(null)

  const totalIdr = useMemo(() => hitungTotalKasIDR(kas, kurs), [kas, kurs])
  const totalUsd = useMemo(
    () => kas.filter(a => a.mata === 'USD').reduce((acc, a) => acc + a.saldo, 0),
    [kas],
  )

  const formatNominalAkun = (n: number, mata: 'IDR' | 'USD') =>
    mata === 'USD'
      ? `US$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : rp(n)

  const simpanAkun = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formAkun || !formAkun.nama.trim()) return
    const saldoNum = Math.max(0, Number(formAkun.saldo) || 0)
    const idBaru = formAkun.id || uid()
    const akunBaru: AkunKas = {
      id: idBaru,
      nama: formAkun.nama.trim(),
      tipe: formAkun.tipe,
      mata: formAkun.mata,
      saldo: saldoNum,
      catatan: formAkun.catatan.trim() || undefined,
    }

    const sudahAda = kas.some(a => a.id === idBaru)
    const kasBerikut = sudahAda
      ? kas.map(a => (a.id === idBaru ? akunBaru : a))
      : [...kas, akunBaru]

    const mutasiBerikut =
      !sudahAda && saldoNum > 0
        ? [
            {
              id: uid(),
              akunId: idBaru,
              akunNama: akunBaru.nama,
              tanggal: hariIni(),
              jenis: 'masuk' as const,
              jumlah: saldoNum,
              mata: akunBaru.mata,
              keterangan: 'Saldo awal akun',
            },
            ...mutasi,
          ].slice(0, 200)
        : mutasi

    onSimpanKas(kasBerikut, mutasiBerikut, autoSync)
    setFormAkun(null)
  }

  const hapusAkun = (id: string) => {
    if (!confirm('Hapus akun Kas / RDN ini?')) return
    onSimpanKas(
      kas.filter(a => a.id !== id),
      mutasi.filter(m => m.akunId !== id),
      autoSync,
    )
  }

  const simpanMutasi = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formMutasi) return
    const akun = kas.find(a => a.id === formMutasi.akunId)
    const jml = Math.abs(Number(formMutasi.jumlah) || 0)
    if (!akun || jml <= 0) return

    const saldoBaru =
      formMutasi.jenis === 'masuk' ? akun.saldo + jml : Math.max(0, akun.saldo - jml)

    const kasBerikut = kas.map(a => (a.id === akun.id ? { ...a, saldo: saldoBaru } : a))
    const mutasiBaru: MutasiKas = {
      id: uid(),
      akunId: akun.id,
      akunNama: akun.nama,
      tanggal: formMutasi.tanggal || hariIni(),
      jenis: formMutasi.jenis,
      jumlah: jml,
      mata: akun.mata,
      keterangan:
        formMutasi.keterangan.trim() ||
        (formMutasi.jenis === 'masuk' ? 'Top up / Setoran dana' : 'Penarikan dana'),
    }

    onSimpanKas(kasBerikut, [mutasiBaru, ...mutasi].slice(0, 200), autoSync)
    setFormMutasi(null)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">Saldo Kas & RDN</h2>
          <p className="text-xs text-slate-500">
            Catat dana tunai mengendap di Rekening Dana Nasabah (RDN), saldo USD, atau dompet kripto.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {kas.length > 0 && (
            <button
              type="button"
              className="btn text-xs"
              onClick={() =>
                setFormMutasi({
                  akunId: kas[0].id,
                  jenis: 'masuk',
                  jumlah: '',
                  tanggal: hariIni(),
                  keterangan: '',
                })
              }
            >
              ± Top Up / Tarik
            </button>
          )}
          <button
            type="button"
            className="btn-p text-xs"
            onClick={() =>
              setFormAkun({
                nama: '',
                tipe: 'RDN',
                mata: 'IDR',
                saldo: '',
                catatan: '',
              })
            }
          >
            + Tambah Akun Kas / RDN
          </button>
        </div>
      </div>

      {/* Ringkasan Total Saldo Kas */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className={card}>
          <p className="text-xs font-medium text-slate-500">Total Saldo Kas & RDN</p>
          <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">{M(totalIdr)}</p>
          {totalUsd > 0 && (
            <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
              Termasuk US${totalUsd.toLocaleString('en-US', { maximumFractionDigits: 2 })}
            </p>
          )}
        </div>

        <div className={card}>
          <p className="text-xs font-medium text-slate-500">Jumlah Rekening / Dompet</p>
          <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">{kas.length}</p>
          <p className="mt-1 text-[11px] text-slate-500">
            {kas.filter(a => a.tipe === 'RDN').length} RDN · {kas.filter(a => a.tipe !== 'RDN').length} Lainnya
          </p>
        </div>

        <div className={card}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold">Sinkronisasi Transaksi Otomatis</p>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                Potong saldo saat mencatat Beli dan tambah saldo saat Jual aset.
              </p>
            </div>
            <input
              type="checkbox"
              checked={autoSync}
              onChange={e => onSimpanKas(kas, mutasi, e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-emerald-600"
            />
          </div>
        </div>
      </div>

      {/* Form Tambah / Edit Akun Kas */}
      {formAkun && (
        <form onSubmit={simpanAkun} className={`animate-expand-card ${card} space-y-3 border-emerald-500/40`}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">
              {formAkun.id ? 'Ubah Akun Kas / RDN' : 'Tambah Akun Kas / RDN Baru'}
            </h3>
            <button type="button" className="btn !px-2 !py-1 text-xs" onClick={() => setFormAkun(null)}>
              ✕
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">Nama Akun *</span>
              <input
                required
                placeholder="Contoh: RDN BCA - Stockbit"
                value={formAkun.nama}
                onChange={e => setFormAkun({ ...formAkun, nama: e.target.value })}
              />
            </label>

            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">Jenis Akun</span>
              <select
                value={formAkun.tipe}
                onChange={e => {
                  const tipe = e.target.value as TipeKas
                  setFormAkun({
                    ...formAkun,
                    tipe,
                    mata: tipe === 'Kas USD' ? 'USD' : formAkun.mata,
                  })
                }}
              >
                {TIPE_LIST.map(tp => (
                  <option key={tp} value={tp}>{tp}</option>
                ))}
              </select>
            </label>

            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">Mata Uang</span>
              <select
                value={formAkun.mata}
                onChange={e => setFormAkun({ ...formAkun, mata: e.target.value as 'IDR' | 'USD' })}
              >
                <option value="IDR">IDR (Rupiah)</option>
                <option value="USD">USD (Dolar AS)</option>
              </select>
            </label>

            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">Saldo Saat Ini *</span>
              <input
                type="number"
                step="any"
                min="0"
                required
                placeholder="0"
                value={formAkun.saldo}
                onChange={e => setFormAkun({ ...formAkun, saldo: e.target.value })}
              />
            </label>
          </div>

          <label className="block text-xs">
            <span className="mb-1 block text-slate-500">Catatan (opsional)</span>
            <input
              placeholder="Contoh: Dana cadangan beli saham dividen"
              value={formAkun.catatan}
              onChange={e => setFormAkun({ ...formAkun, catatan: e.target.value })}
            />
          </label>

          <div className="flex justify-end gap-2">
            <button type="button" className="btn text-xs" onClick={() => setFormAkun(null)}>
              {t('Batal')}
            </button>
            <button type="submit" className="btn-p text-xs">
              {t('Simpan')}
            </button>
          </div>
        </form>
      )}

      {/* Form Top Up / Penarikan */}
      {formMutasi && (
        <form onSubmit={simpanMutasi} className={`animate-expand-card ${card} space-y-3 border-blue-500/40`}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Catat Top Up / Penarikan Saldo</h3>
            <button type="button" className="btn !px-2 !py-1 text-xs" onClick={() => setFormMutasi(null)}>
              ✕
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">Pilih Akun</span>
              <select
                value={formMutasi.akunId}
                onChange={e => setFormMutasi({ ...formMutasi, akunId: e.target.value })}
              >
                {kas.map(a => (
                  <option key={a.id} value={a.id}>
                    {a.nama} ({a.mata})
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">Jenis Mutasi</span>
              <select
                value={formMutasi.jenis}
                onChange={e => setFormMutasi({ ...formMutasi, jenis: e.target.value as 'masuk' | 'keluar' })}
              >
                <option value="masuk">+ Top Up / Setor Dana</option>
                <option value="keluar">- Tarik Dana ke Bank</option>
              </select>
            </label>

            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">Nominal *</span>
              <input
                type="number"
                step="any"
                min="0.01"
                required
                placeholder="1000000"
                value={formMutasi.jumlah}
                onChange={e => setFormMutasi({ ...formMutasi, jumlah: e.target.value })}
              />
            </label>

            <label className="block text-xs">
              <span className="mb-1 block text-slate-500">Tanggal</span>
              <input
                type="date"
                value={formMutasi.tanggal}
                onChange={e => setFormMutasi({ ...formMutasi, tanggal: e.target.value })}
              />
            </label>
          </div>

          <label className="block text-xs">
            <span className="mb-1 block text-slate-500">Keterangan (opsional)</span>
            <input
              placeholder="Contoh: Top up bulanan dari gaji"
              value={formMutasi.keterangan}
              onChange={e => setFormMutasi({ ...formMutasi, keterangan: e.target.value })}
            />
          </label>

          <div className="flex justify-end gap-2">
            <button type="button" className="btn text-xs" onClick={() => setFormMutasi(null)}>
              {t('Batal')}
            </button>
            <button type="submit" className="btn-p text-xs">
              {t('Simpan')}
            </button>
          </div>
        </form>
      )}

      {/* Daftar Akun Kas & RDN */}
      {kas.length === 0 ? (
        <div className={`${card} py-12 text-center text-sm text-slate-500`}>
          Belum ada akun Kas atau RDN. Tekan <b>+ Tambah Akun Kas / RDN</b> untuk mulai mencatat saldo tunai.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {kas.map(a => (
            <div key={a.id} className={`${card} flex flex-col justify-between hover:-translate-y-0.5 hover:shadow-md`}>
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                      {a.tipe} · {a.mata}
                    </span>
                    <h3 className="mt-1.5 font-semibold">{a.nama}</h3>
                  </div>
                  <div className="flex gap-2 text-xs">
                    <button
                      type="button"
                      className="text-blue-600 hover:underline"
                      onClick={() =>
                        setFormAkun({
                          id: a.id,
                          nama: a.nama,
                          tipe: a.tipe,
                          mata: a.mata,
                          saldo: String(a.saldo),
                          catatan: a.catatan || '',
                        })
                      }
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

                <p className="mt-3 text-xl font-bold tracking-tight tabular-nums">
                  {formatNominalAkun(a.saldo, a.mata)}
                </p>
                {a.mata === 'USD' && kurs > 0 && (
                  <p className="text-xs text-slate-500 tabular-nums">≈ {M(a.saldo * kurs)}</p>
                )}
                {a.catatan && <p className="mt-1.5 text-xs text-slate-500">{a.catatan}</p>}
              </div>

              <div className="mt-4 flex gap-2 border-t border-slate-200/70 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  className="btn flex-1 !py-1 text-xs text-emerald-700 dark:text-emerald-300"
                  onClick={() =>
                    setFormMutasi({
                      akunId: a.id,
                      jenis: 'masuk',
                      jumlah: '',
                      tanggal: hariIni(),
                      keterangan: '',
                    })
                  }
                >
                  + Top Up
                </button>
                <button
                  type="button"
                  className="btn flex-1 !py-1 text-xs text-amber-700 dark:text-amber-300"
                  onClick={() =>
                    setFormMutasi({
                      akunId: a.id,
                      jenis: 'keluar',
                      jumlah: '',
                      tanggal: hariIni(),
                      keterangan: '',
                    })
                  }
                >
                  - Tarik
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Riwayat Mutasi Kas */}
      {mutasi.length > 0 && (
        <div className={card}>
          <h3 className="mb-3 text-sm font-semibold">Riwayat Mutasi Kas & RDN</h3>
          <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-left text-slate-500 dark:bg-slate-800/60">
                <tr>
                  <th className="px-3 py-2 font-medium">Tanggal</th>
                  <th className="px-3 py-2 font-medium">Akun</th>
                  <th className="px-3 py-2 font-medium">Keterangan</th>
                  <th className="px-3 py-2 text-right font-medium">Nominal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {mutasi.slice(0, 40).map(m => (
                  <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="whitespace-nowrap px-3 py-2 tabular-nums">{m.tanggal}</td>
                    <td className="px-3 py-2 font-medium">{m.akunNama}</td>
                    <td className="px-3 py-2 text-slate-600 dark:text-slate-400">{m.keterangan}</td>
                    <td
                      className={`whitespace-nowrap px-3 py-2 text-right font-semibold tabular-nums ${
                        m.jenis === 'masuk' ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {m.jenis === 'masuk' ? '+' : '-'}
                      {formatNominalAkun(m.jumlah, m.mata)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
