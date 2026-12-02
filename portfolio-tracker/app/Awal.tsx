'use client'
import { Lang } from '@/lib/i18n'

// Palet halaman awal: hijau hutan gelap + emas (nyambung dengan rupiah dan emas), tetap sama di mode terang/gelap.
export const T = {
  bg: '#0C2623',
  panel: '#12352F',
  garis: '#24514A',
  teks: '#EEF3EE',
  redup: '#9DB8B0',
  emas: '#E6B94A',
  untung: '#6FD8A6',
}

type Props = {
  lang: Lang
  onLang: (l: Lang) => void
  onMulai: () => void
  onContoh: () => void
  onImpor: () => void
  onAkun: () => void
  adaCloud: boolean
}

export function Awal({ lang, onLang, onMulai, onContoh, onImpor, onAkun, adaCloud }: Props) {
  const id = lang === 'id'

  const fitur = id
    ? [
        {
          judul: '8 Kelas Aset Terpadu',
          isi: 'Saham IDX, Saham AS & ETF, Reksadana, Crypto, Valas, Emas, Properti, dan Deposito dalam satu dasbor.',
        },
        {
          judul: 'Kurs Historis & Buku Transaksi',
          isi: 'Pisahkan imbal hasil murni USD dari dampak perubahan kurs Rupiah serta catat transaksi beli & jual bertahap.',
        },
        {
          judul: 'Time-Weighted Return & Rebalance',
          isi: 'Ukur imbal hasil tanpa distorsi arus kas baru, bandingkan dengan IHSG/S&P 500, dan hitung penyeimbangan aset.',
        },
      ]
    : [
        {
          judul: '8 Integrated Asset Classes',
          isi: 'IDX Stocks, US Stocks & ETFs, Mutual Funds, Crypto, Forex, Gold, Property, and Time Deposits in one dashboard.',
        },
        {
          judul: 'Historical FX & Transaction Ledger',
          isi: 'Separate pure USD returns from IDR exchange-rate impact and track staged buy & sell transactions.',
        },
        {
          judul: 'Time-Weighted Return & Rebalance',
          isi: 'Measure performance without cash-flow distortion, benchmark against IHSG/S&P 500, and calculate rebalancing.',
        },
      ]

  return (
    <div style={{ backgroundColor: T.bg, color: T.teks }} className="min-h-screen">
      <header style={{ borderColor: T.garis }} className="border-b">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2.5">
            <span
              style={{ backgroundColor: T.emas, color: T.bg }}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-base font-extrabold"
            >
              Rp
            </span>
            <div>
              <p className="text-base font-bold tracking-tight">Buat Masa Depan</p>
              <p style={{ color: T.redup }} className="text-xs">
                {id ? 'Pelacak Portofolio Investasi' : 'Investment Portfolio Tracker'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onLang(id ? 'en' : 'id')}
              style={{ borderColor: T.garis, backgroundColor: T.panel, color: T.teks }}
              className="rounded-lg border px-3 py-1.5 text-xs font-semibold hover:opacity-90"
            >
              {id ? 'EN' : 'ID'}
            </button>
            {adaCloud && (
              <button
                type="button"
                onClick={onAkun}
                style={{ borderColor: T.emas, color: T.emas }}
                className="rounded-lg border px-3.5 py-1.5 text-xs font-semibold hover:opacity-90"
              >
                {id ? 'Masuk / Daftar' : 'Sign In / Sign Up'}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-14">
        <div className="max-w-2xl">
          <span
            style={{ backgroundColor: T.panel, borderColor: T.garis, color: T.emas }}
            className="inline-block rounded-full border px-3.5 py-1 text-xs font-semibold"
          >
            {id ? 'Lokal & Sinkronisasi Multi-Perangkat' : 'Local-First & Multi-Device Sync'}
          </span>

          <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            {id ? (
              <>
                Pantau seluruh aset &amp; bangun <span style={{ color: T.emas }}>masa depan finansial</span> dalam satu layar.
              </>
            ) : (
              <>
                Track every asset &amp; build your <span style={{ color: T.emas }}>financial future</span> in one place.
              </>
            )}
          </h1>

          <p style={{ color: T.redup }} className="mt-4 text-base leading-relaxed sm:text-lg">
            {id
              ? 'Catat saham Indonesia, saham AS, reksadana, crypto, valas, emas, properti, hingga deposito lengkap dengan perhitungan imbal hasil, dividen, dan target alokasi.'
              : 'Track Indonesian stocks, US equities, mutual funds, crypto, forex, gold, property, and time deposits with return analytics, dividends, and allocation targets.'}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onMulai}
              style={{ backgroundColor: T.emas, color: T.bg }}
              className="rounded-xl px-5 py-3 text-sm font-bold shadow-lg transition hover:opacity-95"
            >
              {id ? '+ Mulai Catat Portofolio' : '+ Start Tracking Portfolio'}
            </button>

            <button
              type="button"
              onClick={onContoh}
              style={{ backgroundColor: T.panel, borderColor: T.garis, color: T.teks }}
              className="rounded-xl border px-5 py-3 text-sm font-semibold transition hover:opacity-90"
            >
              {id ? 'Lihat Data Contoh' : 'Load Sample Data'}
            </button>

            <button
              type="button"
              onClick={onImpor}
              style={{ borderColor: T.garis, color: T.redup }}
              className="rounded-xl border px-4 py-3 text-sm font-medium transition hover:opacity-90"
            >
              {id ? 'Impor JSON' : 'Import JSON'}
            </button>
          </div>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-3">
          {fitur.map(f => (
            <div
              key={f.judul}
              style={{ backgroundColor: T.panel, borderColor: T.garis }}
              className="rounded-2xl border p-6"
            >
              <div style={{ backgroundColor: T.emas }} className="mb-3 h-1.5 w-8 rounded-full" />
              <h2 className="text-base font-bold">{f.judul}</h2>
              <p style={{ color: T.redup }} className="mt-2 text-sm leading-relaxed">
                {f.isi}
              </p>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}

export default Awal
