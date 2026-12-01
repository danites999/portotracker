'use client'
import React from 'react'

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  allowNegative?: boolean
}

export function parseAngka(v: string | number | undefined | null): number {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0
  if (!v) return 0
  const n = Number(String(v).trim().replace(/,/g, '.'))
  return Number.isFinite(n) ? n : 0
}

export function InputAngka({
  allowNegative = false,
  onChange,
  inputMode = 'decimal',
  ...rest
}: Props) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let v = e.target.value.replace(/,/g, '.')
    v = v.replace(allowNegative ? /[^0-9.-]/g : /[^0-9.]/g, '')
    if (allowNegative) {
      v = v.replace(/(?!^)-/g, '')
    }
    const bagian = v.split('.')
    if (bagian.length > 2) {
      v = `${bagian[0]}.${bagian.slice(1).join('')}`
    }
    e.target.value = v
    onChange?.(e)
  }

  return <input {...rest} type="text" inputMode={inputMode} onChange={handleChange} />
}
