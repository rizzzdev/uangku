# UangKu — Design System & Architecture Guide

> **Frontend:** SvelteKit + Tailwind CSS + Chart.js  
> **Methodology:** Atomic Design, Feature-Based Structure, DRY, SoC  
> **Aesthetic:** Luxury Minimalism (elegan, bersih, whitespace kaya, tipografi pertama)

---

## Table of Contents

1. [Vision & Aesthetic](#1-vision--aesthetic)
2. [Design Tokens → Tailwind Config](#2-design-tokens--tailwind-config)
3. [Atomic Design Components](#3-atomic-design-components)
4. [Feature-Based Directory Structure](#4-feature-based-directory-structure)
5. [DRY Principles](#5-dry-principles)
6. [Separation of Concerns (SoC)](#6-separation-of-concerns-soc)
7. [State Management](#7-state-management)
8. [Theme System](#8-theme-system)
9. [Chart.js Integration](#9-chartjs-integration)
10. [Routing & Layouts](#10-routing--layouts)
11. [Implementation Checklist](#11-implementation-checklist)

---

## 1. Vision & Aesthetic

### Nama

**UangKu** — Personal Finance & Wealth Management

### Prinsip Visual

| Prinsip                  | Deskripsi                                                                                                                                      |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Monokromatik + Aksen** | Palet warna netral (charcoal/off-white) dengan satu aksen emas (_muted gold_ `#C9A96A`) yang konsisten di seluruh UI.                          |
| **Typography-First**     | _Display typeface_ serif (Fraunces) untuk angka besar, heading, dan hero; _Body typeface_ sans-serif (Inter) untuk UI, tabel, dan teks bacaan. |
| **Whitespace Luas**      | _Generous padding_ dan _card breathing room_ — tidak ada elemen yang berdesakan. Setiap komponen punya ruang.                                  |
| **Batas Halus**          | Border 1px dengan opacity rendah (`rgba(255,255,255,0.07)` di dark, `rgba(15,15,20,0.09)` di light).                                           |
| **Bayangan Lembut**      | `box-shadow` dengan spread besar dan blur tinggi — tidak tajam.                                                                                |
| **Glow Subtle**          | Radial gradient di pojok kanan atas sebagai _ambient glow_ latar belakang.                                                                     |
| **Animasi Natural**      | `cubic-bezier(0.2, 0.8, 0.2, 1)` untuk sebagian besar transisi.                                                                                |

---

## 2. Design Tokens → Tailwind Config

### 2.1 Color Palette

Semua token di bawah akan dimasukkan ke `tailwind.config.js`. Token ini mengekstrak CSS Custom Properties dari `index.html`.

```js
// tailwind.config.js
module.exports = {
	darkMode: 'class',
	theme: {
		extend: {
			colors: {
				// Background layers (dark default)
				bg: { DEFAULT: '#0B0B0D', soft: '#101014' },
				surface: { DEFAULT: '#15151A', 2: '#1B1B21' },
				// Light overrides via .light class
				'bg-light': { DEFAULT: '#F5F3EE', soft: '#EFEDE7' },
				'surface-light': { DEFAULT: '#FFFFFF', 2: '#FAF9F6' },

				// Borders
				border: { DEFAULT: 'rgba(255,255,255,0.07)', strong: 'rgba(255,255,255,0.14)' },

				// Text
				text: { DEFAULT: '#F2F0EA', dim: '#8E8B96', faint: '#5E5B66' },

				// Accent gold
				accent: {
					DEFAULT: '#C9A96A',
					strong: '#DfC18A',
					soft: 'rgba(201,169,106,0.12)',
					glow: 'rgba(201,169,106,0.22)'
				},

				// Semantic
				green: { DEFAULT: '#6FCF97', soft: 'rgba(111,207,151,0.12)' },
				red: { DEFAULT: '#E07A7A', soft: 'rgba(224,122,122,0.12)' },
				amber: { DEFAULT: '#D9A65C', soft: 'rgba(217,166,92,0.14)' }
			},

			fontFamily: {
				display: ['Fraunces', 'Georgia', 'serif'],
				body: ['Inter', 'system-ui', 'sans-serif']
			},

			fontSize: {
				hero: ['2.75rem', { lineHeight: '1.1', letterSpacing: '-0.02em', fontWeight: '500' }],
				stat: ['1.75rem', { lineHeight: '1.2', letterSpacing: '-0.01em', fontWeight: '500' }]
			},

			borderRadius: {
				card: '18px',
				button: '12px',
				input: '12px',
				pill: '99px'
			},

			boxShadow: {
				card: '0 24px 70px rgba(0,0,0,0.55)',
				sm: '0 8px 24px rgba(0,0,0,0.35)'
			},

			transitionTimingFunction: {
				'out-soft': 'cubic-bezier(0.2, 0.8, 0.2, 1)'
			}
		}
	}
};
```

### 2.2 Typography Scale

| Token          | CSS    | Penggunaan                 |
| -------------- | ------ | -------------------------- |
| `display-xs`   | 14.5px | Card titles, table headers |
| `display-sm`   | 16px   | Small headings             |
| `display-base` | 20px   | Section titles             |
| `display-lg`   | 26px   | Page title (Fraunces)      |
| `display-xl`   | 30px   | Dashboard greeting         |
| `display-hero` | 44px   | Recap hero number          |
| `stat-value`   | 28px   | Stat card large number     |
| `body-sm`      | 11.5px | Labels, captions           |
| `body-base`    | 13.5px | Primary reading size       |
| `body-md`      | 14.5px | Default                    |

### 2.3 Spacing & Sizing

| Token          | Value | Usage                    |
| -------------- | ----- | ------------------------ |
| `space-card`   | 22px  | Card inner padding       |
| `space-view`   | 32px  | View horizontal padding  |
| `space-topbar` | 20px  | Topbar padding           |
| `space-grid`   | 16px  | Grid gap                 |
| `space-stack`  | 12px  | Between stacked elements |
| `sidebar-w`    | 236px | Sidebar width            |
| `icon-btn`     | 38px  | Icon button size         |

### 2.4 Shadows

```css
--shadow: 0 24px 70px rgba(0, 0, 0, 0.55);
--shadow-sm: 0 8px 24px rgba(0, 0, 0, 0.35);
/* Light mode override */
--shadow-light: 0 24px 70px rgba(40, 35, 25, 0.12);
--shadow-light-sm: 0 8px 24px rgba(40, 35, 25, 0.08);
```

### 2.5 Transitions

Durasi & easing konsisten:

```css
--ease-out: cubic-bezier(0.2, 0.8, 0.2, 1);
--ease: 0.25s ease;
--ease-long: 0.35s ease;
```

| Trigger                       | Durasi | Properti                           |
| ----------------------------- | ------ | ---------------------------------- |
| Background/color theme switch | 0.35s  | `background`, `color`              |
| Hover card lift               | 0.25s  | `transform`, `border-color`        |
| Button active                 | 0.15s  | `transform`                        |
| Privacy blur                  | 0.35s  | `filter`                           |
| Modal enter                   | 0.3s   | `opacity`, `transform: scale`      |
| Toast slide                   | 0.35s  | `transform: translateX`, `opacity` |
| Progress bar fill             | 0.6s   | `width`                            |

---

## 3. Atomic Design Components

### 3.1 Atom

Komponen terkecil yang tidak dapat dipecah lagi.

| Atom       | Svelte Component                | Penggunaan                                     |
| ---------- | ------------------------------- | ---------------------------------------------- |
| Button     | `Button.svelte`                 | variants: primary, ghost, danger, icon, sm     |
| Input      | `Input.svelte`                  | text, number, date, password; with label       |
| Select     | `Select.svelte`                 | custom dropdown dengan chevron                 |
| Toggle     | `Toggle.svelte`                 | privacy/theme toggle pairs                     |
| Badge      | `Badge.svelte`                  | chip, badge, status indicator                  |
| Icon       | `Icon.svelte`                   | wrapper over Material Icons + icon-only button |
| Avatar     | `Avatar.svelte`                 | user avatar initial circle                     |
| Progress   | `ProgressBar.svelte`            | bar with ok/warn/over colors                   |
| Typography | `Text.svelte`, `Heading.svelte` | consistent font families                       |
| StatValue  | `StatValue.svelte`              | large display number + label                   |
| Checkbox   | `Checkbox.svelte`               | toggle-like, custom styled                     |
| Switch     | `Switch.svelte`                 | privacy/theme switch                           |

### 3.2 Molecule

Gabungan atom yang membentuk unit fungsional kecil.

| Molecule         | Svelte Component          | Atoms Used                         |
| ---------------- | ------------------------- | ---------------------------------- |
| StatCard         | `StatCard.svelte`         | StatValue + Icon + Badge           |
| InputGroup       | `InputGroup.svelte`       | Label + Input + error message      |
| SegmentedControl | `SegmentedControl.svelte` | Button × N                         |
| SearchBar        | `SearchBar.svelte`        | Input + Icon                       |
| LanguageSelect   | `CurrencySelect.svelte`   | Icon + Select                      |
| BudgetScale      | `BudgetScale.svelte`      | Label + ProgressBar + amount       |
| TransactionRow   | `TransactionRow.svelte`   | Icon + Text + Badge + StatValue    |
| CategoryBar      | `CategoryBar.svelte`      | Icon + Text + ProgressBar + amount |
| FormField        | `FormField.svelte`        | Label + Input/Select + validation  |

### 3.3 Organism

Komposit molekul yang membentuk bagian fungsional dari suatu halaman.

| Organism         | Svelte Component          | Molecules Used                                    |
| ---------------- | ------------------------- | ------------------------------------------------- |
| StatGrid         | `StatGrid.svelte`         | StatCard × 4                                      |
| BudgetCard       | `BudgetCard.svelte`       | BudgetScale × 3, SweepChip, Button                |
| AccountCard      | `AccountCard.svelte`      | Avatar/Icon + StatValue + Badge                   |
| TransactionTable | `TransactionTable.svelte` | FilterBar + TransactionRow × N + Pagination       |
| BudgetRow        | `BudgetRow.svelte`        | CategoryBar + BudgetScale × N                     |
| InvestmentForm   | `InvestmentForm.svelte`   | InputGroup × 2, RangeSlider × 3                   |
| SimulatorOutput  | `SimulatorOutput.svelte`  | StatCard × 3                                      |
| Sidebar          | `Sidebar.svelte`          | Logo + NavItem × N + UserChip                     |
| Topbar           | `Topbar.svelte`           | SearchBar + CurrencySelect + Toggle × 2 + Button  |
| FilterBar        | `FilterBar.svelte`        | SegmentedControl + Select × 3 + SearchBar         |
| QuickAddForm     | `QuickAddForm.svelte`     | SegmentedControl + InputGroup × N + FormField × N |
| MonthNav         | `MonthNav.svelte`         | Button × 3 + Text                                 |
| Toast            | `Toast.svelte`            | Icon + Text (managed by store)                    |
| ConfirmDialog    | `ConfirmDialog.svelte`    | Icon + Text + Button × 2                          |

### 3.4 Template

Layout halaman yang menentukan struktur grid dan penempatan organism.

| Template        | Svelte Component                  | Description                          |
| --------------- | --------------------------------- | ------------------------------------ |
| AuthLayout      | `routes/auth/+layout.svelte`      | Full-screen centered card layout     |
| DashboardLayout | `routes/(app)/+layout.svelte`     | Sidebar + Topbar + main content      |
| PrintLayout     | `routes/recap/print/+page.svelte` | Minimal, white background, printable |

### 3.5 Page

Halaman spesifik yang mengkombinasikan organism dan template.

| Page         | Route            | Key Organisms                                                    |
| ------------ | ---------------- | ---------------------------------------------------------------- |
| Login        | `/auth/login`    | LoginCard                                                        |
| Register     | `/auth/register` | RegisterCard                                                     |
| Dashboard    | `/`              | StatGrid, AreaChart, DoughnutChart, TransactionTable, BudgetCard |
| Transactions | `/transactions`  | TransactionTable, QuickAddModal                                  |
| Accounts     | `/accounts`      | AccountCard × N, RatesStrip, Modal                               |
| Budgets      | `/budgets`       | BudgetCard, SweepCard, InterestCard                              |
| Simulator    | `/simulator`     | InvestmentForm, SimulatorOutput, LineChart                       |
| Recap        | `/recap`         | MonthNav, RecapHero, CategoryBarChart, TransactionTable          |
| Recap Print  | `/recap/print`   | Tabel + Summary (print-only styles)                              |

---

## 4. Feature-Based Directory Structure

```
src/
├── lib/
│   ├── components/                 ← Atomic components (shared)
│   │   ├── atoms/
│   │   │   ├── Button.svelte
│   │   │   ├── Input.svelte
│   │   │   ├── ProgressBar.svelte
│   │   │   ├── Badge.svelte
│   │   │   └── ...
│   │   ├── molecules/
│   │   │   ├── StatCard.svelte
│   │   │   ├── BudgetScale.svelte
│   │   │   ├── TransactionRow.svelte
│   │   │   └── ...
│   │   └── organisms/
│   │       ├── StatGrid.svelte
│   │       ├── TransactionTable.svelte
│   │       ├── Sidebar.svelte
│   │       ├── Topbar.svelte
│   │       └── ...
│   │
│   ├── features/                   ← Feature modules (isolated)
│   │   ├── auth/
│   │   │   ├── LoginForm.svelte
│   │   │   ├── RegisterForm.svelte
│   │   │   └── auth.store.ts
│   │   ├── transactions/
│   │   │   ├── QuickAddModal.svelte
│   │   │   ├── TransactionFilters.svelte
│   │   │   └── transactions.store.ts
│   │   ├── accounts/
│   │   │   ├── AccountCard.svelte
│   │   │   ├── AccountFormModal.svelte
│   │   │   ├── RatesStrip.svelte
│   │   │   └── accounts.store.ts
│   │   ├── budgets/
│   │   │   ├── BudgetRow.svelte
│   │   │   ├── BudgetFormModal.svelte
│   │   │   ├── SweepCard.svelte
│   │   │   ├── InterestCard.svelte
│   │   │   └── budgets.store.ts
│   │   ├── simulator/
│   │   │   ├── SimulatorForm.svelte
│   │   │   ├── SimulatorOutput.svelte
│   │   │   └── simulator.store.ts
│   │   └── recap/
│   │       ├── RecapHero.svelte
│   │       ├── CategoryBarChart.svelte
│   │       └── recap.store.ts
│   │
│   ├── charts/                     ← Chart.js wrapper (dipisah karena single responsibility)
│   │   ├── AreaChart.svelte
│   │   ├── DoughnutChart.svelte
│   │   ├── LineChart.svelte
│   │   └── chartColors.ts
│   │
│   ├── stores/                     ← Global shared stores
│   │   ├── user.store.ts           (auth, baseCurrency)
│   │   ├── theme.store.ts          (dark/light, privacy)
│   │   ├── rates.store.ts          (currency exchange rates)
│   │   └── toast.store.ts          (global toast queue)
│   │
│   ├── utils/                      ← Pure functions (side-effect-free)
│   │   ├── money.ts                (fmt, toBase, netWorth)
│   │   ├── date.ts                 (monthKey, todayISO, shiftMonth)
│   │   ├── rates.ts                (refreshRates from Frankfurter)
│   │   ├── idempotency.ts          (interest idempotent check)
│   │   └── budget.ts               (budgetSpent, budgetUsed, sweepCalc)
│   │
│   └── data/                       ← Data layer / DB Simulation
│       ├── db.ts                   (seed, loadDB, saveDB)
│       ├── types.ts                (TypeScript interfaces)
│       └── defaultRates.ts         (fallback static rates)
│
├── routes/                         ← SvelteKit file-based routing
│   ├── +layout.svelte              (root layout: AuthGuard + theme init)
│   ├── +page.svelte                (redirect ke /dashboard)
│   ├── auth/
│   │   ├── login/+page.svelte
│   │   └── register/+page.svelte
│   ├── (app)/                      ← Protected routes (grouped)
│   │   ├── +layout.svelte          (Sidebar + Topbar layout)
│   │   ├── dashboard/+page.svelte
│   │   ├── transactions/+page.svelte
│   │   ├── accounts/+page.svelte
│   │   ├── budgets/+page.svelte
│   │   ├── simulator/+page.svelte
│   │   └── recap/
│   │       ├── +page.svelte
│   │       └── print/+page.svelte   (PDF-friendly print view)
│   │
│   └── api/                        ← (di backend) Express
│
├── app.css                         ← Tailwind directives + CSS custom properties
├── app.html                        ← SvelteKit shell (fonts, meta)
└── tailwind.config.js              ← Extended design tokens
```

> **⚠️ Aturan Folder:**
>
> - `lib/components/` — komponen reusable tanpa ketergantungan fitur spesifik. Hanya menerima props.
> - `lib/features/` — komponen yang terikat satu fitur + store lokal fitur. Boleh memanggil store global.
> - `lib/stores/` — state global (singleton). Tidak mengimpor fitur.
> - `lib/utils/` — fungsi murni (pure functions) tanpa efek samping.
> - `lib/charts/` — wrapper Chart.js (karena punya lifecycle & dependency sendiri).
> - Sebuah komponen masuk ke **components** jika reusable di >1 fitur. Jika hanya dipakai dalam 1 fitur, letakkan di **features/** fitur tersebut.

---

## 5. DRY Principles

### 5.1 Don't Repeat Design Tokens

- ✅ Semua warna, font, radius, shadow ditentukan di `tailwind.config.js`.
- ✅ Utamakan Tailwind utility classes (`bg-surface text-dim`) — jangan hardcode hex di komponen.
- ❌ Dilarang: `<div style="color: #C9A96A">` — ganti dengan `<div class="text-accent">`.

### 5.2 Don't Repeat Money Logic

- Semua fungsi manipulasi uang di `lib/utils/money.ts`.
- `toBase(amount, currencyCode)` → konversi semua mata uang ke base currency.
- `fmt(amount, currencyCode, options)` → format mata uang standar.
- `fmtBase(amount, options)` → format ke base currency pengguna.
- Jangan ulang rumus konversi di berbagai komponen.

### 5.3 Don't Repeat Chart Configuration

- Setiap chart di `lib/charts/` menggunakan `chartColors()` dari `chartColors.ts` (yang merespon tema).
- Chart options standar (tooltip, ticks, legend) di-extract ke helper.
- Gunakan Svelte `onMount` + `onDestroy` lifecycle untuk mengelola Chart instance.

### 5.4 Reusable Modal System

Satu komponen `Modal.svelte` (organism) digunakan oleh semua fitur:

```svelte
<Modal bind:open title="Tambah Transaksi">
	<QuickAddForm on:submit={handleAdd} on:cancel={() => (open = false)} />
</Modal>
```

### 5.5 Reusable Toast System

Satu store global toast + satu `ToastContainer.svelte` di root layout.

### 5.6 Reusable Confirm Dialog

Satu `ConfirmDialog.svelte` dengan exposed `confirm()` promise-based:

```ts
if (await showConfirm('Hapus transaksi ini?')) {
	// proceed
}
```

---

## 6. Separation of Concerns (SoC)

### 6.1 Layer Architecture

```
┌──────────────────────────────────────────────────────┐
│                     PRESENTATION                      │
│  Components (.svelte)                                 │
│  - Hanya render UI, binding event                     │
│  - Tidak memanggil API langsung                       │
│  - Tidak memodifikasi data langsung                   │
│  - Delegasi action ke store / dispatch                │
├──────────────────────────────────────────────────────┤
│                      STATE                            │
│  Stores (.store.ts)                                   │
│  - Menyimpan state aplikasi                           │
│  - Methods: load, save, update                        │
│  - Satu source of truth per domain                    │
├──────────────────────────────────────────────────────┤
│                      LOGIC                            │
│  Utils (.ts)                                          │
│  - Pure functions: perhitungan, validasi, format      │
│  - Tidak punya state                                  │
│  - Fully testable                                     │
├──────────────────────────────────────────────────────┤
│                      DATA                             │
│  Data Layer (data/)                                   │
│  - localStorage / IndexedDB (client-side)             │
│  - REST API call di server-side                       │
│  - Adapter pattern: ganti backend tanpa ubah UI        │
└──────────────────────────────────────────────────────┘
```

### 6.2 Component Responsibility

| Tanggung jawab           | Dilakukan di                                               |
| ------------------------ | ---------------------------------------------------------- |
| Menampilkan data         | `*.svelte` (via props atau store subscription)             |
| Format angka, tanggal    | `lib/utils/*.ts` (pure function, panggil di template)      |
| Fetch API / localStorage | `lib/data/db.ts` atau SvelteKit `load` function            |
| State management         | `lib/stores/*.store.ts` atau `lib/features/*/*.store.ts`   |
| Event handling           | Svelte `on:click`, `on:submit` di komponen                 |
| Routing                  | SvelteKit file-based routing                               |
| Validation               | `zod` di backend; form-level di client via Input component |

### 6.3 Data Flow

```
User Action (click submit)
  → Component handles event (on:submit)
    → Store method called (transactionsStore.add(data))
      → Pure util called (validateTransaction, toBase)
        → Data layer called (db.save, then persist to localStorage/API)
      → Store updates state (optimistic update)
    → Reactive Svelte re-render
  → Toast notification to confirm
```

### 6.4 Service Isolation

Meskipun saat ini menggunakan localStorage, struktur harus mendukung migrasi ke backend REST API tanpa mengubah komponen:

```ts
// lib/data/db.ts
export interface DataAdapter {
  loadTransactions(month: string): Promise<Transaction[]>;
  saveTransaction(tx: Transaction): Promise<void>;
  deleteTransaction(id: string): Promise<void>;
  // ...
}

// Implementasi localStorage
const localAdapter: DataAdapter = { ... };

// Implementasi REST API (masa depan)
const apiAdapter: DataAdapter = { ... };

// Ganti adapter tanpa sentuh komponen
const adapter = localStorage ? localAdapter : apiAdapter;
```

---

## 7. State Management

### 7.1 Svelte Stores Architecture

```
Global Stores (lib/stores/)
├── user.store.ts          — user, baseCurrency, isAuthenticated
├── theme.store.ts         — theme (dark/light), privacy mode
├── rates.store.ts         — exchange rates, lastUpdated, source
└── toast.store.ts         — global toast queue

Feature Stores (lib/features/*/)
├── auth/auth.store.ts     — login/register state, session
├── transactions/transactions.store.ts — filter, list, CRUD
├── accounts/accounts.store.ts          — list, CRUD
├── budgets/budgets.store.ts            — list, sweep state
├── simulator/simulator.store.ts        — params, results
└── recap/recap.store.ts                — active month, summary
```

### 7.2 Store Guidelines

- Store global hanya untuk state yang dipakai lintas fitur (user, theme, rates, toast).
- Store fitur untuk state spesifik satu fitur. Jangan mengimpor store fitur dari komponen fitur lain.
- Setiap store menyediakan reset method untuk logout/cleanup.
- Writable store dengan `$store` auto-subscribe pattern.

```ts
// Contoh: theme.store.ts
import { writable } from 'svelte/store';

type Theme = 'dark' | 'light';
type Privacy = boolean;

export const theme = writable<Theme>('dark');
export const privacy = writable<Privacy>(false);

export function toggleTheme() {
	theme.update((t) => (t === 'dark' ? 'light' : 'dark'));
}
export function togglePrivacy() {
	privacy.update((p) => !p);
}
export function initTheme() {
	// Load dari localStorage
	const saved = localStorage.getItem('uangku_theme');
	if (saved === 'light' || saved === 'dark') theme.set(saved);
}
```

### 7.3 Reactive Side-Effects

Gunakan Svelte `$effect` (atau `theme.subscribe`) untuk sinkronisasi DOM:

```svelte
<script lang="ts">
	import { theme } from '$lib/stores/theme.store';
	import { onMount } from 'svelte';

	let currentTheme: string;
	const unsub = theme.subscribe((t) => {
		currentTheme = t;
		document.documentElement.classList.toggle('dark', t === 'dark');
	});
	onMount(() => unsub);
</script>
```

---

## 8. Theme System

### 8.1 Dark/Light Mode

```html
<!-- Implementasi CSS Custom Properties -->
<style>
	:global(.dark) {
		--bg: #0b0b0d;
		--surface: #15151a;
		--text: #f2f0ea;
	}
	:global(html:not(.dark)) {
		--bg: #f5f3ee;
		--surface: #ffffff;
		--text: #1a1a1e;
	}
</style>
```

Tailwind `darkMode: 'class'` memungkinkan `dark:bg-bg soft`.

### 8.2 Privacy Mode

CSS approach (bukan JS blur agar ringan):

```css
.privacy .money {
	filter: blur(9px);
	user-select: none;
	pointer-events: none;
}
```

Semua angka ditampilkan dengan class `money`. Privacy toggle menambahkan class ke `<body>`.

### 8.3 CSS Structure

```
app.css
├── @tailwind base/components/utilities
├── CSS Custom Properties (dark + light)
├── @layer base {
│     html, body defaults
│     .money (tabular-nums + transition)
│     .privacy .money (filter: blur)
│   }
├── @layer components {
│     .btn, .btn-primary, .btn-ghost, .btn-danger (Tailwind @apply)
│     .stat, .stat .value
│     .chip, .chip-gold, .chip-green, .chip-gray
│     .prog, .prog-fill (.ok, .warn, .over)
│     .modal-overlay, .modal
│     .toast
│   }
├── @layer utilities {
│     Tailwind utilities
│   }
├── @media print {
│     The print styles
│   }
└── scrollbar styling
```

---

## 9. Chart.js Integration

### 9.1 Architecture

Setiap chart adalah komponen Svelte terpisah dengan lifecycle sendiri:

```svelte
<!-- lib/charts/LineChart.svelte -->
<script lang="ts">
	import { onMount, onDestroy, afterUpdate } from 'svelte';
	import { Chart, registerables } from 'chart.js';
	import { chartColors } from './chartColors';
	Chart.register(...registerables);

	export let labels: string[];
	export let datasets: ChartDataset[];

	let canvas: HTMLCanvasElement;
	let chart: Chart;

	onMount(() => {
		chart = new Chart(canvas, {
			type: 'line',
			data: { labels, datasets },
			options: {/* standard options */}
		});
	});

	// Reactive update
	$: if (chart) {
		chart.data = { labels, datasets };
		chart.update('none');
	}

	onDestroy(() => chart?.destroy());
</script>

<canvas bind:this={canvas} class="h-full w-full"></canvas>
```

### 9.2 Chart Colors (Dynamic Theme)

```ts
// lib/charts/chartColors.ts
import { get } from 'svelte/store';
import { theme } from '$lib/stores/theme.store';

export function chartColors() {
	const isDark = get(theme) === 'dark';
	return {
		text: isDark ? '#8E8B96' : '#6E6A76',
		grid: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,15,20,0.07)',
		accent: '#C9A96A',
		accentGlow: 'rgba(201,169,106,0.25)',
		green: '#6FCF97',
		red: '#E07A7A'
	};
}
```

### 9.3 Chart Types

| Chart    | Component                     | Fungsionality               | Related Page |
| -------- | ----------------------------- | --------------------------- | ------------ |
| Area     | `charts/AreaChart.svelte`     | Pengeluaran harian (7 hari) | Dashboard    |
| Doughnut | `charts/DoughnutChart.svelte` | Pengeluaran per kategori    | Dashboard    |
| Line     | `charts/LineChart.svelte`     | Simulasi nominal vs riil    | Simulator    |

---

## 10. Routing & Layouts

### 10.1 Route Structure (SvelteKit)

```
/auth/login         → No sidebar, centering layout
/auth/register      → No sidebar, centering layout
/(app)/dashboard    → Sidebar + Topbar
/(app)/transactions → Sidebar + Topbar
/(app)/accounts     → Sidebar + Topbar
/(app)/budgets      → Sidebar + Topbar
/(app)/simulator    → Sidebar + Topbar
/(app)/recap        → Sidebar + Topbar
/(app)/recap/print  → Minimal, no chrome, print-optimized
```

### 10.2 Auth Guard (Root Layout)

```svelte
<!-- routes/+layout.svelte -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { user } from '$lib/stores/user.store';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';

	onMount(() => {
		if (!$user && !$page.url.pathname.startsWith('/auth')) {
			goto('/auth/login');
		}
	});
</script>

<slot />
```

### 10.3 App Layout

```svelte
<!-- routes/(app)/+layout.svelte -->
<script lang="ts">
	import Sidebar from '$lib/components/organisms/Sidebar.svelte';
	import Topbar from '$lib/components/organisms/Topbar.svelte';
	import ToastContainer from '$lib/components/molecules/ToastContainer.svelte';
	import { page } from '$app/stores';
</script>

<div class="bg-bg flex h-screen">
	<Sidebar />
	<div class="flex min-w-0 flex-1 flex-col">
		<Topbar />
		<main class="relative z-1 flex-1 overflow-y-auto px-8 pb-10">
			<slot />
		</main>
	</div>
</div>
<ToastContainer />
```

---

## 11. Implementation Checklist

### Phase 1: Foundation

- [ ] `tailwind.config.js` — warna, font, radius, shadow, spacing
- [ ] `app.css` — CSS variables, base styles, component classes, print
- [ ] `lib/data/types.ts` — TypeScript interfaces semua model
- [ ] `lib/data/db.ts` — localStorage adapter + seed data
- [ ] `lib/data/defaultRates.ts` — fallback kurs

### Phase 2: Shared Components (Atoms + Molecules)

- [ ] `lib/components/atoms/` — Button, Input, Select, Badge, ProgressBar, Icon, Text/Heading
- [ ] `lib/components/molecules/` — StatCard, Modal, ToastContainer, ConfirmDialog
- [ ] `lib/stores/` — user, theme, toast, rates

### Phase 3: Features (Iterasi per fitur)

- [ ] Auth: LoginForm, RegisterForm + store + guard layout
- [ ] Transactions: TransactionTable, QuickAddModal, FilterBar + store
- [ ] Accounts: AccountCard, AccountFormModal, RatesStrip + store
- [ ] Budgets: BudgetRow, BudgetFormModal, SweepCard, InterestCard + store
- [ ] Simulator: SimulatorForm, SimulatorOutput + store + LineChart
- [ ] Recap: RecapHero, CategoryBarChart + store + print layout

### Phase 4: Charts

- [ ] `lib/charts/chartColors.ts`
- [ ] AreaChart (dashboard)
- [ ] DoughnutChart (dashboard)
- [ ] LineChart (simulator)

### Phase 5: Polish

- [ ] Animasi transisi halaman (Svelte `transition:fade`)
- [ ] Privacy mode (CSS class toggle via store)
- [ ] Responsive (sidebar → bottom nav di mobile)
- [ ] Keyboard shortcuts (`P` for privacy)
- [ ] Loading states (Skeleton component)
- [ ] Error boundaries per feature

---

## Appendix: CSS Class Naming Convention

Semua class CSS menggunakan Tailwind utility classes langsung. Hanya class kustom untuk komponen yang terlalu kompleks di-mix dengan `@apply`:

```css
/* Gunakan @apply hanya untuk komponen yang dipakai >3x */
.btn-primary {
	@apply bg-accent border-accent hover:bg-accent-strong hover:border-accent-strong rounded-button font-semibold text-[#14110A] transition-all duration-200 hover:shadow-[0_8px_24px_var(--accent-glow)];
}
```

> **Preferensi:** Gunakan Tailwind utility langsung di template (`class="bg-accent text-white rounded-button"`) daripada `@apply`. Simpan `@apply` untuk pola yang sangat umum (`.btn`, `.stat`, `.chip`).

---

_Dokumen ini hidup — perbarui seiring perkembangan implementasi.  
Terakhir diperbarui: Agustus 2026_
