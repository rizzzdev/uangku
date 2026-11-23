# PRD Teknis — UangKu

> **Produk:** UangKu — Personal Finance & Wealth Management
> **Target Arsitektur:** SvelteKit (Frontend) + Express (Backend) + PostgreSQL + Prisma
> **Pembaca:** Para pengembang, Tech Lead, DevOps, dan agen LLM
> **Status:** Draft v1.0 · Agustus 2026
> **Acuan:** `prd-non-tech.md` (bisnis), `design.md`, `ui-architecture.md`, `ui-reference.md`, `index.html` (prototipe)

---

### 1. System Context, Tech Stack, & File Blueprint

**1.1. Tech Stack Definition**

| Lapisan             | Pilihan                                                  | Versi                   | Catatan                                                                              |
| ------------------- | -------------------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------ |
| **Frontend**        | SvelteKit (App Router / file-based)                      | 2.x (Svelte 5, Runes)   | Rendering server + client; struktur dirutekan pada `src/routes/`                     |
| **UI Language**     | TypeScript                                               | ≥ 5.4                   | Strict mode; runes `$state`/`$props`/`$derived`                                      |
| **Styling**         | Tailwind CSS                                             | v4 (CSS-first `@theme`) | Tidak memakai `tailwind.config.js`; token di `src/app.css` (lihat `ui-reference.md`) |
| **Fonts/Icons**     | Google Fonts (Fraunces + Inter), Material Icons          | —                       | Dimuat di `src/app.html`                                                             |
| **Charting**        | Chart.js                                                 | 4.4.x                   | Dibungkus komponen di `src/lib/charts/`                                              |
| **Client State**    | Svelte `writable` stores (global) + Runes stores (fitur) | —                       | Pengganti Zustand; singleton per domain                                              |
| **Data Fetching**   | `fetch` + custom store adapter & SvelteKit `load()`      | —                       | Adapter pattern; fetch ke backend Express                                            |
| **Backend & API**   | Node.js + Express                                        | ^4.19 / Node ≥ 20       | REST; JSON; modular (modules-based)                                                  |
| **Database & ORM**  | PostgreSQL + Prisma ORM                                  | 16.x / ^5               | Prisma Migrate + Prisma Client                                                       |
| **Validation**      | Zod                                                      | ^3.23                   | Skema dishare frontend/backend (DRY)                                                 |
| **Auth & Session**  | `jose` (JWT) + `bcryptjs`/Argon2id + Cookie HTTP-only    | —                       | Tidak memakai third-party auth provider                                              |
| **Rate Limiting**   | `express-rate-limit`                                     | ^7                      | Per-user + per-IP pada `/api/v1/auth/*`                                              |
| **Background Jobs** | BullMQ (+ Redis)                                         | ^5                      | Worker Bunga Harian & Auto-Sweep akhir bulan                                         |
| **Currency Rates**  | Frankfurter (ECB)                                        | REST                    | Cekulasi di caching Redis + fallback statis                                          |
| **Testing**         | Vitest (unit) + Supertest (integration)                  | ^2                      | Business logic backend di-service layer (pure)                                       |

**Catatan DRY lintas-stack:** Skema Zod dan tipe TypeScript inti (`money`, `TxType`, `CurrencyCode`) diletakkan di **package bersama** (`packages/shared`) agar frontend SvelteKit dan backend Express mengimpor dari satu sumber — menghindari duplikasi definisi.

**1.2. Directory & File Blueprint**

Struktur workspace monorepo (pnpm workspaces):

```text
apps/
├── web/                          # ← SvelteKit Frontend (FEATURES-BASED)
│   └── src/
│       ├── routes/
│       │   ├── +layout.svelte            # Root: init theme + auth guard
│       │   ├── (auth)/
│       │   │   ├── +layout.svelte        # Centered layout (tanpa sidebar)
│       │   │   ├── login/+page.svelte
│       │   │   └── register/+page.svelte
│       │   └── (app)/                    # Protected (Sidebar + Topbar)
│       │       ├── +layout.svelte
│       │       ├── dashboard/+page.svelte
│       │       ├── transactions/+page.svelte
│       │       ├── accounts/+page.svelte
│       │       ├── budgets/+page.svelte
│       │       ├── simulator/+page.svelte
│       │       └── recap/
│       │           ├── +page.svelte
│       │           └── print/+page.svelte   # Responsive print-css
│       ├── lib/
│       │   ├── components/
│       │   │   ├── atoms/               # Button, Input, Dropdown, Badge, ...
│       │   │   ├── molecules/           # StatCard, Modal, ToastContainer, ...
│       │   │   └── organisms/           # Sidebar, Topbar, TransactionTable, ...
│       │   ├── features/                # ← FEATURES-BASED (per-domain)
│       │   │   ├── auth/                #   LoginForm, RegisterForm, auth.store.ts
│       │   │   ├── transactions/        #   QuickAddForm, FilterBar, transactions.store.ts
│       │   │   ├── accounts/            #   AccountCard, AccountFormModal, accounts.store.ts
│       │   │   ├── budgets/             #   BudgetCard, SweepCard, budgets.store.ts
│       │   │   ├── simulator/           #   InvestmentForm, SimulatorOutput, simulator.store.ts
│       │   │   └── recap/               #   RecapHero, CategoryBarChart, recap.store.ts
│       │   ├── charts/                  # AreaChart, DoughnutChart, LineChart, chartColors.ts
│       │   ├── stores/                  # user, theme, toast, rates (global singleton)
│       │   ├── utils/                   # money.ts, date.ts, budget.ts, rates.ts (pure)
│       │   └── data/                    # api.ts (REST client) + adapters
│       └── app.css                      # Tailwind v4 @theme + komponen kelas
│
├── api/                            # ← Express Backend (MODULES-BASED)
│   └── src/
│       ├── index.ts                # Entrypoint: init app + listen
│       ├── app.ts                  # Express app: middleware + mount routes
│       ├── config/
│       │   └── env.ts              # Zod-validated env (PORT, DATABASE_URL, JWT_SECRET)
│       ├── lib/
│       │   └── prisma.ts           # Prisma Client singleton (DRY)
│       ├── middlewares/
│       │   ├── authenticate.ts     # verifyJWT + attach req.user
│       │   ├── requireRole.ts      # RBAC (ADMIN)
│       │   ├── validate.ts         # Zod validator wrapper (RequestHandler factory)
│       │   ├── rateLimiter.ts      # express-rate-limit instances
│       │   └── errorHandler.ts     # Centralized error → JSON contract
│       ├── modules/
│       │   ├── auth/               # auth.controller.ts, auth.service.ts, auth.validation.ts, auth.routes.ts
│       │   ├── users/              # → profil, baseCurrency (di-lazy / optional)
│       │   ├── transactions/       # create, list (filter), delete
│       │   ├── accounts/           # CRUD + rate strip
│       │   ├── budgets/            # CRUD + threshold calc
│       │   ├── categories/         # sistem default + custom
│       │   ├── rates/              # proxy Frankfurter + cache
│       │   └── recap/              # agregasi bulanan (sum/category breakdown)
│       ├── jobs/
│       │   ├── dailyInterest.worker.ts   # BullMQ worker (0 1 * * *)
│       │   ├── autoSweep.worker.ts       # BullMQ worker (23 59 28-31 * *)
│       │   └── queues.ts                 # definisi queue + redis connection
│       ├── shared/                 # reap dari packages/shared
│       └── utils/                  # money.ts, date.ts, response.ts, error.ts
│
└── packages/
    └── shared/                    # Paket bersama (DRY lintas stack)
        ├── src/
        │   ├── validations/       # transaction.ts, auth.ts, account.ts, budget.ts (Zod)
        │   ├── constants.ts       # enum TxType, CurrencyCode, AccountType, kategori default
        │   └── types.ts           # type guard / shared interface
        └── package.json
```

**Aturan penempatan (SoC):**

| Kondisi                              | Lokasi                                                                      |
| ------------------------------------ | --------------------------------------------------------------------------- |
| Komponen reusable >1 fitur           | `apps/web/src/lib/components/{atoms,molecules,organisms}`                   |
| Komponen khusus 1 fitur              | `apps/web/src/lib/features/<fitur>/`                                        |
| Store lintas fitur (global)          | `apps/web/src/lib/stores/`                                                  |
| Store khusus fitur                   | `apps/web/src/lib/features/<fitur>/`                                        |
| Logika chart (lifecycle khusus)      | `apps/web/src/lib/charts/`                                                  |
| Endpoint REST domain                 | `apps/api/src/modules/<modul>/` (controller + service + validation + route) |
| Job terjadwal / background           | `apps/api/src/jobs/`                                                        |
| Skema Zod + konstanta + tipe bersama | `packages/shared/src/`                                                      |

---

### 2. Design Tokens, Layout Blueprints, & UI States

**2.1. Design Tokens & Styling Rules**

Semua token didefinisikan sekali di `apps/web/src/app.css` (Tailwind v4 `@theme`, **tidak ada** `tailwind.config.js`). Nilai detail mengikuti `ui-reference.md`; rekap token inti:

```css
@import 'tailwindcss';

@variant dark (&:where(.dark, .dark *));

@theme {
	/* ───── Warna Dark (default) ───── */
	--color-bg: #0b0b0d;
	--color-bg-soft: #101014;
	--color-surface: #15151a;
	--color-surface-2: #1b1b21;
	--color-border: rgba(255, 255, 255, 0.07);
	--color-border-strong: rgba(255, 255, 255, 0.14);
	--color-text: #f2f0ea;
	--color-text-dim: #8e8b96;
	--color-text-faint: #5e5b66;
	--color-accent: #c9a96a; /* aksen emas */
	--color-accent-strong: #dfc18a;
	--color-accent-soft: rgba(201, 169, 106, 0.12);
	--color-accent-glow: rgba(201, 169, 106, 0.22);
	--color-green: #6fcf97;
	--color-red: #e07a7a;
	--color-amber: #d9a65c;
	--color-green-soft: rgba(111, 207, 151, 0.12);
	--color-red-soft: rgba(224, 122, 122, 0.12);
	--color-amber-soft: rgba(217, 166, 92, 0.14);

	/* ───── Light Override ───── */
	/* :root:not(.dark) { --color-bg:#F5F3EE; --color-surface:#FFFFFF; ... } */

	/* ───── Shadows / Radius ───── */
	--shadow-card: 0 24px 70px rgba(0, 0, 0, 0.55);
	--shadow-card-sm: 0 8px 24px rgba(0, 0, 0, 0.35);
	--radius-card: 16px;
	--radius-button: 12px;
	--radius-input: 12px;
	--radius-pill: 99px;

	/* ───── Font ───── */
	--font-display: 'Fraunces', Georgia, serif;
	--font-body: 'Inter', system-ui, sans-serif;

	/* ───── Spacing (kelipatan 4) ───── */
	--spacing-card-pad: 24px; /* p-6  */
	--spacing-view: 32px; /* p-8  */
	--spacing-topbar: 20px; /* p-5  */
	--spacing-grid: 16px; /* gap-4 */
	--spacing-stack: 12px; /* gap-3 */
	--spacing-sidebar: 236px;

	/* ───── Z-Index ───── */
	--z-modal: 100;
	--z-toast: 200;
	--z-overlay: 50;
}
```

**Rules:**

- Gunakan kelas utilitas Tailwind langsung di template (`class="bg-accent text-text rounded-button"`). Jangan hardcoding hex di komponen (DRY §5.1 `design.md`).
- Font-display untuk angka besar & heading; font-body untuk UI/bacaan.
- Nominal selalu pakai class `money` (tabular-nums) + transisi; mode privasi = `filter: blur(9px)` pada `.privacy .money`.
- Animasi dengan easing `cubic-bezier(0.2, 0.8, 0.2, 1)` (token `--ease-out-soft`).

**2.2. Deterministic 4-State UI Matrix**

Setiap view/komponen data wajib menangani 4 state agar tidak pernah _blank_. Sebarkan komponen `<Skeleton>`/`<EmptyPlaceholder>`/`<Alert>` sebagai atom di `src/lib/components/atoms`.

| Komponen                               | Loading State                                                           | Empty State                                                                                 | Populated State                                                               | Error State                                                                             |
| -------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| **TransactionTable** (`/transactions`) | `<Skeleton/>` tabel 5 baris × 6 kolom; tombol filter disabled + spinner | `<EmptyPlaceholder icon="{InboxIcon}" title="Belum ada transaksi" desc="…" cta="Tambah" />` | Data table + filter (bulan/tipe/kategori/rekening/cari) + pagination 10/bulan | `<Alert variant="destructive">` "Gagal memuat data" + tombol **Retry** (re-fetch store) |
| **StatGrid / Dashboard**               | 4 × `<Skeleton class="h-28"/>` di grid-4                                | Memperlihatkan `Rp 0`/dash, bukan halaman kosong                                            | 4 StatCard berisi nilai + delta                                               | Banner error banner di atas grid + Retry                                                |
| **BudgetCard** (`/budgets`)            | 3 × `<Skeleton class="h-20 w-full"/>`                                   | `<EmptyPlaceholder icon="{PieChartIcon}" title="Belum ada budget" cta="Atur Budget Baru"/>` | BudgetCard list + progress bar ok/warn/over                                   | Banner + Retry (jaga auto-sweep state)                                                  |
| **RecapHero + CategoryBarChart**       | Skeleton hero `h-16` + bar `h-6` ×5                                     | "Tidak ada pengeluaran bulan ini"                                                           | Hero angka + chip rasio + bar kategori                                        | Banner + Retry; tombol Ekspor PDF disabled saat error                                   |
| **SimulatorOutput**                    | 3 × Skeleton `h-16` + chart skeleton `h-56`                             | Help state "Isi parameter di kiri" (sebelum input)                                          | 3 stat + LineChart nominal vs riil                                            | Banner + Retry                                                                          |
| **Chart (Area/Doughnut/Line)**         | Canvas container `h-[250px]` + Skeleton                                 | Chart kosong dengan label "Belum ada data" (jangan render Chart.js 0-data)                  | Chart dengan warna reaktif tema                                               | Fallback teks + tombol ulang                                                            |

Komponen pembantu:

```svelte
<!-- apps/web/src/lib/components/atoms/Skeleton.svelte -->
<div class="animate-pulse rounded-{radius} bg-surface-2 {...rest}"></div>

<!-- Where used as loading block -->
<div class="space-y-3">
  {#each Array(5) as _}
    <Skeleton class="h-12 w-full" />
  {/each}
</div>
```

---

### 3. Data Architecture & Database Schema

**3.1. Entity Relationships (ERD)**

```
User        (1) ──── (N) Account        onDelete: Cascade
User        (1) ──── (N) Category       onDelete: Cascade
User        (1) ──── (N) Budget         onDelete: Cascade
User        (1) ──── (N) Transaction    onDelete: Cascade
User        (1) ──── (N) InterestLog    onDelete: Cascade
Account     (1) ──── (N) Transaction    onDelete: Restrict   ← sebagai accountId (asal/sumber)
Account     (1) ──── (N) Transaction    onDelete: Restrict   ← sebagai toAccountId (transfer)
Account     (1) ──── (N) InterestLog    onDelete: Cascade
Category    (1) ──── (N) Transaction    onDelete: Restrict
Category    (1) ──── (1) Budget         onDelete: Cascade
Budget      (N) ──── (0..1) Account     onDelete: SetNull    ← autoSweepAccountId (target sapuan)
```

Invariant bisnis yang dijaga oleh schema + service:

1. Saldo rekening = fungsi dari transaksi terkait; tidak boleh negatif untuk `EXPENSE`/`TRANSFER` (kecuali didukung saldo).
2. `Budget.categoryId` unik per user (satu budget per kategori).
3. `InterestLog` unik `(accountId, date)` → menjamin bunga harian **idempoten**.
4. Transfer hanya antar dua akun berbeda milik user sama; konversi via `exchangeRateToBase`.

**3.2. Concrete Schema Code (Prisma Example)**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum CurrencyCode {
  IDR
  USD
  EUR
  SGD
  JPY
  GBP
  MYR
}

enum UserRole {
  USER
  ADMIN
}

enum AccountType {
  REGULAR
  SAVINGS
  INVESTMENT
}

enum TxType {
  INCOME
  EXPENSE
  TRANSFER
  INTEREST
  AUTO_SWEEP
}

model User {
  id           String       @id @default(cuid())
  username     String       @unique
  passwordHash String
  role         UserRole     @default(USER)
  baseCurrency CurrencyCode @default(IDR)
  createdAt    DateTime     @default(now())
  updatedAt    DateTime     @updatedAt

  accounts     Account[]
  categories   Category[]
  budgets      Budget[]
  transactions Transaction[]
  interestLogs InterestLog[]

  @@index([username])
}

model Account {
  id              String       @id @default(cuid())
  userId          String
  user            User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  name            String
  type            AccountType  @default(REGULAR)
  currencyCode    CurrencyCode @default(IDR)
  balance         Decimal      @default(0) @db.Decimal(18, 2)
  interestRatePa  Decimal?     @db.Decimal(5, 2)   // khusus SAVINGS
  lastInterestDate DateTime?                        // untuk idempotensi bunga
  createdAt       DateTime     @default(now())
  updatedAt       DateTime     @updatedAt

  originTransactions  Transaction[] @relation("AccountSource")
  destTransactions    Transaction[] @relation("TransferTarget")
  interestLogs        InterestLog[]

  @@index([userId])
  @@index([userId, type])
}

model Category {
  id     String @id @default(cuid())
  userId String
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)
  name   String
  type   TxType      // INCOME | EXPENSE
  icon   String      @default("category")
  color  String      @default("#C9A96A")
  isDefault Boolean  @default(false)   // seed bawaan vs custom

  transactions Transaction[]
  budget       Budget?

  @@unique([userId, name])
  @@index([userId])
  @@index([userId, type])
}

model Budget {
  id                 String   @id @default(cuid())
  userId             String
  user               User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  categoryId         String   @unique
  category           Category @relation(fields: [categoryId], references: [id], onDelete: Cascade)
  dailyLimit         Decimal? @db.Decimal(15, 2)
  monthlyLimit       Decimal? @db.Decimal(15, 2)
  yearlyLimit        Decimal? @db.Decimal(15, 2)
  autoSweepAccountId String?
  autoSweepAccount   Account? @relation(fields: [autoSweepAccountId], references: [id], onDelete: SetNull)
  createdAt          DateTime @default(now())
  updatedAt          DateTime @updatedAt

  @@index([userId])
  @@index([categoryId])
}

model Transaction {
  id             String       @id @default(cuid())
  userId         String
  user           User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  accountId      String
  account        Account      @relation("AccountSource", fields: [accountId], references: [id], onDelete: Restrict)
  toAccountId    String?                                        // khusus TRANSFER
  toAccount      Account?     @relation("TransferTarget", fields: [toAccountId], references: [id], onDelete: Restrict)
  categoryId     String?
  category       Category?    @relation(fields: [categoryId], references: [id], onDelete: SetNull)
  type           TxType       @default(EXPENSE)
  amount         Decimal      @db.Decimal(18, 2)
  currencyCode   CurrencyCode @default(IDR)
  amountInBase   Decimal      @db.Decimal(18, 2)
  exchRateToBase Decimal      @db.Decimal(18, 6)
  description    String?
  date           DateTime     @db.Date
  createdAt      DateTime     @default(now())
  updatedAt      DateTime     @updatedAt

  @@index([userId, date])
  @@index([userId, type, date])
  @@index([userId, categoryId])
  @@index([userId, accountId])
  @@index([userId, toAccountId])
}

model InterestLog {
  id                  String   @id @default(cuid())
  accountId           String
  account             Account  @relation(fields: [accountId], references: [id], onDelete: Cascade)
  date                DateTime @db.Date
  interestAmountAdded Decimal  @db.Decimal(18, 2)
  createdAt           DateTime @default(now())

  @@unique([accountId, date])   // ← jaminan idempoten bunga harian
}
```

> **Catatan DRY:** Seluruh enum + tipe currency dipakai bersama via `packages/shared` (Zod `z.enum` mengkonversi langsung dari nilai Prisma agar tidak dobel maintenance).

---

### 4. Bedah Mendalam Fitur: Spesifikasi & Breakdown Task

Setiap fitur dibedah menjadi 5 elemen: (1) Contract/Schema, (2) Business Logic, (3) Acceptance Criteria (Gherkin), (4) Edge Cases, (5) Task Checklist.

---

#### Fitur A: Pencatatan Transaksi (Quick Add / CRUD)

**1. Data Contract & Validation (Zod Schema)** — `packages/shared/src/validations/transaction.ts`

```typescript
import { z } from 'zod';

export const TxTypeSchema = z.enum(['INCOME', 'EXPENSE', 'TRANSFER', 'INTEREST', 'AUTO_SWEEP']);

export const CreateTransactionSchema = z
	.object({
		type: z.enum(['INCOME', 'EXPENSE', 'TRANSFER']),
		accountId: z.string().cuid(),
		toAccountId: z.string().cuid().optional(),
		categoryId: z.string().cuid().optional(),
		amount: z.number().positive('Nominal harus lebih dari 0').max(1_000_000_000),
		currencyCode: z.enum(['IDR', 'USD', 'EUR', 'SGD', 'JPY', 'GBP', 'MYR']).default('IDR'),
		date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal YYYY-MM-DD'),
		description: z.string().max(200).optional(),
		idempotencyKey: z.string().uuid()
	})
	.refine(
		(d) => (d.type === 'TRANSFER' ? !!d.toAccountId && d.toAccountId !== d.accountId : true),
		{
			message: 'Transfer wajib memilih rekening tujuan yang berbeda',
			path: ['toAccountId']
		}
	);

export type CreateTransactionInput = z.infer<typeof CreateTransactionSchema>;
```

**2. Business Logic & Constraints**

- Validasi akses: `accountId`, `toAccountId`, `categoryId` wajib milik user yang sedang login.
- Konversi mata uang: `amountInBase = amount × (rate(currency) / rate(baseCurrency))` — dihitung dari tabel kurs terkini (cache Redis), disimpan sekaligus sebagai `exchRateToBase` agar laporan historis stabil (jangan konversi ulang saat kurs berubah).
- Saldo tidak negatif: untuk `EXPENSE`, `account.balance >= amount`; untuk `TRANSFER`, `from.balance >= amount`.
- Penulisan `Transaction` + update `Account.balance` dibungkus **Prisma `$transaction`** (kasus transfer: dua akun di-update) → cegah race condition.
- Gunakan `idempotencyKey` (kolom `@@unique` di tabel `Transaction` bila ditambah, atau Redis `SET NX`) untuk mencegah duplikat saat user menekan tombol berulang.
- Setelah simpan, hitung ulang jika kategori terkait punya budget → kirim sinyal peringatan ≥85% / terlampaui (sinkron via payload response / event).

**3. Acceptance Criteria (Gherkin)**

```gherkin
Scenario: Catat Pengeluaran Berhasil
  Given user memiliki rekening dengan saldo 5.000.000
  When user mengirim POST /api/v1/transactions payload valid (EXPENSE 50.000, kategori Makanan)
  Then saldo rekening berkurang menjadi 4.950.000
  And record Transaction baru tersimpan dengan amountInBase = 50.000
  And response HTTP 201 dengan { "status": "SUCCESS" }

Scenario: Pengeluaran Melebihi Saldo
  Given user memiliki rekening saldo 5.000.000
  When user mengirim EXPENSE sebesar 7.000.000
  Then transaction database di-rollback
  And response HTTP 409 dengan error code "INSUFFICIENT_BALANCE"

Scenario: Transfer ke Rekening Sendiri
  Given user membuka form transfer
  When user memilih rekening asal yang sama dengan rekening tujuan
  Then form menolak sebelum submit dan menampilkan pesan validasi

Scenario: Duplikat Kiriman (Double Click)
  Given user menekan tombol Simpan dua kali dengan idempotencyKey sama
  When dua request tiba hampir bersamaan
  Then hanya satu Transaction yang dibuat
  And response kedua HTTP 409 "DUPLICATE_TRANSACTION"
```

**4. Edge Cases & Error Handling Matrix**

| Kondisi Error                                 | HTTP Status                | Error Code                                     | Tindakan Frontend / Backend                                |
| --------------------------------------------- | -------------------------- | ---------------------------------------------- | ---------------------------------------------------------- |
| Payload zod gagal (amount ≤ 0, tanggal salah) | `400 Bad Request`          | `VALIDATION_ERROR`                             | Tampilkan error per-field di `QuickAddForm`                |
| Saldo tidak mencukupi                         | `409 Conflict`             | `INSUFFICIENT_BALANCE`                         | Toast error + sorot field nominal; re-fetch saldo akun     |
| Rekening/kategori milik user lain             | `403 Forbidden`            | `FORBIDDEN_RESOURCE`                           | Abaikan request, log warn                                  |
| Rekening / toAccount tidak ditemukan          | `404 Not Found`            | `ACCOUNT_NOT_FOUND` / `ACCOUNT_NOT_FOUND_DEST` | Reset dropdown + toast                                     |
| Duplikat idempotency                          | `409 Conflict`             | `DUPLICATE_TRANSACTION`                        | Abaikan body kedua; arahkan ke transaksi yang sudah dibuat |
| Prisma P2028 (transaction timeout)            | `503 Service Unavailable`  | `DB_TIMEOUT`                                   | Auto-retry 3x exponential backoff lalu 5xx error card      |
| Kurs mata uang tidak tersedia                 | `422 Unprocessable Entity` | `RATE_UNAVAILABLE`                             | Pakai kurs fallback statis + tandai `rateSource: 'static'` |

**5. Implementation Tasks (Checklist Eksekusi)**

- [ ] **DB & Types:** Buat migration `Transaction` + `Account` (+ kolom `idempotencyKey` unik bila dipakai DB-level) di `schema.prisma`.
- [ ] **Shared:** Tulis `CreateTransactionSchema` + enum di `packages/shared/src/validations/transaction.ts`.
- [ ] **Service:** Buat `transactions.service.ts` dengan `createTransactionTx()` (validasi akses + konversi + `$transaction` + update saldo) dan `listTransactions()` (filter bulan/tipe/kategori/rekening/search + pagination).
- [ ] **Controller/Route:** Implementasikan `POST /api/v1/transactions`, `GET /api/v1/transactions`, `DELETE /api/v1/transactions/:id` + mount zod `validate()`.
- [ ] **Frontend store:** `transactions.store.ts` — state + action `add()`, `remove()`, `setFilters()`.
- [ ] **UI Component:** `QuickAddForm.svelte` + `FilterBar.svelte` + `TransactionTable.svelte` dengan 4-state UI.
- [ ] **Test:** Unit `money.convert()` & `createTransactionTx` (vitest) + integration Supertest `POST`.

---

#### Fitur B: Autentikasi, Session, & RBAC

**1. Data Contract & Session Structure** — `packages/shared/src/types.ts`

```typescript
export interface SessionUser {
	id: string;
	username: string;
	role: 'USER' | 'ADMIN';
	baseCurrency: 'IDR' | 'USD' | 'EUR' | 'SGD' | 'JPY' | 'GBP' | 'MYR';
}

export interface JWTPayload {
	sub: string; // user id
	username: string;
	role: UserRole;
	iat: number;
	exp: number;
}
```

**2. Business Logic & Constraints**

- Password di-hash menggunakan **Argon2id** (fallback `bcryptjs` dengan minimal **12 rounds**).
- JWT (`jose`) disimpan di **Cookie HTTP-only, Secure, SameSite=Strict**; `exp` = 7 hari.
- Middleware `authenticate` memverifikasi JWT dan meletakkan `SessionUser` di `res.locals`; `requireRole("ADMIN")` untuk aksi admin masa depan (reset data, statistik).
- SvelteKit menggunakan auth **guard di root layout** (`onMount`/`load`): jika tidak ada session, redirect ke `/auth/login?next=...`.
- Rate limit ketat pada `POST /api/v1/auth/login` & `/register` (mis. 5/menit/IP) untuk mencegah brute force.
- `jti`/`revocation list` opsional: cukup pakai rotasi cookie logout (hapus cookie + blokir via `iat` check bila perlu).

**3. Acceptance Criteria (Gherkin)**

```gherkin
Scenario: Registrasi Berhasil
  Given user mengisi username & password valid yang belum dipakai
  When user mengirim POST /api/v1/auth/register
  Then akun dibuat dengan role "USER" dan password ter-hash Argon2id
  And respons HTTP 201 dengan Set-Cookie session JWT

Scenario: Login dengan Kredensial Salah
  Given user memasukkan password yang salah
  When user mengirim POST /api/v1/auth/login
  Then response HTTP 401 dengan error code "INVALID_CREDENTIALS"

Scenario: Akses Rute Terproteksi Tanpa Login
  Given user belum/login-expired
  When user membuka /dashboard
  Then SvelteKit redirect ke /auth/login?next=/dashboard

Scenario: Session Kadaluarsa pada API
  Given user memiliki JWT yang expired
  When user memanggil GET /api/v1/transactions
  Then response HTTP 401 dan cookie session dihapus/di-clear
```

**4. Edge Cases & Error Handling Matrix**

| Kondisi Error                             | HTTP Status             | Error Code                        | Tindakan Frontend / Backend                                |
| ----------------------------------------- | ----------------------- | --------------------------------- | ---------------------------------------------------------- |
| Username sudah dipakai                    | `409 Conflict`          | `USERNAME_TAKEN`                  | Tampilkan error di field username                          |
| Kredensial salah                          | `401 Unauthorized`      | `INVALID_CREDENTIALS`             | Toast error + reset field password                         |
| Password lemah (< 8, tak ada angka)       | `400 Bad Request`       | `VALIDATION_ERROR`                | Validasi zod frontend + backend                            |
| JWT invalid/expired                       | `401 Unauthorized`      | `TOKEN_EXPIRED` / `TOKEN_INVALID` | Callback `onUnauthorized()` → clear store + redirect login |
| Rate limit terlampaui                     | `429 Too Many Requests` | `RATE_LIMITED`                    | Tampilkan "Coba lagi dalam X detik"; disable tombol        |
| Attempt login sangat sering (brute force) | `429` setelah threshold | `RATE_LIMITED`                    | Lockout sementara + log alert                              |

**5. Implementation Tasks (Checklist Eksekusi)**

- [ ] **Shared:** `LoginSchema`, `RegisterSchema` (zod) di `packages/shared`.
- [ ] **Lib auth:** `hashPassword()` / `verifyPassword()` (argon2id) di `apps/api/src/modules/auth/auth.password.ts`.
- [ ] **JWT Engine:** `signJWT()` / `verifyJWT()` via `jose`; cookie helper `setAuthCookie` / `clearAuthCookie`.
- [ ] **Middleware:** `authenticate.ts` + `requireRole.ts` di `apps/api/src/middlewares/`.
- [ ] **API:** `POST /api/v1/auth/register`, `login`, `logout`, `GET /me` + route mount.
- [ ] **Frontend:** `auth.store.ts` (session), `LoginForm.svelte` / `RegisterForm.svelte`, guard di `routes/+layout.svelte`.
- [ ] **Test:** integration Supertest alur register→login→me→logout + expired token.

---

#### Fitur C: Bunga Harian & Auto-Sweep (Job Terjadwal, Idempoten)

**1. Data Contract & Job Payload** — `packages/shared` + `apps/api/src/jobs/`

```typescript
export interface InterestJobResult {
	accountId: string;
	date: string; // YYYY-MM-DD
	interestAmountAdded: number; // amountInBase
	status: 'applied' | 'skipped_dup';
}

export interface SweepJobResult {
	budgetId: string;
	categoryId: string;
	movedToAccountId: string;
	amountInBase: number;
	status: 'swept' | 'no_remainder' | 'skipped_already';
}
```

**2. Business Logic & Constraints**

- **Bunga harian:** worker dijalankan pukul 00:01 (`schedule('0 1 * * *')`). Untuk tiap akun `SAVINGS` dengan `interestRatePa > 0`: hitung `interest = balance × ratePa / 365`; tambahkan `balance`, tulis `Transaction(type: INTEREST)` + `InterestLog`. **Idempoten** melalui `@@unique([accountId, date])` → bila baris sudah ada, skip (catch `PrismaClientKnownRequestError P2002`).
- **Auto-sweep:** worker dijalankan hari terakhir bulan pukul 23:59. Untuk tiap budget `monthlyLimit` + `autoSweepAccountId`: `remainder = monthlyLimit - sum(EXPENSE in month)`; bila `remainder > 0`, pindahkan dari rekening `REGULAR` utama ke rekening target (konversi mata uang), tulis `Transaction(type: AUTO_SWEEP)`.
- **Idempotensi sweep:** simpan `sweepRunAt`/flag bulan di tabel pendukung (atau cek apakah sudah ada `AUTO_SWEEP` bulan yang sama) → jangan sapu dua kali dalam satu bulan.
- Semua penghitungan (bunga, sisa budget) memakai fungsi murni di `apps/api/src/utils/money.ts` & `budget.ts` (DRY; dipakai juga oleh dashboard/recap).
- Kegagalan job → log error + retry BullMQ; tidak blokir API utama.
- Kurs dipakai `amountInBase` sesuai `exchangeRateToBase` saat job berjalan.

**3. Acceptance Criteria (Gherkin)**

```gherkin
Scenario: Bunga Harian Idempoten
  Given akun Tabungan saldo 10.000.000 bunga 2.5% p.a., belum dicatat hari ini
  When worker menjalankan interest job
  Then balance bertambah ~684.93 (10.000.000 × 2.5% / 365)
  And Transaction INTEREST + InterestLog(accountId, today) tersimpan
  When worker dijalankan ulang di hari yang sama (crash/duplikat)
  Then tidak ada penambahan ganda

Scenario: Auto-Sweep Akhir Bulan
  Given budget Makanan monthlyLimit 3.000.000, terpakai 2.400.000, autoSweep ke Tabungan
  When worker sweep dijalankan akhir bulan
  Then 600.000 dipindahkan dari Rek. Utama ke Tabungan Emas
  And Transaction AUTO_SWEEP tercatat

Scenario: Tidak Ada Sisa Budget
  Given seluruh monthlyLimit sudah terpakai penuh
  When worker sweep dijalankan
  Then tidak terjadi pemindahan (status "no_remainder")
```

**4. Edge Cases & Error Handling Matrix**

| Kondisi Error                                | Job Status / Error          | Tindakan                                   |
| -------------------------------------------- | --------------------------- | ------------------------------------------ |
| `InterestLog` duplikat (P2002)               | `skipped_dup`               | Skip; jangan double-add; catat log         |
| Akun tabungan tanpa `interestRatePa`         | dilewati                    | Filter query dari awal (tanpa error)       |
| Rekening saklar `balance` negatif saat sweep | `no_remainder` (clamp ≥ 0)  | Tidak pindahkan; log warn                  |
| Kurs/liveness gagal                          | fallback statis             | Pakai `defaultRates` + tandai `rateSource` |
| BullMQ worker crash di tengah proses         | retry (Exponential backoff) | Idempoten → aman diulang                   |
| Sleep/hari libur (Redis down)                | job gagal → alert           | Upsert flag; retry pada jadwal berikutnya  |

**5. Implementation Tasks (Checklist Eksekusi)**

- [ ] **DB & Types:** Migration `InterestLog` (+ unique `[accountId, date]`); field `sweepMonthLock`/flag di `Budget` atau tabel `SweepRun`.
- [ ] **Utils:** `calculateInterest(balance, ratePa, days)`, `budgetSpent(categoryId, ym)`, `budgetRemainder(...)` di `apps/api/src/utils/`.
- [ ] **Job:** `dailyInterest.worker.ts` + `autoSweep.worker.ts` (BullMQ), satukan queue di `queues.ts`.
- [ ] **Service:** panggil util → lakukan `$transaction` update balance + insert transaction + insert log.
- [ ] **Cron/Trigger:** enqueue job via schedule (node-cron atau BullMQ repeatable jobs).
- [ ] **Test:** unit fungsi hitung bunga & remainder; integration idempoten (jalankan job dua kali → sekali efek).

---

### 5. API Contracts & Endpoint Specifications

Semua respons mengikuti envelope JSON: `{ "success": true, "data": ... }` atau `{ "success": false, "error": { code, message, details? } }`. Semua endpoint kecuali auth + rates memerlukan cookie session (`authenticate`).

#### `POST /api/v1/auth/register`

- **Body:**

```json
{
	"username": "rina",
	"password": "Rahasia123"
}
```

- **Success `201 Created`:**

```json
{
	"success": true,
	"data": {
		"user": { "id": "clx1...", "username": "rina", "role": "USER", "baseCurrency": "IDR" }
	}
}
```

- **Error `409 Conflict`:**

```json
{ "success": false, "error": { "code": "USERNAME_TAKEN", "message": "Username sudah terdaftar" } }
```

#### `POST /api/v1/auth/login`

- **Body:** `{ "username": "rina", "password": "..." }`
- **Success `200 OK`:** `Set-Cookie: session=...; HttpOnly; Secure; SameSite=Strict` + body user.
- **Error `401`:** `{ "code": "INVALID_CREDENTIALS", ... }` · **`429`:** `RATE_LIMITED`.

#### `GET /api/v1/me`

- **Headers:** Cookie session
- **Success `200`:** `{ "success": true, "data": { user: SessionUser } }`
- **Error `401`:** `TOKEN_EXPIRED` / `TOKEN_INVALID`.

#### `POST /api/v1/transactions`

- **Headers:** Cookie session (idempotency key di body `idempotencyKey`)
- **Body:** sesuai `CreateTransactionSchema` (lihat Fitur A).
- **Success `201 Created`:**

```json
{
	"success": true,
	"data": {
		"transaction": {
			"id": "clx9...",
			"type": "EXPENSE",
			"amount": "50000",
			"currencyCode": "IDR",
			"amountInBase": "50000",
			"description": "Makan siang",
			"date": "2026-08-16",
			"budget": { "warning": "WARNING_NEAR_LIMIT", "usedPercent": 86 }
		}
	}
}
```

- **Error `409 Conflict`** (saldo kurang):

```json
{
	"success": false,
	"error": {
		"code": "INSUFFICIENT_BALANCE",
		"message": "Saldo rekening tidak mencukupi",
		"details": { "available": 5000000, "requested": 7000000 }
	}
}
```

#### `GET /api/v1/transactions`

- **Query:** `?month=2026-08&type=EXPENSE&categoryId=clx..&accountId=clx..&q=makan&page=1&limit=50`
- **Success `200`:** `{ data: { items: Transaction[], pagination: { page, limit, total } }, meta: { totalIncome, totalExpense } }`

#### `DELETE /api/v1/transactions/:id`

- **Success `200`:** `{ data: { deleted: true } }` — membalik pengaruh saldo (dan toAccount bila TRANSFER).
- **Error `404`:** `TRANSACTION_NOT_FOUND` · `403 FORBIDDEN_RESOURCE`.

#### `GET|POST /api/v1/accounts` · `PATCH|DELETE /api/v1/accounts/:id`

- `POST` body: `{ name, type: "REGULAR"|"SAVINGS"|"INVESTMENT", currencyCode, balance?, interestRatePa? }`
- `GET` → juga mengembalikan `netWorthInBase` + `rates` terbaru (strip kurs).
- `DELETE` → Restrict saat ada transaksi (HTTP `409` `ACCOUNT_IN_USE`); Frontend mengarahkan untuk memindahkan/hapus transaksi dulu.

#### `GET|POST /api/v1/budgets` · `DELETE /api/v1/budgets/:id`

- `GET` → mengembalikan tiap budget + `spent` (harian/bulanan/tahunan) + `usedPercent` + `status: ok|warn|over`.
- `POST` body: `{ categoryId, dailyLimit?, monthlyLimit?, yearlyLimit?, autoSweepAccountId? }`
- Unik per kategori → `409 BUDGET_EXISTS`.

#### `GET /api/v1/rates`

- **Success `200`:** `{ data: { base: "IDR", rates: {...}, source: "frankfurter"|"static", lastUpdated: "..." } }` — hasil cache Redis (TTL 1 jam) atas Frankfurter.

#### `GET /api/v1/recap/:month`

- **Query/path:** `:month = 2026-08`
- **Success `200`:** `{ data: { month, netIncome, netExpense, netBalance, savingsRate, topCategories: [{name, amount, pct}], transactions: [...] } }`

#### `GET /api/v1/recap/:month/print`

- Mengembalikan HTML/string siap cetak (atau frontend langsung render `recap/print` dengan CSS print). Format dokumen: PDF dicetak di sisi klien via `window.print()` (mengikuti prototipe `index.html` §print-area).

---

### 6. Phased Implementation Strategy untuk Agen LLM / Dev Sprint

Urutan sekuensial yang aman dieksekusi per sesi prompt; setiap sprint berakhir dengan kondisi "dapat ditinjau".

#### Sprint 1 — Schema & Domain Foundation (landasan)

- Setup monorepo (pnpm workspaces: `apps/web`, `apps/api`, `packages/shared`).
- Prisma schema (model di §3.2) + migration `prisma migrate dev` + `seed.ts` (user demo `demo/demo`, kategori default, rekening & transaksi contoh dari prototipe).
- Buat `packages/shared` (enum, konstanta, `money`, `date`, Zod schemas) — dipakai frontend & backend (DRY).
- Env config `zod` di `apps/api/src/config/env.ts`; Prisma Client singleton `lib/prisma.ts`.

#### Sprint 2 — Core Backend Engine & API Routes

- Middlewares: `authenticate`, `requireRole`, `validate`, `rateLimiter`, `errorHandler` (+ envelope respons helper).
- Modul **Auth** (register/login/logout/me) dengan JWT `jose` + Argon2id.
- Modul **Transactions** (create/list/delete) dengan `$transaction`, konversi kurs, idempotency, budget-warning.
- Modul **Accounts**, **Categories**, **Rates** (proxy Frankfurter + Redis cache + fallback).
- Supertest integration untuk endpoint inti.

#### Sprint 3 — Frontend UI Components & State Machine

- Bootstrap SvelteKit + Tailwind v4 `@theme` di `app.css` (token dari `ui-reference.md`).
- Atoms → molecules → organisms (Button, Input, Dropdown, Modal, Toast; Sidebar, Topbar, StatGrid).
- Feature stores (transactions/accounts/budgets/recap) + global stores (user/theme/rates/toast).
- Halaman: auth (login/register), dashboard (charts), transactions, accounts, budgets, simulator, recap (+ print).
- Integrasi 4-state UI di seluruh view + auth guard.

#### Sprint 4 — Edge Cases, Security Middleware & Testing

- **Jobs**: `dailyInterest.worker` + `autoSweep.worker` (BullMQ) dengan idempotensi unik(`accountId,date`) & sweep bulan.
- **Security/Guard**: rate-limit ketat auth, RBAC admin, validasi zod menyeluruh, cookie flags.
- **Error boundary global** frontend (SvelteKit `+error.svelte`), skeleton/loading, keyboard aksesibilitas.
- **Test**: Vitest unit untuk `money`/`budget`/`sweepCalc`/`calculateInterest`; Supertest integration auth + transaction + idempotency.

**Definition of Done (tiap sprint):** lulus lint + typecheck (`svelte-check`, `tsc`), migrasi prisma berlaku, endpoint teruji, dan tidak ada regresi pada sprint sebelumnya.

---

_Dokumen ini hidup — sinkronkan dengan `design.md`, `ui-architecture.md`, dan `ui-reference.md` ketika arsitektur berubah.  
Terakhir diperbarui: Agustus 2026_
