'use client'

import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { flushSync } from 'react-dom'

const kurangiGerak = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* ------------------------------------------------------------------ *
 * 1) Transisi pindah tab (View Transitions API)
 *    Isi lama memudar sambil bergeser, isi baru masuk dari arah sebaliknya.
 *    Browser yang belum mendukung (atau pengguna yang mematikan animasi)
 *    langsung menjalankan aksi tanpa transisi, jadi tidak ada yang rusak.
 * ------------------------------------------------------------------ */
let idTransisi = 0

export function jalankanTransisi(arah: 'maju' | 'mundur', aksi: () => void) {
  const doc = document as any
  if (typeof doc.startViewTransition !== 'function' || kurangiGerak()) {
    aksi()
    return
  }
  const root = document.documentElement
  const id = ++idTransisi
  const bersih = () => {
    // hanya bersihkan kalau tidak ada transisi yang lebih baru
    if (id !== idTransisi) return
    delete root.dataset.vt
    delete root.dataset.arahTab
  }
  root.dataset.vt = '1'
  root.dataset.arahTab = arah
  try {
    const vt = doc.startViewTransition(() => {
      flushSync(aksi)
    })
    // transisi yang dilewati (klik beruntun) menolak 'ready'; tangkap agar tidak muncul error di console
    vt.ready?.catch?.(() => {})
    vt.finished.then(bersih, bersih)
  } catch {
    bersih()
    aksi()
  }
}

/* ------------------------------------------------------------------ *
 * 2) Animasi keluar untuk modal / bottom sheet
 *    Bungkus modal dengan <Muncul tampil={!!state}>{state && <Modal/>}</Muncul>.
 *    Saat tampil jadi false, modal tetap dipasang ±200 ms dengan atribut
 *    data-keluar supaya CSS (globals.css) bisa memudarkannya, lalu dilepas.
 * ------------------------------------------------------------------ */
export function Muncul({ tampil, children }: { tampil: boolean; children: ReactNode }) {
  const [terpasang, setTerpasang] = useState(tampil)
  const terakhir = useRef<ReactNode>(children)
  if (tampil) terakhir.current = children

  useEffect(() => {
    if (tampil) {
      setTerpasang(true)
      return
    }
    const id = window.setTimeout(() => setTerpasang(false), kurangiGerak() ? 0 : 200)
    return () => window.clearTimeout(id)
  }, [tampil])

  if (!tampil && !terpasang) return null
  return (
    <div style={{ display: 'contents' }} data-keluar={tampil ? undefined : ''}>
      {tampil ? children : terakhir.current}
    </div>
  )
}

/* ------------------------------------------------------------------ *
 * 3) Angka berhitung naik
 *    Menganimasikan angka dari nilai yang terakhir tampil ke nilai baru.
 *    Pertama kali muncul mulai dari 0; saat kembali ke tab yang sama,
 *    angka langsung tampil tanpa mengulang animasi.
 * ------------------------------------------------------------------ */
const terakhirTampil = new Map<string, number>()

export function AngkaNaik({
  id,
  nilai,
  format,
  durasi = 700,
}: {
  id: string
  nilai: number
  format: (n: number) => string
  durasi?: number
}) {
  const [tampil, setTampil] = useState<number>(() => terakhirTampil.get(id) ?? 0)
  const sekarang = useRef(tampil)

  useEffect(() => {
    const set = (v: number) => {
      sekarang.current = v
      terakhirTampil.set(id, v)
      setTampil(v)
    }
    if (!Number.isFinite(nilai) || kurangiGerak()) {
      set(nilai)
      return
    }
    const awal = sekarang.current
    if (awal === nilai) return
    let mulai = -1
    let raf = 0
    const langkah = (t: number) => {
      // titik mulai = stempel waktu frame pertama (menghindari progres negatif di frame awal)
      if (mulai < 0) mulai = t
      const p = Math.min(1, Math.max(0, (t - mulai) / durasi))
      if (p >= 1) {
        set(nilai)
        return
      }
      const e = 1 - Math.pow(1 - p, 3) // easeOutCubic
      set(awal + (nilai - awal) * e)
      raf = requestAnimationFrame(langkah)
    }
    raf = requestAnimationFrame(langkah)
    return () => cancelAnimationFrame(raf)
  }, [nilai, id, durasi])

  return <>{format(tampil)}</>
}

/* ------------------------------------------------------------------ *
 * 4) Kartu muncul berurutan (stagger)
 *    const tunda = useStagger()  →  style={{ animationDelay: `${tunda(id, indeks)}ms` }}
 *    Hanya baris yang ikut muncul saat daftar pertama kali tampil yang diberi jeda
 *    (maksimal 10 baris, 45 ms per baris). Baris yang ditambahkan belakangan
 *    langsung muncul tanpa jeda, dan jeda tiap baris tidak berubah saat render ulang.
 * ------------------------------------------------------------------ */
export function useStagger(selang = 45, maks = 9) {
  const sudahTampil = useRef(false)
  const jeda = useRef(new Map<string, number>())
  useEffect(() => {
    sudahTampil.current = true
  }, [])
  return (id: string, indeks: number) => {
    if (!jeda.current.has(id)) jeda.current.set(id, sudahTampil.current ? 0 : Math.min(indeks, maks) * selang)
    return jeda.current.get(id) as number
  }
}
