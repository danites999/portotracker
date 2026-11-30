'use client'
import { useEffect, useState } from 'react'

type Item = { jenis: string; n: string; h: number; p: number }

export function Ticker({ saham, us, mata, t }: { saham: string[]; us: string[]; mata: string[]; t: (s: string) => string }) {
  const [items, setItems] = useState<Item[]>([])

  useEffect(() => {
    let on = true
    const ambil = () => {
      const q = new URLSearchParams()
      if (saham.length) q.set('saham', saham.join(','))
      if (us.length) q.set('us', us.join(','))
      if (mata.length) q.set('mata', mata.join(','))
      fetch(`/api/ticker?${q.toString()}`)
        .then(r => r.json())
        .then(j => {
          if (on && Array.isArray(j.items)) setItems(j.items)
        })
        .catch(() => {})
    }
    ambil()
    const id = setInterval(ambil, 120000)
    return () => {
      on = false
      clearInterval(id)
    }
  }, [saham.join(','), us.join(','), mata.join(',')])

  if (!items.length) return null

  const fmt = (it: Item) =>
    it.jenis === 'us'
      ? `$${it.h.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : Math.round(it.h).toLocaleString('id-ID')

  const renderDaftar = (prefix: string) => (
    <div className="flex shrink-0 items-center gap-6 pr-6" aria-hidden={prefix === 'dup'}>
      {items.map((it, i) => (
        <span key={`${prefix}-${i}`} className="inline-flex shrink-0 items-center gap-1.5 tabular-nums">
          <span className="font-medium text-slate-700 dark:text-slate-300">{it.jenis === 'emas' ? t(it.n) : it.n}</span>
          <span className="text-slate-600 dark:text-slate-400">{fmt(it)}</span>
          <span className={it.p > 0 ? 'text-emerald-600' : it.p < 0 ? 'text-red-600' : 'text-slate-400'}>
            {it.p > 0 ? '▲' : it.p < 0 ? '▼' : '■'} {Math.abs(it.p).toFixed(2)}%
          </span>
        </span>
      ))}
    </div>
  )

  return (
    <div className="no-print fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-10 border-t border-slate-200/80 bg-white/95 py-1.5 text-xs backdrop-blur dark:border-slate-800/80 dark:bg-slate-950/95 md:bottom-0">
      <div className="mx-auto flex max-w-7xl items-center px-4">
        <span className="mr-3 shrink-0 border-r border-slate-200 pr-3 font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
          {t('Harga pasar')}
        </span>
        <div className="relative flex-1 overflow-hidden">
          <div className="flex w-max animate-ticker">
            {renderDaftar('utama')}
            {renderDaftar('dup')}
          </div>
        </div>
      </div>
    </div>
  )
}
