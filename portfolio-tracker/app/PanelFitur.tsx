'use client'
import { RefObject } from 'react'

export type FiturId =
  | 'kas'
  | 'watchlist'
  | 'pendapatan'
  | 'charts'
  | 'rebalancing'
  | 'analisis'
  | 'perencanaan'
  | 'performa'
  | 'kalender'
  | 'kalkulator'

const DAFTAR: { id: FiturId; label: string; ikon: string }[] = [
  { id: 'kas', label: 'Saldo Kas & RDN', ikon: '💳' },
  { id: 'watchlist', label: 'Watchlist & Target', ikon: '🎯' },
  { id: 'pendapatan', label: 'Pendapatan & Peringkat', ikon: '🏆' },
  { id: 'charts', label: 'Charts', ikon: '📈' },
  { id: 'rebalancing', label: 'Rebalancing', ikon: '⚖️' },
  { id: 'analisis', label: 'Analisis & alokasi dana', ikon: '🧭' },
  { id: 'perencanaan', label: 'Perencanaan tujuan', ikon: '🚀' },
  { id: 'performa', label: 'Performa vs Benchmark', ikon: '🏁' },
  { id: 'kalender', label: 'Kalender ekonomi', ikon: '📅' },
  { id: 'kalkulator', label: 'Kalkulator forex', ikon: '💱' },
]

export function PanelFitur({
  t,
  aktif,
  onPilih,
  onPengaturan,
  buka,
  onBuka,
  mobileBuka,
  onMobileBuka,
}: {
  t: (s: string) => string
  aktif: string
  onPilih: (id: FiturId) => void
  onPengaturan?: () => void
  buka: boolean
  onBuka: (b: boolean) => void
  mobileBuka?: boolean
  onMobileBuka?: (b: boolean) => void
  headerRef?: RefObject<HTMLElement>
}) {
  return (
    <>
      {/* Panel Samping Desktop */}
      <aside className="no-print hidden lg:block">
        <div className="sticky top-24 rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-sm shadow-slate-900/[0.02] transition-all duration-200 dark:border-slate-800/80 dark:bg-slate-900">
          <div className={`mb-2 flex items-center ${buka ? 'justify-between px-1.5' : 'justify-center'}`}>
            {buka && <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">{t('Fitur & alat')}</span>}
            <button
              type="button"
              onClick={() => onBuka(!buka)}
              title={t(buka ? 'Sembunyikan panel' : 'Buka panel')}
              className="rounded-lg p-1 text-xs text-slate-500 transition hover:bg-slate-100 active:scale-95 dark:hover:bg-slate-800"
            >
              {buka ? '»' : '«'}
            </button>
          </div>
          <nav className="space-y-1">
            {DAFTAR.map(f => {
              const on = aktif === f.id
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onPilih(f.id)}
                  title={t(f.label)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-all duration-200 active:scale-[0.98] ${
                    on
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  } ${!buka ? 'justify-center px-0' : ''}`}
                >
                  <span className="text-sm leading-none">{f.ikon}</span>
                  {buka && <span className="leading-snug">{t(f.label)}</span>}
                </button>
              )
            })}

            {onPengaturan && (
              <div className="mt-1.5 border-t border-slate-200/80 pt-1.5 dark:border-slate-800">
                <button
                  type="button"
                  onClick={onPengaturan}
                  title={t('Pengaturan')}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-slate-600 transition-all duration-200 hover:bg-slate-100 active:scale-[0.98] dark:text-slate-300 dark:hover:bg-slate-800 ${!buka ? 'justify-center px-0' : ''}`}
                >
                  <span className="text-sm leading-none">⚙️</span>
                  {buka && <span className="leading-snug">{t('Pengaturan')}</span>}
                </button>
              </div>
            )}
          </nav>
        </div>
      </aside>

      {/* Bottom Sheet Mobile / PWA */}
      {mobileBuka && (
        <div
          className="no-print animate-fade-in fixed inset-0 z-30 flex items-end bg-slate-950/50 backdrop-blur-[2px] lg:hidden"
          onClick={() => onMobileBuka?.(false)}
        >
          <div
            className="animate-sheet-up max-h-[85vh] w-full overflow-y-auto rounded-t-3xl border-t border-slate-200/80 bg-white p-5 pb-[calc(2rem+env(safe-area-inset-bottom))] shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={e => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold">{t('Fitur & alat')}</h2>
              <button className="btn !px-2.5 !py-1 text-xs" onClick={() => onMobileBuka?.(false)}>{t('Tutup')}</button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DAFTAR.map(f => {
                const on = aktif === f.id
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      onPilih(f.id)
                      onMobileBuka?.(false)
                    }}
                    className={`flex items-center gap-2.5 rounded-2xl border p-3 text-left text-xs font-medium transition-all duration-200 active:scale-[0.97] ${
                      on
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'border-slate-200/80 bg-slate-50/60 text-slate-700 hover:bg-slate-100/80 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="text-base">{f.ikon}</span>
                    <span className="leading-snug">{t(f.label)}</span>
                  </button>
                )
              })}

              {onPengaturan && (
                <button
                  type="button"
                  onClick={() => {
                    onMobileBuka?.(false)
                    onPengaturan()
                  }}
                  className="flex items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3 text-left text-xs font-medium text-slate-700 transition-all duration-200 hover:bg-slate-100/80 active:scale-[0.97] dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <span className="text-base">⚙️</span>
                  <span className="leading-snug">{t('Pengaturan')}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
