import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

export const supabase = url && key ? createClient(url, key) : null
export const sb = supabase
export const adaCloud = Boolean(supabase)

export function toEmail(username: string): string {
  const bersih = username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '')
  return `${bersih}@portfolio-tracker.app`
}

export function namaSapaan(email?: string | null): string {
  if (!email) return ''
  return email.split('@')[0]
}
