import bcrypt from 'bcrypt';
import { prisma } from '../src/lib/db';
import { CacheManager } from '../src/lib/server/cache';

const BCRYPT_SALT_ROUNDS = 12;

const FALLBACK_RIZZZDEV_USER_ID = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaa0001';

const ACCOUNT_IDS = {
	cash: 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbb0001',
	bcaRegular: 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbb0002',
	jagoRegular: 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbb0003',
	jagoSavings: 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbb0004',
	seabankSavings: 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbb0005'
} as const;

const PERIOD_IDS = {
	november2026: 'cccccccc-cccc-4ccc-cccc-cccccccc2611',
	december2026: 'cccccccc-cccc-4ccc-cccc-cccccccc2612'
} as const;

const CATEGORY_IDS = {
	makan: 'dddddddd-dddd-4ddd-dddd-dddddddd0001',
	kost: 'dddddddd-dddd-4ddd-dddd-dddddddd0002',
	transport: 'dddddddd-dddd-4ddd-dddd-dddddddd0003',
	utilitas: 'dddddddd-dddd-4ddd-dddd-dddddddd0004',
	danaDarurat: 'dddddddd-dddd-4ddd-dddd-dddddddd0005',
	belanja: 'dddddddd-dddd-4ddd-dddd-dddddddd0006',
	buku: 'dddddddd-dddd-4ddd-dddd-dddddddd0007',
	aiSoftware: 'dddddddd-dddd-4ddd-dddd-dddddddd0008',
	hiburan: 'dddddddd-dddd-4ddd-dddd-dddddddd0009',
	donasi: 'dddddddd-dddd-4ddd-dddd-dddddddd0010',
	gaji: 'dddddddd-dddd-4ddd-dddd-dddddddd0011',
	freelance: 'dddddddd-dddd-4ddd-dddd-dddddddd0012',
	bungaTabungan: 'dddddddd-dddd-4ddd-dddd-dddddddd0013',
	dividen: 'dddddddd-dddd-4ddd-dddd-dddddddd0014'
} as const;

const DEBT_IDS = {
	laptopPayable: 'eeeeeeee-eeee-4eee-eeee-eeeeeeee0001',
	paylaterPayable: 'eeeeeeee-eeee-4eee-eeee-eeeeeeee0002',
	koperasiPayable: 'eeeeeeee-eeee-4eee-eeee-eeeeeeee0003',
	timReceivable: 'eeeeeeee-eeee-4eee-eeee-eeeeeeee0004',
	andiReceivable: 'eeeeeeee-eeee-4eee-eeee-eeeeeeee0005'
} as const;

interface SeedCategoryItem {
	id: string;
	name: string;
	flowType: 'INCOME' | 'EXPENSE';
	categoryType: 'MANDATORY' | 'OPTIONAL';
	incomeType: 'FIXED' | 'VARIABLE' | null;
	iconName: string;
	colorHex: string;
	allocationNov: number;
	allocationDec: number;
}

interface SeedTransactionItem {
	id: string;
	accountId: string;
	toAccountId: string | null;
	categoryId: string | null;
	debtRecordId: string | null;
	type:
		| 'INCOME'
		| 'EXPENSE'
		| 'TRANSFER'
		| 'DEBT_PAYMENT'
		| 'RECEIVABLE_DISBURSEMENT'
		| 'RECEIVABLE_PAYMENT';
	amount: number;
	transactionDate: Date;
	description: string;
}

const SEED_CATEGORIES: SeedCategoryItem[] = [
	{
		id: CATEGORY_IDS.makan,
		name: 'Makan & Minum',
		flowType: 'EXPENSE',
		categoryType: 'MANDATORY',
		incomeType: null,
		iconName: 'restaurant',
		colorHex: '#EF4444',
		allocationNov: 1800000,
		allocationDec: 1800000
	},
	{
		id: CATEGORY_IDS.kost,
		name: 'Tempat Tinggal / Kost',
		flowType: 'EXPENSE',
		categoryType: 'MANDATORY',
		incomeType: null,
		iconName: 'home',
		colorHex: '#F97316',
		allocationNov: 1800000,
		allocationDec: 1800000
	},
	{
		id: CATEGORY_IDS.transport,
		name: 'Transport & Bensin',
		flowType: 'EXPENSE',
		categoryType: 'MANDATORY',
		incomeType: null,
		iconName: 'directions_car',
		colorHex: '#EAB308',
		allocationNov: 500000,
		allocationDec: 500000
	},
	{
		id: CATEGORY_IDS.utilitas,
		name: 'Tagihan & Utilitas',
		flowType: 'EXPENSE',
		categoryType: 'MANDATORY',
		incomeType: null,
		iconName: 'receipt_long',
		colorHex: '#84CC16',
		allocationNov: 500000,
		allocationDec: 500000
	},
	{
		id: CATEGORY_IDS.danaDarurat,
		name: 'Dana Darurat',
		flowType: 'EXPENSE',
		categoryType: 'MANDATORY',
		incomeType: null,
		iconName: 'shield',
		colorHex: '#10B981',
		allocationNov: 1500000,
		allocationDec: 1500000
	},
	{
		id: CATEGORY_IDS.belanja,
		name: 'Belanja & Jajan',
		flowType: 'EXPENSE',
		categoryType: 'OPTIONAL',
		incomeType: null,
		iconName: 'shopping_bag',
		colorHex: '#06B6D4',
		allocationNov: 600000,
		allocationDec: 600000
	},
	{
		id: CATEGORY_IDS.buku,
		name: 'Buku & Pembelajaran',
		flowType: 'EXPENSE',
		categoryType: 'OPTIONAL',
		incomeType: null,
		iconName: 'menu_book',
		colorHex: '#6366F1',
		allocationNov: 350000,
		allocationDec: 350000
	},
	{
		id: CATEGORY_IDS.aiSoftware,
		name: 'Langganan AI & Software',
		flowType: 'EXPENSE',
		categoryType: 'OPTIONAL',
		incomeType: null,
		iconName: 'smart_toy',
		colorHex: '#8B5CF6',
		allocationNov: 350000,
		allocationDec: 350000
	},
	{
		id: CATEGORY_IDS.hiburan,
		name: 'Hiburan & Nongkrong',
		flowType: 'EXPENSE',
		categoryType: 'OPTIONAL',
		incomeType: null,
		iconName: 'coffee',
		colorHex: '#F43F5E',
		allocationNov: 400000,
		allocationDec: 400000
	},
	{
		id: CATEGORY_IDS.donasi,
		name: 'Donasi & Sosial',
		flowType: 'EXPENSE',
		categoryType: 'OPTIONAL',
		incomeType: null,
		iconName: 'volunteer_activism',
		colorHex: '#EC4899',
		allocationNov: 250000,
		allocationDec: 250000
	},
	{
		id: CATEGORY_IDS.gaji,
		name: 'Gaji Bulanan',
		flowType: 'INCOME',
		categoryType: 'MANDATORY',
		incomeType: 'FIXED',
		iconName: 'payments',
		colorHex: '#10B981',
		allocationNov: 0,
		allocationDec: 0
	},
	{
		id: CATEGORY_IDS.freelance,
		name: 'Freelance & Side Project',
		flowType: 'INCOME',
		categoryType: 'OPTIONAL',
		incomeType: 'VARIABLE',
		iconName: 'terminal',
		colorHex: '#3B82F6',
		allocationNov: 0,
		allocationDec: 0
	},
	{
		id: CATEGORY_IDS.bungaTabungan,
		name: 'Bunga Tabungan',
		flowType: 'INCOME',
		categoryType: 'OPTIONAL',
		incomeType: 'VARIABLE',
		iconName: 'savings',
		colorHex: '#14B8A6',
		allocationNov: 0,
		allocationDec: 0
	},
	{
		id: CATEGORY_IDS.dividen,
		name: 'Dividen & Cashback',
		flowType: 'INCOME',
		categoryType: 'OPTIONAL',
		incomeType: 'VARIABLE',
		iconName: 'trending_up',
		colorHex: '#F59E0B',
		allocationNov: 0,
		allocationDec: 0
	}
];

const SEED_TRANSACTIONS: SeedTransactionItem[] = [
	// === NOVEMBER 2026 ===
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0001',
		accountId: ACCOUNT_IDS.jagoSavings,
		toAccountId: null,
		categoryId: CATEGORY_IDS.dividen,
		debtRecordId: null,
		type: 'INCOME',
		amount: 10000000,
		transactionDate: new Date('2026-11-01T07:00:00Z'),
		description: 'Saldo Awal & Reinvestasi Tabungan Bank Jago'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0002',
		accountId: ACCOUNT_IDS.seabankSavings,
		toAccountId: null,
		categoryId: CATEGORY_IDS.dividen,
		debtRecordId: null,
		type: 'INCOME',
		amount: 15000000,
		transactionDate: new Date('2026-11-01T07:30:00Z'),
		description: 'Saldo Awal Dana Darurat Seabank'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0003',
		accountId: ACCOUNT_IDS.bcaRegular,
		toAccountId: null,
		categoryId: CATEGORY_IDS.gaji,
		debtRecordId: null,
		type: 'INCOME',
		amount: 9500000,
		transactionDate: new Date('2026-11-01T09:00:00Z'),
		description: 'Gaji Bulanan November 2026'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0004',
		accountId: ACCOUNT_IDS.bcaRegular,
		toAccountId: null,
		categoryId: CATEGORY_IDS.kost,
		debtRecordId: null,
		type: 'EXPENSE',
		amount: 1800000,
		transactionDate: new Date('2026-11-02T10:00:00Z'),
		description: 'Pembayaran Sewa Kost Bulan November'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0005',
		accountId: ACCOUNT_IDS.bcaRegular,
		toAccountId: null,
		categoryId: CATEGORY_IDS.utilitas,
		debtRecordId: null,
		type: 'EXPENSE',
		amount: 450000,
		transactionDate: new Date('2026-11-05T11:15:00Z'),
		description: 'Tagihan Listrik, Air & Internet Biznet Nov'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0006',
		accountId: ACCOUNT_IDS.bcaRegular,
		toAccountId: ACCOUNT_IDS.cash,
		categoryId: null,
		debtRecordId: null,
		type: 'TRANSFER',
		amount: 600000,
		transactionDate: new Date('2026-11-08T13:00:00Z'),
		description: 'Tarik Tunai ATM BCA ke Dompet Tunai'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0007',
		accountId: ACCOUNT_IDS.bcaRegular,
		toAccountId: null,
		categoryId: null,
		debtRecordId: DEBT_IDS.laptopPayable,
		type: 'DEBT_PAYMENT',
		amount: 1500000,
		transactionDate: new Date('2026-11-10T09:30:00Z'),
		description: 'Cicilan Laptop Kerja Bulan Ke-2'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0008',
		accountId: ACCOUNT_IDS.cash,
		toAccountId: null,
		categoryId: CATEGORY_IDS.makan,
		debtRecordId: null,
		type: 'EXPENSE',
		amount: 85000,
		transactionDate: new Date('2026-11-11T12:30:00Z'),
		description: 'Makan Siang & Kopi Susu'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0009',
		accountId: ACCOUNT_IDS.bcaRegular,
		toAccountId: null,
		categoryId: CATEGORY_IDS.aiSoftware,
		debtRecordId: null,
		type: 'EXPENSE',
		amount: 320000,
		transactionDate: new Date('2026-11-12T14:20:00Z'),
		description: 'Langganan Claude Pro & GitHub Copilot'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0010',
		accountId: ACCOUNT_IDS.jagoRegular,
		toAccountId: null,
		categoryId: CATEGORY_IDS.freelance,
		debtRecordId: null,
		type: 'INCOME',
		amount: 3200000,
		transactionDate: new Date('2026-11-14T16:00:00Z'),
		description: 'Project Freelance Landing Page UMKM'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0011',
		accountId: ACCOUNT_IDS.cash,
		toAccountId: null,
		categoryId: CATEGORY_IDS.transport,
		debtRecordId: null,
		type: 'EXPENSE',
		amount: 120000,
		transactionDate: new Date('2026-11-14T17:45:00Z'),
		description: 'Isi Bensin Pertamax & Parkir'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0012',
		accountId: ACCOUNT_IDS.bcaRegular,
		toAccountId: ACCOUNT_IDS.seabankSavings,
		categoryId: null,
		debtRecordId: null,
		type: 'TRANSFER',
		amount: 1500000,
		transactionDate: new Date('2026-11-15T10:00:00Z'),
		description: 'Setoran Rutin Dana Darurat November'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0013',
		accountId: ACCOUNT_IDS.bcaRegular,
		toAccountId: null,
		categoryId: null,
		debtRecordId: DEBT_IDS.koperasiPayable,
		type: 'DEBT_PAYMENT',
		amount: 1500000,
		transactionDate: new Date('2026-11-18T11:00:00Z'),
		description: 'Pelunasan Pinjaman Koperasi Kantor'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0014',
		accountId: ACCOUNT_IDS.jagoRegular,
		toAccountId: null,
		categoryId: CATEGORY_IDS.buku,
		debtRecordId: null,
		type: 'EXPENSE',
		amount: 275000,
		transactionDate: new Date('2026-11-19T19:15:00Z'),
		description: 'Beli Buku Clean Architecture'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0015',
		accountId: ACCOUNT_IDS.cash,
		toAccountId: null,
		categoryId: CATEGORY_IDS.donasi,
		debtRecordId: null,
		type: 'EXPENSE',
		amount: 150000,
		transactionDate: new Date('2026-11-20T12:10:00Z'),
		description: 'Donasi Jumat & Kegiatan Sosial'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0016',
		accountId: ACCOUNT_IDS.bcaRegular,
		toAccountId: null,
		categoryId: null,
		debtRecordId: DEBT_IDS.timReceivable,
		type: 'RECEIVABLE_PAYMENT',
		amount: 500000,
		transactionDate: new Date('2026-11-22T15:00:00Z'),
		description: 'Cicilan Ke-1 Talangan Tim dari Budi'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0017',
		accountId: ACCOUNT_IDS.jagoRegular,
		toAccountId: null,
		categoryId: CATEGORY_IDS.makan,
		debtRecordId: null,
		type: 'EXPENSE',
		amount: 420000,
		transactionDate: new Date('2026-11-24T18:30:00Z'),
		description: 'Makan Malam & Belanja Bahan Makanan'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0018',
		accountId: ACCOUNT_IDS.bcaRegular,
		toAccountId: null,
		categoryId: CATEGORY_IDS.belanja,
		debtRecordId: null,
		type: 'EXPENSE',
		amount: 380000,
		transactionDate: new Date('2026-11-25T16:40:00Z'),
		description: 'Belanja Kebutuhan Bulanan Minimarket'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0019',
		accountId: ACCOUNT_IDS.cash,
		toAccountId: null,
		categoryId: CATEGORY_IDS.hiburan,
		debtRecordId: null,
		type: 'EXPENSE',
		amount: 95000,
		transactionDate: new Date('2026-11-27T20:00:00Z'),
		description: 'Nongkrong Weekend di Coffee Shop'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0020',
		accountId: ACCOUNT_IDS.jagoRegular,
		toAccountId: ACCOUNT_IDS.jagoSavings,
		categoryId: null,
		debtRecordId: null,
		type: 'TRANSFER',
		amount: 1500000,
		transactionDate: new Date('2026-11-28T09:00:00Z'),
		description: 'Sisihkan Surplus Freelance ke Bank Jago Tabungan'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0021',
		accountId: ACCOUNT_IDS.jagoSavings,
		toAccountId: null,
		categoryId: CATEGORY_IDS.bungaTabungan,
		debtRecordId: null,
		type: 'INCOME',
		amount: 31500,
		transactionDate: new Date('2026-11-30T23:50:00Z'),
		description: 'Pencairan Bunga Tabungan Bank Jago Nov 2026'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0022',
		accountId: ACCOUNT_IDS.seabankSavings,
		toAccountId: null,
		categoryId: CATEGORY_IDS.bungaTabungan,
		debtRecordId: null,
		type: 'INCOME',
		amount: 64500,
		transactionDate: new Date('2026-11-30T23:55:00Z'),
		description: 'Akumulasi Bunga Seabank Nov 2026'
	},

	// === DESEMBER 2026 (Bulan Berjalan) ===
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0023',
		accountId: ACCOUNT_IDS.bcaRegular,
		toAccountId: null,
		categoryId: CATEGORY_IDS.gaji,
		debtRecordId: null,
		type: 'INCOME',
		amount: 9500000,
		transactionDate: new Date('2026-12-01T08:30:00Z'),
		description: 'Gaji Bulanan Desember 2026'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0024',
		accountId: ACCOUNT_IDS.bcaRegular,
		toAccountId: null,
		categoryId: CATEGORY_IDS.kost,
		debtRecordId: null,
		type: 'EXPENSE',
		amount: 1800000,
		transactionDate: new Date('2026-12-02T10:15:00Z'),
		description: 'Pembayaran Sewa Kost Bulan Desember'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0025',
		accountId: ACCOUNT_IDS.jagoRegular,
		toAccountId: null,
		categoryId: CATEGORY_IDS.makan,
		debtRecordId: null,
		type: 'EXPENSE',
		amount: 210000,
		transactionDate: new Date('2026-12-02T19:00:00Z'),
		description: 'Makan & Kopi Mingguan'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0026',
		accountId: ACCOUNT_IDS.bcaRegular,
		toAccountId: null,
		categoryId: CATEGORY_IDS.utilitas,
		debtRecordId: null,
		type: 'EXPENSE',
		amount: 465000,
		transactionDate: new Date('2026-12-03T11:00:00Z'),
		description: 'Tagihan Listrik, Air & Internet Biznet Des'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0027',
		accountId: ACCOUNT_IDS.bcaRegular,
		toAccountId: ACCOUNT_IDS.cash,
		categoryId: null,
		debtRecordId: null,
		type: 'TRANSFER',
		amount: 500000,
		transactionDate: new Date('2026-12-04T12:00:00Z'),
		description: 'Tarik Tunai ATM BCA Desember'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0028',
		accountId: ACCOUNT_IDS.jagoRegular,
		toAccountId: null,
		categoryId: CATEGORY_IDS.freelance,
		debtRecordId: null,
		type: 'INCOME',
		amount: 2500000,
		transactionDate: new Date('2026-12-04T17:00:00Z'),
		description: 'Termin 1 Freelance Web App Dashboard'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0029',
		accountId: ACCOUNT_IDS.bcaRegular,
		toAccountId: null,
		categoryId: null,
		debtRecordId: DEBT_IDS.laptopPayable,
		type: 'DEBT_PAYMENT',
		amount: 1500000,
		transactionDate: new Date('2026-12-05T09:00:00Z'),
		description: 'Cicilan Laptop Kerja Bulan Ke-3'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0030',
		accountId: ACCOUNT_IDS.cash,
		toAccountId: null,
		categoryId: CATEGORY_IDS.makan,
		debtRecordId: null,
		type: 'EXPENSE',
		amount: 65000,
		transactionDate: new Date('2026-12-05T12:45:00Z'),
		description: 'Makan Siang Nasi Padang'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0031',
		accountId: ACCOUNT_IDS.jagoRegular,
		toAccountId: null,
		categoryId: null,
		debtRecordId: DEBT_IDS.timReceivable,
		type: 'RECEIVABLE_PAYMENT',
		amount: 500000,
		transactionDate: new Date('2026-12-05T16:30:00Z'),
		description: 'Cicilan Ke-2 Talangan Tim dari Budi'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0032',
		accountId: ACCOUNT_IDS.bcaRegular,
		toAccountId: null,
		categoryId: CATEGORY_IDS.aiSoftware,
		debtRecordId: null,
		type: 'EXPENSE',
		amount: 320000,
		transactionDate: new Date('2026-12-06T08:45:00Z'),
		description: 'Langganan Claude Pro & GitHub Copilot Des'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0033',
		accountId: ACCOUNT_IDS.cash,
		toAccountId: null,
		categoryId: CATEGORY_IDS.transport,
		debtRecordId: null,
		type: 'EXPENSE',
		amount: 110000,
		transactionDate: new Date('2026-12-06T10:30:00Z'),
		description: 'Isi Bensin Motor & Parkir'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0034',
		accountId: ACCOUNT_IDS.bcaRegular,
		toAccountId: null,
		categoryId: null,
		debtRecordId: DEBT_IDS.andiReceivable,
		type: 'RECEIVABLE_DISBURSEMENT',
		amount: 500000,
		transactionDate: new Date('2026-12-06T14:00:00Z'),
		description: 'Pinjaman Sementara untuk Andi'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0035',
		accountId: ACCOUNT_IDS.jagoRegular,
		toAccountId: null,
		categoryId: CATEGORY_IDS.hiburan,
		debtRecordId: null,
		type: 'EXPENSE',
		amount: 240000,
		transactionDate: new Date('2026-12-06T19:30:00Z'),
		description: 'Nongkrong & Nonton Bioskop Akhir Pekan'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0036',
		accountId: ACCOUNT_IDS.bcaRegular,
		toAccountId: ACCOUNT_IDS.seabankSavings,
		categoryId: null,
		debtRecordId: null,
		type: 'TRANSFER',
		amount: 1500000,
		transactionDate: new Date('2026-12-07T08:00:00Z'),
		description: 'Setoran Rutin Dana Darurat Desember'
	},
	{
		id: 'ffffffff-ffff-4fff-ffff-ffffffff0037',
		accountId: ACCOUNT_IDS.jagoRegular,
		toAccountId: null,
		categoryId: CATEGORY_IDS.buku,
		debtRecordId: null,
		type: 'EXPENSE',
		amount: 195000,
		transactionDate: new Date('2026-12-07T09:15:00Z'),
		description: 'Beli E-Book & Course Advanced TypeScript'
	}
];

function computeAccountBalances(transactions: SeedTransactionItem[]): Record<string, number> {
	const balanceMap: Record<string, number> = {
		[ACCOUNT_IDS.cash]: 0,
		[ACCOUNT_IDS.bcaRegular]: 0,
		[ACCOUNT_IDS.jagoRegular]: 0,
		[ACCOUNT_IDS.jagoSavings]: 0,
		[ACCOUNT_IDS.seabankSavings]: 0
	};

	for (const transactionItem of transactions) {
		if (transactionItem.type === 'INCOME' || transactionItem.type === 'RECEIVABLE_PAYMENT') {
			balanceMap[transactionItem.accountId] += transactionItem.amount;
		} else if (
			transactionItem.type === 'EXPENSE' ||
			transactionItem.type === 'DEBT_PAYMENT' ||
			transactionItem.type === 'RECEIVABLE_DISBURSEMENT'
		) {
			balanceMap[transactionItem.accountId] -= transactionItem.amount;
		} else if (transactionItem.type === 'TRANSFER') {
			balanceMap[transactionItem.accountId] -= transactionItem.amount;
			if (transactionItem.toAccountId) {
				balanceMap[transactionItem.toAccountId] += transactionItem.amount;
			}
		}
	}

	return balanceMap;
}

async function seedRizzzDev(): Promise<void> {
	console.log('🌱 Memulai one-off seeding data keuangan untuk user rizzzdev...');

	// 1. Resolve User rizzzdev (gunakan user yang sudah terdaftar jika ada, hindari duplikat)
	const passwordHash = await bcrypt.hash('password123', BCRYPT_SALT_ROUNDS);
	const existingRegisteredUser = await prisma.user.findFirst({
		where: {
			username: 'rizzzdev',
			deletedAt: null,
			id: { not: FALLBACK_RIZZZDEV_USER_ID }
		},
		orderBy: { createdAt: 'asc' }
	});

	if (existingRegisteredUser) {
		await prisma.user.deleteMany({
			where: { id: FALLBACK_RIZZZDEV_USER_ID }
		});
	}

	const targetUserId = existingRegisteredUser
		? existingRegisteredUser.id
		: FALLBACK_RIZZZDEV_USER_ID;
	const seededUser = await prisma.user.upsert({
		where: { id: targetUserId },
		create: {
			id: targetUserId,
			username: 'rizzzdev',
			fullName: 'Rizzz Dev',
			passwordHash,
			theme: 'dark',
			privacyMode: false,
			createdBy: targetUserId
		},
		update: {
			username: 'rizzzdev',
			fullName: 'Rizzz Dev',
			passwordHash,
			deletedAt: null
		}
	});
	const resolvedUserId = seededUser.id;
	console.log(`✅ User di-resolve: ${seededUser.username} (${resolvedUserId})`);

	// 2. Upsert Categories
	for (const categoryItem of SEED_CATEGORIES) {
		await prisma.budgetCategory.upsert({
			where: { id: categoryItem.id },
			create: {
				id: categoryItem.id,
				name: categoryItem.name,
				flowType: categoryItem.flowType,
				categoryType: categoryItem.categoryType,
				incomeType: categoryItem.incomeType,
				iconName: categoryItem.iconName,
				colorHex: categoryItem.colorHex,
				createdBy: resolvedUserId
			},
			update: {
				name: categoryItem.name,
				flowType: categoryItem.flowType,
				categoryType: categoryItem.categoryType,
				incomeType: categoryItem.incomeType,
				iconName: categoryItem.iconName,
				colorHex: categoryItem.colorHex,
				createdBy: resolvedUserId,
				deletedAt: null
			}
		});
	}
	console.log(`✅ ${SEED_CATEGORIES.length} kategori anggaran di-seed.`);

	// 3. Upsert Accounts dengan saldo terhitung konsisten
	const calculatedBalances = computeAccountBalances(SEED_TRANSACTIONS);
	const accountsData = [
		{
			id: ACCOUNT_IDS.cash,
			name: 'Dompet Tunai',
			type: 'CASH' as const,
			balance: calculatedBalances[ACCOUNT_IDS.cash],
			accountNumber: 'TUNAI-RIZZ',
			interestRatePa: null,
			interestCategoryId: null
		},
		{
			id: ACCOUNT_IDS.bcaRegular,
			name: 'Bank BCA Operasional',
			type: 'REGULAR' as const,
			balance: calculatedBalances[ACCOUNT_IDS.bcaRegular],
			accountNumber: '5210984321',
			interestRatePa: null,
			interestCategoryId: null
		},
		{
			id: ACCOUNT_IDS.jagoRegular,
			name: 'Bank Jago Kantong Utama',
			type: 'REGULAR' as const,
			balance: calculatedBalances[ACCOUNT_IDS.jagoRegular],
			accountNumber: '1009283746',
			interestRatePa: null,
			interestCategoryId: null
		},
		{
			id: ACCOUNT_IDS.jagoSavings,
			name: 'Bank Jago Tabungan',
			type: 'SAVINGS' as const,
			balance: calculatedBalances[ACCOUNT_IDS.jagoSavings],
			accountNumber: '5009182736',
			interestRatePa: 3.75,
			interestCategoryId: CATEGORY_IDS.bungaTabungan
		},
		{
			id: ACCOUNT_IDS.seabankSavings,
			name: 'Seabank Dana Darurat',
			type: 'SAVINGS' as const,
			balance: calculatedBalances[ACCOUNT_IDS.seabankSavings],
			accountNumber: '9018273645',
			interestRatePa: 5.0,
			interestCategoryId: CATEGORY_IDS.bungaTabungan
		}
	];

	for (const accountItem of accountsData) {
		await prisma.account.upsert({
			where: { id: accountItem.id },
			create: {
				id: accountItem.id,
				name: accountItem.name,
				type: accountItem.type,
				balance: accountItem.balance,
				accountNumber: accountItem.accountNumber,
				interestRatePa: accountItem.interestRatePa,
				interestCategoryId: accountItem.interestCategoryId,
				createdBy: resolvedUserId
			},
			update: {
				name: accountItem.name,
				type: accountItem.type,
				balance: accountItem.balance,
				accountNumber: accountItem.accountNumber,
				interestRatePa: accountItem.interestRatePa,
				interestCategoryId: accountItem.interestCategoryId,
				createdBy: resolvedUserId,
				deletedAt: null
			}
		});
	}
	console.log(`✅ ${accountsData.length} rekening keuangan di-seed.`);

	// 4. Upsert Budget Periods (2026-11 & 2026-12) & Allocations
	const periodsData = [
		{
			id: PERIOD_IDS.november2026,
			periodKey: '2026-11',
			targetIncomeFix: 9500000,
			targetIncomePot: 3200000,
			autoSweepAccountId: ACCOUNT_IDS.jagoSavings,
			notes: 'Anggaran Bulanan November 2026'
		},
		{
			id: PERIOD_IDS.december2026,
			periodKey: '2026-12',
			targetIncomeFix: 9500000,
			targetIncomePot: 3000000,
			autoSweepAccountId: ACCOUNT_IDS.seabankSavings,
			notes: 'Anggaran Bulanan Desember 2026'
		}
	];

	for (const periodItem of periodsData) {
		await prisma.budgetPeriod.upsert({
			where: { id: periodItem.id },
			create: {
				id: periodItem.id,
				periodKey: periodItem.periodKey,
				targetIncomeFix: periodItem.targetIncomeFix,
				targetIncomePot: periodItem.targetIncomePot,
				autoSweepAccountId: periodItem.autoSweepAccountId,
				notes: periodItem.notes,
				createdBy: resolvedUserId
			},
			update: {
				periodKey: periodItem.periodKey,
				targetIncomeFix: periodItem.targetIncomeFix,
				targetIncomePot: periodItem.targetIncomePot,
				autoSweepAccountId: periodItem.autoSweepAccountId,
				notes: periodItem.notes,
				createdBy: resolvedUserId,
				deletedAt: null
			}
		});
	}

	const expenseCategories = SEED_CATEGORIES.filter(
		(categoryItem) => categoryItem.flowType === 'EXPENSE'
	);

	for (const expenseCategory of expenseCategories) {
		const categorySuffix = expenseCategory.id.slice(-4);
		await prisma.budgetAllocation.upsert({
			where: { id: `aaaaaaaa-2611-4aaa-aaaa-aaaaaaaa${categorySuffix}` },
			create: {
				id: `aaaaaaaa-2611-4aaa-aaaa-aaaaaaaa${categorySuffix}`,
				periodId: PERIOD_IDS.november2026,
				categoryId: expenseCategory.id,
				allocatedAmount: expenseCategory.allocationNov,
				createdBy: resolvedUserId
			},
			update: {
				allocatedAmount: expenseCategory.allocationNov,
				createdBy: resolvedUserId,
				deletedAt: null
			}
		});

		await prisma.budgetAllocation.upsert({
			where: { id: `aaaaaaaa-2612-4aaa-aaaa-aaaaaaaa${categorySuffix}` },
			create: {
				id: `aaaaaaaa-2612-4aaa-aaaa-aaaaaaaa${categorySuffix}`,
				periodId: PERIOD_IDS.december2026,
				categoryId: expenseCategory.id,
				allocatedAmount: expenseCategory.allocationDec,
				createdBy: resolvedUserId
			},
			update: {
				allocatedAmount: expenseCategory.allocationDec,
				createdBy: resolvedUserId,
				deletedAt: null
			}
		});
	}
	console.log(`✅ 2 periode anggaran (2026-11 & 2026-12) beserta alokasi di-seed.`);

	// 5. Upsert Debt & Receivable Records
	const debtRecordsData = [
		{
			id: DEBT_IDS.laptopPayable,
			type: 'PAYABLE' as const,
			creditorName: 'Cicilan Laptop Kerja (Tokopedia)',
			principalAmount: 6000000,
			remainingAmount: 3000000,
			dueDate: new Date('2027-03-15T00:00:00Z'),
			status: 'PARTIAL' as const,
			notes: 'Cicilan 0% tenor 4 bulan untuk laptop development'
		},
		{
			id: DEBT_IDS.paylaterPayable,
			type: 'PAYABLE' as const,
			creditorName: 'BCA PayLater',
			principalAmount: 850000,
			remainingAmount: 850000,
			dueDate: new Date('2026-12-28T00:00:00Z'),
			status: 'UNPAID' as const,
			notes: 'Tagihan pembelian peripheral meja kerja'
		},
		{
			id: DEBT_IDS.koperasiPayable,
			type: 'PAYABLE' as const,
			creditorName: 'Pinjaman Koperasi Kantor',
			principalAmount: 1500000,
			remainingAmount: 0,
			dueDate: new Date('2026-11-30T00:00:00Z'),
			status: 'PAID' as const,
			notes: 'Sudah dilunasi penuh pada November 2026'
		},
		{
			id: DEBT_IDS.timReceivable,
			type: 'RECEIVABLE' as const,
			creditorName: 'Talangan Perjalanan Tim (Budi)',
			principalAmount: 2000000,
			remainingAmount: 1000000,
			dueDate: new Date('2026-12-20T00:00:00Z'),
			status: 'PARTIAL' as const,
			notes: 'Talangan tiket & akomodasi meeting klien'
		},
		{
			id: DEBT_IDS.andiReceivable,
			type: 'RECEIVABLE' as const,
			creditorName: 'Pinjaman Teman (Andi)',
			principalAmount: 500000,
			remainingAmount: 500000,
			dueDate: new Date('2026-12-25T00:00:00Z'),
			status: 'UNPAID' as const,
			notes: 'Pinjaman sementara untuk keperluan mendadak'
		}
	];

	for (const debtRecord of debtRecordsData) {
		await prisma.debtRecord.upsert({
			where: { id: debtRecord.id },
			create: {
				id: debtRecord.id,
				type: debtRecord.type,
				creditorName: debtRecord.creditorName,
				principalAmount: debtRecord.principalAmount,
				remainingAmount: debtRecord.remainingAmount,
				dueDate: debtRecord.dueDate,
				status: debtRecord.status,
				notes: debtRecord.notes,
				createdBy: resolvedUserId
			},
			update: {
				type: debtRecord.type,
				creditorName: debtRecord.creditorName,
				principalAmount: debtRecord.principalAmount,
				remainingAmount: debtRecord.remainingAmount,
				dueDate: debtRecord.dueDate,
				status: debtRecord.status,
				notes: debtRecord.notes,
				createdBy: resolvedUserId,
				deletedAt: null
			}
		});
	}
	console.log(`✅ ${debtRecordsData.length} catatan utang & piutang di-seed.`);

	// 6. Upsert Transactions
	for (const transactionItem of SEED_TRANSACTIONS) {
		await prisma.transaction.upsert({
			where: { id: transactionItem.id },
			create: {
				id: transactionItem.id,
				accountId: transactionItem.accountId,
				toAccountId: transactionItem.toAccountId,
				categoryId: transactionItem.categoryId,
				debtRecordId: transactionItem.debtRecordId,
				type: transactionItem.type,
				amount: transactionItem.amount,
				transactionDate: transactionItem.transactionDate,
				description: transactionItem.description,
				createdBy: resolvedUserId
			},
			update: {
				accountId: transactionItem.accountId,
				toAccountId: transactionItem.toAccountId,
				categoryId: transactionItem.categoryId,
				debtRecordId: transactionItem.debtRecordId,
				type: transactionItem.type,
				amount: transactionItem.amount,
				transactionDate: transactionItem.transactionDate,
				description: transactionItem.description,
				createdBy: resolvedUserId,
				deletedAt: null
			}
		});
	}
	console.log(`✅ ${SEED_TRANSACTIONS.length} transaksi di-seed (Nov & Des 2026).`);

	// 7. Upsert Savings Interest Accruals (Desember 2026)
	const accrualDates = [
		'2026-12-01',
		'2026-12-02',
		'2026-12-03',
		'2026-12-04',
		'2026-12-05',
		'2026-12-06'
	];
	const savingsTargets = [
		{
			accountId: ACCOUNT_IDS.jagoSavings,
			closingBalance: calculatedBalances[ACCOUNT_IDS.jagoSavings],
			interestRatePa: 3.75
		},
		{
			accountId: ACCOUNT_IDS.seabankSavings,
			closingBalance: calculatedBalances[ACCOUNT_IDS.seabankSavings],
			interestRatePa: 5.0
		}
	];

	let accrualCounter = 0;
	for (const savingsTarget of savingsTargets) {
		for (const dateString of accrualDates) {
			const normalizedDate = new Date(`${dateString}T00:00:00Z`);
			const dailyGross =
				(savingsTarget.closingBalance * (savingsTarget.interestRatePa / 100)) / 365;

			await prisma.savingsInterestAccrual.upsert({
				where: {
					accountId_accrualDate: {
						accountId: savingsTarget.accountId,
						accrualDate: normalizedDate
					}
				},
				create: {
					accountId: savingsTarget.accountId,
					accrualDate: normalizedDate,
					closingBalance: savingsTarget.closingBalance,
					interestRatePa: savingsTarget.interestRatePa,
					accruedGross: dailyGross,
					posted: false
				},
				update: {
					closingBalance: savingsTarget.closingBalance,
					interestRatePa: savingsTarget.interestRatePa,
					accruedGross: dailyGross
				}
			});
			accrualCounter++;
		}
	}
	console.log(`✅ ${accrualCounter} akrual bunga tabungan harian di-seed.`);

	await CacheManager.invalidateUserDashboardCache(resolvedUserId);

	const totalNetWorth = Object.values(calculatedBalances).reduce(
		(runningSum, currentBalance) => runningSum + currentBalance,
		0
	);
	console.log(
		`🎉 Selesai! Total Kekayaan Bersih rizzzdev: Rp ${totalNetWorth.toLocaleString('id-ID')}`
	);
}

seedRizzzDev()
	.catch((seedError: unknown) => {
		console.error('❌ Gagal menjalankan one-off seed rizzzdev:', seedError);
		process.exit(1);
	})
	.finally(async () => {
		await prisma.$disconnect();
	});
