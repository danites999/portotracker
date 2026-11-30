'use client'
import { useMemo } from 'react'
import { Data, Kelas, Aset } from '@/lib/types'
import { Baris } from '@/lib/calc'
import { daftarTrx, punyaTrx } from '@/lib/transaksi'
import { TitikTotal, hariIni } from '@/lib/seri'
import { NAMA, WARNA, KELAS } from './FormAset'

type BarisRealisasi = {
  tanggal: string
  kelas: Kelas
  nama: string
  jumlah: number
  hargaJual: number
  hargaBeliRata: number
  labaRugi: number
}

export function LaporanPdf({
  d,
  rows,
  seri,
  total,
  modal,
  hasil,
  terimaTotal,
  realisasiTotal,
  namaUser,
  M,
  t,
  onClose,
}: {
  d: Data
  rows: Record<Kelas, Baris[]>
  seri: TitikTotal[]
  total: number
  modal: number
  hasil: number
  terimaTotal: number
  realisasiTotal: number
  namaUser: string
  M: (n: number) => string
  t: (s: string) => string
  onClose: () => void
}) {
  const loc = t('id-ID')
  const tglCetak = new Date(hariIni() + 'T00:00:00Z').toLocaleDateString(loc, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })

  const alokasi = useMemo(
    () =>
      KELAS.map(k => {
        const nilaiKelas = rows[k].reduce((s, r) => s + r.nilai, 0)
        const modalKelas = rows[k].reduce((s, r) => s + r.modal, 0)
        return {
          k,
          nama: t(NAMA[k]),
          nilai: nilaiKelas,
          modal: modalKelas,
          selisih: nilaiKelas - modalKelas,
          porsi: total > 0 ? (nilaiKelas / total) * 100 : 0,
        }
      }).filter(x => x.nilai > 0 || x.modal > 0),
    [rows, total, t],
  )

  const daftarRealisasi = useMemo<BarisRealisasi[]>(() => {
    const out: BarisRealisasi[] = []
    KELAS.forEach(k => {
      if (!punyaTrx(k)) return
      ;(d[k] as Aset[]).forEach(a => {
        const raw = a as Record<string, any>
        const nama = raw.kode || raw.simbol || raw.nama || raw.mata || t(raw.jenis || '')
        const usd = k === 'ussaham' || (k === 'crypto' && raw.mata === 'USD')
        const trx = daftarTrx(k, a)
        let qty = 0
        let costIdr = 0
        trx.forEach(x => {
          const kx = usd ? (x.kurs && x.kurs > 0 ? x.kurs : d.harga.kurs) : 1
          if (x.jenis !== 'jual') {
            qty += x.jumlah
            costIdr += x.jumlah * x.harga * kx
          } else {
            const rataIdr = qty > 0 ? costIdr / qty : 0
            const terjual = Math.min(qty, x.jumlah)
            const nilaiJualIdr = terjual * x.harga * kx
            const modalTerjualIdr = terjual * rataIdr
            out.push({
              tanggal: x.tanggal,
              kelas: k,
              nama,
              jumlah: terjual,
              hargaJual: x.harga * kx,
              hargaBeliRata: rataIdr,
              labaRugi: nilaiJualIdr - modalTerjualIdr,
            })
            qty = Math.max(0, qty - terjual)
            costIdr = qty > 0 ? Math.max(0, costIdr - modalTerjualIdr) : 0
          }
        })
      })
    })
    return out.sort((a, b) => (a.tanggal < b.tanggal ? 1 : -1))
  }, [d, t])

  // Bangun titik koordinat SVG vektor untuk grafik pertumbuhan nilai vs modal
  const svgGrafik = useMemo(() => {
    if (seri.length < 2) return null
    const W = 680
    const H = 190
    const padX = 12
    const padY = 16
    const semua = seri.flatMap(p => [p.v, p.m])
    const minV = Math.min(...semua)
    const maxV = Math.max(...semua)
    const span = maxV - minV || 1
    const xPos = (i: number) => padX + (i / (seri.length - 1)) * (W - padX * 2)
    const yPos = (val: number) => H - padY - ((val - minV) / span) * (H - padY * 2)

    const lineNilai = seri.map((p, i) => `${i === 0 ? 'M' : 'L'}${xPos(i).toFixed(1)},${yPos(p.v).toFixed(1)}`).join(' ')
    const areaNilai = `${lineNilai} L${xPos(seri.length - 1).toFixed(1)},${H - padY} L${padX},${H - padY} Z`
    const lineModal = seri.map((p, i) => `${i === 0 ? 'M' : 'L'}${xPos(i).toFixed(1)},${yPos(p.m).toFixed(1)}`).join(' ')
    return { W, H, lineNilai, areaNilai, lineModal, awal: seri[0].t, akhir: seri[seri.length - 1].t }
  }, [seri])

  // Bangun segmen donat SVG vektor untuk alokasi aset
  const svgDonat = useMemo(() => {
    if (!alokasi.length || total <= 0) return []
    const R = 56
    const C = 2 * Math.PI * R
    let offset = 0
    return alokasi.map(item => {
      const len = (item.nilai / total) * C
      const seg = { ...item, dashArray: `${len.toFixed(2)} ${C.toFixed(2)}`, dashOffset: -offset }
      offset += len
      return seg
    })
  }, [alokasi, total])

  const plHarga = total - modal
  const pctHasil = modal > 0 ? (hasil / modal) * 100 : 0

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-slate-900/75 p-3 backdrop-blur-sm sm:p-6">
      <div className="mx-auto max-w-4xl">
        {/* Bilah aksi mengambang (tidak ikut tercetak) */}
        <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white px-4 py-3 shadow-lg dark:bg-slate-900">
          <p className="text-sm font-medium">{t('Laporan Portofolio Investasi')}</p>
          <div className="flex items-center gap-2">
            <button type="button" className="btn-p" onClick={() => window.print()}>
              {t('Cetak / Simpan sebagai PDF')}
            </button>
            <button type="button" className="btn" onClick={onClose}>
              {t('Tutup')}
            </button>
          </div>
        </div>

        {/* Lembar Laporan A4 Putih */}
        <div id="area-cetak-pdf" className="rounded-2xl bg-white p-6 text-slate-900 shadow-xl sm:p-10">
          {/* Header Laporan */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">Buat Masa Depan™</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{t('Laporan Portofolio Investasi')}</h1>
              {namaUser && <p className="mt-0.5 text-sm text-slate-600">{namaUser}</p>}
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs text-slate-500">{t('Tanggal laporan')}</p>
              <p className="text-sm font-semibold text-slate-800">{tglCetak}</p>
              <p className="mt-1 text-xs text-slate-500">1 USD = {M(d.harga.kurs)}</p>
            </div>
          </div>

          {/* Ringkasan Eksekutif */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 page-break-inside-avoid">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <p className="text-xs text-slate-500">{t('Total nilai')}</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">{M(total)}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <p className="text-xs text-slate-500">{t('Total modal')}</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">{M(modal)}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <p className="text-xs text-slate-500">{t('Total hasil')}</p>
              <p className={`mt-1 text-lg font-bold tabular-nums ${hasil >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                {M(hasil)}
              </p>
              <p className={`text-xs tabular-nums ${hasil >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                {pctHasil >= 0 ? '+' : ''}{pctHasil.toFixed(2)}%
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <p className="text-xs text-slate-500">{t('Untung/rugi terealisasi')}</p>
              <p className={`mt-1 text-lg font-bold tabular-nums ${realisasiTotal >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                {M(realisasiTotal)}
              </p>
              <p className="text-xs text-slate-500 tabular-nums">{t('Penerimaan')}: {M(terimaTotal)}</p>
            </div>
          </div>

          {/* Grafik Pertumbuhan Nilai vs Modal */}
          {svgGrafik && (
            <div className="mt-6 rounded-xl border border-slate-200 p-4 page-break-inside-avoid">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-800">{t('Pertumbuhan Nilai Portofolio vs Modal')}</h2>
                <div className="flex items-center gap-4 text-xs text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-600" />
                    {t('Total nilai')}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="inline-block h-0.5 w-3 border-t-2 border-dashed border-slate-500" />
                    {t('Total modal')}
                  </span>
                </div>
              </div>
              <svg viewBox={`0 0 ${svgGrafik.W} ${svgGrafik.H}`} className="h-44 w-full overflow-visible">
                <path d={svgGrafik.areaNilai} fill="#059669" fillOpacity="0.12" />
                <path d={svgGrafik.lineNilai} fill="none" stroke="#059669" strokeWidth="2.2" />
                <path d={svgGrafik.lineModal} fill="none" stroke="#64748b" strokeWidth="1.8" strokeDasharray="5 4" />
              </svg>
              <div className="mt-1 flex justify-between text-[11px] text-slate-500 tabular-nums">
                <span>{svgGrafik.awal}</span>
                <span>{svgGrafik.akhir}</span>
              </div>
            </div>
          )}

          {/* Diagram & Tabel Alokasi Aset */}
          <div className="mt-6 rounded-xl border border-slate-200 p-4 page-break-inside-avoid">
            <h2 className="mb-3 text-sm font-semibold text-slate-800">{t('Alokasi aset')}</h2>
            <div className="grid items-center gap-6 sm:grid-cols-[10rem_minmax(0,1fr)]">
              <div className="mx-auto">
                <svg viewBox="0 0 150 150" className="h-36 w-36 -rotate-90">
                  {svgDonat.map(seg => (
                    <circle
                      key={seg.k}
                      cx="75"
                      cy="75"
                      r="56"
                      fill="none"
                      stroke={WARNA[seg.k]}
                      strokeWidth="22"
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                    />
                  ))}
                </svg>
              </div>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-500">
                    <th className="py-1.5 font-medium">{t('Per kelas aset')}</th>
                    <th className="py-1.5 text-right font-medium">{t('Modal')}</th>
                    <th className="py-1.5 text-right font-medium">{t('Nilai')}</th>
                    <th className="py-1.5 text-right font-medium">%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {alokasi.map(a => (
                    <tr key={a.k}>
                      <td className="py-1.5 font-medium">
                        <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: WARNA[a.k] }} />
                        {a.nama}
                      </td>
                      <td className="py-1.5 text-right tabular-nums text-slate-600">{M(a.modal)}</td>
                      <td className="py-1.5 text-right tabular-nums font-semibold">{M(a.nilai)}</td>
                      <td className="py-1.5 text-right tabular-nums text-slate-600">{a.porsi.toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Rincian Kepemilikan Aset Aktif */}
          <div className="mt-6 page-break-inside-avoid">
            <h2 className="mb-2 text-sm font-semibold text-slate-800">{t('Rincian Kepemilikan Aset')}</h2>
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-y border-slate-200 bg-slate-50 text-left text-slate-600">
                  <th className="px-2 py-2 font-medium">{t('Aset')}</th>
                  <th className="px-2 py-2 font-medium">{t('Per kelas aset')}</th>
                  <th className="px-2 py-2 text-right font-medium">{t('Modal')}</th>
                  <th className="px-2 py-2 text-right font-medium">{t('Nilai')}</th>
                  <th className="px-2 py-2 text-right font-medium">{t('Untung/rugi')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {KELAS.flatMap(k =>
                  rows[k].map(r => {
                    const untung = r.nilai - r.modal + (r.terima || 0)
                    return (
                      <tr key={`${k}-${r.id}`}>
                        <td className="px-2 py-1.5">
                          <span className="font-semibold text-slate-800">{r.nama}</span>
                          <span className="block text-[11px] text-slate-500">{r.sub}</span>
                        </td>
                        <td className="px-2 py-1.5 text-slate-600">{t(NAMA[k])}</td>
                        <td className="px-2 py-1.5 text-right tabular-nums text-slate-600">{M(r.modal)}</td>
                        <td className="px-2 py-1.5 text-right tabular-nums font-medium">{M(r.nilai)}</td>
                        <td className={`px-2 py-1.5 text-right tabular-nums ${untung >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                          {M(untung)}
                        </td>
                      </tr>
                    )
                  }),
                )}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-300 font-semibold">
                  <td className="px-2 py-2" colSpan={2}>{t('Total')}</td>
                  <td className="px-2 py-2 text-right tabular-nums">{M(modal)}</td>
                  <td className="px-2 py-2 text-right tabular-nums">{M(total)}</td>
                  <td className={`px-2 py-2 text-right tabular-nums ${plHarga + terimaTotal >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                    {M(plHarga + terimaTotal)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Daftar Keuntungan / Kerugian Terealisasi */}
          <div className="mt-6 page-break-inside-avoid">
            <h2 className="mb-2 text-sm font-semibold text-slate-800">{t('Daftar Keuntungan / Kerugian Terealisasi')}</h2>
            {daftarRealisasi.length === 0 ? (
              <p className="rounded-xl border border-slate-200 p-3 text-xs text-slate-500">
                {t('Belum ada transaksi penjualan yang terealisasi.')}
              </p>
            ) : (
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="border-y border-slate-200 bg-slate-50 text-left text-slate-600">
                    <th className="px-2 py-2 font-medium">{t('Tanggal beli')}</th>
                    <th className="px-2 py-2 font-medium">{t('Aset')}</th>
                    <th className="px-2 py-2 text-right font-medium">{t('Jumlah')}</th>
                    <th className="px-2 py-2 text-right font-medium">{t('Harga beli rata-rata')}</th>
                    <th className="px-2 py-2 text-right font-medium">{t('Harga jual')}</th>
                    <th className="px-2 py-2 text-right font-medium">{t('Laba/Rugi terealisasi')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {daftarRealisasi.map((item, idx) => (
                    <tr key={idx}>
                      <td className="px-2 py-1.5 tabular-nums whitespace-nowrap">{item.tanggal}</td>
                      <td className="px-2 py-1.5 font-medium">{item.nama}</td>
                      <td className="px-2 py-1.5 text-right tabular-nums">{item.jumlah.toLocaleString(loc)}</td>
                      <td className="px-2 py-1.5 text-right tabular-nums text-slate-600">{M(item.hargaBeliRata)}</td>
                      <td className="px-2 py-1.5 text-right tabular-nums text-slate-600">{M(item.hargaJual)}</td>
                      <td className={`px-2 py-1.5 text-right tabular-nums font-semibold ${item.labaRugi >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                        {M(item.labaRugi)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <p className="mt-8 border-t border-slate-200 pt-4 text-[11px] leading-relaxed text-slate-500">
            {t('Dokumen ini dibuat otomatis dari aplikasi Buat Masa Depan™ sebagai ringkasan pencatatan pribadi dan bukan merupakan saran investasi.')}
          </p>
        </div>
      </div>
    </div>
  )
}
