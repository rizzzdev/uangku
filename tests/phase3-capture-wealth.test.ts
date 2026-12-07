import { describe, expect, it } from 'bun:test';
import {
	applyCategorizationRules,
	isDuplicateCandidate,
	parseCsvRows,
	parseIndonesianAmount,
	parseIndonesianDate,
	validateTransactionSplits
} from '#lib/modules/financial/csv-importer-helper';
import { parseNaturalTransactionInput } from '#lib/modules/financial/nl-parser-helper';
import { parseIndonesianReceiptText } from '#lib/modules/storage/receipt-ocr';
import { buildNetWorthTrend, simulateDebtPayoff } from '#lib/modules/financial/wealth-helper';
import type {
	AccountEntity,
	BudgetCategoryEntity,
	CategorizationRuleEntity
} from '#lib/modules/financial/types';

const now = new Date('2026-12-07T05:00:00.000Z');

describe('Phase 3: CSV Importer, Rules & Split Transaction Validation', () => {
	it('parses semicolon and comma delimited CSVs with quoted values', () => {
		const raw = 'Tanggal;Keterangan;Nominal\r\n07/12/2026;"TRSF E-BANKING; INDOMARET";Rp 75.500,00';
		const rows = parseCsvRows(raw);
		expect(rows.length).toBe(2);
		expect(rows[1][1]).toBe('TRSF E-BANKING; INDOMARET');
		expect(rows[1][2]).toBe('Rp 75.500,00');
	});

	it('parses Indonesian bank amounts and dates accurately', () => {
		expect(parseIndonesianAmount('Rp 1.250.000,50 DB')).toEqual({
			amount: 1250000.5,
			hintType: 'EXPENSE'
		});
		expect(parseIndonesianAmount('+500,000.00 CR')).toEqual({
			amount: 500000,
			hintType: 'INCOME'
		});

		const parsedDate = parseIndonesianDate('25/11/2026');
		expect(parsedDate?.toISOString().slice(0, 10)).toBe('2026-11-25');
	});

	it('matches categorization rules by highest priority and detects duplicates', () => {
		const rules: CategorizationRuleEntity[] = [
			{
				id: 'r1',
				keyword: 'indomaret',
				categoryId: 'cat-groceries',
				flowType: 'EXPENSE',
				priority: 1,
				createdAt: now,
				updatedAt: now
			},
			{
				id: 'r2',
				keyword: 'indomaret point',
				categoryId: 'cat-coffee',
				flowType: 'EXPENSE',
				priority: 10,
				createdAt: now,
				updatedAt: now
			}
		];

		const matched = applyCategorizationRules('QRIS INDOMARET POINT COFFEE', rules);
		expect(matched?.categoryId).toBe('cat-coffee');

		const dup = isDuplicateCandidate(
			{ transactionDate: now, amount: 75500, description: 'Indomaret' },
			[
				{
					transactionDate: new Date('2026-12-07T02:00:00.000Z'),
					amount: 75500,
					description: 'QRIS Indomaret Kemang'
				}
			]
		);
		expect(dup).toBe(true);
	});

	it('validates transaction split totals strictly', () => {
		expect(
			validateTransactionSplits(100_000, [
				{ categoryId: 'c1', amount: 60_000 },
				{ categoryId: 'c2', amount: 40_000 }
			]).valid
		).toBe(true);

		expect(
			validateTransactionSplits(100_000, [
				{ categoryId: 'c1', amount: 60_000 },
				{ categoryId: 'c2', amount: 30_000 }
			]).valid
		).toBe(false);
	});
});

describe('Phase 3: Zero-API Natural Language Parser & Local Receipt OCR Parser', () => {
	const accounts: AccountEntity[] = [
		{ id: 'acc-bca', name: 'BCA Utama', type: 'REGULAR', balance: 5_000_000, createdAt: now, updatedAt: now },
		{ id: 'acc-cash', name: 'Tunai', type: 'CASH', balance: 300_000, createdAt: now, updatedAt: now }
	];
	const categories: BudgetCategoryEntity[] = [
		{
			id: 'cat-makan',
			name: 'Makan',
			flowType: 'EXPENSE',
			categoryType: 'MANDATORY',
			iconName: 'restaurant',
			colorHex: '#C9A96A',
			createdAt: now,
			updatedAt: now
		},
		{
			id: 'cat-gaji',
			name: 'Gaji',
			flowType: 'INCOME',
			categoryType: 'MANDATORY',
			incomeType: 'FIXED',
			iconName: 'payments',
			colorHex: '#6FCF97',
			createdAt: now,
			updatedAt: now
		}
	];

	it('parses casual Indonesian expense & income strings without any external API', () => {
		const expenseParsed = parseNaturalTransactionInput('Makan siang warteg 25rb tunai kemarin', {
			accounts,
			categories,
			referenceDate: now
		});
		expect(expenseParsed.type).toBe('EXPENSE');
		expect(expenseParsed.amount).toBe(25_000);
		expect(expenseParsed.accountId).toBe('acc-cash');
		expect(expenseParsed.categoryId).toBe('cat-makan');
		expect(expenseParsed.transactionDate).toBe('2026-12-06');

		const incomeParsed = parseNaturalTransactionInput('Gaji Desember 8.5jt BCA', {
			accounts,
			categories,
			referenceDate: now
		});
		expect(incomeParsed.type).toBe('INCOME');
		expect(incomeParsed.amount).toBe(8_500_000);
		expect(incomeParsed.accountId).toBe('acc-bca');
		expect(incomeParsed.categoryId).toBe('cat-gaji');

		// Regression test: account labels containing parentheses/symbols like "Dompet Tunai (Rp 0)" must not throw RegExp SyntaxError
		const formattedAccounts: AccountEntity[] = [
			{ id: 'acc-dompet', name: 'Dompet Tunai (Rp 0)', type: 'CASH', balance: 0, createdAt: now, updatedAt: now }
		];
		const regressionParsed = parseNaturalTransactionInput('makan siang kemarin 25rb', {
			accounts: formattedAccounts,
			categories,
			referenceDate: now
		});
		expect(regressionParsed.amount).toBe(25_000);
		expect(regressionParsed.description).toBe('makan siang');
		expect(regressionParsed.transactionDate).toBe('2026-12-06');
		expect(regressionParsed.categoryId).toBe('cat-makan');
	});

	it('extracts total, date, and merchant from Indonesian thermal receipt text', () => {
		const sampleOcr = `
			INDOMARET KEMANG RAYA
			JL. KEMANG RAYA NO. 12
			06/12/2026 14:22
			ROTI TAWAR         15.000
			SUSU UHT           22.500
			SUBTOTAL           37.500
			DISKON              2.500
			TOTAL BAYAR        35.000
			TUNAI              50.000
			KEMBALI            15.000
		`;
		const extracted = parseIndonesianReceiptText(sampleOcr);
		expect(extracted.merchantName).toBe('INDOMARET KEMANG RAYA');
		expect(extracted.amount).toBe(35_000);
		expect(extracted.date).toBe('2026-12-06');
	});
});

describe('Phase 3: Debt Payoff Simulator (Snowball vs Avalanche) & Net Worth Trend', () => {
	it('avalanche saves more interest than snowball when high-rate debt is larger', () => {
		const debts = [
			{
				id: 'd-small-low',
				creditorName: 'Pinjaman Teman',
				type: 'PAYABLE' as const,
				status: 'UNPAID' as const,
				remainingAmount: 2_000_000,
				interestRatePa: 0,
				minimumPayment: 300_000
			},
			{
				id: 'd-large-high',
				creditorName: 'Kartu Kredit',
				type: 'PAYABLE' as const,
				status: 'PARTIAL' as const,
				remainingAmount: 10_000_000,
				interestRatePa: 24,
				minimumPayment: 500_000
			}
		];

		const snowball = simulateDebtPayoff(debts, 500_000, 'SNOWBALL');
		const avalanche = simulateDebtPayoff(debts, 500_000, 'AVALANCHE');

		expect(snowball.payoffOrder[0].id).toBe('d-small-low');
		expect(avalanche.totalInterestPaid).toBeLessThan(snowball.totalInterestPaid);
	});

	it('merges historical net worth snapshots with live current month', () => {
		const trend = buildNetWorthTrend(
			[
				{
					id: 's1',
					userId: 'u1',
					periodKey: '2026-10',
					totalAssets: 15_000_000,
					totalLiabilities: 5_000_000,
					netWorth: 10_000_000,
					createdAt: now
				}
			],
			'2026-12',
			22_000_000,
			3_000_000
		);

		expect(trend.length).toBe(2);
		expect(trend[1].netWorth).toBe(19_000_000);
	});
});
