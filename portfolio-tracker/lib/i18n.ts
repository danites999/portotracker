export type Lang = 'id' | 'en'

export const en: Record<string, string> = {
  // Lokal & Umum
  'id-ID': 'en-US',
  'Batal': 'Cancel',
  'Simpan': 'Save',
  'Ubah': 'Edit',
  'Hapus': 'Delete',
  'Tutup': 'Close',
  'Tambah': 'Add',
  'Memuat…': 'Loading…',
  'Memperbarui…': 'Refreshing…',
  'Refresh': 'Refresh',
  'Semua': 'All',
  'Total': 'Total',
  'Tanggal': 'Date',
  'Catatan': 'Notes',
  'Keterangan': 'Description',
  'Jenis': 'Type',
  'Satuan': 'Unit',
  'Saat ini': 'Current',
  'dan': 'and',
  'dari': 'of',
  'untuk': 'for',
  'atau': 'or',
  'hari': 'days',
  'menit lalu': 'mins ago',
  'jam lalu': 'hours ago',
  'hari lalu': 'days ago',
  'rata-rata': 'average',
  'per lembar/unit': 'per share/unit',
  'tgl catat': 'record date',

  // Konverter & Kurs
  'Dari': 'From',
  'Ke': 'To',
  'Tukar': 'Swap',
  'Hasil konversi': 'Converted amount',
  'Konversi Mata Uang': 'Currency Converter',
  'Kurs': 'Exchange Rate',
  'Kurs USD/IDR': 'USD/IDR Rate',

  // Navigasi & Header
  'Ringkasan': 'Overview',
  'Investasi': 'Investments',
  'Fitur & Alat': 'Features & Tools',
  'Kas & RDN': 'Cash & RDN',
  'Watchlist': 'Watchlist',
  'Pendapatan & Peringkat': 'Income & Ranking',
  'Impor / Ekspor': 'Import / Export',
  'Impor': 'Import',
  'Ekspor': 'Export',
  'Beranda': 'Home',
  'Kembali ke beranda': 'Back to home',
  'Sembunyikan nominal': 'Hide amounts',
  'Tampilkan nominal': 'Show amounts',
  'Mode gelap': 'Dark mode',
  'Mode terang': 'Light mode',
  'Bahasa': 'Language',

  // Landing Page (selain judul utama)
  'Mulai Sekarang': 'Get Started',
  'Mulai Catat Portofolio': 'Start Tracking Portfolio',
  'Lanjutkan Portofolio': 'Continue to Portfolio',
  'Buka Portofolio': 'Open Portfolio',
  'Buka Aplikasi': 'Open App',
  'Lihat Demo': 'View Demo',
  'Isi Data Contoh': 'Load Sample Data',
  'Data Contoh': 'Sample Data',
  'Reset Data': 'Reset Data',
  'Catat dan pantau seluruh aset investasimu dalam satu tempat.': 'Track and monitor all your investment assets in one place.',
  'Pantau saham Indonesia, saham AS, reksadana, crypto, forex, emas, properti, hingga deposito secara real-time.': 'Monitor Indonesian stocks, US stocks, mutual funds, crypto, forex, gold, property, and time deposits in real time.',
  '100% privat, tersimpan langsung di perangkatmu tanpa perlu daftar akun.': '100% private, stored directly on your device with no account required.',
  'Multi-Kelas Aset': 'Multi-Asset Class',
  'Harga Pasar Otomatis': 'Automatic Market Prices',
  'Simulasi Average': 'Average Simulator',
  'Analisis Pendapatan': 'Income Analysis',
  'Privasi Terjaga': 'Privacy First',
  'Gratis & Tanpa Login': 'Free & No Login',
  'Fitur Utama': 'Key Features',

  // Kelas Aset & Satuan
  'Saham Indonesia': 'Indonesian Stocks',
  'Saham AS / ETF': 'US Stocks / ETF',
  'Reksadana': 'Mutual Funds',
  'Crypto': 'Crypto',
  'Forex': 'Forex',
  'Emas': 'Gold',
  'Properti': 'Property',
  'Deposito': 'Time Deposit',
  'lembar': 'shares',
  'unit': 'units',
  'koin': 'coins',
  'gram': 'grams',
  'Lot · 100 lembar': 'Lot · 100 shares',
  'Lembar': 'Shares',

  // Ringkasan & Tabel Aset
  'Total Nilai Portofolio': 'Total Portfolio Value',
  'Total Modal': 'Total Capital',
  'Total Keuntungan': 'Total Profit',
  'Total Untung/Rugi': 'Total Profit/Loss',
  'Untung/Rugi': 'Profit/Loss',
  'Untung/rugi': 'Profit/loss',
  'Imbal Hasil': 'Return',
  'Alokasi Aset': 'Asset Allocation',
  'Pertumbuhan Portofolio': 'Portfolio Growth',
  'Performa per Kelas Aset': 'Performance by Asset Class',
  'Aset Terbaik': 'Top Performer',
  'Aset Terlemah': 'Lowest Performer',
  'Jatuh Tempo Terdekat': 'Upcoming Maturity',
  'Termasuk Saldo Kas & RDN': 'Includes Cash & RDN Balance',
  'Nilai Investasi': 'Investment Value',
  'Kekayaan Bersih': 'Net Worth',
  'Aset': 'Asset',
  'Harga beli': 'Buy price',
  'Harga kini': 'Current price',
  'Harga hari ini': 'Current price',
  'Perubahan harga': 'Price change',
  'Modal': 'Capital',
  'Nilai': 'Value',
  'Nilai sekarang': 'Current value',
  'Selisih harga': 'Price gain/loss',
  'Penerimaan': 'Income',
  'Untung/rugi terealisasi': 'Realized gain/loss',
  'Total hasil': 'Total return',
  'Yield penerimaan': 'Income yield',
  'Tertinggi sejak beli': 'Highest since purchase',
  'Terendah sejak beli': 'Lowest since purchase',
  'Estimasi saat jatuh tempo': 'Estimated at maturity',
  'termasuk penerimaan': 'including income',
  'terealisasi': 'realized',
  'Kini': 'Now',
  'Transaksi': 'Transaction',

  // Form Aset, Transaksi & Penerimaan
  'Kode Saham IDX *': 'IDX Stock Ticker *',
  'Contoh: BBCA': 'e.g. BBCA',
  'Satuan Input': 'Input Unit',
  'Jumlah': 'Quantity',
  'Harga Beli per Lembar · IDR *': 'Buy Price per Share · IDR *',
  'Kode Ticker *': 'Ticker Symbol *',
  'Contoh: AAPL': 'e.g. AAPL',
  'Saham': 'Stock',
  'ETF': 'ETF',
  'Jumlah Lembar / Unit *': 'Shares / Units Quantity *',
  'Harga Beli · USD *': 'Buy Price · USD *',
  'Kurs Beli IDR per USD': 'Buy Exchange Rate IDR per USD',
  'Kosongkan untuk pakai kurs terkini': 'Leave blank to use current rate',
  'Nama Reksadana *': 'Mutual Fund Name *',
  'Contoh: Sucorinvest Money Market Fund': 'e.g. Sucorinvest Money Market Fund',
  'Kategori Reksadana': 'Mutual Fund Category',
  'Pasar uang': 'Money market',
  'Pendapatan tetap': 'Fixed income',
  'Campuran': 'Balanced',
  'Jumlah Unit *': 'Unit Quantity *',
  'NAV Beli · IDR *': 'Buy NAV · IDR *',
  'NAV Terbaru · IDR': 'Latest NAV · IDR',
  'Isi untuk update harga': 'Fill to update price',
  'Tanggal NAV': 'NAV Date',
  'CoinGecko ID *': 'CoinGecko ID *',
  'Simbol *': 'Symbol *',
  'Mata Uang Harga Beli': 'Buy Price Currency',
  'Jumlah Koin *': 'Coin Quantity *',
  'Harga Beli': 'Buy Price',
  'Kode Mata Uang *': 'Currency Code *',
  'Jumlah Valas *': 'Currency Amount *',
  'Kurs Beli · IDR *': 'Buy Rate · IDR *',
  'Jenis Emas': 'Gold Type',
  'Emas batangan': 'Gold bar',
  'Emas digital': 'Digital gold',
  'Perhiasan': 'Jewelry',
  'Berat · gram *': 'Weight · grams *',
  'Harga Beli per gram · IDR *': 'Buy Price per gram · IDR *',
  'Harga Jual Toko Manual per gram · IDR': 'Manual Store Sell Price per gram · IDR',
  'Isi 0 untuk memakai harga emas dunia': 'Enter 0 to use global gold price',
  'Jenis Properti': 'Property Type',
  'Rumah': 'House',
  'Apartemen': 'Apartment',
  'Tanah': 'Land',
  'Ruko': 'Shophouse',
  'Lokasi / Nama *': 'Location / Name *',
  'Contoh: BSD Tangerang': 'e.g. BSD Tangerang',
  'Harga Beli · IDR *': 'Purchase Price · IDR *',
  'Estimasi Nilai Kini · IDR': 'Estimated Current Value · IDR',
  'Nama Bank *': 'Bank Name *',
  'Contoh: SeaBank / BCA': 'e.g. SeaBank / BCA',
  'Nominal Pokok · IDR *': 'Principal Amount · IDR *',
  'Bunga per Tahun · %': 'Annual Interest Rate · %',
  'Tenor · bulan': 'Tenor · months',
  'Jatuh Tempo': 'Maturity Date',
  'Perpanjang otomatis saat jatuh tempo': 'Auto-rollover at maturity',
  'Tanggal beli': 'Purchase date',
  'Jenis transaksi': 'Transaction type',
  'Beli': 'Buy',
  'Jual': 'Sell',
  'Harga': 'Price',
  'Nilai transaksi': 'Transaction value',
  'Sisa kepemilikan': 'Remaining holding',
  'Tambah transaksi': 'Add transaction',
  'Impor CSV / Excel': 'Import CSV / Excel',
  'Riwayat transaksi': 'Transaction history',
  'Riwayat penerimaan': 'Income history',
  'Catat penerimaan': 'Record income',
  'Tanggal diterima': 'Date received',
  'Jenis penerimaan': 'Income type',
  'Dividen': 'Dividend',
  'Bunga': 'Interest',
  'Kupon': 'Coupon',
  'Sewa': 'Rent',
  'Lainnya': 'Other',
  'Total Diterima Bersih': 'Net Amount Received',
  'Dividen per Unit': 'Dividend per Unit',
  'Tanggal Catat': 'Record Date',
  'Dihitung dari': 'Calculated from',
  'unit dimiliki': 'units held',

  // Validasi & Pesan Grafik/Berita
  'Harga beli harus lebih dari 0.': 'Purchase price must be greater than 0.',
  'Nama bank dan nominal pokok wajib diisi.': 'Bank name and principal amount are required.',
  'Kode saham wajib diisi.': 'Stock ticker is required.',
  'Kode ticker wajib diisi.': 'Ticker symbol is required.',
  'Nama reksadana wajib diisi.': 'Mutual fund name is required.',
  'CoinGecko ID wajib diisi, misalnya bitcoin.': 'CoinGecko ID is required, e.g. bitcoin.',
  'Kode mata uang wajib diisi.': 'Currency code is required.',
  'Jumlah kepemilikan harus lebih dari 0.': 'Holding quantity must be greater than 0.',
  'Jumlah dan harga transaksi wajib diisi dengan benar.': 'Transaction quantity and price must be valid.',
  'Jumlah jual melebihi sisa kepemilikan': 'Sell quantity exceeds remaining holding',
  'Nominal penerimaan harus lebih dari 0.': 'Income amount must be greater than 0.',
  'Jumlah unit dan harga rata-rata aset ini dihitung otomatis dari': 'Units and average price for this asset are calculated automatically from',
  'riwayat transaksi di kartu detail aset.': 'transaction history in the asset detail card.',
  'Belum ada penerimaan. Catat dividen, kupon, atau sewa yang sudah kamu terima agar ikut dihitung di hasil investasi.': 'No income recorded yet. Record dividends, coupons, or rent you have received to include them in your investment returns.',
  'Riwayat harga tidak tersedia. Tekan Refresh untuk mencoba lagi.': 'Price history unavailable. Press Refresh to try again.',
  'Memuat riwayat harga…': 'Loading price history…',
  'Nilai sejak tanggal beli': 'Value since purchase date',
  'Harga per satuan sejak tanggal beli': 'Price per unit since purchase date',
  'Garis putus-putus = harga beli': 'Dashed line = buy price',
  'Data harga crypto gratis hanya mencakup 365 hari terakhir.': 'Free crypto price data only covers the last 365 days.',
  'Belum cukup data untuk grafik.': 'Not enough data for chart.',
  'Nilai dalam USD dikonversi dengan kurs hari ini, jadi selisih kurs tidak ikut dihitung.': "USD values are converted using today's exchange rate, so currency fluctuations are excluded.",
  'Belum ada aset di sini. Tekan Tambah untuk memasukkan yang pertama.': 'No assets here yet. Click Add to enter your first one.',
  'Hapus aset ini?': 'Delete this asset?',
  'Hapus transaksi ini?': 'Delete this transaction?',
  'Hapus penerimaan ini?': 'Delete this income record?',
  'Berita hari ini': "Today's news",
  'Memuat berita…': 'Loading news…',
  'Berita gagal dimuat. Coba lagi nanti.': 'Failed to load news. Please try again later.',
  'Belum ada berita untuk topik ini.': 'No news for this topic yet.',
  'Belum ada berita 24 jam terakhir, menampilkan 7 hari terakhir.': 'No news in the last 24 hours, showing the last 7 days.',

  // Simulasi Average
  'Simulasi Average Down & Average Up': 'Average Down & Average Up Simulator',
  'Hitung perubahan harga rata-rata sebelum menambah pembelian baru.': 'Calculate average price changes before adding a new purchase.',
  'Sembunyikan': 'Hide',
  'Buka Simulator': 'Open Simulator',
  'Simulasi Jumlah Beli': 'Simulate Buy Quantity',
  'Hitung dari Target Avg': 'Calculate from Target Avg',
  'Pasar': 'Market',
  'Harga Beli Rencana': 'Planned Buy Price',
  'Rencana Tambah': 'Planned Addition',
  'Target Harga Rata-rata Baru': 'New Target Average Price',
  'Masukkan target harga rata-rata yang diinginkan.': 'Enter your desired target average price.',
  'Target rata-rata harus di antara': 'Target average must be between',
  'Avg Baru · Down': 'New Avg · Down',
  'Avg Baru · Up': 'New Avg · Up',
  'Beli Tambahan': 'Additional Buy',
  'Modal Tambahan': 'Additional Capital',
  '✓ Saldo RDN cukup': '✓ Sufficient RDN balance',
  '✕ Saldo RDN kurang': '✕ Insufficient RDN balance',
  'Estimasi P/L Baru': 'Estimated New P/L',

  // Kas & RDN
  'Saldo Kas & RDN': 'Cash & RDN Balance',
  'Catat dana tunai mengendap di Rekening Dana Nasabah, saldo USD, atau dompet kripto.': 'Track uninvested cash in brokerage accounts, USD balances, or crypto wallets.',
  '± Top Up / Tarik': '± Top Up / Withdraw',
  '+ Tambah Akun Kas / RDN': '+ Add Cash / RDN Account',
  'Total Saldo Kas & RDN': 'Total Cash & RDN Balance',
  'Termasuk': 'Includes',
  'Jumlah Rekening / Dompet': 'Accounts / Wallets Count',
  'Sinkronisasi Transaksi Otomatis': 'Auto-Sync Transactions',
  'Potong saldo saat mencatat Beli dan tambah saldo saat Jual aset.': 'Deduct balance when recording Buy and add balance when Selling assets.',
  'Ubah Akun Kas / RDN': 'Edit Cash / RDN Account',
  'Tambah Akun Kas / RDN Baru': 'Add New Cash / RDN Account',
  'Nama Akun *': 'Account Name *',
  'Contoh: RDN BCA - Stockbit': 'e.g. BCA RDN - Stockbit',
  'Jenis Akun': 'Account Type',
  'Dompet Kripto': 'Crypto Wallet',
  'Kas USD': 'USD Cash',
  'Rekening Kas': 'Cash Account',
  'Mata Uang': 'Currency',
  'Saldo Saat Ini *': 'Current Balance *',
  'Contoh: Dana cadangan beli saham dividen': 'e.g. Reserve cash for dividend stocks',
  'Catat Top Up / Penarikan Saldo': 'Record Top Up / Withdrawal',
  'Pilih Akun': 'Select Account',
  'Jenis Mutasi': 'Mutation Type',
  '+ Top Up / Setor Dana': '+ Top Up / Deposit Funds',
  '- Tarik Dana ke Bank': '- Withdraw to Bank',
  'Nominal *': 'Amount *',
  'Contoh: Top up bulanan dari gaji': 'e.g. Monthly top up from salary',
  'Belum ada akun Kas atau RDN. Tekan + Tambah Akun Kas / RDN untuk mulai mencatat saldo tunai.': 'No Cash or RDN accounts yet. Click + Add Cash / RDN Account to start tracking cash balances.',
  '+ Top Up': '+ Top Up',
  '- Tarik': '- Withdraw',
  'Riwayat Mutasi Kas & RDN': 'Cash & RDN Mutation History',
  'Akun': 'Account',
  'Hapus akun Kas / RDN ini?': 'Delete this Cash / RDN account?',
  'Saldo awal akun': 'Initial account balance',
  'Top up / Setoran dana': 'Top up / Deposit',
  'Penarikan dana': 'Withdrawal',

  // Watchlist
  'Watchlist & Pengingat Harga Target': 'Watchlist & Target Price Alerts',
  'Pantau harga incaran secara real-time. Pemberitahuan muncul otomatis saat target harga tersentuh.': 'Monitor target prices in real time. Alerts appear automatically when target prices are reached.',
  '+ Tambah Watchlist': '+ Add Watchlist',
  'Total Aset Dipantau': 'Total Watched Assets',
  'Target Harga Tercapai': 'Target Price Reached',
  'Menunggu Harga Target': 'Waiting for Target Price',
  'Ubah Target Watchlist': 'Edit Watchlist Target',
  'Tambah Aset ke Watchlist': 'Add Asset to Watchlist',
  'Kelas Aset': 'Asset Class',
  'CoinGecko ID, misal bitcoin *': 'CoinGecko ID, e.g. bitcoin *',
  'Kode Mata Uang, misal USD *': 'Currency Code, e.g. USD *',
  'Kode Ticker, misal BBCA *': 'Ticker Symbol, e.g. BBCA *',
  'Nama Tampilan': 'Display Name',
  'Contoh: Bank Central Asia': 'e.g. Bank Central Asia',
  'Kondisi Pengingat': 'Alert Condition',
  'Target Beli · Harga ≤ Target': 'Buy Target · Price ≤ Target',
  'Target Breakout / Jual · Harga ≥ Target': 'Breakout / Sell Target · Price ≥ Target',
  'Harga Target': 'Target Price',
  'Catatan Strategi': 'Strategy Notes',
  'Contoh: Area support kuat / cicil 3 tahap': 'e.g. Strong support zone / 3-step DCA',
  'Belum ada aset di daftar pantauan. Tambahkan saham, kripto, forex, atau emas incaranmu.': 'No assets in your watchlist yet. Add stocks, crypto, forex, or gold you are watching.',
  '🎯 Target Tercapai': '🎯 Target Reached',
  'Harga Pasar': 'Market Price',
  'Target Beli ≤': 'Buy Target ≤',
  'Target Jual ≥': 'Sell Target ≥',
  'Harga sudah masuk area target!': 'Price has entered your target zone!',
  'Jarak ke target': 'Distance to target',
  '+ Catat ke Portofolio': '+ Record to Portfolio',
  'Hapus aset ini dari watchlist?': 'Remove this asset from watchlist?',
  'Emas Dunia per gram': 'Global Gold per gram',

  // Pendapatan & Impor/Ekspor
  'Arus Kas Penerimaan Bulanan': 'Monthly Income Cash Flow',
  'Total Penerimaan': 'Total Income',
  'Rata-rata per Bulan': 'Monthly Average',
  'Peringkat Performa Aset': 'Asset Performance Ranking',
  'Peringkat Keuntungan': 'Profit Ranking',
  'Teratas': 'Top',
  'Terbawah': 'Bottom',
  'Impor & Ekspor Data': 'Import & Export Data',
  'Ekspor JSON': 'Export JSON',
  'Ekspor CSV': 'Export CSV',
  'Impor JSON': 'Import JSON',
  'Cadangkan Portofolio': 'Backup Portfolio',
  'Pulihkan Data': 'Restore Data',
  'Cetak / Simpan PDF': 'Print / Save PDF',
}

const idDariEn: Record<string, string> = Object.fromEntries(
  Object.entries(en)
    .filter(([id, inggris]) => id !== inggris && id !== 'id-ID')
    .map(([id, inggris]) => [inggris, id]),
)

function terjemahkanPotongan(lang: Lang, teks: string): string {
  const bersih = teks.trim()
  if (!bersih) return teks

  const peta = lang === 'en' ? en : idDariEn
  if (peta[bersih] !== undefined) {
    return teks.replace(bersih, peta[bersih])
  }

  if (lang === 'en') {
    const hasil = bersih
      .replace(/^Estimasi saat jatuh tempo\b/, 'Estimated at maturity')
      .replace(/^termasuk penerimaan\b/, 'including income')
      .replace(/^terealisasi\b/, 'realized')
      .replace(/^Modal\b/, 'Capital')
      .replace(/^Beli\b/, 'Buy')
      .replace(/^Kini\b/, 'Now')
      .replace(/^Jarak ke target:/, 'Distance to target:')
      .replace(/^Sisa kepemilikan:/, 'Remaining holding:')
      .replace(/^Saat ini:/, 'Current:')
      .replace(/(\d+(?:[.,]\d+)?)\s+hari$/, '$1 days')
      .replace(/(\d+)\s+menit lalu$/, '$1 mins ago')
      .replace(/(\d+)\s+jam lalu$/, '$1 hours ago')
      .replace(/(\d+)\s+hari lalu$/, '$1 days ago')
      .replace(/(\d+(?:[.,]\d+)?)\s+lembar$/, '$1 shares')
      .replace(/(\d+(?:[.,]\d+)?)\s+unit$/, '$1 units')
      .replace(/(\d+(?:[.,]\d+)?)\s+gram$/, '$1 grams')
      .replace(/(\d+)\s+bulan$/, '$1 months')

    if (hasil !== bersih) return teks.replace(bersih, hasil)
  } else {
    const hasil = bersih
      .replace(/^Estimated at maturity\b/, 'Estimasi saat jatuh tempo')
      .replace(/^including income\b/, 'termasuk penerimaan')
      .replace(/^realized\b/, 'terealisasi')
      .replace(/^Capital\b/, 'Modal')
      .replace(/^Buy\b/, 'Beli')
      .replace(/^Now\b/, 'Kini')
      .replace(/^Distance to target:/, 'Jarak ke target:')
      .replace(/^Remaining holding:/, 'Sisa kepemilikan:')
      .replace(/^Current:/, 'Saat ini:')
      .replace(/(\d+(?:[.,]\d+)?)\s+days$/, '$1 hari')
      .replace(/(\d+)\s+mins ago$/, '$1 menit lalu')
      .replace(/(\d+)\s+hours ago$/, '$1 jam lalu')
      .replace(/(\d+)\s+days ago$/, '$1 hari lalu')
      .replace(/(\d+(?:[.,]\d+)?)\s+shares$/, '$1 lembar')
      .replace(/(\d+(?:[.,]\d+)?)\s+units$/, '$1 unit')
      .replace(/(\d+(?:[.,]\d+)?)\s+grams$/, '$1 gram')
      .replace(/(\d+)\s+months$/, '$1 bulan')

    if (hasil !== bersih) return teks.replace(bersih, hasil)
  }

  return teks
}

export function terjemah(lang: Lang, s: string): string {
  if (!s) return s
  if (s === 'id-ID') return lang === 'en' ? 'en-US' : 'id-ID'

  const langsung = terjemahkanPotongan(lang, s)
  if (langsung !== s) return langsung

  if (s.includes(' · ')) {
    const bagian = s.split(' · ')
    const terjemahanBagian = bagian.map(b => terjemahkanPotongan(lang, b))
    const gabung = terjemahanBagian.join(' · ')
    if (gabung !== s) return gabung
  }

  return s
}

export const tr = (lang: Lang) => (s: string): string => terjemah(lang, s)
export const buatT = tr

export function t(a: string, b?: string): string {
  if (a === 'en' || a === 'id') return terjemah(a, b ?? '')
  if (b === 'en' || b === 'id') return terjemah(b, a)
  return a
}
