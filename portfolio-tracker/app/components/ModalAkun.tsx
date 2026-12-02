'use client'

import { useState } from 'react'
import { X, KeyRound, Copy, Check, LogOut, Cloud } from 'lucide-react'
import { supabase } from '@/lib/supabase'

type Props = {
  user: { id: string; email?: string } | null
  t: (s: string) => string
  onClose: () => void
  onAuthSuccess: () => void
}

const toEmail = (username: string) =>
  `${username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '')}@portfolio-tracker.app`

const toUsername = (email?: string) => (email ? email.split('@')[0] : '')

export default function ModalAkun({ user, t, onClose, onAuthSuccess }: Props) {
  const [tab, setTab] = useState<'masuk' | 'daftar' | 'pulihkan'>('masuk')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [kodeInput, setKodeInput] = useState('')
  const [kodeBaru, setKodeBaru] = useState('')
  const [disalin, setDisalin] = useState(false)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')

  async function mintaKodePulihkan(accessToken: string) {
    const res = await fetch('/api/pulihkan', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    const j = await res.json().catch(() => ({}))
    if (!res.ok || !j.kode) return null
    return String(j.kode)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!supabase) return
    setErr('')
    setInfo('')

    const u = username.trim().toLowerCase()
    if (tab === 'pulihkan') {
      if (!u || !kodeInput.trim() || !password) {
        setErr(t('Username, kode pemulihan, dan kata sandi baru wajib diisi.'))
        return
      }
      if (password.length < 6) {
        setErr(t('Kata sandi minimal 6 karakter.'))
        return
      }
      setLoading(true)
      try {
        const res = await fetch('/api/pulihkan', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: u, kode: kodeInput.trim(), sandiBaru: password }),
        })
        const j = await res.json().catch(() => ({}))
        if (!res.ok) {
          setErr(j.error || 'Gagal memulihkan akun.')
        } else {
          setInfo(t('Kata sandi berhasil diperbarui. Silakan masuk.'))
          setTab('masuk')
          setPassword('')
          setKodeInput('')
        }
      } catch {
        setErr('Gagal terhubung ke server.')
      } finally {
        setLoading(false)
      }
      return
    }

    if (!u || !password) {
      setErr(t('Username dan kata sandi wajib diisi.'))
      return
    }
    if (password.length < 6) {
      setErr(t('Kata sandi minimal 6 karakter.'))
      return
    }

    setLoading(true)
    try {
      const email = toEmail(u)
      if (tab === 'masuk') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) {
          setErr(error.message)
        } else {
          onAuthSuccess()
          onClose()
        }
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password })
        if (error) {
          setErr(error.message)
        } else {
          const token = data.session?.access_token
          if (token) {
            const kode = await mintaKodePulihkan(token)
            if (kode) {
              setKodeBaru(kode)
              onAuthSuccess()
            } else {
              setErr(t('Akun berhasil dibuat, namun gagal membuat kode pemulihan otomatis.'))
            }
          } else {
            onAuthSuccess()
            onClose()
          }
        }
      }
    } finally {
      setLoading(false)
    }
  }

  async function buatUlangKode() {
    if (!supabase) return
    setLoading(true)
    setErr('')
    try {
      const { data } = await supabase.auth.getSession()
      const token = data.session?.access_token
      if (!token) return
      const kode = await mintaKodePulihkan(token)
      if (kode) setKodeBaru(kode)
    } finally {
      setLoading(false)
    }
  }

  async function keluar() {
    if (!supabase) return
    await supabase.auth.signOut()
    onAuthSuccess()
    onClose()
  }

  function salin() {
    navigator.clipboard.writeText(kodeBaru)
    setDisalin(true)
    setTimeout(() => setDisalin(false), 2000)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 text-slate-100 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cloud className="h-5 w-5 text-emerald-400" />
            <h2 className="text-lg font-semibold">{t('Akun & Sinkronisasi Cloud')}</h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        {!supabase ? (
          <p className="rounded-xl bg-slate-800/80 p-4 text-sm text-slate-300">
            {t('Supabase belum dikonfigurasi. Aplikasi berjalan dalam mode penyimpanan lokal.')}
          </p>
        ) : kodeBaru ? (
          <div className="space-y-4">
            <p className="text-sm text-amber-300">
              {t('Simpan kode pemulihan ini di tempat aman. Kode hanya ditampilkan sekali dan dibutuhkan jika Anda lupa kata sandi.')}
            </p>
            <div className="flex items-center justify-between rounded-xl border border-emerald-500/40 bg-slate-950 px-4 py-3 font-mono text-base tracking-wider text-emerald-300">
              <span>{kodeBaru}</span>
              <button
                type="button"
                onClick={salin}
                className="flex items-center gap-1 rounded-lg bg-emerald-600/20 px-2.5 py-1 text-xs font-sans text-emerald-300 hover:bg-emerald-600/30"
              >
                {disalin ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {disalin ? t('Tersalin') : t('Salin Kode')}
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-medium text-white hover:bg-emerald-500"
            >
              {t('Selesai')}
            </button>
          </div>
        ) : user ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <p className="text-xs text-slate-400">{t('Sinkronisasi cloud aktif untuk')}</p>
              <p className="mt-1 font-mono text-base font-semibold text-emerald-400">@{toUsername(user.email)}</p>
            </div>
            <button
              type="button"
              onClick={buatUlangKode}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-50"
            >
              <KeyRound className="h-4 w-4 text-amber-400" />
              {t('Buat Kode Pemulihan Baru')}
            </button>
            <button
              type="button"
              onClick={keluar}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600/20 py-2.5 text-sm font-medium text-rose-300 hover:bg-rose-600/30"
            >
              <LogOut className="h-4 w-4" />
              {t('Keluar')}
            </button>
          </div>
        ) : (
          <div>
            <div className="mb-4 grid grid-cols-3 gap-1 rounded-xl bg-slate-950 p-1 text-xs font-medium">
              {(['masuk', 'daftar', 'pulihkan'] as const).map(k => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setTab(k)
                    setErr('')
                    setInfo('')
                  }}
                  className={`rounded-lg py-2 transition ${
                    tab === k ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {k === 'masuk' ? t('Masuk') : k === 'daftar' ? t('Daftar') : t('Pulihkan Akun')}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-slate-400">{t('Username')}</label>
                <input
                  type="text"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="contoh: investor_muda"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {tab === 'pulihkan' && (
                <div>
                  <label className="mb-1 block text-xs text-slate-400">{t('Kode pemulihan')}</label>
                  <input
                    type="text"
                    value={kodeInput}
                    onChange={e => setKodeInput(e.target.value.toUpperCase())}
                    placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  {tab === 'pulihkan' ? t('Kata sandi baru') : t('Kata sandi')}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {err && <p className="rounded-lg bg-rose-500/10 p-2.5 text-xs text-rose-300">{err}</p>}
              {info && <p className="rounded-lg bg-emerald-500/10 p-2.5 text-xs text-emerald-300">{info}</p>}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                {loading
                  ? t('Memproses...')
                  : tab === 'masuk'
                    ? t('Masuk ke Akun')
                    : tab === 'daftar'
                      ? t('Buat Akun Baru')
                      : t('Reset Kata Sandi')}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}
