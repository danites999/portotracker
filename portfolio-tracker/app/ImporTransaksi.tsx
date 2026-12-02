'use client'
import { useMemo, useRef, useState } from 'react'
import * as XLSX from 'xlsx'
import { Data, Kelas, Trx } from '@/lib/types'
import { BISA, daftarTrx } from '@/lib/transaksi'
import { rp } from '@/lib/calc'
import { hariIni } from '@/lib/seri'
import { NAMA } from './FormAset'

export type BarisImpor = {
  idx: number
  simbol: string
  tanggal: string
  jenis: 'beli' | 'jual'
  jumlah: number
  harga: number
  kurs?: number
  duplikat: boolean
  valid: boolean
  dipilih: boolean
}

const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36)

function parseTanggal(val: unknown): string {
  if (val instanceof Date && isFinite(val.getTime())) {
    return val.toLocaleDateString('en-CA')
  }
  if (typeof val === 'number' && val > 20000 && val < 80000) {
    const d = new Date(Math.round((val - 25569) * 86400 * 1000))
    if (isFinite(d.getTime())) return d.toISOString().slice(0, 10)
  }
  const s = String(val || '').trim()
  if (!s) return ''
  const iso = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/)
  if (iso) return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`
  const dmy = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/)
  if (dmy) {
    const a = Number(dmy[1])
    const b = Number(dmy[2])
    const y = dmy[3]
    const hari = a > 12 ? a : b > 12 ? b : a
    const bln = a > 12 ? b : b > 12 ? a : b
    return `${y}-${String(bln).padStart(2, '0')}-${String(hari).padStart(2, '0')}`
  }
  const parsed = Date.parse(s)
  if (isFinite(parsed)) return new Date(parsed).toISOString().slice(0, 10)
  return ''
}

function parseAngka(val: unknown): number {
  if (typeof val === 'number') return isFinite(val) ? Math.abs(val) : NaN
  let s = String(val || '').trim().replace(/[^0-9.,-]/g, '')
  if (!s) return NaN
  const titik = (s.match(/\./g) || []).length
  const koma = (s.match(/,/g) || []).length
  if (titik && koma) {
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.')
    else s = s.replace(/,/g, '')
  } else if (koma === 1) {
    const dec = s.split(',')[1]
    s = dec.length === 3 ? s.replace(',', '') : s.replace(',', '.')
  } else if (titik === 1) {
    const dec = s.split('.')[1]
    if (dec.length === 3) s = s.replace('.', '')
  } else {
    s = s.replace(/[.,]/g, '')
  }
  const n = Number(s)
  return isFinite(n) ? Math.abs(n) : NaN
}

function parseJenis(val: unknown): 'beli' | 'jual' {
  const s = String(val || '').trim().toLowerCase()
  if (/^(jual|sell|s|out|keluar|redemption|redeem)/.test(s)) return 'jual'
  return 'beli'
}

export function ModalImporTrx({
  d,
  kelasAwal,
  asetTarget,
  t,
  onImpor,
  onClose,
}: {
  d: Data
  kelasAwal?: Kelas
  asetTarget?: { k: Kelas; id: string }
  t: (s: string) => string
  onImpor: (k: Kelas, asetId: string | null, simbolBaru: string, transaksiBaru: Trx[]) => void
  onClose: () => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [namaFile, setNamaFile] = useState('')
  const [headers, setHeaders] = useState<string[]>([])
  const [rawRows, setRawRows] = useState<any[][]>([])
  const [kelas, setKelas] = useState<Kelas>(asetTarget?.k || kelasAwal || 'saham')
  const [satuanSaham, setSatuanSaham] = useState<'Lot' | 'Lembar'>('Lot')
  const [colTgl, setColTgl] = useState('')
  const [colSimbol, setColSimbol] = useState('')
  const [colJenis, setColJenis] = useState('')
  const [colJumlah, setColJumlah] = useState('')
  const [colHarga, setColHarga] = useState('')
  const [colKurs, setColKurs] = useState('')
  const [manualToggle, setManualToggle] = useState<Record<number, boolean>>({})
  const [err, setErr] = useState('')

  const bacaBerkas = async (f: File) => {
    setErr('')
    try {
      const buf = await f.arrayBuffer()
      const wb = XLSX.read(buf, { type: 'array', cellDates: true })
      const sheet = wb.Sheets[wb.SheetNames[0]]
      const rows: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' })
      const bersih = rows.filter(r => Array.isArray(r) && r.some(c => String(c ?? '').trim() !== ''))
      if (bersih.length < 2) {
        setErr(t('Berkas tidak berisi baris transaksi yang dapat dibaca.'))
        return
      }
      const hdr = bersih[0].map((c, i) => String(c || `Kolom ${i + 1}`).trim())
      setHeaders(hdr)
      setRawRows(bersih.slice(1))
      setNamaFile(f.name)
      setManualToggle({})

      // Deteksi otomatis pemetaan kolom
      const cari = (re: RegExp) => hdr.find(h => re.test(h.toLowerCase())) || ''
      setColTgl(cari(/tanggal|tgl|date|time|waktu/))
      setColSimbol(cari(/kode|simbol|symbol|ticker|stock|emiten|coin|aset|asset|produk/))
      setColJenis(cari(/jenis|tipe|type|side|action|aksi|beli\/jual|buy\/sell/))
      setColJumlah(cari(/jumlah|qty|quantity|volume|lot|lembar|unit|share|koin|gram/))
      setColHarga(cari(/harga|price|nav|kurs beli|rate/))
      setColKurs(cari(/kurs|exchange|usd\/idr|usdidr/))
    } catch {
      setErr(t('Gagal membaca file'))
    }
  }

  const asetTersedia = useMemo(() => {
    if (!asetTarget) return undefined
    return (d[asetTarget.k] as any[]).find(x => x.id === asetTarget.id)
  }, [d, asetTarget])

  const simbolTarget = useMemo(() => {
    if (!asetTersedia) return ''
    return String(asetTersedia.kode || asetTersedia.simbol || asetTersedia.nama || asetTersedia.mata || asetTersedia.jenis || '').toUpperCase()
  }, [asetTersedia])

  const kunciEksisting = useMemo(() => {
    const set = new Set<string>()
    const buatKunci = (sim: string, tgl: string, jns: string, jml: number, hrg: number) =>
      `${sim.toUpperCase()}|${tgl}|${jns}|${Math.round(jml * 1e6)}|${Math.round(hrg * 100)}`

    if (asetTarget && asetTersedia) {
      daftarTrx(asetTarget.k, asetTersedia).forEach(x => {
        set.add(buatKunci(simbolTarget, x.tanggal, x.jenis || 'beli', x.jumlah, x.harga))
      })
    } else {
      (d[kelas] as any[]).forEach(a => {
        const sim = String(a.kode || a.simbol || a.nama || a.mata || a.jenis || '').toUpperCase()
        daftarTrx(kelas, a).forEach(x => {
          set.add(buatKunci(sim, x.tanggal, x.jenis || 'beli', x.jumlah, x.harga))
        })
      })
    }
    return { set, buatKunci }
  }, [d, kelas, asetTarget, asetTersedia, simbolTarget])

  const preview = useMemo<BarisImpor[]>(() => {
    if (!rawRows.length || !colTgl || !colJumlah || !colHarga) return []
    const iTgl = headers.indexOf(colTgl)
    const iSim = colSimbol ? headers.indexOf(colSimbol) : -1
    const iJns = colJenis ? headers.indexOf(colJenis) : -1
    const iJml = headers.indexOf(colJumlah)
    const iHrg = headers.indexOf(colHarga)
    const iKrs = colKurs ? headers.indexOf(colKurs) : -1
    const today = hariIni()
    const dilihat = new Set<string>()

    return rawRows.map((row, idx) => {
      const tanggal = parseTanggal(row[iTgl])
      const simbol = asetTarget
        ? simbolTarget
        : iSim >= 0
          ? String(row[iSim] || '').trim().toUpperCase()
          : ''
      const jenis = iJns >= 0 ? parseJenis(row[iJns]) : 'beli'
      const jmlRaw = parseAngka(row[iJml])
      const jumlah = kelas === 'saham' && satuanSaham === 'Lot' ? Math.round(jmlRaw * 100) : jmlRaw
      const harga = parseAngka(row[iHrg])
      const kursRaw = iKrs >= 0 ? parseAngka(row[iKrs]) : NaN
      const kurs = isFinite(kursRaw) && kursRaw > 0 ? kursRaw : undefined

      const valid =
        Boolean(tanggal && tanggal <= today) &&
        Boolean(asetTarget || simbol) &&
        isFinite(jumlah) &&
        jumlah > 0 &&
        isFinite(harga) &&
        harga > 0

      const kunci = valid ? kunciEksisting.buatKunci(simbol, tanggal, jenis, jumlah, harga) : ''
      const duplikat = valid && (kunciEksisting.set.has(kunci) || dilihat.has(kunci))
      if (valid) dilihat.add(kunci)

      const defaultPilih = valid && !duplikat
      const dipilih = manualToggle[idx] !== undefined ? manualToggle[idx] : defaultPilih

      return { idx, simbol, tanggal, jenis, jumlah, harga, kurs, duplikat, valid, dipilih }
    })
  }, [rawRows, headers, colTgl, colSimbol, colJenis, colJumlah, colHarga, colKurs, kelas, satuanSaham, asetTarget, simbolTarget, kunciEksisting, manualToggle])

  const jumlahSiap = preview.filter(p => p.valid && p.dipilih).length
  const jumlahDuplikat = preview.filter(p => p.duplikat).length

  const eksekusiImpor = () => {
    if (!colTgl || !colJumlah || !colHarga) {
      setErr(t('Pilih minimal kolom Tanggal, Jumlah, dan Harga.'))
      return
    }
    const terpilih = preview.filter(p => p.valid && p.dipilih)
    if (!terpilih.length) return

    if (asetTarget) {
      const trxBaru: Trx[] = terpilih.map(p => ({
        id: uid(),
        tanggal: p.tanggal,
        jumlah: p.jumlah,
        harga: p.harga,
        jenis: p.jenis,
        ...(p.kurs ? { kurs: p.kurs } : {}),
      }))
      onImpor(asetTarget.k, asetTarget.id, simbolTarget, trxBaru)
    } else {
      const perSimbol = new Map<string, BarisImpor[]>()
      terpilih.forEach(p => {
        const list = perSimbol.get(p.simbol) || []
        list.push(p)
        perSimbol.set(p.simbol, list)
      })
      perSimbol.forEach((items, sim) => {
        const eksisting = (d[kelas] as any[]).find(
          a => String(a.kode || a.simbol || a.nama || a.mata || '').toUpperCase() === sim,
        )
        const trxBaru: Trx[] = items.map(p => ({
          id: uid(),
          tanggal: p.tanggal,
          jumlah: p.jumlah,
          harga: p.harga,
          jenis: p.jenis,
          ...(p.kurs ? { kurs: p.kurs } : {}),
        }))
        onImpor(kelas, eksisting ? eksisting.id : null, sim, trxBaru)
      })
    }
    onClose()
  }

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/55 sm:items-center" onClick={onClose}>
      <div
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl dark:bg-slate-900 sm:rounded-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">
              {t('Impor transaksi dari CSV / Excel')}
              {asetTarget && simbolTarget ? ` · ${simbolTarget}` : ''}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {t('Unggah berkas riwayat transaksi dari sekuritas atau platform investasi (.csv, .xlsx, .xls). Diproses langsung di browser tanpa disimpan ke server.')}
            </p>
          </div>
          <button className="btn !px-2.5" onClick={onClose}>✕</button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" className="btn-p" onClick={() => fileRef.current?.click()}>
            {namaFile ? t('Ganti berkas') : t('Pilih berkas CSV atau Excel')}
          </button>
          {namaFile && <span className="text-xs font-medium text-slate-600 dark:text-slate-300">{namaFile} ({rawRows.length} baris)</span>}
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
            className="hidden"
            onChange={e => {
              const f = e.target.files?.[0]
              if (f) bacaBerkas(f)
              e.target.value = ''
            }}
          />
        </div>

        {err && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950/40">{err}</p>}

        {headers.length > 0 && (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">{t('Pemetaan kolom')}</h3>
              <div className="grid gap-3 sm:grid-cols-3">
                {!asetTarget && (
                  <label className="block text-xs">
                    <span className="mb-1 block text-slate-500">{t('Kelas aset tujuan')}</span>
                    <select value={kelas} onChange={e => setKelas(e.target.value as Kelas)}>
                      {BISA.map(k => (
                        <option key={k} value={k}>{t(NAMA[k])}</option>
                      ))}
                    </select>
                  </label>
                )}

                {!asetTarget && (
                  <label className="block text-xs">
                    <span className="mb-1 block text-slate-500">{t('Kolom Kode / Simbol')}</span>
                    <select value={colSimbol} onChange={e => setColSimbol(e.target.value)}>
                      <option value="">{t('Tidak ada')}</option>
                      {headers.map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </label>
                )}

                <label className="block text-xs">
                  <span className="mb-1 block text-slate-500">{t('Kolom Tanggal')} *</span>
                  <select value={colTgl} onChange={e => setColTgl(e.target.value)}>
                    <option value="">--</option>
                    {headers.map(h => <option key={h} value={h}>{h}</option>)}
                  </select>
                </label>

                <label className="block text-xs">
                  <span className="mb-1 block text-slate-500">{t('Kolom Jenis (Beli/Jual)')}</span>
                  <select value={colJenis} onChange={e => setColJenis(e.target.value)}>
                    <option value="">{t('Tidak ada (semua Beli)')}</option>
                    {headers.map(h => <option key={h} value={h}>{h}</option>)}
                  </select>
                </label>

                <label className="block text-xs">
                  <span className="mb-1 block text-slate-500">{t('Kolom Jumlah')} *</span>
                  <select value={colJumlah} onChange={e => setColJumlah(e.target.value)}>
                    <option value="">--</option>
                    {headers.map(h => <option key={h} value={h}>{h}</option>)}
                  </select>
                </label>

                <label className="block text-xs">
                  <span className="mb-1 block text-slate-500">{t('Kolom Harga')} *</span>
                  <select value={colHarga} onChange={e => setColHarga(e.target.value)}>
                    <option value="">--</option>
                    {headers.map(h => <option key={h} value={h}>{h}</option>)}
                  </select>
                </label>

                {kelas === 'saham' && (
                  <label className="block text-xs">
                    <span className="mb-1 block text-slate-500">{t('Satuan jumlah saham')}</span>
                    <select value={satuanSaham} onChange={e => setSatuanSaham(e.target.value as 'Lot' | 'Lembar')}>
                      <option value="Lot">{t('Lot')}</option>
                      <option value="Lembar">{t('Lembar')}</option>
                    </select>
                  </label>
                )}

                {(kelas === 'ussaham' || kelas === 'crypto') && (
                  <label className="block text-xs">
                    <span className="mb-1 block text-slate-500">{t('Kolom Kurs USD/IDR (opsional)')}</span>
                    <select value={colKurs} onChange={e => setColKurs(e.target.value)}>
                      <option value="">{t('Tidak ada')}</option>
                      {headers.map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </label>
                )}
              </div>
            </div>

            {preview.length > 0 && (
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">{t('Pratinjau & deteksi duplikat')}</span>
                  <div className="flex gap-3">
                    <span className="text-emerald-600 font-medium">{jumlahSiap} {t('transaksi siap diimpor')}</span>
                    {jumlahDuplikat > 0 && <span className="text-amber-600">{jumlahDuplikat} {t('duplikat dilewati')}</span>}
                  </div>
                </div>

                <div className="max-h-64 overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-xs">
                    <thead className="sticky top-0 bg-slate-100 text-left text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      <tr>
                        <th className="px-2.5 py-2 w-8"></th>
                        <th className="px-2.5 py-2">{t('Tanggal beli')}</th>
                        {!asetTarget && <th className="px-2.5 py-2">{t('Aset')}</th>}
                        <th className="px-2.5 py-2">{t('Jenis')}</th>
                        <th className="px-2.5 py-2 text-right">{t('Jumlah')}</th>
                        <th className="px-2.5 py-2 text-right">{t('Harga')}</th>
                        <th className="px-2.5 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {preview.slice(0, 150).map(p => (
                        <tr key={p.idx} className={!p.valid ? 'opacity-45' : p.duplikat ? 'bg-amber-50/50 dark:bg-amber-950/20' : ''}>
                          <td className="px-2.5 py-1.5">
                            <input
                              type="checkbox"
                              className="!w-auto"
                              disabled={!p.valid}
                              checked={p.dipilih}
                              onChange={e => setManualToggle(m => ({ ...m, [p.idx]: e.target.checked }))}
                            />
                          </td>
                          <td className="px-2.5 py-1.5 whitespace-nowrap tabular-nums">{p.tanggal || '-'}</td>
                          {!asetTarget && <td className="px-2.5 py-1.5 font-medium">{p.simbol || '-'}</td>}
                          <td className="px-2.5 py-1.5">{t(p.jenis === 'jual' ? 'Jual' : 'Beli')}</td>
                          <td className="px-2.5 py-1.5 text-right tabular-nums">{isFinite(p.jumlah) ? p.jumlah.toLocaleString('id-ID') : '-'}</td>
                          <td className="px-2.5 py-1.5 text-right tabular-nums">{isFinite(p.harga) ? rp(p.harga) : '-'}</td>
                          <td className="px-2.5 py-1.5">
                            {!p.valid ? (
                              <span className="rounded bg-red-100 px-1.5 py-0.5 text-[11px] text-red-700 dark:bg-red-950/60 dark:text-red-300">{t('Tidak valid')}</span>
                            ) : p.duplikat ? (
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">{t('Duplikat')}</span>
                            ) : (
                              <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">{t('Baru')}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button className="btn" onClick={onClose}>{t('Batal')}</button>
          <button className="btn-p" disabled={jumlahSiap === 0} onClick={eksekusiImpor}>
            {t('Impor sekarang')} ({jumlahSiap})
          </button>
        </div>
      </div>
    </div>
  )
}
