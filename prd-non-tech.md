# PRD (Non-Teknis) — UangKu

> **Aplikasi:** UangKu — Personal Finance & Wealth Management
> **Dokumen ini untuk:** Pemangku kepentingan non-teknis (manajemen, pemasaran, operasional, investor)
> **Status:** Draft v1 · Agustus 2026

---

### 1. Executive Summary & Visi Produk

**1.1. Latar Belakang & Masalah (Problem Statement)**

Hampir setiap bulan, banyak orang tidak tahu persis ke mana uangnya pergi. Mereka menabung tanpa arah, tidak memiliki batas belanja yang jelas, dan baru menyadari pengeluaran membengkak setelah akhir bulan tiba.

Masalah nyata yang dialami pengguna ritel saat ini:

- **Tidak ada catatan terpadu.** Saldo tersebar di beberapa rekening bank, tabungan, dan investasi dengan mata uang berbeda, sehingga sulit melihat "berapakah total kekayaan saya sebenarnya?".
- **Proses pencatatan manual yang merepotkan.** Seseorang harus ingat mengisi buku kas atau aplikasi catatan setiap transaksi. Banyak yang menyerah setelah beberapa hari, sehingga datanya tidak pernah lengkap.
- **Anggaran sering diabaikan.** Tanpa batas yang terlihat, pengeluaran harian mudah melebihi rencana. Konsekuensinya: rasio tabungan rendah dan tujuan keuangan jangka panjang (dana darurat, investasi) tidak pernah tercapai.
- **Perencanaan masa depan terasa abstrak.** Hanya sedikit orang yang bisa membayangkan dampak inflasi pada hasil tabungan 10–15 tahun ke depan, sehingga keputusan menabung/investasi sering terlambat.

Jika dibiarkan, masalah ini berulang setiap bulan: pengeluaran tak terkendali, tabungan stagnan, dan rasa frustrasi karena "susah kaya" tanpa pernah ada alat yang membantu. Dampaknya bukan hanya finansial, tetapi juga stres dan ketidakpastian jangka panjang.

---

**1.2. Solusi Produk (Product Solution)**

**UangKu** adalah aplikasi pengelola keuangan pribadi yang memusatkan seluruh rekening, transaksi, anggaran, dan investasi dalam satu "daftar isi" yang rapi dan menenangkan. Pengguna cukup mencatat pemasukan dan pengeluaran, lalu aplikasi otomatis menghitung total kekayaan, membandingkan anggaran dengan realisasi, memberi peringatan saat mendekati batas, dan menambahkan bunga tabungan setiap hari.

Platform ini bekerja seperti **buku kas digital yang juga bertugas sebagai "konsultan keuangan pribadi"** — ia mencatat setiap rupiah, mengingatkan saat Anda hampir melewati batas, menyisihkan sisa anggaran ke tabungan secara otomatis, dan menunjukkan gambaran nyata (setelah inflasi) kekayaan Anda di masa depan. Ditambah mode privasi untuk menyamarkan nominal saat layar dilihat orang lain, dan fitur rekap bulanan yang siap dicetak menjadi laporan.

---

**1.3. Target Pengguna & Persona (Target Audience)**

| Persona                                           | Kebiasaan Saat Ini                                                                                                                        | Tujuan Utama Memakai Aplikasi                                                                                                                      |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Pekerja Kantoran (usia 25–40)**                 | Memiliki 1–2 rekening bank dan kartu kredit; mencatat pengeluaran di kepala atau aplikasi catatan; jarang mengecek saldo total.           | Mengetahui gambaran utuh finansialnya dalam sekali lihat, membatasi pengeluaran bulanan agar gaji tidak habis sebelum akhir bulan.                 |
| **Individu yang rajin Menabung/Investor Pemula**  | Memiliki rekening tabungan berjangka, emas, atau reksadana; mengecek return secara manual; bingung menghitung pertumbuhan jangka panjang. | Melacak portofolio+tabungan dalam satu tempat, melihat proyeksi investasi (nominal vs daya beli riil), dan menambah disiplin menabung otomatis.    |
| **Pekerja Lepas / Gaji Tidak Tetap**              | Penghasilan tidak menentu tiap bulan; sulit membuat patokan anggaran; sering kekurangan uang di minggu-minggu akhir.                      | Mengatur anggaran per kategori dengan batas yang fleksibel, memantau arus kas bulan berjalan, dan menyisihkan dana saat penghasilan sedang banyak. |
| **Pasangan yang mengelola keuangan rumah tangga** | Saling menyampaikan pengeluaran secara verbal; tidak ada satu sumber kebenaran; terjadi selisih catatan.                                  | Memiliki satu catatan bersama yang akurat, rekap bulanan yang bisa diekspor untuk dievaluasi, dan target tabungan bersama yang terukur.            |
| **Pencari ketenangan finansial (usia 45+)***      | Tidak paham teknologi rumit; takut salah input; ingin angka besar terbaca jelas dan nyaman di mata.                                       | Mencatat dan membaca keuangan dengan cara sesederhana mungkin; mode terang/gelap dan tampilan angka besar yang ramah.                              |

_\*Segmen ini menjadi prioritas pendamping (onboarding dibantu), bukan target utama rilis perdana._

---

**1.4. Nilai Bisnis & Keunggulan (Value Proposition)**

Berbeda dari mencatat manual (buku/kertas) atau aplikasi catatan biasa, UangKu memberi keunggulan nyata:

- **Total kekayaan terlihat dalam sekali pandang** — semua rekening lintas mata uang otomatis dikonversi ke satu mata uang utama, tanpa perhitungan manual.
- **Hemat waktu mencatat & menghitung ± 70%** — pembukuan, konversi kurs, akumulasi bunga, dan penghitungan anggaran dilakukan otomatis; pengguna hanya memasukkan transaksi.
- **Menanamkan disiplin menabung tanpa berpikir** — sisa anggaran yang tidak terpakai di akhir bulan otomatis disisihkan ke rekening tabungan (Auto-Sweep).
- **Mencegah pembengkakan dengan peringatan dini** — aplikasi memperingatkan saat anggaran kategori sudah terpakai 85% atau terlampaui, sehingga pengeluaran bisa dikoreksi sebelum menyesal.
- **Bisa diakses dari mana saja tanpa instalasi rumit** — cukup buka melalui peramban di ponsel, tablet, maupun komputer; data terkirim otomatis di perangkat yang sama.
- **Rekap bulanan siap lapor** — laporan pemasukan, pengeluaran, dan rasio tabungan per bulan dapat diekspor menjadi dokumen cetak/PDF untuk evaluasi sendiri atau bersama pasangan.
- **Privasi terjaga** — mode privasi menyamarkan seluruh nominal kapan saja (klik satu tombol), sehingga aman saat melihat saldo di ruang publik.
- **Ramah untuk beragam mata uang** — mendukung IDR, USD, EUR, SGD, JPY, GBP, dan MYR dengan kurs yang diperbarui dari sumber resmi Euro Central Bank.

---

---

### 2. Sasaran & Tolok Ukur Keberhasilan (Goals & Metrics)

**2.1. Tujuan Utama Produk (Business Goals)**

1. **Membangun kebiasaan mencatat keuangan secara rutin** — menjadikan UangKu aplikasi "catatan kas" harian utama bagi pengguna ritel, ditandai dengan tingginya pengguna yang kembali membuka aplikasi setiap bulan.
2. **Mendorong kebiasaan menabung dan berinvestasi** — meningkatkan rasio tabungan pengguna lewat fitur anggaran berbatas, Auto-Sweep, dan simulasi investasi, sebagai dasar monetisasi berkelanjutan.
3. **Membuktikan landasan untuk ekspansi** — meluncurkan versi stabil dan mendapatkan data pemakaian nyata (retensi + rekomendasi pengguna) sebagai modal ekspansi ke segmen UMKM/bisnis dan fitur berbayar.

---

**2.2. Indikator Keberhasilan Terukur (Success KPIs)**

| Kategori                | Metrik                                             | Target (Evaluasi 30 hari) | Target (Evaluasi 90 hari) |
| ----------------------- | -------------------------------------------------- | ------------------------- | ------------------------- |
| **Adopsi**              | Jumlah pengguna terdaftar aktif (DAU)              | 100 pengguna              | 1.000 pengguna            |
| **Adopsi**              | Retensi pengguna (kembali dalam 30 hari)           | 40%                       | 60%                       |
| **Adopsi**              | Rata-rata transaksi dicatat per pengguna/bulan     | 15 transaksi              | 25 transaksi              |
| **Kepuasan**            | Skor kepuasan pengguna (CSAT, skala 1–5)           | ≥ 4,0                     | ≥ 4,5                     |
| **Kepuasan**            | Skor rekomendasi pengguna (NPS)                    | +20                       | +40                       |
| **Finansial/Efisiensi** | Peningkatan rasio tabungan rata-rata pengguna      | +5 poin persentase        | +10 poin persentase       |
| **Finansial/Efisiensi** | Pengguna aktif menggunakan fitur Auto-Sweep/Budget | 30% pengguna aktif        | 50% pengguna aktif        |
| **Finansial/Efisiensi** | Pengguna yang mengekspor Rekap Bulanan (PDF)       | 5% pengguna aktif/bulan   | 15% pengguna aktif/bulan  |

_Catatan: keseluruhan target dievaluasi pada 30 hari dan 90 hari pasca-rilis perdana._

---

---

### 3. Cakupan Produk & Batasan (Scope Management)

**3.1. Fitur Rilis Perdana (Fase 1 / MVP)**

- **Fitur Pendaftaran & Masuk** — membuat akun baru dan masuk kembali ke akun yang sama berikutnya.
- **Fitur Catat Transaksi (Tambah Pemasukan / Pengeluaran / Transfer)** — mencatat nominal, rekening, kategori, tanggal, dan keterangan dalam satu langkah cepat.
- **Fitur Dashboard Ringkasan Kekayaan** — menampilkan total kekayaan, saldo rekening utama, total tabungan, dan portofolio investasi, plus grafik arus kas 7 hari dan pengeluaran per kategori.
- **Fitur Riwayat Transaksi** — melihat, memfilter (bulan, tipe, kategori, rekening), mencari, dan menghapus transaksi.
- **Fitur Kelola Rekening (Multi-Mata Uang)** — menambah, mengedit, dan menghapus rekening; melihat nilai tukar kurs terkini; total kekayaan otomatis dikonversi ke satu mata uang utama.
- **Fitur Anggaran (Budget) Harian/Bulanan/Tahunan** — menetapkan batas belanja per kategori dengan peringatan otomatis saat mendekati atau melewati batas.
- **Fitur Bunga Tabungan Harian** — bunga dihitung dan dicatat ke saldo tabungan setiap hari secara otomatis.
- **Fitur Auto-Sweep Akhir Bulan** — sisa anggaran bulanan yang tidak terpakai otomatis dipindahkan ke rekening tabungan tujuan.
- **Fitur Simulasi Investasi** — memproyeksikan pertumbuhan modal dengan parameter modal awal, setoran bulanan, return, jangka waktu, dan inflasi (nilai nominal vs riil).
- **Fitur Rekap Bulanan + Ekspor Laporan** — ringkasan pemasukan, pengeluaran, rasio tabungan, rincian per kategori, dan transaksi; dapat dicetak/diekspor menjadi PDF.
- **Fitur Mode Gelap/Terang** — pilihan tampilan yang nyaman sesuai kebiasaan dan kondisi pencahayaan pengguna.
- **Fitur Mode Privasi** — menyamarkan semua nominal di layar saat dibutuhkan (misal di tempat umum).
- **Fitur Pemilihan Mata Uang Utama** — pengguna memilih mata uang tampilan utama (IDR, USD, EUR, SGD, JPY, GBP, MYR).

---

**3.2. Rencana Pengembangan Masa Depan (Future Phases)**

- **Sinkronisasi multi-perangkat & pencadangan cloud** — data dapat diakses dari perangkat mana pun dan tidak hilang saat ganti gadget. _Ditunda: memerlukan manajemen akun berbasis server, autentikasi, dan infrastruktur penyimpanan aman._
- **Impor otomatis dari rekening bank / e-wallet (Open Banking)** — transaksi bank masuk otomatis tanpa mengetik manual. _Ditunda: membutuhkan perizinan penyedia data bank dan kerja sama resmi._
- **Notifikasi WhatsApp / email** — pengingat saat anggaran hampir habis atau rekap bulanan siap dibaca. _Ditunda: integrasi kanal pesan dan persetujuan pengguna (opt-in)._
- **Kolaborasi berbagi catatan (pasangan/keluarga)** — dua orang mengelola satu buku kas bersama. _Ditunda: kompleksitas izin akses dan pembagian peran._
- **Perencanaan pensiun dan simulasi pinjaman** — tools lanjutan perencanaan keuangan jangka panjang. _Ditunda: menunggu validasi kebutuhan pengguna pada versi pertama._
- **Ekspansi segmen UMKM / kasir usaha kecil** — fitur pencatatan usaha, pembelian stok, dan laporan pajak sederhana. _Ditunda: segmen berbeda sehingga perlu studi khusus; fokus rilis pertama tetap ritel._

---

**3.3. Hal yang Tidak Termasuk (Out of Scope)**

- UangKu **tidak** melakukan pemindahan uang sungguhan, pembayaran, atau transaksi bank asli — semua nilai bersifat pencatatan pribadi.
- UangKu **tidak** menyediakan jasa investasi, saran jual-beli saham, atau rekomendasi produk keuangan; simulasi investasi murni bersifat edukatif/taksiran, bukan jaminan hasil.
- UangKu **tidak** terhubung langsung ke rekening bank atau e-wallet sebagai sumber data otomatis pada rilis pertama; semua transaksi dimasukkan oleh pengguna.
- UangKu **tidak** menjamin keamanan dana atau menjadi pihak penyimpan dana — seluruh saldo ditampilkan adalah angka catatan.
- UangKu **tidak** menyediakan layanan berbagi catatan antar beberapa pengguna untuk saat ini.

---

---

### 4. Alur Perjalanan Pengguna (User Journey & Experience)

**4.1. Skenario Penggunaan Nyata (End-to-End Story)**

**Cerita "Membangun Kebiasaan Menabung" — pengguna bernama Rina, karyawan kantoran:**

1. Rina membuka UangKu dari peramban ponselnya dan melihat halaman masuk. Ia menekan tab "Daftar", lalu mengisi nama pengguna dan kata sandi, kemudian akun langsung aktif.
2. Setelah masuk, Rina melihat halaman utama (Dashboard) yang menyapa namanya, berikut 4 kartu utama: Total Kekayaan, Saldo Rekening Utama, Total Tabungan, dan Portofolio Investasi.
3. Rina menekan tombol **"Tambah Transaksi"** di kanan atas. Ia memilih "Pengeluaran", memasukkan nominal, memilih rekening dan kategori (mis. "Makanan"), lalu menekan **"Simpan"**. Aplikasi langsung memperbarui saldo dan menampilkan notifikasi sukses.
4. Rina masuk ke halaman **Budget**, menetapkan batas bulanan untuk kategori "Makanan" sebesar Rp 3.000.000 dan mengarahkan sisa dana otomatis ke rekening "Tabungan Emas".
5. Di pertengahan bulan, saat pengeluaran Makanan sudah 85% dari batas, Rina menerima peringatan kecil bahwa anggarannya hampir habis — ia jadi lebih hati-hati.
6. Setiap hari, aplikasi otomatis menambahkan bunga kecil ke rekening tabungan Rina tanpa perlu ia lakukan apa pun.
7. Di akhir bulan, sisa anggaran Makanan otomatis "disapu" ke rekening Tabungan Emas (Auto-Sweep). Rina kembali melihat Dashboard dan mendapati total tabungannya naik.
8. Penasaran dengan masa depannya, Rina membuka **Simulasi Investasi**, memasukkan modal awal, setoran bulanan, dan jangka waktu 15 tahun. Ia melihat kurva nilai nominal (kotor) vs nilai riil (setelah inflasi) lalu memutuskan menambah setoran bulanannya.
9. Sebelum tidur, Rina membuka **Rekap Bulanan**, melihat ringkasan pemasukan/pengeluaran serta rasio tabungan, lalu menekan **"Ekspor PDF"** untuk menyimpan laporan bulanannya.

---

**4.2. Panduan Tampilan Visual (Wireframe & Visual Concepts)**

Berikut sketsa kasar tampilan utama. Kotak mewakili layar; ikon/teks menunjukkan fungsi tombol.

```
┌──────────────────────────────────────────────────┐
│  Halaman MASUK / DAFTAR                          │
│                                                  │
│              ⟦ Emas ⟧  UangKu                    │
│         Personal Finance & Wealth Management     │
│                                                  │
│          ┌──────┬───────┐                        │
│          │ Masuk│ Daftar│  ← tab pilihan         │
│          └──────┴───────┘                        │
│            Nama Pengguna  [________________]      │
│            Kata Sandi     [________________]      │
│            ┌────────────────────────────┐        │
│            │      [ Masuk ]  (tombol emas)│        │
│            └────────────────────────────┘        │
│            ⚡ Akun demo: demo / demo              │
└──────────────────────────────────────────────────┘
```

```
┌──────────┬───────────────────────────────────────┐
│ DASHBOARD│  Selamat pagi, Rina.        [IDR ▼]  │
│          │  Berikut ringkasan bulan ini  👁 [🌙]│
│ ──────── │      [➕ Tambah Transaksi]            │
│ 🏠 Home  │ ┌──────────┬──────────┬──────────┬──┐ │
│ 🧾 Trans. │ │Total     │Rek. Utama│Tabungan  │Inv│ │
│ 👛 Rek.  │ │Kekayaan  │Rp...     │Rp...     │Rp │ │
│ 📊 Budget│ └──────────┴──────────┴──────────┴──┘ │
│ 📈 Simul. │ ┌─ Grafik Arus Kas ─┐ ┌─ Pie Kategori│ │
│ 📄 Rekap │ │  (7 hari)          │ │ (per kategori)│ │
│ ──────── │ └────────────────────┘ └─────────────┘ │
│ ↺ Reset  │  Transaksi Terbaru     | Anggaran      │
│ [DW] demo│  (daftar singkat)      | (progress bar)│
└──────────┴───────────────────────────────────────┘
   (Tombol ikon: 👁=samarkan saldo · 🌙=mode gelap/terang)
```

```
┌──────────────────────────────────────────────────┐
│  TRANSACTIONS                    [➕ Tambah]     │
│  ┌ Pemasukan ┐ ┌ Pengeluaran ┐ ┌ Selisih ┐      │
│  ◀ [Bulan] ▶   [Semua tipe][Semua kat.][Cari...] │
│  ┌────────────────────────────────────────────┐  │
│  │  🍜 Makan siang    Makanan   Saldo   −Rp84rb │ │
│  │  💼 Gaji bulanan   Gaji      Rek Ut   +Rp12jt│ │
│  │  💱 Transfer       —         —         Rp1jt │ │
│  │  ... [🗑 tombol hapus di tiap baris]         │ │
│  └────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────┘

  Modal "Tambah Transaksi" (muncul saat tombol ➕ ditekan):
  ┌──────────────────────────────┐
  │  [👆Pengeluaran][Pemasukan][↔Transfer]  ← 3 tab│
  │  Nominal   [___________]                     │
  │  Rekening  [Rek. Utama ▼] Kategori [Makanan ▼]│
  │  Tanggal   [16/08/2026] Keterangan [________] │
  │           [Batal]  [✓ Simpan]                │
  └──────────────────────────────┘
```

```
┌──────────────────────────────────────────────────┐
│  BUDGET   ┌ Auto-Sweep Akhir Bulan ┐ ┌ Bunga   │
│ ┌ Anggaran Kategori ────────────┐ │ │Tabungan  │
│ │ 🍜 Makanan  terpakai Rp2,4jt  │ │ │ Harian   │
│ │ ██████████░░░░░░ 80%          │ │ │ 24.5% p.a│
│ │  Harian ▓  Bulanan ▓  Tahunan ▓ │ │ [Simulasi]│
│ │ 🚗 Transportasi ...             │ │ │          │
│ │ [➕ Atur Budget Baru]            │ │ │          │
│ └────────────────────────────────┘ └──────────┘ │
└──────────────────────────────────────────────────┘
```

```
┌──────────────────────────────────────────────────┐
│  REKAP BULANAN                [📄 Ekspor PDF]    │
│  ◀  Agustus 2026  ▶                              │
│  Saldo bersih bulan ini                           │
│          +Rp 3.250.000  (angka besar)             │
│  [⬇ Pemasukan Rp...] [⬆ Pengeluaran Rp...] [💾 45%]│
│  ├ Pengeluaran per Kategori ┤ ├ Transaksi bulan ┤ │
│  │ Makanan ██████ 40%       │ │ (daftar lengkap) │
│  │ Transport ████ 25%       │ │                  │
│  └──────────────────────────┘ └──────────────────┘ │
│   (Setelah "Ekspor PDF": muncul tampilan cetak     │
│    rapi → pilih "Save as PDF" pada menu cetak)     │
└──────────────────────────────────────────────────┘
```

```
┌──────────────────────────────────────────────────┐
│  SIMULASI INVESTASI                               │
│ ┌ Parameter ──────────┐   ┌ Grafik Proyeksi ───┐ │
│ │ Modal Awal [Rp25jt] │   │   ── Nominal (kotor)│ │
│ │ Setoran bin [Rp2jt] │   │   - - Riil (daya    │ │
│ │ Return [=========]10%│   │          beli)      │ │
│ │ Jangka   [=======]15th│  │ (naik perlahan,    │ │
│ │ Inflasi  [====] 4%   │   │  garis riil di bawah│ │
│ │ ─ Total Setoran ...  │   │  garis nominal)     │ │
│ │ ─ Nilai Nominal ...  │   └────────────────────┘ │
│ │ ─ Nilai Riil ...    │                          │
│ └─────────────────────┘                          │
└──────────────────────────────────────────────────┘
```

---

---

### 5. Dampak Operasional, Risiko, & Jadwal Rilis

**5.1. Kebutuhan Kesiapan Operasional (Operational Readiness)**

| Tim                                       | Yang Harus Disiapkan Sebelum Peluncuran                                                                                                                       |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Customer Service / Dukungan**           | Panduan FAQ kendala umum: lupa kata sandi, cara menambah rekening, cara melihat rekap, dan pertanyaan "apakah data saya aman?".                               |
| **Tim Pemasaran**                         | Materi cerita pengguna (misal skenario "Rina" pada 4.1), tangkapan layar tampilan, dan pesan nilai unggulan untuk media sosial.                               |
| **Tim Produk/Desain**                     | Gambaran visual lengkap semua halaman + pesan notifikasi yang konsisten agar pengalaman antar kanal seragam.                                                  |
| **Tim Legal & Kepatuhan**                 | Persetujuan syarat & ketentuan dan kebijakan privasi, termasuk pernyataan bahwa aplikasi bukan penyedia jasa keuangan berizin dan simulasi bersifat edukatif. |
| **Tim Analitik**                          | Daftar metrik yang dicatat sejak hari pertama (jumlah pengguna, transaksi/bulan, penggunaan fitur, retensi) agar evaluasi 30/90 hari dapat dihitung.          |
| **Tim Dukungan Teknis (helpdesk ringan)** | Kontak atau kanal laporan masalah agar keluhan pengguna ditangani cepat dan tidak berubah menjadi ulasan negatif.                                             |

---

**5.2. Analisis Risiko Bisnis & Mitigasi**

| Risiko                                                                                                                           | Mitigasi                                                                                                                                                                                                                                  |
| -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _Risiko:_ Pengguna berhenti mencatat setelah beberapa hari (kebiasaan tidak bertahan), sehingga data dan nilai aplikasi menurun. | _Mitigasi:_ Fitur peringatan anggaran, Auto-Sweep, dan bunga harian memberi "hadiah kecil" yang membuat pengguna kembali. Sediakan pengingat lembut serta alur pendaftaran yang sudah berisi contoh data agar langsung terasa manfaatnya. |
| _Risiko:_ Pengguna salah mengartikan saldo/kurs sebagai uang asli yang dikelola aplikasi, lalu komplain saat angka berubah.      | _Mitigasi:_ Komunikasi jelas di halaman masuk dan catatan kecil bahwa semua angka adalah pencatatan pribadi; kurs bersumber resmi (ECB) dengan penanda sumber pada layar rekening.                                                        |
| _Risiko:_ Pengguna lanjut usia merasa fitur terlalu banyak dan justru menyerah.                                                  | _Mitigasi:_ Menu utama hanya 6 bagian dengan ikon besar; mode tampilan terang; sediakan panduan singkat dan dukungan bantuan manual.                                                                                                      |
| _Risiko:_ Simulasi investasi dianggap sebagai jaminan keuntungan, menimbulkan ekspektasi keliru.                                 | _Mitigasi:_ Sisipkan catatan "estimasi/edukasi, bukan jaminan hasil" di halaman Simulasi; hindari bahasa jualan berlebihan pada hasil proyeksi.                                                                                           |
| _Risiko:_ Kekhawatiran privasi — pengguna takut saldo terlihat atau datanya tidak aman.                                          | _Mitigasi:_ Mode privasi dengan satu klik; jelaskan kebijakan data dalam bahasa sederhana; pada versi pertama, data tersimpan di perangkat pengguna sendiri sehingga tidak diunggah ke server.                                            |
| _Risiko:_ Kurs mata uang gagal diperbarui saat tidak ada internet, menampilkan angka yang berbeda dari bank.                     | _Mitigasi:_ Aplikasi memakai kurs cadangan statis kala offline, plus penanda sumber kurs sehingga pengguna memahami ini perkiraan tampilan, bukan nilai transaksi.                                                                        |
| _Risiko:_ Pengguna salah input (nominal terbalik, rekening keliru) dan tidak tahu cara memperbaikinya.                           | _Mitigasi:_ Transaksi dapat dihapus dengan satu tombol yang jelas; alur konfirmasi sebelum menghapus; notifikasi "berhasil" setelah setiap penyimpanan.                                                                                   |

---

**5.3. Jadwal Peluncuran (High-Level Timeline & Milestones)**

| Tahap                        | Target Waktu                               | Milestone Bisnis                                                                                                                 |
| ---------------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| **Minggu 1–2**               | Finalisasi Desain & Uji Konsep             | Memberikan demo kepada 10–20 calon pengguna; mengumpulkan umpan balik dan menyepakati daftar fitur MVP yang final.               |
| **Minggu 3–4**               | Pengujian Terbatas (_Internal Alpha_)      | Tim internal dan kelompok kecil memakai aplikasi setiap hari; memastikan alur catat transaksi, budget, dan rekap berjalan mulus. |
| **Minggu 5**                 | Pelatihan Tim CS & Marketing               | CS siap menjawab FAQ; tim marketing memiliki materi peluncuran dan skenario cerita pengguna.                                     |
| **Minggu 6**                 | Peluncuran Publik Terbatas (_Beta Launch_) | Aplikasi diakses oleh publik pertama kali; pengumpulan data pemakaian dimulai untuk evaluasi 30 hari.                            |
| **Hari 30 & 90 pasca-rilis** | Evaluasi Kinerja                           | Menghitung seluruh KPI pada bagian 2.2 dan memutuskan fitur lanjutan untuk fase berikutnya.                                      |

---

_Dokumen ini hidup — perbarui seiring perubahan keputusan produk dan hasil evaluasi.  
Terakhir diperbarui: Agustus 2026_
