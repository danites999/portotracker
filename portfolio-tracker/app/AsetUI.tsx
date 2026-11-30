'use client'
import { useEffect, useMemo, useState } from 'react'
import { ResponsiveContainer, AreaChart, XAxis, YAxis, Tooltip, ReferenceLine, Area } from 'recharts'
import { Kelas, Aset } from '@/lib/types'
import { Lang } from '@/lib/i18n'
import { Baris } from '@/lib/calc'
import { punyaTrx, daftarTrx, ringkasTrx } from '@/lib/transaksi'
import { punyaTerima, mataTerima, daftarTerima, totalTerima } from '@/lib/penerimaan'
import { Cache, seriAset, kunciSeri, dariApi, hariIni, selisihHari, ringkas } from '@/lib/seri'
import { WARNA, labelJumlah } from './FormAset'

const card = 'rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900'
const pct = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`
const warna = (n: number) => (n >= 0 ? 'text-emerald-600' : 'text-red-600')

const lalu = (iso: string, t: (s: string) => string) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  return m < 60 ? `${m} ${t('menit lalu')}` : m < 1440 ? `${Math.floor(m / 60)} ${t('jam lalu')}` : `${Math.floor(m / 1440)} ${t('hari lalu')}`
}

export function Berita({ q, label, lang, t }: { q: string; label: string; lang: Lang; t: (s: string) => string }) {
  const [st, setSt] = useState<{ items: any[]; rentang?: string; error?: boolean } | null>(null)
  useEffect(() => {
    let on = true
    setSt(null)
    fetch(`/api/berita?q=${encodeURIComponent(q)}&lang=${lang}`)
      .then(r => r.json())
      .then(j => on && setSt(j))
      .catch(() => on && setSt({ items: [], error: true }))
    return () => { on = false }
  }, [q, lang])

  const kosong = 'py-6 text-center text-sm text-slate-500'
  return (
    <aside className={`${card} lg:sticky lg:top-40 lg:max-h-[calc(100vh-11rem)] lg:overflow-y-auto`}>
      <h2 className="font-medium">{t('Berita hari ini')}</h2>
      <p className="mb-2 text-xs text-slate-500">{label}</p>
      {!st ? (
        <p className={kosong}>{t('Memuat berita…')}</p>
      ) : st.error ? (
        <p className={`${kosong} !text-amber-600`}>{t('Berita gagal dimuat. Coba lagi nanti.')}</p>
      ) : !st.items.length ? (
        <p className={kosong}>{t('Belum ada berita untuk topik ini.')}</p>
      ) : (
        <>
          {st.rentang === '7d' && <p className="mb-2 text-xs text-amber-600">{t('Belum ada berita 24 jam terakhir, menampilkan 7 hari terakhir.')}</p>}
          <ul className="divide-y divide-slate-200 dark:divide-slate-800">
            {st.items.map((b, i) => (
              <li key={i} className="py-2">
                <a href={b.link} target="_blank" rel="noopener noreferrer" className="text-sm font-medium hover:underline">{b.judul}</a>
                <p className="text-xs text-slate-500">{b.sumber}{b.waktu && ` · ${lalu(b.waktu, t)}`}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </aside>
  )
}

export function RiwayatBeli({ k, a, M, t, onTambah, onUbah, onHapus }: {
  k: Kelas
  a: Aset
  M: (n: number, asli?: boolean) => string
  t: (s: string) => string
  onTambah: () => void
  onUbah: (id: string) => void
  onHapus: (id: string) => void
}) {
  const raw = a as Record<string, any>
  const loc = t('id-ID')
  const trx = daftarTrx(k, a)
  const rt = ringkasTrx(trx)
  const usd = (k === 'crypto' && raw.mata === 'USD') || k === 'ussaham'
  const tgl = (x: string) => new Date(x + 'T00:00:00Z').toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
  const uang = (n: number) => (usd ? `US$${n.toLocaleString(loc, { maximumFractionDigits: 2 })}` : M(n, true))
  const td = 'px-2 py-1.5'
  const th = 'px-2 py-1.5 font-medium'

  return (
    <div className="mt-5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium">{t('Riwayat transaksi')}</h3>
        <button className="btn-p" onClick={onTambah}>{t('Tambah transaksi')}</button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-slate-500">
            <tr>
              <th className={th}>{t('Tanggal beli')}</th>
              <th className={th}>{t('Jenis transaksi')}</th>
              <th className={th}>{t('Jumlah')}</th>
              <th className={th}>{t('Harga')}</th>
              <th className={th}>{t('Nilai transaksi')}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {trx.map(x => {
              const jual = x.jenis === 'jual'
              return (
                <tr key={x.id} className="border-t border-slate-200 dark:border-slate-800">
                  <td className={`${td} whitespace-nowrap`}>{tgl(x.tanggal)}</td>
                  <td className={td}>
                    <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${jual ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'}`}>
                      {t(jual ? 'Jual' : 'Beli')}
                    </span>
                  </td>
                  <td className={td}>{labelJumlah(k, x.jumlah, raw, loc, t)}</td>
                  <td className={td}>{uang(x.harga)}</td>
                  <td className={td}>{uang(x.jumlah * x.harga)}</td>
                  <td className={`${td} whitespace-nowrap text-right`}>
                    <button className="mr-3 text-blue-600" onClick={() => onUbah(x.id)}>{t('Ubah')}</button>
                    {trx.length > 1 && (
                      <button className="text-red-600" onClick={() => confirm(t('Hapus transaksi ini?')) && onHapus(x.id)}>
                        {t('Hapus')}
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr className="border-t border-slate-300 font-medium dark:border-slate-700">
              <td className={td} colSpan={2}>{t('Sisa kepemilikan')}</td>
              <td className={td}>{labelJumlah(k, rt.jumlah, raw, loc, t)}</td>
              <td className={td}>
                {rt.jumlah > 0 ? (
                  <>
                    {uang(rt.rata)} <span className="text-xs font-normal text-slate-500">({t('rata-rata')})</span>
                  </>
                ) : (
                  '-'
                )}
              </td>
              <td className={td}>{uang(rt.modal)}</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
      {trx.length === 1 && <p className="mt-2 text-xs text-slate-500">{t('Beli lagi di tanggal lain? Tekan Tambah pembelian, harga rata-rata dihitung otomatis.')}</p>}
    </div>
  )
}

export function RiwayatTerima({ k, a, M, t, onTambah, onUbah, onHapus }: {
  k: Kelas
  a: Aset
  M: (n: number, asli?: boolean) => string
  t: (s: string) => string
  onTambah: () => void
  onUbah: (id: string) => void
  onHapus: (id: string) => void
}) {
  const loc = t('id-ID')
  const l = daftarTerima(a)
  const usd = mataTerima(k, a) === 'USD'
  const total = totalTerima(a)
  const tgl = (x: string) => new Date(x + 'T00:00:00Z').toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
  const uang = (n: number) => (usd ? `US$${n.toLocaleString(loc, { maximumFractionDigits: 2 })}` : M(n, true))
  const td = 'px-2 py-1.5'
  const th = 'px-2 py-1.5 font-medium'

  return (
    <div className="mt-5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium">{t('Riwayat penerimaan')}</h3>
        <button className="btn" onClick={onTambah}>{t('Catat penerimaan')}</button>
      </div>
      {!l.length ? (
        <p className="text-xs text-slate-500">{t('Belum ada penerimaan. Catat dividen, kupon, atau sewa yang sudah kamu terima agar ikut dihitung di hasil investasi.')}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-slate-500">
              <tr>
                <th className={th}>{t('Tanggal diterima')}</th>
                <th className={th}>{t('Jenis penerimaan')}</th>
                <th className={th}>{t('Jumlah')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {l.map(x => (
                <tr key={x.id} className="border-t border-slate-200 dark:border-slate-800">
                  <td className={`${td} whitespace-nowrap`}>{tgl(x.tanggal)}</td>
                  <td className={td}>{t(x.jenis)}</td>
                  <td className={td}>{uang(x.jumlah)}</td>
                  <td className={`${td} whitespace-nowrap text-right`}>
                    <button className="mr-3 text-blue-600" onClick={() => onUbah(x.id)}>{t('Ubah')}</button>
                    <button className="text-red-600" onClick={() => confirm(t('Hapus penerimaan ini?')) && onHapus(x.id)}>{t('Hapus')}</button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-300 font-medium dark:border-slate-700">
                <td className={td} colSpan={2}>{t('Total')}</td>
                <td className={td}>{uang(total)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  )
}

export function RingkasanAset({ k, a, r, cache, M, t, kurs, onTambahTrx, onUbahTrx, onHapusTrx, onTambahTerima, onUbahTerima, onHapusTerima }: {
  k: Kelas
  a: Aset
  r: Baris
  cache: Cache
  M: (n: number, asli?: boolean) => string
  t: (s: string) => string
  kurs: number
  onTambahTrx: () => void
  onUbahTrx: (id: string) => void
  onHapusTrx: (id: string) => void
  onTambahTerima: () => void
  onUbahTerima: (id: string) => void
  onHapusTerima: (id: string) => void
}) {
  const loc = t('id-ID')
  const pasar = k === 'saham' || k === 'ussaham' || k === 'crypto' || k === 'forex' || k === 'emas'
  const c = dariApi(k) && !(k === 'emas' && (a as any).hargaManual > 0) ? cache[kunciSeri(k, a)] : undefined
  const s = useMemo(() => seriAset(k, a, c, kurs), [k, a, c, kurs])
  const tgl = (x: string) => new Date(x + 'T00:00:00Z').toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
  const tick = (x: string) =>
    new Date(x + 'T00:00:00Z').toLocaleDateString(loc, s && s.length > 180 ? { month: 'short', year: '2-digit', timeZone: 'UTC' } : { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const lama = a.tanggal ? selisihHari(a.tanggal, hariIni()) : 0
  const plHarga = r.nilai - r.modal
  const terima = r.terima || 0
  const realisasi = r.realisasi || 0
  const pl = plHarga + terima + realisasi
  const pp = r.modal ? (pl / r.modal) * 100 : 0
  const hi = s && pasar ? s.reduce((m, p) => (p.v > m.v ? p : m), s[0]) : null
  const lo = s && pasar ? s.reduce((m, p) => (p.v < m.v ? p : m), s[0]) : null
  const ubah = r.beli && r.kini ? (r.kini / r.beli - 1) * 100 : null
  const ref = r.beli ?? r.modal
  const wr = WARNA[k]
  const stat = (l: string, v: string, cls = '') => (
    <div key={l}>
      <p className="text-xs text-slate-500">{l}</p>
      <p className={`text-sm font-medium ${cls}`}>{v}</p>
    </div>
  )
  const msg = 'py-8 text-center text-sm text-slate-500'

  return (
    <div className={card}>
      <h2 className="mb-3 font-medium">{t('Ringkasan')} {r.nama}</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stat(t('Tanggal beli'), a.tanggal ? `${tgl(a.tanggal)} (${lama} ${t('hari')})` : '-')}
        {stat(t('Harga beli'), r.beli != null ? M(r.beli) : '-')}
        {stat(t('Harga hari ini'), r.kini != null ? M(r.kini) : '-')}
        {stat(t('Perubahan harga'), ubah != null ? pct(ubah) : '-', ubah != null ? warna(ubah) : '')}
        {stat(t('Modal'), M(r.modal))}
        {stat(t('Nilai sekarang'), M(r.nilai))}
        {stat(t('Selisih harga'), M(plHarga), warna(plHarga))}
        {punyaTerima(k) && stat(t('Penerimaan'), M(terima))}
        {punyaTrx(k) && realisasi !== 0 && stat(t('Untung/rugi terealisasi'), M(realisasi), warna(realisasi))}
        {stat(t('Total hasil'), M(pl), warna(pl))}
        {stat('%', pct(pp), warna(pl))}
        {punyaTerima(k) && terima > 0 && r.modal > 0 && stat(t('Yield penerimaan'), `${((terima / r.modal) * 100).toFixed(2)}%`)}
        {hi && lo && stat(t('Tertinggi sejak beli'), `${M(hi.v)} (${tgl(hi.t)})`)}
        {hi && lo && stat(t('Terendah sejak beli'), `${M(lo.v)} (${tgl(lo.t)})`)}
      </div>
      <div className="mt-4">
        {c === 'gagal' ? (
          <p className={`${msg} !text-amber-600`}>{t('Riwayat harga tidak tersedia (sumber data gagal). Tekan Refresh untuk mencoba lagi.')}</p>
        ) : pasar && !c && !(k === 'emas' && (a as any).hargaManual > 0) ? (
          <p className={msg}>{t('Memuat riwayat harga…')}</p>
        ) : s && s.length > 1 ? (
          <>
            <p className="mb-1 text-xs text-slate-500">
              {t(k === 'properti' || k === 'deposito' ? 'Nilai sejak tanggal beli' : 'Harga per satuan sejak tanggal beli')} · {t('Garis putus-putus = harga beli')}
            </p>
            <div className="h-56">
              <ResponsiveContainer>
                <AreaChart data={ringkas(s, 300)}>
                  <XAxis dataKey="t" tick={{ fontSize: 11 }} tickFormatter={tick} minTickGap={40} />
                  <YAxis hide domain={['auto', 'auto']} />
                  <Tooltip formatter={(v: number) => M(v)} labelFormatter={(x: string) => tgl(x)} />
                  <ReferenceLine y={ref} stroke="#94a3b8" strokeDasharray="4 4" ifOverflow="extendDomain" />
                  <Area dataKey="v" type="monotone" stroke={wr} fill={wr + '33'} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            {k === 'crypto' && typeof c === 'object' && c.potong && (
              <p className="mt-1 text-xs text-slate-500">{t('Data harga crypto gratis hanya mencakup 365 hari terakhir.')}</p>
            )}
          </>
        ) : (
          <p className={msg}>{t('Belum cukup data untuk grafik.')}</p>
        )}
      </div>
      {k === 'ussaham' && !(a as any).kursBeli && (
        <p className="mt-2 text-xs text-slate-500">{t('Nilai dalam USD dikonversi dengan kurs hari ini, jadi selisih kurs tidak ikut dihitung.')}</p>
      )}
      {punyaTrx(k) && <RiwayatBeli k={k} a={a} M={M} t={t} onTambah={onTambahTrx} onUbah={onUbahTrx} onHapus={onHapusTrx} />}
      {punyaTerima(k) && <RiwayatTerima k={k} a={a} M={M} t={t} onTambah={onTambahTerima} onUbah={onUbahTerima} onHapus={onHapusTerima} />}
    </div>
  )
}

export function Daftar({ rows, M, t, onEdit, onDel, fokus, onFokus, bisaBeli, onBeli }: {
  t: (s: string) => string
  rows: Baris[]
  M: (n: number) => string
  onEdit: (id: string) => void
  onDel: (id: string) => void
  fokus: string | null
  onFokus: (id: string) => void
  bisaBeli: boolean
  onBeli: (id: string) => void
}) {
  if (!rows.length) {
    return <p className="py-10 text-center text-sm text-slate-500">{t('Belum ada aset di sini. Tekan Tambah untuk memasukkan yang pertama.')}</p>
  }
  const pl = (r: Baris) => r.nilai - r.modal + (r.terima || 0) + (r.realisasi || 0)
  const pp = (r: Baris) => (r.modal ? (pl(r) / r.modal) * 100 : 0)
  const Aksi = ({ id }: { id: string }) => (
    <span className="flex flex-wrap justify-end gap-x-3 text-sm">
      <button className="text-emerald-700 dark:text-emerald-500" onClick={() => onFokus(id)}>{fokus === id ? t('Tutup') : t('Ringkasan')}</button>
      {bisaBeli && <button className="text-slate-700 dark:text-slate-300" onClick={() => onBeli(id)}>{t('Beli lagi')}</button>}
      <button className="text-blue-600" onClick={() => onEdit(id)}>{t('Ubah')}</button>
      <button className="text-red-600" onClick={() => confirm(t('Hapus aset ini?')) && onDel(id)}>{t('Hapus')}</button>
    </span>
  )
  const Info = ({ r }: { r: Baris }) => (
    <p className={`text-xs ${r.warn ? 'text-amber-600' : 'text-slate-500'}`}>
      {r.info}{r.est != null && ` · ${t('Estimasi saat jatuh tempo')} ${M(r.est)}`}
    </p>
  )

  return (
    <>
      <div className="space-y-3 md:hidden">
        {rows.map(r => (
          <div key={r.id} className={`${card}${fokus === r.id ? ' ring-2 ring-emerald-600' : ''}`}>
            <div className="flex justify-between">
              <div>
                <p className="font-semibold">{r.nama}</p>
                <p className="text-xs text-slate-500">{r.sub}</p>
              </div>
              <Aksi id={r.id} />
            </div>
            <p className="mt-2 text-xl font-semibold">{M(r.nilai)}</p>
            <p className={`text-sm ${warna(pl(r))}`}>{M(pl(r))} ({pct(pp(r))})</p>
            {!!r.terima && <p className="text-xs text-slate-500">{t('termasuk penerimaan')} {M(r.terima)}</p>}
            {!!r.realisasi && <p className="text-xs text-slate-500">{t('terealisasi')} {M(r.realisasi)}</p>}
            <p className="mt-1 text-xs text-slate-500">
              {t('Modal')} {M(r.modal)}{r.beli != null && ` · ${t('Beli')} ${M(r.beli)}`}{r.kini != null && ` · ${t('Kini')} ${M(r.kini)}`}
            </p>
            <Info r={r} />
          </div>
        ))}
      </div>
      <table className={`hidden w-full text-sm md:table ${card} !p-0 overflow-hidden`}>
        <thead className="bg-slate-100 text-left text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          <tr>{['Aset', 'Harga beli', 'Harga kini', 'Modal', 'Nilai', 'Untung/rugi', ''].map(h => <th key={h} className="px-3 py-2 font-medium">{t(h)}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.id} className={`border-t border-slate-200 align-top dark:border-slate-800${fokus === r.id ? ' bg-emerald-50 dark:bg-emerald-950/30' : ''}`}>
              <td className="px-3 py-2">
                <p className="font-semibold">{r.nama}</p>
                <p className="text-xs text-slate-500">{r.sub}</p>
                <Info r={r} />
              </td>
              <td className="px-3 py-2">{r.beli != null ? M(r.beli) : '-'}</td>
              <td className="px-3 py-2">{r.kini != null ? M(r.kini) : '-'}</td>
              <td className="px-3 py-2">{M(r.modal)}</td>
              <td className="px-3 py-2 font-medium">{M(r.nilai)}</td>
              <td className={`px-3 py-2 ${warna(pl(r))}`}>
                {M(pl(r))}<br />{pct(pp(r))}
                {!!r.terima && <span className="block text-xs text-slate-500">{t('termasuk penerimaan')} {M(r.terima)}</span>}
                {!!r.realisasi && <span className="block text-xs text-slate-500">{t('terealisasi')} {M(r.realisasi)}</span>}
              </td>
              <td className="px-3 py-2"><Aksi id={r.id} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
