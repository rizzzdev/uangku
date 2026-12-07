import type {
	AccountEntity,
	BudgetCategoryEntity,
	BudgetPeriodEntity,
	DebtRecordEntity,
	TransactionEntity
} from '#lib/modules/financial/types';

function escapeCsvCell(rawValue: string | number | null | undefined): string {
	if (rawValue === null || rawValue === undefined) {
		return '';
	}
	const stringValue = String(rawValue);
	if (/[",\r\n]/.test(stringValue)) {
		return `"${stringValue.replace(/"/g, '""')}"`;
	}
	return stringValue;
}

/**
 * Mengonversi daftar transaksi menjadi string CSV (RFC 4180) dengan UTF-8 BOM
 * agar langsung terbaca rapi di Microsoft Excel maupun Google Sheets Indonesia.
 */
export function formatTransactionsToCsv(transactions: TransactionEntity[]): string {
	const headers = [
		'Tanggal',
		'Tipe',
		'Nominal',
		'Rekening',
		'Rekening Tujuan',
		'Kategori',
		'Deskripsi',
		'Bukti Struk'
	];

	const rows = transactions.map((transactionItem) => {
		const isoDate =
			transactionItem.transactionDate instanceof Date
				? transactionItem.transactionDate.toISOString().slice(0, 10)
				: String(transactionItem.transactionDate).slice(0, 10);

		return [
			escapeCsvCell(isoDate),
			escapeCsvCell(transactionItem.type),
			escapeCsvCell(transactionItem.amount),
			escapeCsvCell(transactionItem.account?.name ?? transactionItem.accountId),
			escapeCsvCell(transactionItem.toAccountId ?? ''),
			escapeCsvCell(transactionItem.category?.name ?? ''),
			escapeCsvCell(transactionItem.description),
			escapeCsvCell(transactionItem.receiptPath ?? '')
		].join(',');
	});

	return '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
}

export interface AccountBackupPayload {
	exportedAt: string;
	schemaVersion: string;
	accounts: AccountEntity[];
	categories: BudgetCategoryEntity[];
	budgetPeriods: BudgetPeriodEntity[];
	transactions: TransactionEntity[];
	debts: DebtRecordEntity[];
}

export function buildAccountBackupPayload(input: {
	accounts: AccountEntity[];
	categories: BudgetCategoryEntity[];
	budgetPeriods: BudgetPeriodEntity[];
	transactions: TransactionEntity[];
	debts: DebtRecordEntity[];
}): AccountBackupPayload {
	return {
		exportedAt: new Date().toISOString(),
		schemaVersion: '2.0',
		accounts: input.accounts,
		categories: input.categories,
		budgetPeriods: input.budgetPeriods,
		transactions: input.transactions,
		debts: input.debts
	};
}
