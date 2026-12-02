'use client'
import React, { useRef } from 'react'

export function parseAngka(val: string | number | null | undefined): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0
  const s = String(val ?? '').trim()
  if (!s) return 0

  // Hilangkan pemisah ribuan koma, pertahankan titik sebagai desimal
  const bersih = s.replace(/,/g, '').replace(/[^0-9.-]/g, '')
  const n = parseFloat(bersih)
  return Number.isFinite(n) ? n : 0
}

function formatTampilan(raw: string): string {
  if (!raw) return ''
  const clean = raw.replace(/,/g, '')
  const hasDot = clean.includes('.')
  const [intPartRaw, ...decParts] = clean.split('.')
  const neg = intPartRaw.startsWith('-') ? '-' : ''
  const digits = intPartRaw.replace(/[^0-9]/g, '')

  const intFormatted = digits
    ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    : hasDot
      ? '0'
      : ''

  if (!hasDot) return `${neg}${intFormatted}`
  const dec = decParts.join('').replace(/[^0-9]/g, '')
  return `${neg}${intFormatted}.${dec}`
}

export function InputAngka({
  value,
  onChange,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const strVal = value == null ? '' : String(value)
  const displayVal = formatTampilan(strVal)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = e.target
    const cursor = el.selectionStart ?? el.value.length
    const komasSebelum = (el.value.slice(0, cursor).match(/,/g) || []).length

    // Ubah koma terakhir jadi titik jika belum ada titik desimal (memudahkan keyboard HP)
    let raw = el.value.replace(/,/g, '')
    raw = raw.replace(/[^0-9.]/g, '')
    const parts = raw.split('.')
    if (parts.length > 2) {
      raw = `${parts[0]}.${parts.slice(1).join('')}`
    }

    const formattedNext = formatTampilan(raw)
    const komasSesudah = (
      formattedNext.slice(0, Math.max(0, cursor - komasSebelum)).match(/,/g) || []
    ).length
    const nextCursor = Math.max(0, cursor - komasSebelum + komasSesudah)

    if (onChange) {
      const clonedEvent = {
        ...e,
        target: { ...el, value: raw },
        currentTarget: { ...el, value: raw },
      } as React.ChangeEvent<HTMLInputElement>
      onChange(clonedEvent)
    }

    requestAnimationFrame(() => {
      if (inputRef.current && document.activeElement === inputRef.current) {
        inputRef.current.setSelectionRange(nextCursor, nextCursor)
      }
    })
  }

  return (
    <input
      {...props}
      ref={inputRef}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={displayVal}
      onChange={handleChange}
    />
  )
}
