# UangKu — UI Architecture & Implementation Guide

> **Frontend:** SvelteKit 2 + Tailwind CSS v4 + Chart.js 4  
> **Methodology:** Atomic Design, Feature-Based Structure, DRY, SoC (Separation of Concerns)

---

## 1. Arsitektur Berlapis (Layered Architecture)

```
┌──────────────────────────────────────────────────────────────┐
│                     PRESENTATION LAYER                        │
│  *.svelte — komponen, halaman, layout                        │
│  - Render UI, binding event                                  │
│  - Tidak memanggil API/data layer langsung                    │
│  - Delegasi semua aksi ke store atau dispatch                │
│  - Format data via pure function di utils                     │
├──────────────────────────────────────────────────────────────┤
│                    STATE MANAGEMENT LAYER                     │
│  *.store.ts — Svelte writable/derived stores                  │
│  - Satu source of truth per domain                            │
│  - Methods untuk CRUD + transformasi data                     │
│  - Memanggil data layer untuk persist                         │
│  - Bereaksi terhadap perubahan user/theme                     │
├──────────────────────────────────────────────────────────────┤
│                     BUSINESS LOGIC LAYER                      │
│  *.ts — pure functions di lib/utils/                          │
│  - money.ts: konversi, format, perhitungan                    │
│  - budget.ts: spent calc, sweep calc, alert threshold         │
│  - rates.ts: fetch kurs, fallback                             │
│  - idempotency.ts: cek duplikasi bunga harian                 │
│  - Tidak punya state — fully testable                         │
├──────────────────────────────────────────────────────────────┤
│                       DATA LAYER                              │
│  lib/data/ — adapter pattern                                  │
│  - db.ts: load/save dari localStorage (Phase 1)               │
│  - REST API client (Phase 2 — Express backend)                │
│  - Ganti adapter tanpa ubah komponen Svelte                   │
└──────────────────────────────────────────────────────────────┘
```

**Aturan SoC:**

| Jangan                                 | Lakukan                                           |
| -------------------------------------- | ------------------------------------------------- |
| `fetch()` langsung di komponen         | Panggil store method → store panggil data layer   |
| `localStorage.getItem()` di template   | Store yang subscribe ke data layer                |
| Format uang dengan `.toFixed()` inline | Panggil `fmt()`/`fmtBase()` dari `money.ts`       |
| `new Chart()` di file halaman          | Gunakan wrapper `<AreaChart>` komponen            |
| Logic budget di komponen tabel         | Panggil `budgetSpent(catId, ym)` dari `budget.ts` |

---

## 2. Atomic Design Component Hierarchy

### 2.1 Atom

Komponen terkecil yang tidak dapat dipecah lagi. Hanya menerima props, tidak punya state internal.

```
src/lib/components/atoms/
├── Button.svelte              — primary, ghost, danger, icon, sm variants
├── Input.svelte               — text, number, date, password; + label slot
├── Dropdown.svelte            — custom select replacement (full keyboard + a11y)
├── Badge.svelte               — chip, status indicator
├── ProgressBar.svelte         — bar dengan ok/warn/over states
├── Icon.svelte                — wrapper Material Icons + icon-only container
├── Avatar.svelte              — user initial circle
├── StatValue.svelte           — angka besar display + label
├── Toggle.svelte              — switch untuk privacy/theme
├── SegmentedControl.svelte    — tab toggle (expense/income/transfer)
└── Heading.svelte             — konsisten font-display
```

#### Dropdown.svelte — Implementasi

```svelte
<script lang="ts">
	import { onMount, onDestroy } from 'svelte';

	interface DropdownOption {
		value: string;
		label: string;
		icon?: string; // Material icon name (opsional)
		disabled?: boolean;
	}

	let {
		options = [] as DropdownOption[],
		value = '',
		placeholder = 'Pilih...',
		disabled = false,
		icon = '', // icon trigger
		class: className = '',
		onChange = (val: string) => {}
	}: {
		options: DropdownOption[];
		value: string;
		placeholder?: string;
		disabled?: boolean;
		icon?: string;
		class?: string;
		onChange?: (val: string) => void;
	} = $props();

	let open = $state(false);
	let highlightedIdx = $state(-1);
	let wrapperEl: HTMLDivElement;
	let triggerEl: HTMLButtonElement;
	let panelEl: HTMLDivElement;

	const selected = $derived(options.find((o) => o.value === value));

	function toggle() {
		if (disabled) return;
		open = !open;
		if (open) {
			highlightedIdx = options.findIndex((o) => o.value === value);
		}
	}

	function select(val: string) {
		value = val;
		open = false;
		onChange(val);
	}

	function onKeydown(e: KeyboardEvent) {
		if (!open) {
			if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
				e.preventDefault();
				toggle();
			}
			return;
		}
		switch (e.key) {
			case 'Escape':
				open = false;
				triggerEl?.focus();
				break;
			case 'ArrowDown':
				e.preventDefault();
				highlightedIdx = Math.min(highlightedIdx + 1, options.length - 1);
				break;
			case 'ArrowUp':
				e.preventDefault();
				highlightedIdx = Math.max(highlightedIdx - 1, 0);
				break;
			case 'Enter':
			case ' ':
				e.preventDefault();
				if (highlightedIdx >= 0 && !options[highlightedIdx]?.disabled) {
					select(options[highlightedIdx].value);
				}
				break;
			case 'Tab':
				open = false;
				break;
		}
	}

	function handleClickOutside(e: MouseEvent) {
		if (open && wrapperEl && !wrapperEl.contains(e.target as Node)) {
			open = false;
		}
	}

	onMount(() => document.addEventListener('mousedown', handleClickOutside));
	onDestroy(() => document.removeEventListener('mousedown', handleClickOutside));

	// Scroll highlighted option into view
	$effect(() => {
		if (open && panelEl && highlightedIdx >= 0) {
			const opt = panelEl.querySelectorAll('[role="option"]')[highlightedIdx];
			opt?.scrollIntoView({ block: 'nearest' });
		}
	});
</script>

<div class="dd-wrapper {className}" bind:this={wrapperEl}>
	<button
		bind:this={triggerEl}
		class="dd-trigger"
		class:open
		aria-haspopup="listbox"
		aria-expanded={open}
		{disabled}
		onclick={toggle}
		onkeydown={onKeydown}
	>
		{#if icon}
			<span class="material-icons text-text-dim text-base">{icon}</span>
		{/if}
		<span class="flex-1 truncate text-left">
			{selected ? selected.label : placeholder}
		</span>
		<span
			class="material-icons text-text-faint transition-transform duration-200"
			class:rotate-180={open}
		>
			expand_more
		</span>
	</button>

	<div bind:this={panelEl} class="dd-panel" class:open role="listbox" onkeydown={onKeydown}>
		{#each options as opt, i (opt.value)}
			<button
				class="dd-option"
				class:selected={opt.value === value}
				class:highlighted={i === highlightedIdx}
				class:opacity-50={opt.disabled}
				disabled={opt.disabled}
				role="option"
				aria-selected={opt.value === value}
				on:click={() => !opt.disabled && select(opt.value)}
				onmouseenter={() => (highlightedIdx = i)}
			>
				{#if opt.icon}
					<span class="material-icons text-base">{opt.icon}</span>
				{:else}
					<span class="w-4"></span>
				{/if}
				<span class="flex-1 text-left">{opt.label}</span>
				{#if opt.value === value}
					<span class="material-icons text-accent text-base">check</span>
				{/if}
			</button>
		{/each}
	</div>
</div>

<style>
	.dd-wrapper {
		position: relative;
	}
	.dd-trigger {
		display: flex;
		align-items: center;
		gap: 12px;
		width: 100%;
		padding: 12px 16px;
		border-radius: 12px;
		cursor: pointer;
		border: 1px solid var(--color-border);
		background: var(--color-surface-2);
		color: var(--color-text);
		font-size: 14px;
		font-weight: 500;
		text-align: left;
		transition:
			border-color 0.2s,
			box-shadow 0.2s;
	}
	.dd-trigger:hover {
		border-color: var(--color-border-strong);
	}
	.dd-trigger:focus-visible,
	.dd-trigger.open {
		border-color: var(--color-accent);
		box-shadow: 0 0 0 3px var(--color-accent-soft);
	}
	.dd-trigger:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
	.rotate-180 {
		transform: rotate(180deg);
	}

	.dd-panel {
		position: absolute;
		top: calc(100% + 4px);
		left: 0;
		min-width: 100%;
		width: max-content;
		max-width: 300px;
		max-height: 240px;
		overflow-y: auto;
		background: var(--color-surface);
		border: 1px solid var(--color-border-strong);
		border-radius: 12px;
		box-shadow: var(--shadow-card);
		z-index: 50;
		padding: 4px;
		opacity: 0;
		visibility: hidden;
		transform: translateY(-4px);
		transition: all 0.2s var(--ease-out-soft, cubic-bezier(0.2, 0.8, 0.2, 1));
	}
	.dd-panel.open {
		opacity: 1;
		visibility: visible;
		transform: translateY(0);
	}

	.dd-option {
		display: flex;
		align-items: center;
		gap: 12px;
		width: 100%;
		padding: 10px 16px;
		border-radius: 8px;
		font-size: 13.5px;
		font-weight: 500;
		color: var(--color-text-dim);
		background: transparent;
		border: none;
		cursor: pointer;
		transition:
			background 0.15s,
			color 0.15s;
	}
	.dd-option:hover,
	.dd-option.highlighted {
		background: var(--color-accent-soft);
		color: var(--color-accent);
	}
	.dd-option.selected {
		color: var(--color-text);
	}
	.dd-panel::-webkit-scrollbar {
		width: 6px;
	}
	.dd-panel::-webkit-scrollbar-thumb {
		background: var(--color-border-strong);
		border-radius: 99px;
	}
</style>
```

### 2.2 Molecule

Gabungan atom yang membentuk unit fungsional.

```
src/lib/components/molecules/
├── StatCard.svelte       — StatValue + Icon + Badge + delta
├── InputGroup.svelte     — Label + Input + error message
├── SearchBar.svelte      — Input + Icon pencarian
├── CurrencySelect.svelte — Icon + Select (base currency)
├── BudgetScale.svelte    — Label + ProgressBar + amount per scale
├── TransactionRow.svelte — Icon + Text + Badge + amount
├── CategoryBar.svelte    — Icon + Text + ProgressBar + amount + %
├── MonthNav.svelte       — chevron kiri/kanan + label bulan
├── Modal.svelte          — overlay + centering + close handler
├── ToastContainer.svelte — daftar toast dari store
└── ConfirmDialog.svelte  — modal konfirmasi + promise-based API
```

### 2.3 Organism

Gabungan molekul yang membentuk bagian fungsional halaman.

```
src/lib/components/organisms/
├── StatGrid.svelte       — grid StatCard × 4
├── Sidebar.svelte        — logo + nav + user chip
├── Topbar.svelte         — page title + actions (currency, theme, privacy, add)
├── TransactionTable.svelte — filter + rows + bulk actions
├── BudgetCard.svelte     — BudgetScale × 3 + SweepChip
├── AccountCard.svelte    — avatar + balance + metadata
├── QuickAddForm.svelte   — segmented control + field form submit
├── FilterBar.svelte      — type/category/account selects + search
├── InvestmentForm.svelte — input + sliders + output summary
├── RecapHero.svelte      — big number + chip summary
└── CategoryBarChart.svelte — daftar kategori dengan bar horizontal
```

### 2.4 Template

Layout halaman — menentukan struktur grid dan penempatan organism.

```
src/routes/
├── +layout.svelte                 — Root layout: init theme, auth guard
├── auth/+layout.svelte            — Fullscreen centered (login/register)
├── (app)/+layout.svelte           — Sidebar + Topbar + main area
└── recap/print/+layout.svelte     — Minimal, no sidebar, white bg
```

### 2.5 Page

Halaman spesifik — gabungan organism.

| Route            | Key Components                                                            |
| ---------------- | ------------------------------------------------------------------------- |
| `/auth/login`    | LoginForm (organism)                                                      |
| `/auth/register` | RegisterForm (organism)                                                   |
| `/dashboard`     | StatGrid + AreaChart + DoughnutChart + TransactionTable mini + BudgetCard |
| `/transactions`  | TransactionTable + QuickAddForm (modal) + FilterBar                       |
| `/accounts`      | AccountCard × N + AccountFormModal + RatesStrip                           |
| `/budgets`       | BudgetCard × N + BudgetFormModal + SweepCard + InterestCard               |
| `/simulator`     | InvestmentForm + SimulatorOutput + LineChart                              |
| `/recap`         | MonthNav + RecapHero + StatGrid + CategoryBarChart + TransactionTable     |
| `/recap/print`   | RecapHero (print-optimized) + full table + category breakdown             |

---

## 3. Feature-Based Directory Structure

```
src/
├── app.html                    ← SvelteKit shell (fonts, meta, chart.js CDN)
├── app.css                     ← Tailwind v4 @import "tailwindcss"
│                                  @theme { design tokens }
│                                  @layer components { .btn, .stat, .chip, … }
│                                  @media print { … }
│
├── lib/
│   ├── components/
│   │   ├── atoms/              ← shared atomic components
│   │   ├── molecules/          ← shared molecular composites
│   │   └── organisms/          ← shared complex sections
│   │
│   ├── features/               ← feature-scoped components + stores
│   │   ├── auth/
│   │   │   ├── LoginForm.svelte
│   │   │   ├── RegisterForm.svelte
│   │   │   └── auth.store.ts
│   │   ├── transactions/
│   │   │   ├── QuickAddForm.svelte
│   │   │   ├── FilterBar.svelte
│   │   │   └── transactions.store.ts
│   │   ├── accounts/
│   │   │   ├── AccountCard.svelte     ← override molecules untuk fitur ini
│   │   │   ├── AccountFormModal.svelte
│   │   │   ├── RatesStrip.svelte
│   │   │   └── accounts.store.ts
│   │   ├── budgets/
│   │   │   ├── BudgetCard.svelte
│   │   │   ├── BudgetFormModal.svelte
│   │   │   ├── SweepCard.svelte
│   │   │   ├── InterestCard.svelte
│   │   │   └── budgets.store.ts
│   │   ├── simulator/
│   │   │   ├── InvestmentForm.svelte
│   │   │   ├── SimulatorOutput.svelte
│   │   │   └── simulator.store.ts
│   │   └── recap/
│   │       ├── RecapHero.svelte
│   │       └── recap.store.ts
│   │
│   ├── charts/                 ← Chart.js wrappers (lifecycle management)
│   │   ├── AreaChart.svelte
│   │   ├── DoughnutChart.svelte
│   │   ├── LineChart.svelte
│   │   └── chartColors.ts      ← dynamic theme-aware colors
│   │
│   ├── stores/                 ← global singleton stores
│   │   ├── user.store.ts       — user, baseCurrency, isAuthenticated
│   │   ├── theme.store.ts      — mode dark/light, privacy toggle
│   │   ├── rates.store.ts      — kurs, lastUpdated, source
│   │   └── toast.store.ts      — queue global toast
│   │
│   ├── utils/                  ← pure functions, zero side effects
│   │   ├── money.ts            — fmt, fmtBase, toBase, netWorth
│   │   ├── date.ts             — monthKey, todayISO, shiftMonth, monthLabel
│   │   ├── rates.ts            — refreshRates (Frankfurter API), fallback
│   │   ├── budget.ts           — budgetSpent, budgetSpentToday, sweepCalc
│   │   └── idempotency.ts      — daily interest idempotent check
│   │
│   └── data/                   ← data adapter pattern
│       ├── db.ts               — loadDB, saveDB, seedDB (localStorage)
│       ├── types.ts            — TypeScript interfaces (User, Account, etc.)
│       └── api.ts              — (future) REST API client → Express backend
│
└── routes/                     ← SvelteKit file-based routing
    ├── +layout.svelte          ← init theme, auth guard redirect
    ├── +page.svelte            ← redirect to /dashboard
    ├── auth/
    │   ├── +layout.svelte      ← centered layout tanpa sidebar
    │   ├── login/+page.svelte
    │   └── register/+page.svelte
    ├── (app)/                  ← grouped route: authenticated
    │   ├── +layout.svelte      ← Sidebar + Topbar layout
    │   ├── +page.svelte        ← redirect ke /dashboard
    │   ├── dashboard/+page.svelte
    │   ├── transactions/+page.svelte
    │   ├── accounts/+page.svelte
    │   ├── budgets/+page.svelte
    │   ├── simulator/+page.svelte
    │   └── recap/
    │       ├── +page.svelte
    │       └── print/+page.svelte   ← print-optimized
    └── api/                    ← (hanya jika SvelteKit handle backend)
```

### Aturan Penempatan Komponen

| Kondisi                           | Letakkan di                                   |
| --------------------------------- | --------------------------------------------- |
| Komponen reusable di >1 fitur     | `lib/components/{atoms,molecules,organisms}/` |
| Komponen hanya dipakai di 1 fitur | `lib/features/{fitur}/`                       |
| Store global (lintas fitur)       | `lib/stores/`                                 |
| Store spesifik fitur              | `lib/features/{fitur}/`                       |
| Komponen Chart (lifecycle khusus) | `lib/charts/`                                 |

---

## 4. DRY Principles

### 4.1 Don't Repeat Design Tokens

```css
/* ✅ BENAR */
<button class="bg-accent text-[#14110A] rounded-xl px-5 py-[10px]">

/* ❌ SALAH */
<button style="background: #C9A96A; color: #14110A; border-radius: 12px; padding: 10px 20px;">
```

### 4.2 Don't Repeat Money Logic

```ts
// ✅ Semua di money.ts — satu tempat
export function toBase(amount: number, currency: string): number;
export function fmt(amount: number, currency: string, opts?: object): string;
export function netWorth(accounts: Account[], base: string): number;

// ❌ Jangan buat rumus sendiri di komponen
// ❌ Jangan panggil Intl.NumberFormat langsung di template
```

### 4.3 Don't Repeat Form Patterns

Semua form menggunakan komponen `Input` yang sama:

```svelte
<Input bind:value={name} label="Nama Rekening" required />
<Select bind:value={type} label="Tipe" options={accountTypes} />
```

### 4.4 Don't Repeat Modal Lifecycle

Satu komponen `Modal.svelte` untuk semua kebutuhan:

```svelte
<Modal bind:open title="Tambah Transaksi">
	<QuickAddForm on:submit={handleAdd} on:cancel={() => (open = false)} />
</Modal>
```

### 4.5 Don't Repeat Toast / Confirm

```ts
import { toast } from '$lib/stores/toast.store';
toast.success('Transaksi berhasil dicatat');
toast.warn('Anggaran hampir habis');
toast.error('Saldo tidak mencukupi');

// Confirm dengan Promise
import { confirm } from '$lib/stores/toast.store';
if (await confirm('Hapus transaksi ini?')) deleteIt();
```

---

## 5. Separation of Concerns (SoC)

### 5.1 Component Pattern

```svelte
<!-- GOOD: component hanya handling UI -->
<script lang="ts">
	import { transactions } from '$lib/features/transactions/transactions.store';
	import TransactionRow from '$lib/components/molecules/TransactionRow.svelte';
	import { fmtBase } from '$lib/utils/money';
	import { monthKey } from '$lib/utils/date';

	let { month = monthKey(new Date()) } = $props();

	const list = $derived($transactions.filter((t) => t.date.startsWith(month)));
</script>

{#each list as tx (tx.id)}
	<TransactionRow {tx} amount={fmtBase(txInBase(tx))} />
{/each}
```

### 5.2 Store Pattern

```ts
// GOOD: store memisahkan state, logic, dan data
import { writable } from 'svelte/store';
import { db } from '$lib/data/db';
import type { Transaction } from '$lib/data/types';

function createTransactionsStore() {
	const { subscribe, update } = writable<Transaction[]>([]);

	async function load(month: string) {
		const data = await db.transactions.getByMonth(month);
		set(data);
	}

	async function add(tx: Transaction) {
		await db.transactions.save(tx);
		update((list) => [...list, tx]);
	}

	async function remove(id: string) {
		await db.transactions.delete(id);
		update((list) => list.filter((t) => t.id !== id));
	}

	return { subscribe, load, add, remove };
}

export const transactions = createTransactionsStore();
```

### 5.3 Data Adapter Pattern

```ts
// lib/data/db.ts — memungkinkan swap backend tanpa ubah store
export interface TransactionAdapter {
  getByMonth(month: string): Promise<Transaction[]>;
  save(tx: Transaction): Promise<void>;
  delete(id: string): Promise<void>;
}

// Implementasi localStorage (Phase 1)
const localAdapter: TransactionAdapter = { ... };

// Implementasi REST API (Phase 2 — backend Express)
const apiAdapter: TransactionAdapter = { ... };

export const db = {
  transactions: import.meta.env.PUBLIC_USE_API ? apiAdapter : localAdapter,
  // ... account, budget adapters
};
```

### 5.4 Aliran Data (Data Flow)

```
User klik "Simpan Transaksi"
  → QuickAddForm on:submit
    → transactionsStore.add(data)
      → money.validateAmount(data.amount)
      → money.toBase(data.amount, data.currency)
      → db.transactions.save(tx)         ← localStorage / API
    → state update (optimistic)
  → Svelte reaktif → UI update
  → toast.success('Transaksi berhasil')
```

---

## 6. Routing & Layout

### 6.1 Root Layout (`+layout.svelte`)

```svelte
<script lang="ts">
	import { onMount } from 'svelte';
	import { user } from '$lib/stores/user.store';
	import { theme } from '$lib/stores/theme.store';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';

	onMount(() => {
		// Init theme dari localStorage
		theme.init();
		// Auth guard
		if (!$user && !$page.url.pathname.startsWith('/auth')) {
			goto('/auth/login');
		}
	});
</script>

<slot />
```

### 6.2 App Layout (`(app)/+layout.svelte`)

```svelte
<script lang="ts">
	import Sidebar from '$lib/components/organisms/Sidebar.svelte';
	import Topbar from '$lib/components/organisms/Topbar.svelte';
	import ToastContainer from '$lib/components/molecules/ToastContainer.svelte';
	import { page } from '$app/stores';
</script>

<div class="bg-bg text-text flex h-screen">
	<Sidebar activeRoute={$page.route.id} />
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

## 7. Theme System Implementation

### 7.1 Dark / Light Mode (Tailwind v4)

```css
/* app.css — Tailwind v4 CSS-first config */
@import 'tailwindcss';

@variant dark (&:where(.dark, .dark *));

@theme {
	--color-bg: #0b0b0d;
	--color-surface: #15151a;
	--color-text: #f2f0ea;
	/* ... semua token dark ... */
}

/* Light mode override */
:root:not(.dark) {
	--color-bg: #f5f3ee;
	--color-surface: #ffffff;
	--color-text: #1a1a1e;
	/* ... override semua token untuk light ... */
}
```

### 7.2 Privacy Mode

```css
/* app.css — class privacy di body */
.privacy .money {
	filter: blur(9px);
	user-select: none;
	pointer-events: none;
	transition: filter 0.35s ease;
}
```

Semua angka nominal menggunakan class `money`:

```svelte
<span class="money text-2xl">{$balance}</span>
```

Toggle di Svelte store:

```ts
// theme.store.ts
export const privacy = writable(false);
export function togglePrivacy() {
	privacy.update((p) => !p);
}
```

Reaksi di layout:

```svelte
<!-- (app)/+layout.svelte -->
<script lang="ts">
	import { privacy } from '$lib/stores/theme.store';
	let p = $derived($privacy);
</script>

<body class:privacy={p}> ... </body>
```

---

## 8. State Management Architecture

### 8.1 Store Map

```
lib/stores/                     ← Global (lintas fitur)
├── user.store.ts               — user, baseCurrency, isAuthenticated
├── theme.store.ts              — mode (dark/light), privacy
├── rates.store.ts              — kurs, lastUpdated, source
└── toast.store.ts              — queue { message, type, id }

lib/features/*/*.store.ts       ← Feature-scoped
├── auth/auth.store.ts          — login state, session
├── transactions/transactions.store.ts  — list, filter, CRUD
├── accounts/accounts.store.ts          — list, form state, CRUD
├── budgets/budgets.store.ts            — list, sweep state, CRUD
├── simulator/simulator.store.ts        — params, result
└── recap/recap.store.ts                — active month, summary data
```

### 8.2 Store Guidelines

| Prinsip                                      | Penjelasan                                                                              |
| -------------------------------------------- | --------------------------------------------------------------------------------------- |
| **Single Source of Truth**                   | Setiap domain data hanya disimpan di satu store.                                        |
| **Store fitur tidak pakai store fitur lain** | `transactions.store` tidak import `budgets.store`. Komunikasi via siapa yang memanggil. |
| **Store global untuk shared state**          | Hanya state yang digunakan >1 fitur masuk global store.                                 |
| **Reset method**                             | Setiap store punya `reset()` untuk logout.                                              |
| **No side effects in reducers**              | Store boleh async (panggil data layer), tapi reducer tetap pure.                        |
| **Derived stores untuk computed**            | Jangan simpan derived state yang bisa dihitung dari state lain.                         |

---

## 9. Chart.js Integration

### 9.1 Component Pattern

```svelte
<!-- lib/charts/LineChart.svelte -->
<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { Chart, registerables } from 'chart.js';
	import { chartColors } from './chartColors';
	import { theme } from '$lib/stores/theme.store';

	Chart.register(...registerables);

	let { labels = [], datasets = [], options = {} } = $props();
	let canvas: HTMLCanvasElement;
	let chart: Chart;
	let unsubTheme: () => void;

	function createChart() {
		destroyChart();
		const colors = chartColors();
		chart = new Chart(canvas, {
			type: 'line',
			data: { labels, datasets },
			options: { responsive: true, maintainAspectRatio: false, ...options }
		});
	}

	function destroyChart() {
		chart?.destroy();
		chart = null;
	}

	onMount(() => {
		createChart();
		unsubTheme = theme.subscribe(() => createChart()); // redraw on theme change
	});

	onDestroy(() => {
		destroyChart();
		unsubTheme?.();
	});

	// Reactive update props tanpa destroy
	$effect(() => {
		if (chart) {
			chart.data = { labels, datasets };
			chart.update('none');
		}
	});
</script>

<canvas bind:this={canvas} class="w-full"></canvas>
```

### 9.2 Chart Colors (Reaktif ke Theme)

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
		red: '#E07A7A',
		colors: ['#C9A96A', '#6FCF97', '#E07A7A', '#7FB4E8', '#C79BE0', '#E8B47F', '#7FD0C9', '#A7B87F']
	};
}
```

### 9.3 Chart Lifecycle Rules

| Event        | Action                                                         |
| ------------ | -------------------------------------------------------------- |
| `onMount`    | Buat chart instance                                            |
| `onDestroy`  | `chart.destroy()`                                              |
| Theme change | `chart.destroy()` + buat baru (pakai warna baru)               |
| Data update  | `chart.data = ...; chart.update('none')` (tanpa animasi ulang) |
| Resize       | Chart.js handles via `ResizeObserver` otomatis                 |

---

## 10. Implementation Phases

### Phase 1: Foundation (Day 1–2)

- [ ] Inisialisasi SvelteKit + Tailwind v4
- [ ] Setup `app.css`: `@import "tailwindcss"` + `@theme` + component classes
- [ ] Install/import Google Fonts + Material Icons di `app.html`
- [ ] Buat `lib/data/types.ts` — semua interface TypeScript
- [ ] Buat `lib/stores/` — user, theme, toast
- [ ] Buat `lib/utils/money.ts`, `date.ts`, `rates.ts`
- [ ] Buat `lib/data/db.ts` — seed data + localStorage adapter

### Phase 2: Shared Components (Day 2–3)

- [ ] **Atoms:** Button, Input, Select, Badge, ProgressBar, Icon, Avatar, StatValue, Toggle, SegmentedControl
- [ ] **Molecules:** StatCard, InputGroup, Modal, ToastContainer, ConfirmDialog, BudgetScale, MonthNav
- [ ] **Organisms:** Sidebar, Topbar, StatGrid
- [ ] **Charts:** chartColors.ts, AreaChart, DoughnutChart, LineChart

### Phase 3: Features — Auth & Dashboard (Day 3–4)

- [ ] Auth: LoginForm + RegisterForm + auth.store + auth guard
- [ ] Dashboard: StatGrid + AreaChart + DoughnutChart + mini TransactionTable + budget cards

### Phase 4: Features — CRUD (Day 4–6)

- [ ] Transactions: TransactionTable + QuickAddForm + FilterBar + transactions.store
- [ ] Accounts: AccountCard + AccountFormModal + RatesStrip + accounts.store
- [ ] Budgets: BudgetCard + BudgetFormModal + SweepCard + InterestCard + budgets.store

### Phase 5: Features — Advanced (Day 6–7)

- [ ] Simulator: InvestmentForm + SimulatorOutput + simulator.store + LineChart
- [ ] Recap: RecapHero + CategoryBarChart + recap.store + print layout

### Phase 6: Polish (Day 7–8)

- [ ] Responsive: sidebar → bottom nav di mobile (< 768px)
- [ ] Animasi: page transitions, skeleton loading, micro-interactions
- [ ] Privacy mode: keyboard shortcut `P`, CSS blur, store toggle
- [ ] Print styles: recap/print layout
- [ ] Error handling: error boundaries, fallback UI
- [ ] Keyboard accessibility: focus ring, tab order

---

## 11. Commit Convention

```
feat(auth): add login form with validation
feat(dashboard): add cashflow area chart
feat(transactions): add quick add modal with budget check
refactor(money): extract currency conversion to money.ts
fix(transfer): correct multi-currency conversion formula
style(button): adjust hover state transition timing
```

**Prefix:** `feat`, `fix`, `style`, `refactor`, `chore`, `docs`, `test`

---

_Panduan ini hidup — perbarui seiring perkembangan implementasi.  
Terakhir diperbarui: Agustus 2026_
