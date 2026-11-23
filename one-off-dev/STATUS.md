# 📊 STATUS.md — Project Continuity Ledger

- **Project**: UangKu (Personal Finance & Budget Allocation Tool)
- **Mode**: Mode A (Proyek Baru dari Nol / Greenfield V1)
- **Track**: Single Standard Track (1–5 Hari Delivery)
- **Terakhir Diperbarui**: Tahap 2 Selesai (Scaffolding & UI/UX Prototyping)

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

### Stage 3: Database Integration & Fullstack Wiring — [ ] BELUM
- Artefak: (menunggu inisiasi Stage 3)
- DoD: 0/10 item tercentang

### Stage 4: Resilience Testing & Security Sanity Check — [ ] BELUM
- Artefak: (menunggu inisiasi Stage 4)
- DoD: 0/8 item tercentang

### Stage 5: Docker Packaging, Local Verification & Deployment — [ ] BELUM
- Artefak: (menunggu inisiasi Stage 5)
- DoD: 0/6 item tercentang

---

## Port Parity Registry

| Port Interface | Adapter Prototipe (Tahap 2: In-Memory / Local) | Adapter Produksi (Tahap 3: PostgreSQL / Disk) | Parity Status |
| :--- | :--- | :--- | :--- |
| `AuthPort` | `InMemoryAuthAdapter` | `PrismaAuthAdapter` (Bcrypt cost factor 12) | 🟨 Prototype Active |
| `FinancialDataPort` | `InMemoryFinancialAdapter` | `PrismaFinancialAdapter` (PostgreSQL Client) | 🟨 Prototype Active |
| `FileStoragePort` | `InMemoryFileStorageAdapter` | `SharpDiskFileStorageAdapter` (.webp format) | 🟨 Prototype Active |
| `TaskLifecyclePort` | `MockTaskLifecycleAdapter` | `DbTaskLifecycleAdapter` (AsyncTaskJob) | 🟨 Prototype Active |
