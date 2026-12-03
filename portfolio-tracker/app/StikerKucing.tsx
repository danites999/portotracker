'use client'

import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as PointerReact } from 'react'

/**
 * Stiker kucing di pojok kanan bawah layar.
 * Bisa digeser: tekan/klik lalu seret (mouse maupun jari). Selalu tetap di dalam layar.
 * Posisi kembali ke pojok kanan bawah saat stiker muncul lagi atau layar diputar/diubah ukurannya.
 */
export default function StikerKucing() {
  const ref = useRef<HTMLDivElement>(null)
  const pos = useRef({ x: 0, y: 0 })
  const awal = useRef({ px: 0, py: 0, x: 0, y: 0 })
  const [, paksaRender] = useState(0)
  const [geser, setGeser] = useState(false)

  const taruh = (x: number, y: number) => {
    pos.current = { x, y }
    paksaRender(n => n + 1)
  }

  // Kalau ukuran layar berubah (putar HP, resize jendela), kembalikan ke posisi awal agar tidak keluar layar
  useEffect(() => {
    const reset = () => taruh(0, 0)
    window.addEventListener('resize', reset)
    return () => window.removeEventListener('resize', reset)
  }, [])

  const mulai = (e: PointerReact<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    awal.current = { px: e.clientX, py: e.clientY, x: pos.current.x, y: pos.current.y }
    setGeser(true)
  }

  const gerak = (e: PointerReact<HTMLDivElement>) => {
    if (!geser || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    // posisi dasar (tanpa geseran) = posisi sekarang dikurangi geseran saat ini
    const dasarKiri = r.left - pos.current.x
    const dasarAtas = r.top - pos.current.y
    let x = awal.current.x + (e.clientX - awal.current.px)
    let y = awal.current.y + (e.clientY - awal.current.py)
    // jaga tetap di dalam layar
    x = Math.min(Math.max(x, -dasarKiri), window.innerWidth - dasarKiri - r.width)
    y = Math.min(Math.max(y, -dasarAtas), window.innerHeight - dasarAtas - r.height)
    taruh(x, y)
  }

  const selesai = () => setGeser(false)

  // Pembungkus (div) yang digeser & diukur; gambar di dalamnya yang beranimasi membal,
  // sehingga animasi tidak mengganggu perhitungan batas layar saat digeser.
  return (
    <div
      ref={ref}
      onContextMenu={e => e.preventDefault()}
      onPointerDown={mulai}
      onPointerMove={gerak}
      onPointerUp={selesai}
      onPointerCancel={selesai}
      style={
        {
          transform: `translate3d(${pos.current.x}px, ${pos.current.y}px, 0)`,
          WebkitTouchCallout: 'none',
          WebkitUserSelect: 'none',
          userSelect: 'none',
          cursor: geser ? 'grabbing' : 'grab',
        } as CSSProperties
      }
      className="no-print fixed right-3 z-20 h-32 w-32 touch-none select-none bottom-[calc(3.5rem+env(safe-area-inset-bottom)+0.5rem)] md:bottom-4 md:right-5 md:h-48 md:w-48"
    >
      <img
        src="/cat-sticker.gif"
        alt=""
        aria-hidden="true"
        draggable={false}
        onDragStart={e => e.preventDefault()}
        className="animate-stiker-membal pointer-events-none h-full w-full select-none object-contain"
      />
    </div>
  )
}
