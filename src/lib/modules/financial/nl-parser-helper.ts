import type {
	AccountEntity,
	BudgetCategoryEntity,
	CategorizationRuleEntity,
	TransactionTypeEnum
} from './types';

export interface ParsedNaturalTransaction {
	type: TransactionTypeEnum;
	amount: number | null;
	description: string;
	transactionDate: string; // YYYY-MM-DD
	accountId: string | null;
	categoryId: string | null;
	matchedHints: string[];
}

const BUILTIN_CATEGORY_KEYWORDS: Array<{ keywords: string[]; categoryHints: string[] }> = [
	{
		keywords: ['makan', 'warteg', 'nasi', 'bakso', 'mie', 'kopi', 'cafe', 'sarapan', 'snack', 'minum', 'jajan'],
		categoryHints: ['makan', 'konsumsi', 'kuliner', 'jajan', 'food']
	},
	{
		keywords: ['bensin', 'pertamax', 'pertalite', 'solar', 'ojol', 'gojek', 'grab', 'parkir', 'tol', 'kereta', 'busway'],
		categoryHints: ['bensin', 'transport', 'transportasi', 'kendaraan']
	},
	{
		keywords: ['listrik', 'pln', 'air', 'pdam', 'wifi', 'internet', 'indihome', 'pulsa', 'paket data', 'kost', 'kontrakan'],
		categoryHints: ['kost', 'tagihan', 'listrik', 'utilitas', 'internet']
	},
	{
		keywords: ['indomaret', 'alfamart', 'supermarket', 'belanja', 'sabun', 'kebutuhan'],
		categoryHints: ['belanja', 'kebutuhan', 'rumah tangga', 'groceries']
	},
	{
		keywords: ['gaji', 'salary', 'bonus', 'thr', 'freelance', 'project', 'proyek', 'komisi'],
		categoryHints: ['gaji', 'pemasukan', 'bonus', 'freelance', 'proyek']
	}
];

/**
 * Mengurai kalimat input cepat Bahasa Indonesia secara 100% lokal (tanpa API eksternal)
 * Contoh: "Makan siang warteg 25rb tunai kemarin" -> amount: 25000, type: EXPENSE, accountId: Tunai, ...
 */
export function parseNaturalTransactionInput(
	rawInput: string,
	context: {
		accounts: AccountEntity[];
		categories: BudgetCategoryEntity[];
		rules?: CategorizationRuleEntity[];
		referenceDate?: Date;
	}
): ParsedNaturalTransaction {
	const trimmed = rawInput.trim();
	const lower = trimmed.toLowerCase();
	const matchedHints: string[] = [];

	// 1. Ekstrak Nominal (mendukung 25rb, 25k, 1.5jt, 50.000, 150000)
	let amount: number | null = null;
	let textWithoutAmount = trimmed;

	const suffixMatch = /\b(\d+(?:[.,]\d+)?)\s*(rb|ribu|k|jt|juta)\b/i.exec(trimmed);
	if (suffixMatch) {
		const baseNumber = parseFloat(suffixMatch[1].replace(',', '.'));
		const unit = suffixMatch[2].toLowerCase();
		const multiplier = unit === 'jt' || unit === 'juta' ? 1_000_000 : 1_000;
		amount = Math.round(baseNumber * multiplier);
		textWithoutAmount = trimmed.replace(suffixMatch[0], ' ').replace(/\s+/g, ' ').trim();
		matchedHints.push(`Nominal: Rp ${amount.toLocaleString('id-ID')}`);
	} else {
		const plainNumberMatch = /\b(\d{1,3}(?:\.\d{3})+|\d{4,})\b/.exec(trimmed);
		if (plainNumberMatch) {
			amount = parseInt(plainNumberMatch[1].replace(/\./g, ''), 10);
			textWithoutAmount = trimmed.replace(plainNumberMatch[0], ' ').replace(/\s+/g, ' ').trim();
			matchedHints.push(`Nominal: Rp ${amount.toLocaleString('id-ID')}`);
		}
	}

	// 2. Ekstrak Tanggal Relatif
	const refDate = context.referenceDate ? new Date(context.referenceDate) : new Date();
	if (/\bkemarin\b/i.test(lower)) {
		refDate.setUTCDate(refDate.getUTCDate() - 1);
		textWithoutAmount = textWithoutAmount.replace(/\bkemarin\b/gi, '').trim();
		matchedHints.push('Tanggal: Kemarin');
	} else if (/\bhari ini\b/i.test(lower)) {
		textWithoutAmount = textWithoutAmount.replace(/\bhari ini\b/gi, '').trim();
	}
	const transactionDate = refDate.toISOString().slice(0, 10);

	// 3. Deteksi Tipe Transaksi
	let type: TransactionTypeEnum = 'EXPENSE';
	if (/\b(gaji|terima|dapat|bonus|thr|pemasukan|income|cair)\b/i.test(lower)) {
		type = 'INCOME';
		matchedHints.push('Tipe: Pemasukan');
	} else if (/\b(transfer|tf|pindah saldo)\b/i.test(lower)) {
		type = 'TRANSFER';
		matchedHints.push('Tipe: Transfer');
	}

	// 4. Deteksi Rekening berdasarkan nama akun user (aman dari karakter spesial seperti "(Rp 0)")
	let accountId: string | null = null;
	for (const accountItem of context.accounts) {
		const normalizedAccountName = accountItem.name.replace(/\([^)]*\)/g, '').trim().toLowerCase();
		const accountTokens = normalizedAccountName
			.split(/[^a-z0-9]+/i)
			.filter((token) => token.length >= 3);
		if (
			(normalizedAccountName && lower.includes(normalizedAccountName)) ||
			accountTokens.some((token) => {
				const escapedToken = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
				return new RegExp(`\\b${escapedToken}\\b`, 'i').test(lower);
			})
		) {
			accountId = accountItem.id;
			matchedHints.push(`Rekening: ${accountItem.name}`);
			break;
		}
	}

	// 5. Deteksi Kategori: prioritas (a) User Rules, (b) Nama Kategori langsung, (c) Kamus Keyword Lokal
	let categoryId: string | null = null;

	if (context.rules && context.rules.length > 0) {
		const sortedRules = [...context.rules].sort((a, b) => b.priority - a.priority);
		const matchedRule = sortedRules.find((rule) => lower.includes(rule.keyword.toLowerCase()));
		if (matchedRule) {
			categoryId = matchedRule.categoryId;
			if (!accountId && matchedRule.accountId) {
				accountId = matchedRule.accountId;
			}
			matchedHints.push(`Aturan: "${matchedRule.keyword}"`);
		}
	}

	const flowFilter = type === 'INCOME' ? 'INCOME' : 'EXPENSE';
	const relevantCategories = context.categories.filter((cat) => cat.flowType === flowFilter);

	if (!categoryId) {
		const directCat = relevantCategories.find((cat) => lower.includes(cat.name.toLowerCase()));
		if (directCat) {
			categoryId = directCat.id;
			matchedHints.push(`Kategori: ${directCat.name}`);
		}
	}

	if (!categoryId) {
		for (const mapping of BUILTIN_CATEGORY_KEYWORDS) {
			if (mapping.keywords.some((kw) => lower.includes(kw))) {
				const matchedCat = relevantCategories.find((cat) =>
					mapping.categoryHints.some((hint) => cat.name.toLowerCase().includes(hint))
				);
				if (matchedCat) {
					categoryId = matchedCat.id;
					matchedHints.push(`Kategori: ${matchedCat.name}`);
					break;
				}
			}
		}
	}

	const description = textWithoutAmount.replace(/\s+/g, ' ').trim() || trimmed;

	return {
		type,
		amount,
		description,
		transactionDate,
		accountId,
		categoryId,
		matchedHints
	};
}
