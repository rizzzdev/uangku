# 📊 STATUS.md — Project Continuity Ledger

- **Project**: UangKu (Personal Finance & Budget Allocation Tool)
- **Mode**: Mode A (Proyek Baru dari Nol / Greenfield V1)
- **Track**: Single Standard Track (1–5 Hari Delivery)
- **Terakhir Diperbarui**: Tahap 3 Selesai (Database Integration, Production Adapters & Fullstack Wiring)

---

## Riwayat Tahap

### Stage 1: Discovery, Scope & Prisma Schema Contract — [x] SELESAI

- Tanggal: 2026-11-23
- Artefak: `one-off-dev/SPEC.md` (memuat blok skema Prisma lengkap 100%)
- DoD: 3/3 item tercentang:
  - [x] Dokumen `one-off-dev/SPEC.md` terkunci dengan seluruh entitas dan blok kode `schema.prisma` lengkap.
  - [x] Seluruh field unik memiliki catatan Partial Unique Index `WHERE deleted_at IS NULL`.
  - [x] Dokumen `one-off-dev/STATUS.md` terinisialisasi dengan 5 tahap dan Port Parity Registry terdaftar.

### Stage 2: Scaffolding & UI/UX Prototyping — [x] SELESAI

- Tanggal: 2026-11-23
- Artefak: SvelteKit 2 + Svelte 5 codebase, Tailwind CSS v4, Prisma Generated Client (`src/lib/db/generated`), Global Atomic Design Library (`src/lib/components/`), Lightweight In-Memory Mock Adapters (`src/lib/adapters/`), Singleton DI Container (`src/lib/container.ts`), Interactive SSR Routes & Form Actions (`/dashboard`, `/transactions`, `/accounts`, `/budgets`, `/debts`, `/reports`, `/auth/login`), Husky Pre-commit hook & Conventional Commits enforcement.
- DoD: 10/10 item tercentang:
  - [x] `bun run dev` berhasil menjalankan SvelteKit tanpa error.
  - [x] Seluruh dependencies pipeline terinstall di `package.json`.
  - [x] File `prisma/schema.prisma` dibuat sesuai `one-off-dev/SPEC.md` §3 dan `bun x prisma generate` exit code 0 (types terbit di `$lib/db/generated`).
  - [x] `scripts/check-status.ts` terpasang dan `bun run check:status 2` lulus.
  - [x] Skeleton Global Atomic Design (`atoms/`, `molecules/`, `organisms/`) terpasang dengan barrel `index.ts`.
  - [x] Seluruh route SPEC ter-render dengan SSR aktif, 4-State UI Matrix, dan Double-Submit protection.
  - [x] Seluruh kode mematuhi Meaningful Names (Zero variabel 1 huruf: 0 `u`, 0 `p`, 0 `e`, 0 `res`).
  - [x] Git repository terinisialisasi dengan `.gitignore` yang tepat.
  - [x] Husky pre-commit hook terpasang dan aktif (menjalankan `bun run check:status 2` sebelum commit diterima).
  - [x] Dokumen `one-off-dev/STATUS.md` diperbarui: Stage 2 ditandai `[x] SELESAI`.

### Stage 3: Database Integration & Fullstack Wiring — [x] SELESAI

- Tanggal: 2026-11-23
- Artefak: PostgreSQL database `uangku_db` terisolasi, Prisma v7 Migrate (`prisma/migrations/20261123141759_init_uangku_tables`), SQL Partial Unique Indexes (`users_username_active_idx`, `budget_periods_user_period_key_active_idx`, `budget_allocations_period_category_active_idx`), Idempotent Seeder (`prisma/seed.ts`), Multi-User Data Isolation via `AsyncLocalStorage` (`src/lib/server/context.ts`), Production Adapters (`PrismaFinancialAdapter.ts`, `PrismaAuthAdapter.ts`, `DiskFileStorageAdapter.ts` dengan Sharp WebP & Resize 1200px, `DbTaskLifecycleAdapter.ts`, `production.ts`), 1-Line Swap di `src/lib/container.ts`, Runtime Uploads Streaming Handler (`src/routes/uploads/[...file]/+server.ts`), OWASP Server Hooks (`src/hooks.server.ts`), Deep Healthcheck (`src/routes/api/health/+server.ts`), Aksi Edit & Lihat Bukti Gambar Riwayat Transaksi (`flex-col` action layout).
- DoD: 9/9 item tercentang:
  - [x] `bun x prisma migrate dev` berhasil dieksekusi pada database terisolasi PostgreSQL (`uangku_db`).
  - [x] Partial Unique Index SQL berhasil terpasang pada field unik (`WHERE deleted_at IS NULL`).
  - [x] `bun prisma/seed.ts` berhasil dieksekusi dengan pola `upsert` idempotent.
  - [x] Seluruh adapter produksi (`PrismaFinancialAdapter`, `PrismaAuthAdapter`, `DiskFileStorageAdapter`, `DbTaskLifecycleAdapter`) terpasang dengan strict typing (0 `any`, 0 `unknown`).
  - [x] `src/lib/container.ts` berhasil beralih ke `productionAdapters` (1-line swap).
  - [x] Multi-user data filtering dan scoping terisolasi penuh berdasarkan user yang sedang login.
  - [x] `src/hooks.server.ts`, `/uploads/[...file]`, dan `/api/health` aktif dan berfungsi.
  - [x] Seluruh kode mematuhi Meaningful Names (0 variabel 1 huruf).
  - [x] `one-off-dev/STATUS.md` diperbarui: Stage 3 ditandai `[x] SELESAI` dan `bun run check:status 3` lulus.

### Stage 4: Resilience Testing & Security Sanity Check — [ ] BELUM

- Artefak: (menunggu inisiasi Stage 4)
- DoD: 0/8 item tercentang

### Stage 5: Docker Packaging, Local Verification & Deployment — [ ] BELUM

- Artefak: (menunggu inisiasi Stage 5)
- DoD: 0/6 item tercentang

---

## Port Parity Registry

| Port Interface      | Adapter Prototipe (Tahap 2: In-Memory / Local) | Adapter Produksi (Tahap 3: PostgreSQL / Disk) | Parity Status                            |
| :------------------ | :--------------------------------------------- | :-------------------------------------------- | :--------------------------------------- |
| `AuthPort`          | `InMemoryAuthAdapter`                          | `PrismaAuthAdapter` (Bcrypt cost factor 12)   | 🟩 Production Active (Container Swapped) |
| `FinancialDataPort` | `InMemoryFinancialAdapter`                     | `PrismaFinancialAdapter` (PostgreSQL Client)  | 🟩 Production Active (Container Swapped) |
| `FileStoragePort`   | `InMemoryFileStorageAdapter`                   | `DiskFileStorageAdapter` (Local Disk Storage) | 🟩 Production Active (Container Swapped) |
| `TaskLifecyclePort` | `MockTaskLifecycleAdapter`                     | `DbTaskLifecycleAdapter` (AsyncTaskJob)       | 🟩 Production Active (Container Swapped) |
