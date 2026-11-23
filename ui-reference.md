# UangKu — UI Design Reference

> **Framework:** Tailwind CSS v4 (CSS-first, `@theme` directive)  
> **Aesthetic:** Luxury Minimalism — elegan, bersih, whitespace kaya, tipografi pertama  
> **Semua nilai ukuran menggunakan kelipatan 4** (4, 8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, …)

---

## 1. Brand & Aesthetic

| Atribut          | Nilai                                                         |
| ---------------- | ------------------------------------------------------------- |
| Nama Aplikasi    | **UangKu**                                                    |
| Tagline          | _Personal Finance & Wealth Management_                        |
| Typeface Display | Fraunces (serif) — untuk angka besar, heading, hero           |
| Typeface Body    | Inter (sans-serif) — untuk UI, tabel, teks bacaan             |
| Ikon             | Google Material Icons (Apache 2.0)                            |
| Chart Library    | Chart.js 4.x (MIT)                                            |
| Palet Utama      | Monokromatik (charcoal / off-white) + aksen emas _muted gold_ |
| Suasana          | Tenang, profesional, mewah dalam kesederhanaan                |

### Prinsip Visual

| Prinsip              | Deskripsi                                                                                |
| -------------------- | ---------------------------------------------------------------------------------------- |
| **Typography-First** | Tipografi adalah elemen dekoratif utama. _Display typeface_ untuk hierarki visual.       |
| **Whitespace Luas**  | Tidak ada elemen yang berdesakan — setiap komponen punya ruang bernapas.                 |
| **Batas Halus**      | Border 1px dengan opacity rendah; tidak ada garis tebal atau kotak.                      |
| **Bayangan Lembut**  | `box-shadow` dengan spread besar dan blur tinggi; tidak tajam.                           |
| **Glow Subtle**      | Radial gradient di sudut kanan atas sebagai _ambient glow_.                              |
| **Aksen Emas**       | Satu warna aksen (`#C9A96A`) yang konsisten di tombol utama, indikator aktif, highlight. |
| **Animasi Natural**  | Easing `cubic-bezier(0.2, 0.8, 0.2, 1)` untuk sebagian besar transisi.                   |

---

## 2. Design Tokens — Tailwind v4 `@theme`

Semua token didefinisikan di `src/app.css` menggunakan directive `@theme` (Tailwind v4, CSS-first configuration — **tidak ada** `tailwind.config.js`).

### 2.1 Warna — Dark / Light

```css
@import 'tailwindcss';

@variant dark (&:where(.dark, .dark *));

@theme {
	/* ───── Background ───── */
	--color-bg: #0b0b0d;
	--color-bg-soft: #101014;
	--color-surface: #15151a;
	--color-surface-2: #1b1b21;

	/* ───── Border ───── */
	--color-border: rgba(255, 255, 255, 0.07);
	--color-border-strong: rgba(255, 255, 255, 0.14);

	/* ───── Text ───── */
	--color-text: #f2f0ea;
	--color-text-dim: #8e8b96;
	--color-text-faint: #5e5b66;

	/* ───── Accent (Gold) ───── */
	--color-accent: #c9a96a;
	--color-accent-strong: #dfc18a;
	--color-accent-soft: rgba(201, 169, 106, 0.12);
	--color-accent-glow: rgba(201, 169, 106, 0.22);

	/* ───── Semantic ───── */
	--color-green: #6fcf97;
	--color-green-soft: rgba(111, 207, 151, 0.12);
	--color-red: #e07a7a;
	--color-red-soft: rgba(224, 122, 122, 0.12);
	--color-amber: #d9a65c;
	--color-amber-soft: rgba(217, 166, 92, 0.14);

	/* ───── Light Mode Overrides ───── */
	--color-bg-light: #f5f3ee;
	--color-bg-light-soft: #efede7;
	--color-surface-light: #ffffff;
	--color-surface-light-2: #faf9f6;
	--color-border-light: rgba(15, 15, 20, 0.09);
	--color-border-light-strong: rgba(15, 15, 20, 0.18);
	--color-text-light: #1a1a1e;
	--color-text-light-dim: #6e6a76;
	--color-text-light-faint: #9c97a3;
	--color-accent-light: #9a7b3f;
	--color-accent-light-strong: #7e632f;
	--color-accent-light-soft: rgba(154, 123, 63, 0.1);
	--color-accent-light-glow: rgba(154, 123, 63, 0.18);
	--color-green-light: #2e9e66;
	--color-green-light-soft: rgba(46, 158, 102, 0.1);
	--color-red-light: #c75b5b;
	--color-red-light-soft: rgba(199, 91, 91, 0.1);
	--color-amber-light: #b07f2e;
	--color-amber-light-soft: rgba(176, 127, 46, 0.12);

	/* ───── Shadows ───── */
	--shadow-card: 0 24px 70px rgba(0, 0, 0, 0.55);
	--shadow-card-sm: 0 8px 24px rgba(0, 0, 0, 0.35);
	--shadow-card-light: 0 24px 70px rgba(40, 35, 25, 0.12);
	--shadow-card-light-sm: 0 8px 24px rgba(40, 35, 25, 0.08);

	/* ───── Radius ───── */
	--radius-card: 16px;
	--radius-button: 12px;
	--radius-input: 12px;
	--radius-pill: 99px;

	/* ───── Font Family ───── */
	--font-display: 'Fraunces', Georgia, serif;
	--font-body: 'Inter', system-ui, sans-serif;

	/* ───── Spacing (kelipatan 4) ───── */
	--spacing-card-pad: 24px; /* p-6 */
	--spacing-view: 32px; /* p-8 */
	--spacing-topbar: 20px; /* p-5 */
	--spacing-grid: 16px; /* gap-4 */
	--spacing-stack: 12px; /* gap-3 */
	--spacing-sidebar: 236px; /* sidebar width */

	/* ───── Z-Index ───── */
	--z-modal: 100;
	--z-toast: 200;
	--z-overlay: 50;
}
```

> **Catatan Light Mode:** Untuk light mode, CSS Custom Properties diganti nilainya menggunakan selector `:not(.dark)`:
>
> ```css
> :root:not(.dark) {
> 	--color-bg: #f5f3ee;
> 	--color-surface: #ffffff;
> 	--color-text: #1a1a1e;
> 	/* dst — override semua dark token */
> }
> ```

### 2.2 Typography Scale

```css
@theme {
	/* Font size — kelipatan 4 terdekat */
	--text-xs: 0.75rem; /* 12px */
	--text-sm: 0.875rem; /* 14px ← body default */
	--text-base: 1rem; /* 16px */
	--text-lg: 1.25rem; /* 20px */
	--text-xl: 1.5rem; /* 24px */
	--text-2xl: 2rem; /* 32px */
	--text-3xl: 2.5rem; /* 40px */
	--text-4xl: 3rem; /* 48px */
}
```

| Kelas Tailwind | Ukuran | Penggunaan                                |
| -------------- | ------ | ----------------------------------------- |
| `text-xs`      | 12px   | Label, caption, chip                      |
| `text-sm`      | 14px   | **Default** — body text, paragraf, tombol |
| `text-base`    | 16px   | Kartu judul, input                        |
| `text-lg`      | 20px   | Sub-heading, akun balance                 |
| `text-2xl`     | 32px   | Page title, stat card value               |
| `text-3xl`     | 40px   | Dashboard greeting, hero number           |
| `text-4xl`     | 48px   | Recap hero balance                        |

### 2.3 Font Weight

| Weight   | CSS | Penggunaan                  |
| -------- | --- | --------------------------- |
| Regular  | 400 | Body text, paragraf         |
| Medium   | 500 | Display numbers, page title |
| Semibold | 600 | Button, label, table header |
| Bold     | 700 | Emphasis, active state      |

### 2.4 Spacing (Kelipatan 4)

Tailwind v4 tetap menggunakan skala 4px. Berikut mapping penggunaan:

| Kelas   | Nilai | Penggunaan                    |
| ------- | ----- | ----------------------------- |
| `gap-1` | 4px   | Ikon & teks dalam tombol icon |
| `gap-2` | 8px   | Antar elemen dalam baris      |
| `gap-3` | 12px  | Stack vertikal form field     |
| `gap-4` | 16px  | Grid gap, antar kartu         |
| `p-4`   | 16px  | Padding minimal card          |
| `p-5`   | 20px  | Topbar padding                |
| `p-6`   | 24px  | Standar card inner padding    |
| `p-8`   | 32px  | View horizontal padding       |
| `gap-6` | 24px  | Antar grup dalam sidebar      |
| `w-60`  | 240px | Sidebar width (236 → 240)     |

### 2.5 Border Radius

| Kelas          | Nilai | Penggunaan                        |
| -------------- | ----- | --------------------------------- |
| `rounded-lg`   | 8px   | Avatar, badge kecil               |
| `rounded-xl`   | 12px  | **Default** — button, input, chip |
| `rounded-2xl`  | 16px  | **Kartu** — card, modal           |
| `rounded-3xl`  | 24px  | Login card, hero card             |
| `rounded-full` | 99px  | Badge pill, indicator             |

### 2.6 Shadows

| Kelas        | Custom Value       | Penggunaan               |
| ------------ | ------------------ | ------------------------ |
| `shadow-sm`  | `--shadow-card-sm` | Kartu dalam grid         |
| `shadow-md`  | —                  | Card hover state         |
| `shadow-xl`  | `--shadow-card`    | Modal, dropdown          |
| `shadow-2xl` | —                  | Login card (dengan glow) |

### 2.7 Transitions

```css
--ease-out-soft: cubic-bezier(0.2, 0.8, 0.2, 1);
```

| Trigger       | Durasi | Properti                    | Easing     |
| ------------- | ------ | --------------------------- | ---------- |
| Theme switch  | 350ms  | `background`, `color`       | `ease`     |
| Hover card    | 250ms  | `transform`, `border-color` | `ease`     |
| Button active | 150ms  | `transform: scale`          | `ease`     |
| Privacy blur  | 350ms  | `filter`                    | `ease`     |
| Modal enter   | 300ms  | `opacity`, `scale`          | `out-soft` |
| Toast slide   | 350ms  | `translateX`, `opacity`     | `out-soft` |
| Progress bar  | 600ms  | `width`                     | `out-soft` |

---

## 3. Component Visual Specifications

### 3.1 Atom: Button

| Variant    | Kelas                                                                                                                                                                                  | Visual                                  |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Primary    | `bg-accent text-[#14110A] rounded-xl px-5 py-[10px] font-semibold text-sm hover:bg-accent-strong hover:shadow-[0_8px_24px_var(--color-accent-glow)] active:scale-[.98] transition-all` | Emas solid, teks gelap, glow saat hover |
| Ghost      | `text-text-dim hover:text-text hover:bg-surface-2 rounded-xl px-4 py-[10px] font-medium text-sm`                                                                                       | Transparan, muncul saat hover           |
| Danger     | `bg-red-soft text-red rounded-xl px-4 py-[10px] font-medium text-sm hover:bg-red hover:text-white`                                                                                     | Background merah soft → solid           |
| Icon       | `p-[9px] rounded-xl text-text-dim hover:text-text hover:bg-surface-2`                                                                                                                  | Lingkaran icon 36×36                    |
| Sm (small) | Seperti di atas + `px-3 py-[6px] text-xs rounded-lg`                                                                                                                                   | Versi kecil                             |

### 3.2 Atom: Input

```
[ Label (text-xs, uppercase, tracking-wider, text-text-dim) ]
┌────────────────────────────────────────────┐
│  placeholder text                   [icon] │
│  bg-surface-2  border-border  rounded-xl   │
│  p-[11px_14px]  text-sm                   │
└────────────────────────────────────────────┘
   ^ focus: border-accent + ring-3 accent-soft
```

Edge case:

- **Error:** `border-red` + `ring-3 red-soft`
- **Disabled:** `opacity-50 cursor-not-allowed`

### 3.3 Atom: Dropdown (Custom — Full Control)

Dropdown kustom menggantikan `<select>` native sepenuhnya. Memberikan kontrol penuh atas styling, animasi, dan aksesibilitas keyboard.

```
┌─────────────────────────────────────────────────┐
│  [icon]  Selected Option              [▼ chevron]│
│  ─────────────────────────────────────────────── │
│  bg-surface-2  border-border  rounded-xl         │
│  p-[12px_16px]  text-sm  font-medium             │
│  cursor-pointer  user-select:none                │
└──────────────────────┬──────────────────────────┘
                       │ click
┌──────────────────────▼──────────────────────────┐
│                                                   │
│  ▸ Option 1                                       │
│  ▸ Option 2                        ○ status      │
│  ▸ Option 3  ✓ (selected)                         │
│  ▸ Option 4                                       │
│                                                   │
│  bg: var(--color-surface)                         │
│  border: 1px solid var(--color-border-strong)     │
│  border-radius: 12px                               │
│  box-shadow: var(--shadow-card)                    │
│  padding: 4px                                      │
│  min-width: 100%                                   │
│  z-index: 50                                       │
└───────────────────────────────────────────────────┘
```

**Struktur DOM:**

```html
<div class="dd-wrapper relative">
	<!-- Trigger button -->
	<button
		class="dd-trigger bg-surface-2 border-border flex w-full cursor-pointer items-center gap-3 rounded-xl border p-[12px_16px] text-sm font-medium"
		aria-haspopup="listbox"
		aria-expanded="false"
	>
		<span class="material-icons text-text-dim text-base">icon_name</span>
		<span class="flex-1 text-left">Selected</span>
		<span class="material-icons text-text-faint transition-transform duration-200">
			expand_more
		</span>
	</button>
	<!-- Panel -->
	<div
		class="dd-panel bg-surface border-border-strong ease-out-soft invisible absolute top-full left-0 z-50 mt-[4px] w-full min-w-[160px] translate-y-[-4px] rounded-xl border py-1 opacity-0 shadow-xl transition-all duration-200"
		role="listbox"
	>
		<button
			class="text-text-dim hover:bg-accent-soft hover:text-accent flex w-full items-center gap-3 rounded-lg px-4 py-[10px] text-sm transition-colors duration-150"
			role="option"
			aria-selected="true"
		>
			<span class="w-4"></span>
			<span>Option text</span>
			<span class="material-icons text-accent ml-auto text-base">check</span>
		</button>
	</div>
</div>
```

**States:**

| State               | Trigger                              | Panel                                   |
| ------------------- | ------------------------------------ | --------------------------------------- |
| **Default**         | `border-border` `bg-surface-2`       | Tersembunyi (invisible)                 |
| **Hover**           | `border-border-strong`               | —                                       |
| **Open**            | `border-accent` `ring-3 accent-soft` | Visible, `translate-y-0`, `opacity-100` |
| **Option hover**    | —                                    | `bg-accent-soft text-accent`            |
| **Option selected** | Teks trigger berubah                 | `text-accent` + icon `check`            |
| **Disabled**        | `opacity-50 cursor-not-allowed`      | Tidak bisa dibuka                       |

**Keyboard Navigation:**

| Tombol            | Aksi                       |
| ----------------- | -------------------------- |
| `Enter` / `Space` | Buka panel / Pilih option  |
| `↑` / `↓`         | Navigasi antar option      |
| `Escape`          | Tutup panel                |
| `Tab`             | Tutup panel + pindah fokus |

**CSS Classes (vanilla JS fallback):**

```css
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
.dd-trigger:focus-visible {
	border-color: var(--color-accent);
	box-shadow: 0 0 0 3px var(--color-accent-soft);
}
.dd-trigger[aria-expanded='true'] .chevron {
	transform: rotate(180deg);
}
.dd-panel {
	position: absolute;
	top: 100%;
	left: 0;
	margin-top: 4px;
	min-width: 100%;
	width: max-content;
	max-width: 320px;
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
	transition: all 0.2s cubic-bezier(0.2, 0.8, 0.2, 1);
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
	color: var(--color-accent);
}
```

> **Fallback:** Untuk form dengan banyak select yang kompleks, native `<select>` tetap bisa digunakan dengan styling dasar (appearance-none + custom chevron via background SVG). Tapi untuk UX terbaik, semua select kritis (base currency, kategori, rekening) menggunakan dropdown kustom.

**Svelte component** → lihat `ui-architecture.md` bagian 2.x untuk implementasi Svelte dengan slot + keyboard handler terintegrasi.

### 3.4 Molecule: StatCard

```
┌──────────────────────────────────────────────┐
│  icon         label (text-xs, uppercase)     │
│                                             │
│  value (text-2xl font-display font-medium)   │
│                                             │
│  delta (text-xs font-semibold chip-style)   │
│       background bg-green-soft/text-green    │
│       atau bg-red-soft/text-red              │
└──────────────────────────────────────────────┘
      background: var(--color-surface)
      border: 1px solid var(--color-border)
      border-radius: var(--radius-card)
      padding: 20px card-pad-5
      box-shadow: var(--shadow-card-sm)
```

### 3.5 Molecule: Badge / Chip

| Variant | Kelas                                                                                                   | Warna  |
| ------- | ------------------------------------------------------------------------------------------------------- | ------ |
| Gold    | `bg-accent-soft text-accent rounded-full px-[10px] py-[3px] text-xs font-semibold`                      | Emas   |
| Green   | `bg-green-soft text-green rounded-full px-[10px] py-[3px] text-xs font-semibold`                        | Hijau  |
| Gray    | `bg-surface-2 text-text-dim border border-border rounded-full px-[10px] py-[3px] text-xs font-semibold` | Netral |

### 3.6 Molecule: ProgressBar

```
Kategori Name ─────────────────────── Rp 2.300.000 / Rp 3.000.000
├─────────────────────────────────────┤
▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░ 76%  ← .prog-fill (.ok / .warn / .over)
├─ 7px height ───────────────────────┤
  bg: var(--color-surface-2)
  fill ok:   bg-green  ( < 85% )
  fill warn: bg-amber  (85-99%)
  fill over: bg-red    (100%+)
```

### 3.7 Organism: Modal

```
┌──────────────────────────────────────────────┐
│ Title                            [close icon]│
├──────────────────────────────────────────────┤
│                                              │
│  Content (form / confirm / etc.)             │
│                                              │
├──────────────────────────────────────────────┤
│           [Batal]                    [Simpan] │
└──────────────────────────────────────────────┘
```

- **Overlay:** `fixed inset-0 bg-black/60 backdrop-blur-md z-100`
- **Box:** `bg-surface border border-border-strong rounded-2xl shadow-xl p-7 w-[min(520px,100%)] max-h-[90vh] overflow-y-auto`
- **Animation:** `scale-95 → scale-100` + `opacity-0 → 1`, durasi 300ms, easing out-soft

### 3.8 Organism: Toast

```
┌────────────────────────────────────────────────┐
│ [icon]  Pesan notifikasi                       │
│ border-left: 3px solid var(--color-accent)     │
│ background: var(--color-surface)               │
│ rounded-xl shadow-xl px-[17px] py-[13px]       │
│ min-w-[270px] max-w-[360px]                    │
└────────────────────────────────────────────────┘
  Success: border-left green
  Warn:   border-left amber
  Error:  border-left red
  Anim:   translateX(30px) → translateX(0), 350ms out-soft
```

### 3.9 Organism: Sidebar

```
┌──── 240px (w-60) ────────┐
│                          │
│  Logo UangKu [icon]      │ padding: p-6 pb-8
│  tagline                 │
│                          │
│  ● Dashboard             │ gap-3
│  ● Transaksi             │ p-[11px_14px]
│  ● Rekening              │ rounded-xl
│  ● Budget                │ text-text-dim → active: bg-accent-soft text-text
│  ● Simulasi Investasi    │ icon: 21px
│  ● Rekap Bulanan         │
│                          │
│  ─────────────────────   │ border-border
│                          │
│  [Reset Demo]            │ p-4
│  [avatar] demo           │
└──────────────────────────┘
  bg: var(--color-bg-soft)
  border: border-r border-border
```

### 3.10 Halaman: Login

```
┌────────────────────────────────────────────────────┐
│                                                    │
│                    ┌────────────┐                   │
│                    │  【 icon 】 │                   │
│                    │  UangKu    │                   │
│                    │  tagline   │                   │
│                    ├────────────┤                   │
│                    │ [Masuk] [Daftar]  tab toggle  │
│                    │ Username   │                   │
│                    │ Password   │                   │
│                    │ [───────]  │                   │
│                    │  btn-primary│                  │
│                    │ Akun demo   │                  │
│                    └────────────┘                   │
│                                                    │
│  bg: var(--color-bg) + radial-gradient glow         │
│  orbs: .login-orb 380px blurs                       │
│  card: rounded-3xl p-10 shadow-2xl                  │
│  width: min(420px, 92vw)                            │
└────────────────────────────────────────────────────┘
```

---

## 4. Chart Color Scheme (Chart.js)

```ts
// lib/charts/chartColors.ts — bereaksi terhadap tema
{
  text:   isDark ? '#8E8B96' : '#6E6A76',
  grid:   isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,15,20,0.07)',
  accent:       '#C9A96A',
  accentGlow:   'rgba(201,169,106,0.25)',
  green:        '#6FCF97',
  red:          '#E07A7A',
  // Warna kategori donut (sama di dark & light)
  chartCategory: ['#C9A96A','#6FCF97','#E07A7A','#7FB4E8','#C79BE0','#E8B47F','#7FD0C9','#A7B87F'],
}
```

### Chart Types

| Chart                      | Tampilan                                                              | Digunakan di                   |
| -------------------------- | --------------------------------------------------------------------- | ------------------------------ |
| **Area Chart**             | Line gradient fill, `tension: 0.42`, `pointRadius: 0`, border accent  | Dashboard — pengeluaran 7 hari |
| **Doughnut Chart**         | Cutout 68%, border 3px surface, legend di bawah                       | Dashboard — category donut     |
| **Line Chart (Simulator)** | 2 line: nominal (solid accent) vs real (dashed green), `tension: 0.3` | Simulasi Investasi             |

---

## 5. CSS Component Classes (`app.css`)

```css
@layer components {
	.btn {
		@apply inline-flex items-center gap-2 rounded-xl px-5 py-[10px] text-sm font-semibold whitespace-nowrap transition-all duration-200;
	}
	.btn-primary {
		@apply btn bg-accent border-accent hover:bg-accent-strong border text-[#14110A] hover:shadow-[0_8px_24px_var(--color-accent-glow)] active:scale-[.98];
	}
	.btn-ghost {
		@apply btn text-text-dim hover:bg-surface-2 hover:text-text border-transparent bg-transparent;
	}
	.btn-danger {
		@apply btn bg-red-soft text-red hover:bg-red border-transparent hover:text-white;
	}
	.btn-sm {
		@apply rounded-lg px-3 py-[6px] text-xs;
	}
	.btn-icon {
		@apply text-text-dim hover:text-text hover:bg-surface-2 inline-flex items-center justify-center rounded-xl p-[9px];
	}

	.stat {
		@apply relative overflow-hidden p-5;
	}
	.stat .label {
		@apply text-text-dim flex items-center gap-[7px] text-xs font-semibold tracking-wider uppercase;
	}
	.stat .value {
		@apply mt-[10px] font-display text-2xl font-medium tracking-tight;
	}

	.chip {
		@apply inline-flex items-center gap-[5px] rounded-full px-[10px] py-[3px] text-xs font-semibold;
	}
	.chip-gold {
		@apply chip bg-accent-soft text-accent;
	}
	.chip-green {
		@apply chip bg-green-soft text-green;
	}
	.chip-gray {
		@apply chip bg-surface-2 text-text-dim border-border border;
	}

	.prog {
		@apply bg-surface-2 h-[7px] overflow-hidden rounded-full;
	}
	.prog-fill {
		@apply ease-out-soft h-full rounded-full transition-all duration-[600ms];
	}
	.prog-fill.ok {
		@apply bg-green;
	}
	.prog-fill.warn {
		@apply bg-amber;
	}
	.prog-fill.over {
		@apply bg-red;
	}

	.modal-overlay {
		@apply fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-5 backdrop-blur-md;
		animation: fadeIn 0.2s ease;
	}
	.modal {
		@apply bg-surface border-border-strong max-h-[90vh] w-[min(520px,100%)] overflow-y-auto rounded-2xl border p-7 shadow-xl;
		animation: pop 0.3s var(--ease-out-soft);
	}
	.toast {
		@apply bg-surface border-border-strong flex max-w-[360px] min-w-[270px] items-center gap-[11px] rounded-xl border px-[17px] py-[13px] text-sm shadow-xl;
		border-left-width: 3px;
		border-left-color: var(--color-accent);
	}
}
```

---

_Dokumen referensi visual — gunakan untuk konsistensi UI antar halaman.  
Update saat ada perubahan token atau komponen baru._
