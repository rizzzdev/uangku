import type {
	CategorizationRuleEntity,
	TransactionEntity,
	TransactionTypeEnum
} from './types';

export interface ParsedCsvRow {
	rawColumns: string[];
}

export interface CsvImportCandidate {
	rowIndex: number;
	transactionDate: Date;
	type: TransactionTypeEnum;
	amount: number;
	description: string;
	suggestedCategoryId?: string | null;
	suggestedAccountId?: string | null;
	isDuplicate: boolean;
}

/**
 * Mengurai teks CSV menjadi baris-baris kolom (mendukung delimiter koma `,` atau titik koma `;` serta kutip ganda).
 */
export function parseCsvRows(rawCsvText: string): string[][] {
	const cleanedText = rawCsvText.replace(/^\uFEFF/, '').trim();
	if (!cleanedText) return [];

	const firstLine = cleanedText.split(/\r?\n/)[0] ?? '';
	const semicolonCount = (firstLine.match(/;/g) || []).length;
	const commaCount = (firstLine.match(/,/g) || []).length;
	const delimiter = semicolonCount > commaCount ? ';' : ',';

	const rows: string[][] = [];
	let currentRow: string[] = [];
	let currentCell = '';
	let inQuotes = false;

	for (let index = 0; index < cleanedText.length; index++) {
		const character = cleanedText[index];
		const nextCharacter = cleanedText[index + 1];

		if (character === '"') {
			if (inQuotes && nextCharacter === '"') {
				currentCell += '"';
				index++;
			} else {
				inQuotes = !inQuotes;
			}
		} else if (character === delimiter && !inQuotes) {
			currentRow.push(currentCell.trim());
			currentCell = '';
		} else if ((character === '\n' || character === '\r') && !inQuotes) {
			if (character === '\r' && nextCharacter === '\n') {
				index++;
			}
			currentRow.push(currentCell.trim());
			if (currentRow.some((cell) => cell.length > 0)) {
				rows.push(currentRow);
			}
			currentRow = [];
			currentCell = '';
		} else {
			currentCell += character;
		}
	}

	if (currentCell.length > 0 || currentRow.length > 0) {
		currentRow.push(currentCell.trim());
		if (currentRow.some((cell) => cell.length > 0)) {
			rows.push(currentRow);
		}
	}

	return rows;
}

/**
 * Mengurai format nominal angka bank Indonesia (misal "Rp 1.250.000,00", "-500,000.00", "25000 DB").
 */
export function parseIndonesianAmount(rawAmount: string): {
	amount: number;
	hintType: 'INCOME' | 'EXPENSE' | null;
} {
	const upper = rawAmount.toUpperCase().trim();
	let hintType: 'INCOME' | 'EXPENSE' | null = null;
	if (upper.endsWith('CR') || upper.startsWith('+')) hintType = 'INCOME';
	if (upper.endsWith('DB') || upper.startsWith('-')) hintType = 'EXPENSE';

	const numericPart = upper.replace(/[^0-9.,]/g, '');
	if (!numericPart) return { amount: 0, hintType };

	const lastComma = numericPart.lastIndexOf(',');
	const lastDot = numericPart.lastIndexOf('.');

	let normalized = numericPart;
	if (lastComma > lastDot) {
		// Format Indonesia: 1.250.000,50
		normalized = numericPart.replace(/\./g, '').replace(',', '.');
	} else if (lastDot > lastComma && lastComma !== -1) {
		// Format US: 1,250,000.50
		normalized = numericPart.replace(/,/g, '');
	} else if (lastDot !== -1 && numericPart.length - lastDot - 1 === 3) {
		// Ribuan tanpa desimal: 1.250.000
		normalized = numericPart.replace(/\./g, '');
	} else if (lastComma !== -1 && numericPart.length - lastComma - 1 === 3) {
		normalized = numericPart.replace(/,/g, '');
	} else {
		normalized = numericPart.replace(',', '.');
	}

	const parsed = Math.abs(parseFloat(normalized));
	return {
		amount: Number.isFinite(parsed) ? parsed : 0,
		hintType
	};
}

/**
 * Mengurai format tanggal lokal Indonesia (DD/MM/YYYY, DD-MM-YYYY, DD/MM/YY, YYYY-MM-DD).
 */
export function parseIndonesianDate(rawDate: string): Date | null {
	const trimmed = rawDate.trim();
	if (!trimmed) return null;

	const isoMatch = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.exec(trimmed);
	if (isoMatch) {
		const year = parseInt(isoMatch[1], 10);
		const month = parseInt(isoMatch[2], 10);
		const day = parseInt(isoMatch[3], 10);
		return new Date(Date.UTC(year, month - 1, day, 5, 0, 0));
	}

	const idMatch = /^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})/.exec(trimmed);
	if (idMatch) {
		const day = parseInt(idMatch[1], 10);
		const month = parseInt(idMatch[2], 10);
		let year = parseInt(idMatch[3], 10);
		if (year < 100) year += 2000;
		return new Date(Date.UTC(year, month - 1, day, 5, 0, 0));
	}

	const fallback = new Date(trimmed);
	return Number.isNaN(fallback.getTime()) ? null : fallback;
}

/**
 * Mencocokkan deskripsi transaksi dengan daftar aturan auto-kategorisasi (urut prioritas tertinggi).
 */
export function applyCategorizationRules(
	description: string,
	rules: CategorizationRuleEntity[]
): CategorizationRuleEntity | null {
	const lowerDesc = description.toLowerCase();
	const sortedRules = [...rules].sort((firstRule, secondRule) => secondRule.priority - firstRule.priority);

	for (const ruleItem of sortedRules) {
		const keyword = ruleItem.keyword.trim().toLowerCase();
		if (keyword && lowerDesc.includes(keyword)) {
			return ruleItem;
		}
	}
	return null;
}

/**
 * Mendeteksi transaksi duplikat berdasarkan kesamaan tanggal (hari), nominal, dan deskripsi.
 */
export function isDuplicateCandidate(
	candidate: { transactionDate: Date; amount: number; description: string },
	existingTransactions: Pick<TransactionEntity, 'transactionDate' | 'amount' | 'description'>[]
): boolean {
	const candidateDay = candidate.transactionDate.toISOString().slice(0, 10);
	const candidateDesc = candidate.description.trim().toLowerCase();

	return existingTransactions.some((existing) => {
		const existingDay = existing.transactionDate.toISOString().slice(0, 10);
		const sameAmount = Math.abs(existing.amount - candidate.amount) < 0.01;
		const existingDesc = existing.description.trim().toLowerCase();
		const similarDesc =
			existingDesc === candidateDesc ||
			existingDesc.includes(candidateDesc) ||
			candidateDesc.includes(existingDesc);
		return existingDay === candidateDay && sameAmount && similarDesc;
	});
}

/**
 * Memvalidasi daftar pecahan transaksi (Split Transaction): minimal 2 pecahan dan total harus sama.
 */
export function validateTransactionSplits(
	totalAmount: number,
	splits: Array<{ categoryId: string; amount: number }>
): { valid: boolean; error?: string } {
	if (splits.length < 2) {
		return { valid: false, error: 'Split transaksi minimal terdiri dari 2 kategori.' };
	}
	if (splits.some((splitItem) => splitItem.amount <= 0 || !splitItem.categoryId)) {
		return { valid: false, error: 'Setiap pecahan harus memiliki kategori dan nominal > 0.' };
	}
	const splitSum = splits.reduce((runningSum, splitItem) => runningSum + splitItem.amount, 0);
	if (Math.abs(splitSum - totalAmount) > 0.01) {
		return {
			valid: false,
			error: `Total pecahan (Rp ${splitSum.toLocaleString('id-ID')}) harus sama dengan nominal transaksi (Rp ${totalAmount.toLocaleString('id-ID')}).`
		};
	}
	return { valid: true };
}
