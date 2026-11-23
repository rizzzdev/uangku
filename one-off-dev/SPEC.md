# 📌 Project Spec: UangKu (Personal Finance & Budget Allocation Tool)

## 1. Problem Statement & Core Job-To-Be-Done

- **Target Pengguna & Role**: Single User (Personal finance management dengan proteksi autentikasi personal via `/auth/login` & session cookie).
- **Masalah Utama**:
  - Pencatatan manual di kertas (seperti alokasi budget bulanan, pos wajib vs opsional, serta utang berjalan) sangat rentan hilang, sulit dianalisis, dan tidak memiliki tracking real-time terhadap sisa kuota pos pengeluaran.
  - Ketiadaan pencatatan riwayat transaksi harian yang terintegrasi langsung dengan kuota anggaran dan bukti struk/nota digital.
  - Prototipe awal mengandung fitur bloat yang belum dibutuhkan (multi-mata uang dan simulasi investasi) yang mengaburkan fokus operasional harian.
- **Core Job-To-Be-Done**:
  > _"Software ini dibuat agar Pengguna dapat merencanakan alokasi anggaran bulanan (Pemasukan Tetap/Variabel & Pengeluaran Wajib/Opsional), mencatat transaksi harian lengkap dengan upload bukti struk terkompresi otomatis (.webp via Sharp), serta memantau kuota anggaran dan sisa utang berjalan secara real-time melalui antarmuka utilitarian mobile-first yang bersih dan anti-bloat."_

---

## 2. Route Architecture & Navigation Layout

Pola rute menggunakan rute eksplisit statis tanpa dynamic parameter `[role]`:

- **Autentikasi**:
  - `/auth/login`: Form autentikasi kredensial pengguna (Username & Password).
  - `/auth/logout`: Server action untuk invalidasi sesi dan pembersihan cookie.
- **Menu Operasional Utama**:
  - `/dashboard`: Tampilan metrik kekayaan bersih (_Net Worth_), ringkasan cashflow bulan berjalan, visualisasi progres pos wajib vs opsional, kartu ringkasan utang berjalan, dan tombol _Quick Add Transaction_.
  - `/budgets`: Pengaturan periode anggaran bulanan (`YYYY-MM`), penetapan target income (Fix & Potensi), serta alokasi nominal per kategori (Wajib & Opsional).
  - `/transactions`: Tabel & daftar transaksi dengan pagination (limit 20), filter (periode, jenis, kategori, rekening), pencarian deskripsi, dan modal form tambah/edit transaksi + upload bukti struk.
  - `/accounts`: Manajemen daftar rekening/dompet kas (Kas Tunai, Rekening Operasional, Tabungan).
  - `/debts`: Manajemen utang berjalan, pencatatan pinjaman, sisa saldo utang, jatuh tempo, serta pencatatan cicilan/pelunasan.
  - `/reports`: Rekapitulasi laporan bulanan, analisis realisasi vs anggaran, grafik proporsi pengeluaran, serta pemicu ekspor laporan/PDF.

---

## 3. Data Entities & Locked Prisma Schema Contract

> **KONTRAK TUNGGAL**: Blok kode Prisma Schema di bawah ini mengikat seluruh tahapan pengembangan berikutnya. Seluruh field waktu menggunakan UTC Timestamptz (`@db.Timestamptz(3)`), didukung soft delete (`deletedAt`), atribusi pelaku (`createdBy`, `updatedBy`, `deletedBy`), dan catatan Partial Unique Index.

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["driverAdapters"]
  binaryTargets   = ["native", "linux-musl-openssl-3.0.x"]
  output          = "../src/lib/db/generated"
}

// ==========================================
// ENUMS (Database: English, UI: Indonesian)
// ==========================================

enum IncomeType {
  FIXED        // Pemasukan Tetap (misal: Gaji)
  VARIABLE     // Pemasukan Variabel / Potensial (misal: Project, Jastip)
}

enum ExpenseCategoryType {
  MANDATORY    // Pengeluaran Wajib (Makan, Kost, Ortu, Bensin, Dana Darurat, Oli)
  OPTIONAL     // Pengeluaran Opsional (Buku, Reward, Jajan, Langganan AI, Donasi)
}

enum TransactionType {
  INCOME       // Pemasukan
  EXPENSE      // Pengeluaran
  TRANSFER     // Pindah Saldo Antar Rekening
  DEBT_PAYMENT // Pembayaran / Cicilan Utang
}

enum AccountType {
  CASH         // Dompet Tunai
  REGULAR      // Rekening Bank Operasional
  SAVINGS      // Rekening Tabungan / Dana Darurat
}

enum DebtStatus {
  UNPAID       // Belum Lunas
  PARTIAL      // Dicicil Sebagian
  PAID         // Lunas
}

enum TaskStatus {
  PENDING
  PROCESSING
  COMPLETED
  FAILED
}

// ==========================================
// MODELS
// ==========================================

model User {
  id           String    @id @default(uuid())
  username     String
  passwordHash String    @map("password_hash")
  fullName     String?   @map("full_name")
  theme        String    @default("dark")
  privacyMode  Boolean   @default(false) @map("privacy_mode")

  createdAt    DateTime  @default(now()) @map("created_at") @db.Timestamptz(3)
  updatedAt    DateTime  @updatedAt @map("updated_at") @db.Timestamptz(3)
  deletedAt    DateTime? @map("deleted_at") @db.Timestamptz(3)
  createdBy    String?   @map("created_by")
  updatedBy    String?   @map("updated_by")
  deletedBy    String?   @map("deleted_by")

  sessions     Session[]

  // Partial Unique Index:
  // CREATE UNIQUE INDEX users_username_active_idx ON users (username) WHERE deleted_at IS NULL;
  @@index([deletedAt])
  @@map("users")
}

model Session {
  id           String    @id @default(uuid())
  userId       String    @map("user_id")
  tokenHash    String    @map("token_hash")
  ipAddress    String?   @map("ip_address")
  userAgent    String?   @map("user_agent")
  expiresAt    DateTime  @map("expires_at") @db.Timestamptz(3)
  createdAt    DateTime  @default(now()) @map("created_at") @db.Timestamptz(3)

  user         User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([tokenHash])
  @@index([userId])
  @@map("sessions")
}

model Account {
  id               String        @id @default(uuid())
  name             String
  type             AccountType   @default(REGULAR)
  balance          Decimal       @default(0.00) @db.Decimal(14, 2)
  accountNumber    String?       @map("account_number")

  createdAt        DateTime      @default(now()) @map("created_at") @db.Timestamptz(3)
  updatedAt        DateTime      @updatedAt @map("updated_at") @db.Timestamptz(3)
  deletedAt        DateTime?     @map("deleted_at") @db.Timestamptz(3)
  createdBy        String?       @map("created_by")
  updatedBy        String?       @map("updated_by")
  deletedBy        String?       @map("deleted_by")

  transactions     Transaction[] @relation("AccountTransactions")
  transfersTo      Transaction[] @relation("TransferToAccount")

  @@index([deletedAt])
  @@map("accounts")
}

model BudgetPeriod {
  id               String             @id @default(uuid())
  periodKey        String             @map("period_key") // Format: "YYYY-MM" (misal: "2026-11")
  targetIncomeFix  Decimal            @default(0.00) @map("target_income_fix") @db.Decimal(14, 2)
  targetIncomePot  Decimal            @default(0.00) @map("target_income_pot") @db.Decimal(14, 2)
  notes            String?

  createdAt        DateTime           @default(now()) @map("created_at") @db.Timestamptz(3)
  updatedAt        DateTime           @updatedAt @map("updated_at") @db.Timestamptz(3)
  deletedAt        DateTime?          @map("deleted_at") @db.Timestamptz(3)
  createdBy        String?            @map("created_by")
  updatedBy        String?            @map("updated_by")
  deletedBy        String?            @map("deleted_by")

  allocations      BudgetAllocation[]

  // Partial Unique Index:
  // CREATE UNIQUE INDEX budget_periods_period_key_active_idx ON budget_periods (period_key) WHERE deleted_at IS NULL;
  @@index([deletedAt])
  @@map("budget_periods")
}

model BudgetCategory {
  id               String              @id @default(uuid())
  name             String              // misal: "Makan", "Kost", "Bensin", "Buku"
  categoryType     ExpenseCategoryType @default(MANDATORY) @map("category_type")
  iconName         String              @default("category") @map("icon_name")
  colorHex         String              @default("#C9A96A") @map("color_hex")

  createdAt        DateTime            @default(now()) @map("created_at") @db.Timestamptz(3)
  updatedAt        DateTime            @updatedAt @map("updated_at") @db.Timestamptz(3)
  deletedAt        DateTime?           @map("deleted_at") @db.Timestamptz(3)
  createdBy        String?             @map("created_by")
  updatedBy        String?             @map("updated_by")
  deletedBy        String?             @map("deleted_by")

  allocations      BudgetAllocation[]
  transactions     Transaction[]

  @@index([deletedAt])
  @@map("budget_categories")
}

model BudgetAllocation {
  id               String         @id @default(uuid())
  periodId         String         @map("period_id")
  categoryId       String         @map("category_id")
  allocatedAmount  Decimal        @map("allocated_amount") @db.Decimal(14, 2)

  createdAt        DateTime       @default(now()) @map("created_at") @db.Timestamptz(3)
  updatedAt        DateTime       @updatedAt @map("updated_at") @db.Timestamptz(3)
  deletedAt        DateTime?      @map("deleted_at") @db.Timestamptz(3)
  createdBy        String?        @map("created_by")
  updatedBy        String?        @map("updated_by")
  deletedBy        String?        @map("deleted_by")

  period           BudgetPeriod   @relation(fields: [periodId], references: [id], onDelete: Cascade)
  category         BudgetCategory @relation(fields: [categoryId], references: [id], onDelete: Cascade)

  // Partial Unique Index:
  // CREATE UNIQUE INDEX budget_allocations_period_category_active_idx ON budget_allocations (period_id, category_id) WHERE deleted_at IS NULL;
  @@index([periodId])
  @@index([categoryId])
  @@index([deletedAt])
  @@map("budget_allocations")
}

model Transaction {
  id               String          @id @default(uuid())
  accountId        String          @map("account_id")
  toAccountId      String?         @map("to_account_id")
  categoryId       String?         @map("category_id")
  debtRecordId     String?         @map("debt_record_id")
  type             TransactionType
  amount           Decimal         @db.Decimal(14, 2)
  transactionDate  DateTime        @map("transaction_date") @db.Timestamptz(3)
  description      String
  receiptPath      String?         @map("receipt_path") // Path lokal file .webp terkompresi

  createdAt        DateTime        @default(now()) @map("created_at") @db.Timestamptz(3)
  updatedAt        DateTime        @updatedAt @map("updated_at") @db.Timestamptz(3)
  deletedAt        DateTime?       @map("deleted_at") @db.Timestamptz(3)
  createdBy        String?         @map("created_by")
  updatedBy        String?         @map("updated_by")
  deletedBy        String?         @map("deleted_by")

  account          Account         @relation("AccountTransactions", fields: [accountId], references: [id])
  toAccount        Account?        @relation("TransferToAccount", fields: [toAccountId], references: [id])
  category         BudgetCategory? @relation(fields: [categoryId], references: [id])
  debtRecord       DebtRecord?     @relation(fields: [debtRecordId], references: [id])

  @@index([transactionDate])
  @@index([accountId])
  @@index([categoryId])
  @@index([debtRecordId])
  @@index([deletedAt])
  @@map("transactions")
}

model DebtRecord {
  id               String          @id @default(uuid())
  creditorName     String          @map("creditor_name")
  principalAmount  Decimal         @map("principal_amount") @db.Decimal(14, 2)
  remainingAmount  Decimal         @map("remaining_amount") @db.Decimal(14, 2)
  dueDate          DateTime?       @map("due_date") @db.Timestamptz(3)
  status           DebtStatus      @default(UNPAID)
  notes            String?

  createdAt        DateTime        @default(now()) @map("created_at") @db.Timestamptz(3)
  updatedAt        DateTime        @updatedAt @map("updated_at") @db.Timestamptz(3)
  deletedAt        DateTime?       @map("deleted_at") @db.Timestamptz(3)
  createdBy        String?         @map("created_by")
  updatedBy        String?         @map("updated_by")
  deletedBy        String?         @map("deleted_by")

  payments         Transaction[]

  @@index([status])
  @@index([deletedAt])
  @@map("debt_records")
}

model AsyncTaskJob {
  id               String          @id @default(uuid())
  jobType          String          @map("job_type")
  status           TaskStatus      @default(PENDING)
  progressPercent  Int             @default(0) @map("progress_percent")
  resultPayload    Json?           @map("result_payload")
  errorMessage     String?         @map("error_message")

  createdAt        DateTime        @default(now()) @map("created_at") @db.Timestamptz(3)
  updatedAt        DateTime        @updatedAt @map("updated_at") @db.Timestamptz(3)
  deletedAt        DateTime?       @map("deleted_at") @db.Timestamptz(3)
  createdBy        String?         @map("created_by")
  updatedBy        String?         @map("updated_by")
  deletedBy        String?         @map("deleted_by")

  @@index([status])
  @@index([deletedAt])
  @@map("async_task_jobs")
}
```

---

## 4. Search, Filter & Pagination Specifications

- **Pencarian (Searchable)**:
  - `Transaction`: `description` (case-insensitive substring match).
  - `DebtRecord`: `creditorName`, `notes`.
- **Penyaringan (Filterable)**:
  - `Transaction`: `transactionDate` (range tanggal atau bulan `YYYY-MM`), `categoryId`, `type` (`INCOME`, `EXPENSE`, `TRANSFER`, `DEBT_PAYMENT`), `accountId`.
  - `DebtRecord`: `status` (`UNPAID`, `PARTIAL`, `PAID`).
  - `BudgetAllocation`: `periodId`.
- **Pagination Defaults**:
  - `page`: 1
  - `limit`: 20 transaksi per halaman.
  - Sorting default: `transactionDate DESC`, `createdAt DESC`.

---

## 5. Async Tasks & Upload Specifications

- **Task Lifecycle (`TaskLifecyclePort`)**:
  - Digunakan untuk proses kalkulasi agregasi kompleks dan penyusunan ekspor file rekapan bulanan yang berpotensi berjalan >3 detik.
  - Status progression: `PENDING` ➔ `PROCESSING` ➔ `COMPLETED` / `FAILED`.
- **File Upload & Image Compression (`FileStoragePort`)**:
  - Jenis File: Gambar bukti struk/nota/transfer (`image/jpeg`, `image/png`, `image/webp`).
  - Ukuran Maksimal Input: 5MB per upload.
  - Pipeline Kompresi via modul `sharp`:
    1. Validasi MIME type dan buffer file.
    2. Resize max width 1200px (mempertahankan aspect ratio).
    3. Konversi format ke `.webp` dengan quality setting 80.
    4. Simpan ke direktori storage lokal: `/app/uploads/receipts/`.

---

## 6. Threat Model & OWASP Defense

- **Bcrypt Cost Factor 12**: Hashing password menggunakan library `bcrypt` dan `@types/bcrypt`.
- **Zero-Credential Echo**: Pesan kesalahan autentikasi bersifat generik (_"Username atau password tidak valid"_). Sistem dilarang mengembalikan input password atau username pada respon error.
- **Secure Session Management**: Session cookie bertipe `HttpOnly`, `SameSite=Lax`, dan `Secure` (saat berjalan di atas HTTPS/reverse proxy).
- **Input Sanitization & Decimal Precision**: Seluruh operasi numerik mata uang dihitung menggunakan tipe `Decimal` tanpa konversi `float` di sisi server untuk mencegah precision loss.

---

## 7. Isolated Database Configuration

- **Database URL (Terisolasi)**:
  - Environment variable: `DATABASE_URL="postgresql://user:pass@host:5432/app_uangku_db"`
- **Redis Cache/Worker URL (Opsional/Tersedia)**:
  - Environment variable: `REDIS_URL="redis://host:6379/0"`

---

## 8. Meaningful Naming Dictionary

- `budgetPeriods`: Daftar periode anggaran bulanan (DILARANG: `bp`, `periods`).
- `budgetAllocations`: Alokasi kuota per pos anggaran (DILARANG: `allocs`, `ba`).
- `debtRecords`: Daftar pencatatan utang (DILARANG: `debts_list`, `d`).
- `transactions`: Daftar entitas transaksi kas (DILARANG: `txs`, `t`).
- `isSubmittingTransaction`: State loading saat pengguna menyimpan transaksi baru.
- `isExportingReport`: State proses pembuatan rekapan bulanan.
- `privacyMode`: Boolean penentu apakah angka saldo disamarkan (blur) di UI.

---

## 9. Definition of Done (DoD) Stage 1

- [x] Dokumen `one-off-dev/SPEC.md` terkunci dengan seluruh entitas dan blok kode `schema.prisma` lengkap & valid 100%.
- [x] Seluruh field unik memiliki catatan Partial Unique Index `WHERE deleted_at IS NULL`.
- [x] Dokumen `one-off-dev/STATUS.md` terinisialisasi dengan Continuity Ledger 5 tahap dan Port Parity Registry.
