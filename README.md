# Buat Masa Depan

[![Next.js](https://img.shields.io/badge/Next.js-14-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Supabase](https://img.shields.io/badge/Supabase-opsional-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel&logoColor=white)](https://vercel.com)

**Pantau semua investasi di satu layar, lalu rencanakan tujuan keuangan Anda.**

Aplikasi web untuk mencatat dan memantau portofolio (saham, reksadana, crypto, emas, forex, properti, deposito), menganalisis alokasi, dan merencanakan tujuan seperti dana pendidikan anak atau pensiun. Tampilan dan bahasa utamanya Bahasa Indonesia, dengan pilihan English.

> *English summary:* "Buat Masa Depan" ("Build the Future") is a portfolio tracker and goal-planning web app aimed at Indonesian investors. It tracks stocks, mutual funds, crypto, gold, forex, property and deposits, shows allocation and performance against benchmarks, and helps plan financial goals. Built with Next.js, TypeScript and Tailwind. Supabase is optional: without it the app runs locally with data kept in the browser.

**Demo:** <https://trackyourporto.vercel.app>

## Tampilan

Ringkasan total, dengan grafik riwayat nilai total dibandingkan total modal (mode gelap):

![Ringkasan total: total nilai, total modal, total hasil, dan grafik riwayat nilai total](docs/ringkasan-total.png)

Perencanaan tujuan, dibuka dari menu Fitur & alat di sisi kanan:

![Perencanaan tujuan: pilihan tujuan, target dana, jangka waktu, dana awal, dan setoran per bulan](docs/perencanaan-tujuan.png)

---

## Daftar isi

- [Tampilan](#tampilan)
- [Fitur](#fitur)
- [Teknologi](#teknologi)
- [Struktur proyek](#struktur-proyek)
- [Menjalankan di komputer sendiri](#menjalankan-di-komputer-sendiri)
- [Menyiapkan akun dan penyimpanan (Supabase)](#menyiapkan-akun-dan-penyimpanan-supabase)
- [Deploy ke Vercel](#deploy-ke-vercel)
- [Sumber data dan batasannya](#sumber-data-dan-batasannya)
- [Keamanan dan privasi](#keamanan-dan-privasi)
- [Catatan untuk pengembang](#catatan-untuk-pengembang)
- [Ide pengembangan](#ide-pengembangan)
- [Penting dibaca](#penting-dibaca)

---

## Fitur

### Portofolio

- **Delapan kelas aset:** Saham (IDX), Saham AS & ETF, Reksadana, Crypto, Forex, Emas, Properti, dan Deposito.
- **Riwayat pembelian per aset.** Catat tiap pembelian (tanggal, jumlah, harga) dan aplikasi menghitung total jumlah, harga rata-rata tertimbang, dan tanggal beli pertama. Saham bisa dicatat dalam lot atau lembar.
- **Riwayat penerimaan:** dividen, kupon, staking, dan sewa ikut dihitung dalam total hasil.
- **Ringkasan total:** total nilai, total modal, dan total hasil, dengan grafik **Riwayat nilai total** yang dibandingkan dengan garis total modal (garis nilai di atas garis modal berarti untung).
- **Alokasi aset** dalam diagram donat dan rincian per kelas.
- **Ringkasan per aset:** tanggal beli, harga beli, harga hari ini, untung/rugi, harga tertinggi dan terendah sejak beli, serta **berita hari ini** untuk aset itu.
- **Harga otomatis** untuk saham, crypto, forex, dan emas. Reksadana dan properti diisi manual, deposito dihitung harian.
- **Running text harga pasar** di bawah layar (IHSG, saham, emas per gram, kurs).

### Menu "Fitur & alat"

| Fitur | Fungsi |
|---|---|
| **Charts** | Grafik pergerakan harga saham, indeks, crypto, forex, dan emas (1 bulan sampai 5 tahun). |
| **Rebalancing** | Isi target porsi tiap kelas aset. Aplikasi menghitung berapa yang dibeli atau dijual, atau cara membagi dana baru tanpa menjual. |
| **Analisis & alokasi dana** | Masukkan dana (misalnya `10jt`). Aplikasi membandingkan portofolio dengan target porsi, mengusulkan pembagian dana, dan memberi catatan konsentrasi. |
| **Perencanaan tujuan** | Pilih tujuan (pendidikan anak, pensiun, rumah, dana darurat, dan lainnya), isi target dan jangka waktu. Aplikasi mengusulkan profil penempatan sesuai risiko tujuan itu, menghitung lama target tercapai, setoran bulanan yang dibutuhkan, dan menampilkan proyeksi tiga skenario. |
| **Performa vs Benchmark** | Bandingkan return portofolio (time-weighted) dengan IHSG, S&P 500, Nasdaq, emas, dan lainnya pada rentang 1M, 6M, YTD, 1Y, atau ALL. |
| **Kalender ekonomi** | Jadwal rilis data ekonomi minggu ini dan minggu depan, dengan filter dampak dan mata uang. |
| **Kalkulator forex** | Konversi antar 20 mata uang, misalnya IDR ke USD atau USD ke GBP. |

### Kenyamanan

- **Mata uang tampilan:** seluruh nilai bisa ditampilkan dalam IDR atau mata uang lain (USD, EUR, GBP, dan seterusnya).
- **Pemisah ribuan otomatis** di semua kolom nominal; mengetik `10000000` langsung menjadi `10.000.000`. Singkatan seperti `10jt`, `500rb`, dan `5 miliar` dikenali di fitur analisis dan perencanaan.
- **Mode gelap**, **Bahasa Indonesia / English**, tombol **Sembunyikan nominal**, dan **auto-refresh** harga.
- **Responsif:** di HP, pengaturan header dan daftar fitur muncul lewat tombol menu dan popup.
- **Ekspor dan impor JSON** sebagai cadangan data, serta data contoh untuk mencoba.
- Ikon aplikasi dan manifest, sehingga bisa dipasang ke layar utama HP.

### Akun dan data

- **Login dengan username** (atau email) lewat Supabase Auth. Data tersimpan per akun dan terlindungi aturan Row Level Security.
- **Kode pemulihan kata sandi** untuk akun username, karena akun itu tidak punya email sungguhan.
- **Mode lokal:** tanpa Supabase, aplikasi tetap jalan tanpa login dan data disimpan di browser.

---

## Teknologi

| Bagian | Yang dipakai |
|---|---|
| Kerangka | Next.js 14 (App Router), React 18 |
| Bahasa | TypeScript |
| Tampilan | Tailwind CSS 3 |
| Grafik | Recharts |
| Akun dan data | Supabase (Auth + Postgres), opsional |
| Hosting | Vercel |

Tidak ada API berbayar. Semua sumber data gratis dan tanpa kunci (lihat [Sumber data](#sumber-data-dan-batasannya)).

---

## Struktur proyek

Seluruh kode aplikasi ada di dalam folder `portfolio-tracker/`.

```text
.
├── README.md
├── docs/                           # tangkapan layar untuk README
└── portfolio-tracker/              # aplikasi Next.js (Root Directory di Vercel)
    ├── app/
    │   ├── page.tsx                # layar utama: header, menu, ringkasan, daftar aset, form
    │   ├── Awal.tsx                # halaman awal sebelum login
    │   ├── Charts.tsx  Rebalancing.tsx  Analisis.tsx  Perencanaan.tsx
    │   ├── Performa.tsx  Kalender.tsx  KalkulatorForex.tsx
    │   ├── PanelFitur.tsx          # menu "Fitur & alat" (panel kanan / popup di HP)
    │   ├── InputUang.tsx           # kolom nominal dengan pemisah ribuan otomatis
    │   ├── Ticker.tsx  tema.tsx  layout.tsx  globals.css
    │   ├── manifest.ts  icon.svg  apple-icon.png  favicon.ico
    │   └── api/                    # route server
    │       ├── saham/  ussaham/  crypto/  forex/   # harga terbaru
    │       ├── riwayat/  ticker/                   # harga historis dan running text
    │       ├── berita/  kalender/                  # berita dan kalender ekonomi
    │       └── pulihkan/                           # kode pemulihan kata sandi
    ├── lib/                        # logika hitung, tanpa tampilan
    │   ├── calc.ts  transaksi.ts  penerimaan.ts  seri.ts   # nilai, modal, rata-rata, riwayat
    │   ├── rebalance.ts  analisis.ts  rencana.ts  performa.ts
    │   ├── mata.ts  uang.ts  i18n.ts                        # mata uang, angka, terjemahan
    │   └── storage.ts  supabase.ts  akun.ts  types.ts       # penyimpanan dan akun
    ├── public/                     # ikon PWA (192, 512, maskable)
    ├── supabase.sql                # skema database
    └── .env.example                # contoh variabel lingkungan
```

---

## Menjalankan di komputer sendiri

Butuh Node.js 18.17 atau lebih baru.

```bash
git clone <alamat-repository-ini>
cd portotracker/portfolio-tracker
npm install
npm run dev
```

Buka <http://localhost:3000>. Tanpa pengaturan tambahan, aplikasi berjalan dalam **mode lokal** (tanpa login, data di browser).

Untuk login dan penyimpanan per akun, salin `.env.example` menjadi `.env.local`, isi nilainya, lalu jalankan ulang (lihat bagian berikut).

---

## Menyiapkan akun dan penyimpanan (Supabase)

Langkah ini **opsional**. Tanpa Supabase aplikasi tetap berfungsi dalam mode lokal.

1. Buat project gratis di [supabase.com](https://supabase.com).
2. Buka **SQL Editor → New query**, tempel seluruh isi `portfolio-tracker/supabase.sql`, lalu **Run**. File ini aman dijalankan berulang kali. Ia membuat tabel `portfolios` (data tiap pengguna) dan `recovery` (kode pemulihan), mengaktifkan Row Level Security, dan memberi hak akses yang diperlukan.
3. Buka **Authentication → Sign In / Providers → Email**, lalu **matikan Confirm email**. Ini wajib untuk login username karena emailnya hanya penanda internal.
4. Ambil nilainya di **Project Settings**:
   - **Project URL** (di halaman Data API atau tombol Connect)
   - **anon / publishable key** (di API Keys)
   - **secret / service_role key** (di API Keys)
5. Isi variabel lingkungan berikut (di `.env.local` untuk lokal, atau **Settings → Environment Variables** di Vercel), lalu **Redeploy**.

| Variabel | Fungsi | Catatan |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Alamat project Supabase | Berbentuk `https://xxxx.supabase.co`, tanpa garis miring di akhir |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Kunci publik untuk login dan baca-tulis data sendiri | Aman terlihat di browser, dilindungi RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | Kunci rahasia untuk kode pemulihan kata sandi | **Hanya dipakai di server.** Jangan diberi awalan `NEXT_PUBLIC_` dan jangan di-commit |

Tanpa `SUPABASE_SERVICE_ROLE_KEY`, login tetap berjalan. Hanya fitur kode pemulihan yang belum aktif.

Data lama di mode lokal tidak berpindah otomatis ke akun. Gunakan **Ekspor JSON** sebelum login, lalu **Impor JSON** setelahnya.

---

## Deploy ke Vercel

1. Unggah repository ini ke GitHub.
2. Di [vercel.com](https://vercel.com) pilih **Add New → Project**, lalu impor repository.
3. Atur **Root Directory** menjadi `portfolio-tracker`. Ini penting karena kode aplikasi ada di subfolder.
4. (Opsional) Tambahkan variabel lingkungan Supabase di atas.
5. Klik **Deploy**. Setiap commit baru ke GitHub akan dideploy ulang otomatis.

Kalau build gagal, buka **Deployments** di Vercel lalu baca log-nya. Penyebab yang paling sering adalah file yang belum ada atau salah folder (misalnya `Module not found: Can't resolve '@/lib/...'`).

---

## Sumber data dan batasannya

| Data | Sumber | Catatan |
|---|---|---|
| Saham IDX dan AS, indeks, emas dunia, kurs, Charts, riwayat harga | Yahoo Finance (endpoint chart publik) | Tidak resmi, tertunda sekitar 10-15 menit |
| Crypto | CoinGecko (API publik) | Riwayat harga gratis hanya 365 hari |
| Kurs cadangan | open.er-api.com | Kurs harian |
| Berita | Google News RSS | |
| Kalender ekonomi | Feed publik Forex Factory | Judul berbahasa Inggris, tidak mencakup data Indonesia (BI Rate, inflasi BPS) |
| Reksadana, properti | Diisi manual oleh pengguna | |
| Deposito | Dihitung di aplikasi (bunga harian) | |

Beberapa hal yang perlu diketahui:

- Yahoo Finance, Google News, dan Forex Factory **bukan API resmi**. Tidak ada jaminan layanan, formatnya bisa berubah, dan aksesnya bisa dibatasi sewaktu-waktu. Bila sumber gagal, bagian terkait menampilkan pesan dan fitur lain tetap berjalan.
- Kurs adalah **kurs tengah (mid-market)**, bukan kurs jual/beli bank atau money changer.
- Harga emas otomatis adalah harga emas dunia dikonversi ke rupiah per gram, bisa berbeda dari harga toko atau Antam. Anda bisa mengisi harga jual sendiri.
- Saat mata uang tampilan bukan IDR, **semua nilai (termasuk riwayat grafik) dikonversi dengan kurs terbaru**, bukan kurs pada tanggal transaksi. Isian dan riwayat catatan tetap dalam mata uang aslinya.
- Return Saham AS dihitung dalam USD (selisih kurs tidak ikut).
- Untuk pemakaian ramai atau komersial, pindahlah ke penyedia data berlisensi dan paket hosting berbayar.

---

## Keamanan dan privasi

- **Row Level Security** aktif pada tabel `portfolios`: setiap pengguna hanya bisa membaca dan mengubah barisnya sendiri.
- **Kode pemulihan** disimpan sebagai hash (scrypt), dibandingkan dengan perbandingan waktu-tetap, dikunci 15 menit setelah 5 kali salah, dan hangus setelah dipakai. Pesan galat sama untuk username yang tidak dikenal.
- Tabel `recovery` tidak punya policy untuk pengguna biasa. Hanya server yang bisa mengaksesnya lewat service role key.
- **`SUPABASE_SERVICE_ROLE_KEY` tidak boleh** ada di kode, di GitHub, atau diberi awalan `NEXT_PUBLIC_`. Kalau pernah bocor, buat ulang di Supabase lalu perbarui di Vercel.
- Aplikasi tidak meminta kata sandi atau akses ke akun sekuritas, dan tidak menyimpan nomor rekening. Data yang tersimpan hanya yang Anda ketik sendiri.
- Akun username tidak bisa mereset kata sandi lewat email. **Simpan kode pemulihan** Anda.

---

## Catatan untuk pengembang

- **Login username** memakai email internal `username@portfolio-tracker.app` di balik layar (konstanta `DOMAIN` di `lib/akun.ts`). **Jangan diubah**, karena akun yang sudah ada tidak akan bisa login. Hal yang sama berlaku untuk kunci penyimpanan lokal `portfolio-tracker-v1` di `lib/storage.ts`.
- Seluruh data satu pengguna disimpan sebagai **satu baris JSON** di `portfolios.data` dan disimpan ulang pada tiap perubahan. Ini cukup untuk ribuan transaksi.
- Semua perhitungan inti ada di `lib/` sebagai fungsi murni tanpa tampilan, sehingga mudah diuji. Semua nilai dihitung dalam rupiah, lalu dikonversi hanya saat ditampilkan (fungsi `M` di `page.tsx`).
- `next.config.mjs` mengabaikan galat TypeScript dan ESLint saat build supaya deploy tidak terhenti. Jalankan `npx tsc --noEmit` sebelum commit untuk menangkap galat tipe.
- Belum ada tes otomatis di repository ini.
- Terjemahan Inggris ada di `lib/i18n.ts` (kamus teks Indonesia ke Inggris). Teks baru yang dibungkus `t('...')` perlu ditambahkan di sana.

---

## Ide pengembangan

Ini gagasan, bukan janji jadwal:

- Fitur **jual** dan untung terealisasi.
- **Impor e-statement** (CSV/Excel dengan pemetaan kolom, lalu PDF) yang dibaca di browser tanpa menyimpan file.
- Kelas aset **obligasi** (ORI, SBR) dengan kupon.
- Konversi mata uang dengan **kurs historis** pada tanggal transaksi.
- Pembaruan harga yang tidak bergantung pada endpoint tidak resmi.

---

## Penting dibaca

**Aplikasi ini adalah alat bantu pencatatan dan simulasi, bukan saran investasi.** Perhitungan alokasi, perencanaan tujuan, dan proyeksi memakai aturan sederhana serta asumsi return umum, bukan prediksi atau jaminan. Pasar bisa jauh berbeda dari asumsi itu. Pertimbangkan kondisi keuangan, tujuan, dan toleransi risiko Anda, dan pertimbangkan berkonsultasi dengan perencana keuangan berlisensi sebelum mengambil keputusan.

---

Dibuat oleh Dani. Hak cipta © 2026 Dani.
