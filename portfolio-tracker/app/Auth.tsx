'use client'
import { useState } from 'react'
import { sb } from '@/lib/supabase'
import { Lang } from '@/lib/i18n'
import { keEmail } from '@/lib/akun'
import { Logo, T } from './Awal'
import { TemaToggle } from './tema'

const KREDIT = 'Created by Dani'

export function LupaSandi({ t, onKembali }: { t: (s: string) => string; onKembali: () => void }) {
  const [id, setId] = useState('')
  const [kode, setKode] = useState('')
  const [baru, setBaru] = useState('')
  const [ulang, setUlang] = useState('')
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const pakaiEmail = id.includes('@')

  const kirim = async () => {
    setErr('')
    setInfo('')
    const x = id.trim()
    if (!x) return setErr(t('Username atau email wajib diisi'))
    if (!pakaiEmail) {
      if (baru.length < 6) return setErr(t('Kata sandi minimal 6 karakter'))
      if (baru !== ulang) return setErr(t('Kata sandi baru dan ulangannya tidak sama'))
    }
    setBusy(true)
    try {
      if (pakaiEmail) {
        const r = await sb!.auth.resetPasswordForEmail(x, { redirectTo: window.location.origin })
        if (r.error) setErr(r.error.message)
        else setInfo(t('Jika email itu terdaftar, tautan untuk membuat kata sandi baru sudah dikirim. Cek kotak masuk dan folder spam.'))
      } else {
        const r = await fetch('/api/pulihkan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ aksi: 'reset', username: x.toLowerCase(), kode, sandi: baru }),
        })
        const j: any = await r.json().catch(() => ({}))
        if (r.ok) {
          setInfo(t('Kata sandi berhasil diganti. Silakan masuk dengan kata sandi baru.'))
          setKode('')
          setBaru('')
          setUlang('')
        } else {
          setErr(
            j.error === 'terkunci'
              ? t('Terlalu banyak percobaan. Coba lagi 15 menit lagi.')
              : j.error === 'config'
                ? t('Fitur pemulihan belum aktif di server (SUPABASE_SERVICE_ROLE_KEY belum dipasang).')
                : j.error === 'gagal' && j.detail
                  ? j.detail
                  : t('Username atau kode pemulihan salah'),
          )
        }
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight">{t('Lupa kata sandi?')}</h1>
      <p className="pb-2 text-sm text-slate-500">
        {t('Akun dengan username dipulihkan memakai kode pemulihan yang dibuat saat daftar. Akun dengan email asli menerima tautan lewat email.')}
      </p>
      <label className="block text-sm font-medium" htmlFor="lupa-id">{t('Username atau email')}</label>
      <input id="lupa-id" type="text" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={id} onChange={e => setId(e.target.value)} />
      {id.trim() !== '' && !pakaiEmail && (
        <>
          <label className="block text-sm font-medium" htmlFor="lupa-kode">{t('Kode pemulihan')}</label>
          <input id="lupa-kode" type="text" autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" value={kode} onChange={e => setKode(e.target.value)} />
          <label className="block text-sm font-medium" htmlFor="lupa-baru">{t('Kata sandi baru')}</label>
          <input id="lupa-baru" type="password" autoComplete="new-password" value={baru} onChange={e => setBaru(e.target.value)} />
          <label className="block text-sm font-medium" htmlFor="lupa-ulang">{t('Ulangi kata sandi baru')}</label>
          <input id="lupa-ulang" type="password" autoComplete="new-password" value={ulang} onChange={e => setUlang(e.target.value)} onKeyDown={e => e.key === 'Enter' && kirim()} />
        </>
      )}
      {err && <p className="text-sm text-red-600" role="alert">{err}</p>}
      {info && <p className="text-sm text-emerald-700 dark:text-emerald-400">{info}</p>}
      <button className="btn-p w-full !py-2.5" disabled={busy} onClick={kirim}>
        {pakaiEmail ? t('Kirim tautan reset') : t('Atur ulang kata sandi')}
      </button>
      <button className="w-full text-sm text-blue-600" onClick={onKembali}>{t('Kembali ke halaman masuk')}</button>
    </>
  )
}

export function ModalKode({ t, mode, kode, err, butuh, username, onBuat, onTutup }: {
  t: (s: string) => string
  mode: 'tawar' | 'tampil'
  kode: string
  err: string
  butuh: boolean
  username: string
  onBuat: () => Promise<void>
  onTutup: () => void
}) {
  const [sudah, setSudah] = useState(false)
  const [busy, setBusy] = useState(false)
  const [salin, setSalin] = useState(false)

  const unduh = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([`Buat Masa Depan - kode pemulihan kata sandi\nUsername: ${username}\nKode: ${kode}\n\nSimpan di tempat aman. Kode hanya berlaku satu kali.\n`], { type: 'text/plain' }),
    )
    a.download = 'kode-pemulihan.txt'
    a.click()
  }

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/60 sm:items-center">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-5 dark:bg-slate-900 sm:rounded-2xl" role="dialog" aria-modal="true">
        <h2 className="text-lg font-semibold">{t('Kode pemulihan kata sandi')}</h2>
        {mode === 'tawar' ? (
          <>
            <p className="mt-2 text-sm">
              {butuh
                ? t('Akun dengan username tidak punya email, jadi kalau lupa kata sandi, kode pemulihan inilah satu-satunya jalan masuk kembali. Buat sekarang dan simpan baik-baik.')
                : t('Membuat kode baru membuat kode lama tidak berlaku lagi.')}
            </p>
            {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button className="btn" onClick={onTutup}>{t('Nanti saja')}</button>
              <button className="btn-p disabled:opacity-50" disabled={busy} onClick={async () => { setBusy(true); await onBuat(); setBusy(false) }}>
                {t('Buat kode pemulihan')}
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              {t('Kode ini hanya ditampilkan sekali. Simpan di pengelola kata sandi atau catat di kertas. Siapa pun yang memegang username dan kode ini bisa mengganti kata sandimu.')}
            </p>
            <p className="mt-4 select-all rounded-lg bg-slate-100 p-3 text-center font-mono text-lg tracking-wider dark:bg-slate-800">{kode}</p>
            <div className="mt-3 flex gap-2">
              <button className="btn" onClick={() => { navigator.clipboard?.writeText(kode).then(() => setSalin(true)).catch(() => {}) }}>
                {salin ? t('Tersalin') : t('Salin')}
              </button>
              <button className="btn" onClick={unduh}>{t('Unduh .txt')}</button>
            </div>
            <label className="mt-4 flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-1 !w-auto" checked={sudah} onChange={e => setSudah(e.target.checked)} />
              {t('Saya sudah menyimpan kode ini di tempat aman')}
            </label>
            <div className="mt-5 flex justify-end">
              <button className="btn-p disabled:opacity-50" disabled={!sudah} onClick={onTutup}>{t('Selesai')}</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export function SandiBaru({ t, onSelesai }: { t: (s: string) => string; onSelesai: () => void }) {
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const [err, setErr] = useState('')
  const [beres, setBeres] = useState(false)
  const [busy, setBusy] = useState(false)

  const simpan = async () => {
    setErr('')
    if (a.length < 6) return setErr(t('Kata sandi minimal 6 karakter'))
    if (a !== b) return setErr(t('Kata sandi baru dan ulangannya tidak sama'))
    setBusy(true)
    const r = await sb!.auth.updateUser({ password: a })
    setBusy(false)
    if (r.error) setErr(r.error.message)
    else setBeres(true)
  }

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/60 sm:items-center">
      <div className="w-full max-w-md rounded-t-2xl bg-white p-5 dark:bg-slate-900 sm:rounded-2xl" role="dialog" aria-modal="true">
        <h2 className="text-lg font-semibold">{t('Buat kata sandi baru')}</h2>
        {beres ? (
          <>
            <p className="mt-3 text-sm text-emerald-700 dark:text-emerald-400">{t('Kata sandi berhasil diganti.')}</p>
            <div className="mt-5 flex justify-end"><button className="btn-p" onClick={onSelesai}>{t('Selesai')}</button></div>
          </>
        ) : (
          <>
            <div className="mt-3 space-y-3">
              <input type="password" autoComplete="new-password" placeholder={t('Kata sandi baru')} value={a} onChange={e => setA(e.target.value)} />
              <input type="password" autoComplete="new-password" placeholder={t('Ulangi kata sandi baru')} value={b} onChange={e => setB(e.target.value)} onKeyDown={e => e.key === 'Enter' && simpan()} />
            </div>
            {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
            <div className="mt-5 flex justify-end">
              <button className="btn-p disabled:opacity-50" disabled={busy} onClick={simpan}>{t('Simpan kata sandi')}</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export function Masuk({ t, lang, setLang, daftarAwal, onKembali }: {
  t: (s: string) => string
  lang: Lang
  setLang: (l: Lang) => void
  daftarAwal: boolean
  onKembali: () => void
}) {
  const [daftar, setDaftar] = useState(daftarAwal)
  const [lupa, setLupa] = useState(false)
  const [nama, setNama] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  const kirim = async () => {
    setErr('')
    setInfo('')
    const u = nama.trim().toLowerCase()
    if (!u) return setErr(t('Username wajib diisi'))
    if (daftar && !/^[a-z0-9_.]{3,20}$/.test(u)) return setErr(t('Username 3-20 karakter: huruf kecil, angka, titik, atau garis bawah'))
    if (pw.length < 6) return setErr(t('Kata sandi minimal 6 karakter'))
    setBusy(true)
    const email = keEmail(u)
    const r = daftar ? await sb!.auth.signUp({ email, password: pw }) : await sb!.auth.signInWithPassword({ email, password: pw })
    if (r.error) {
      const m = r.error.message
      setErr(/invalid login/i.test(m) ? t('Username atau kata sandi salah') : /already (been )?registered/i.test(m) ? t('Username sudah dipakai') : m)
    } else if (daftar && !r.data.session) {
      setInfo(t('Akun dibuat, tetapi konfirmasi email masih aktif di Supabase. Matikan "Confirm email" agar login dengan username bisa dipakai.'))
    }
    setBusy(false)
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between p-12 lg:flex" style={{ background: T.bg, color: T.teks }}>
        <Logo besar />
        <div>
          <h2 className="max-w-md text-4xl font-extrabold leading-tight tracking-tight">{t('Portofoliomu, di mana pun kamu buka.')}</h2>
          <p className="mt-4 max-w-md text-lg leading-relaxed" style={{ color: T.redup }}>{t('Data portofolio tersimpan di akunmu dan sinkron di semua perangkat.')}</p>
        </div>
        <p className="text-xs" style={{ color: T.redup }}>{KREDIT}</p>
      </div>
      <div className="flex flex-col justify-center px-6 py-10">
        <div className="mx-auto w-full max-w-sm space-y-3">
          <div className="mb-4 flex items-center justify-between">
            <button className="text-sm text-slate-500 hover:underline" onClick={onKembali}>{t('Kembali ke beranda')}</button>
            <span className="flex items-center gap-2">
              <TemaToggle t={t} />
              <select className="!w-auto" value={lang} onChange={e => setLang(e.target.value as Lang)} aria-label="Language">
                <option value="id">Indonesia</option>
                <option value="en">English</option>
              </select>
            </span>
          </div>
          {lupa ? (
            <LupaSandi t={t} onKembali={() => { setLupa(false); setDaftar(false) }} />
          ) : (
            <>
              <h1 className="text-3xl font-extrabold tracking-tight">{daftar ? t('Buat akun') : t('Masuk')}</h1>
              <p className="pb-2 text-sm text-slate-500">{daftar ? t('Pilih username dan kata sandi untuk akun barumu.') : t('Masuk untuk melihat portofoliomu.')}</p>
              <label className="block text-sm font-medium" htmlFor="username">Username</label>
              <input id="username" type="text" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="username" value={nama} onChange={e => setNama(e.target.value)} />
              {daftar && <p className="text-xs text-slate-500">{t('Username 3-20 karakter: huruf kecil, angka, titik, atau garis bawah')}</p>}
              <label className="block text-sm font-medium" htmlFor="sandi">{t('Kata sandi')}</label>
              <input id="sandi" type="password" autoComplete={daftar ? 'new-password' : 'current-password'} value={pw} onChange={e => setPw(e.target.value)} onKeyDown={e => e.key === 'Enter' && kirim()} />
              {!daftar && <button className="block text-sm text-blue-600" onClick={() => { setLupa(true); setErr(''); setInfo('') }}>{t('Lupa kata sandi?')}</button>}
              {err && <p className="text-sm text-red-600" role="alert">{err}</p>}
              {info && <p className="text-sm text-emerald-700 dark:text-emerald-400">{info}</p>}
              <button className="btn-p w-full !py-2.5" disabled={busy} onClick={kirim}>{daftar ? t('Daftar') : t('Masuk')}</button>
              <button className="w-full text-sm text-blue-600" onClick={() => { setDaftar(!daftar); setErr(''); setInfo('') }}>
                {daftar ? t('Sudah punya akun? Masuk') : t('Belum punya akun? Daftar')}
              </button>
            </>
          )}
          <p className="pt-4 text-center text-xs text-slate-500">Buat Masa Depan™ · {KREDIT}</p>
        </div>
      </div>
    </div>
  )
}
