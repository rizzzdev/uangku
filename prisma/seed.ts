import bcrypt from 'bcrypt';
import { prisma } from '../src/lib/db';

const BCRYPT_SALT_ROUNDS = 12;

const SEED_USER_ID = '11111111-1111-1111-1111-111111111111';
const SEED_CASH_ACCOUNT_ID = '22222222-2222-2222-2222-222222222221';
const SEED_REGULAR_ACCOUNT_ID = '22222222-2222-2222-2222-222222222222';
const SEED_SAVINGS_ACCOUNT_ID = '22222222-2222-2222-2222-222222222223';

const SEED_PERIOD_ID = '33333333-3333-3333-3333-333333333333';
const SEED_PERIOD_KEY = '2026-11';

const SEED_DEBT_RECORD_ID = '44444444-4444-4444-4444-444444444444';
const SEED_RECEIVABLE_RECORD_ID = '44444444-4444-4444-4444-444444444445';

const SEED_CATEGORIES = [
	{
		id: '55555555-5555-5555-5555-555555555501',
		name: 'Makan & Minum',
		flowType: 'EXPENSE' as const,
		categoryType: 'MANDATORY' as const,
		incomeType: null,
		iconName: 'restaurant',
		colorHex: '#EF4444',
		allocationAmount: 1800000
	},
	{
		id: '55555555-5555-5555-5555-555555555502',
		name: 'Tempat Tinggal / Kost',
		flowType: 'EXPENSE' as const,
		categoryType: 'MANDATORY' as const,
		incomeType: null,
		iconName: 'home',
		colorHex: '#F97316',
		allocationAmount: 1500000
	},
	{
		id: '55555555-5555-5555-5555-555555555503',
		name: 'Bahan Bakar & Transport',
		flowType: 'EXPENSE' as const,
		categoryType: 'MANDATORY' as const,
		incomeType: null,
		iconName: 'directions_car',
		colorHex: '#EAB308',
		allocationAmount: 600000
	},
	{
		id: '55555555-5555-5555-5555-555555555504',
		name: 'Tagihan & Utilitas',
		flowType: 'EXPENSE' as const,
		categoryType: 'MANDATORY' as const,
		incomeType: null,
		iconName: 'receipt_long',
		colorHex: '#84CC16',
		allocationAmount: 400000
	},
	{
		id: '55555555-5555-5555-5555-555555555505',
		name: 'Dana Darurat Bulanan',
		flowType: 'EXPENSE' as const,
		categoryType: 'MANDATORY' as const,
		incomeType: null,
		iconName: 'shield',
		colorHex: '#10B981',
		allocationAmount: 1000000
	},
	{
		id: '55555555-5555-5555-5555-555555555506',
		name: 'Belanja & Jajan',
		flowType: 'EXPENSE' as const,
		categoryType: 'OPTIONAL' as const,
		incomeType: null,
		iconName: 'shopping_bag',
		colorHex: '#06B6D4',
		allocationAmount: 500000
	},
	{
		id: '55555555-5555-5555-5555-555555555507',
		name: 'Buku & Pembelajaran',
		flowType: 'EXPENSE' as const,
		categoryType: 'OPTIONAL' as const,
		incomeType: null,
		iconName: 'menu_book',
		colorHex: '#6366F1',
		allocationAmount: 300000
	},
	{
		id: '55555555-5555-5555-5555-555555555508',
		name: 'Langganan AI & Software',
		flowType: 'EXPENSE' as const,
		categoryType: 'OPTIONAL' as const,
		incomeType: null,
		iconName: 'smart_toy',
		colorHex: '#8B5CF6',
		allocationAmount: 350000
	},
	{
		id: '55555555-5555-5555-5555-555555555509',
		name: 'Donasi & Sosial',
		flowType: 'EXPENSE' as const,
		categoryType: 'OPTIONAL' as const,
		incomeType: null,
		iconName: 'volunteer_activism',
		colorHex: '#EC4899',
		allocationAmount: 200000
	}
];

const SEED_INCOME_CATEGORIES = [
	{
		id: '55555555-5555-5555-5555-555555555510',
		name: 'Gaji Bulanan',
		flowType: 'INCOME' as const,
		categoryType: 'MANDATORY' as const,
		incomeType: 'FIXED' as const,
		iconName: 'payments',
		colorHex: '#10B981'
	},
	{
		id: '55555555-5555-5555-5555-555555555511',
		name: 'Freelance & Side Project',
		flowType: 'INCOME' as const,
		categoryType: 'OPTIONAL' as const,
		incomeType: 'VARIABLE' as const,
		iconName: 'terminal',
		colorHex: '#3B82F6'
	},
	{
		id: '55555555-5555-5555-5555-555555555512',
		name: 'Dividen & Investasi',
		flowType: 'INCOME' as const,
		categoryType: 'OPTIONAL' as const,
		incomeType: 'VARIABLE' as const,
		iconName: 'trending_up',
		colorHex: '#F59E0B'
	}
];

async function seedDatabase(): Promise<void> {
	if (process.env.NODE_ENV === 'production') {
		console.log(
			'ℹ️ Environment produksi terdeteksi: Melewatkan seeding database dummy. Basis data dimulai dari kosongan.'
		);
		return;
	}

	console.log('🌱 Memulai proses database seeding idempotent...');

	// 1. Seed User Admin
	const adminPasswordHash = await bcrypt.hash('UangKuAdmin2026!', BCRYPT_SALT_ROUNDS);
	const seededAdminUser = await prisma.user.upsert({
		where: { id: SEED_USER_ID },
		create: {
			id: SEED_USER_ID,
			username: 'admin',
			fullName: 'Pengguna Utama UangKu',
			passwordHash: adminPasswordHash,
			theme: 'dark',
			privacyMode: false,
			createdBy: SEED_USER_ID
		},
		update: {
			username: 'admin',
			fullName: 'Pengguna Utama UangKu',
			passwordHash: adminPasswordHash
		}
	});
	console.log(
		`✅ User Admin berhasil di-seed: ${seededAdminUser.username} (${seededAdminUser.id})`
	);

	// 2. Seed Accounts
	const seedAccountsData = [
		{
			id: SEED_CASH_ACCOUNT_ID,
			name: 'Dompet Tunai',
			type: 'CASH' as const,
			balance: 750000,
			accountNumber: 'TUNAI-01'
		},
		{
			id: SEED_REGULAR_ACCOUNT_ID,
			name: 'Bank BCA Operasional',
			type: 'REGULAR' as const,
			balance: 4250000,
			accountNumber: '8830192831'
		},
		{
			id: SEED_SAVINGS_ACCOUNT_ID,
			name: 'Bank Jago Tabungan',
			type: 'SAVINGS' as const,
			balance: 12500000,
			accountNumber: '5002910283'
		}
	];

	for (const accountItem of seedAccountsData) {
		await prisma.account.upsert({
			where: { id: accountItem.id },
			create: {
				id: accountItem.id,
				name: accountItem.name,
				type: accountItem.type,
				balance: accountItem.balance,
				accountNumber: accountItem.accountNumber,
				createdBy: SEED_USER_ID
			},
			update: {
				name: accountItem.name,
				type: accountItem.type,
				accountNumber: accountItem.accountNumber
			}
		});
	}
	console.log(`✅ ${seedAccountsData.length} Akun/Dompet berhasil di-seed.`);

	// 3. Seed Budget Categories & Allocations
	const seededPeriod = await prisma.budgetPeriod.upsert({
		where: { id: SEED_PERIOD_ID },
		create: {
			id: SEED_PERIOD_ID,
			periodKey: SEED_PERIOD_KEY,
			targetIncomeFix: 7000000,
			targetIncomePot: 1500000,
			autoSweepAccountId: '22222222-2222-2222-2222-222222222223',
			notes: 'Alokasi bulanan November 2026',
			createdBy: SEED_USER_ID
		},
		update: {
			periodKey: SEED_PERIOD_KEY,
			targetIncomeFix: 7000000,
			targetIncomePot: 1500000,
			autoSweepAccountId: '22222222-2222-2222-2222-222222222223'
		}
	});
	console.log(`✅ Periode Anggaran berhasil di-seed: ${seededPeriod.periodKey}`);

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
				createdBy: SEED_USER_ID
			},
			update: {
				name: categoryItem.name,
				flowType: categoryItem.flowType,
				categoryType: categoryItem.categoryType,
				incomeType: categoryItem.incomeType,
				iconName: categoryItem.iconName,
				colorHex: categoryItem.colorHex
			}
		});

		const allocationId = `alloc-${categoryItem.id.substring(6)}`;
		await prisma.budgetAllocation.upsert({
			where: { id: allocationId },
			create: {
				id: allocationId,
				periodId: seededPeriod.id,
				categoryId: categoryItem.id,
				allocatedAmount: categoryItem.allocationAmount,
				createdBy: SEED_USER_ID
			},
			update: {
				allocatedAmount: categoryItem.allocationAmount
			}
		});
	}

	for (const incomeCategoryItem of SEED_INCOME_CATEGORIES) {
		await prisma.budgetCategory.upsert({
			where: { id: incomeCategoryItem.id },
			create: {
				id: incomeCategoryItem.id,
				name: incomeCategoryItem.name,
				flowType: incomeCategoryItem.flowType,
				categoryType: incomeCategoryItem.categoryType,
				incomeType: incomeCategoryItem.incomeType,
				iconName: incomeCategoryItem.iconName,
				colorHex: incomeCategoryItem.colorHex,
				createdBy: SEED_USER_ID
			},
			update: {
				name: incomeCategoryItem.name,
				flowType: incomeCategoryItem.flowType,
				categoryType: incomeCategoryItem.categoryType,
				incomeType: incomeCategoryItem.incomeType,
				iconName: incomeCategoryItem.iconName,
				colorHex: incomeCategoryItem.colorHex
			}
		});
	}
	console.log(
		`✅ ${SEED_CATEGORIES.length} Kategori Pengeluaran & ${SEED_INCOME_CATEGORIES.length} Kategori Pemasukan berhasil di-seed.`
	);

	// 4. Seed Debt & Receivable Records
	const seededDebt = await prisma.debtRecord.upsert({
		where: { id: SEED_DEBT_RECORD_ID },
		create: {
			id: SEED_DEBT_RECORD_ID,
			type: 'PAYABLE',
			creditorName: 'Koperasi Karyawan',
			principalAmount: 3000000,
			remainingAmount: 1800000,
			dueDate: new Date('2026-12-31T00:00:00Z'),
			status: 'PARTIAL',
			notes: 'Pinjaman modal darurat tanpa bunga',
			createdBy: SEED_USER_ID
		},
		update: {
			type: 'PAYABLE',
			creditorName: 'Koperasi Karyawan',
			principalAmount: 3000000,
			remainingAmount: 1800000,
			status: 'PARTIAL'
		}
	});
	console.log(
		`✅ Catatan Utang berhasil di-seed: ${seededDebt.creditorName} (Sisa: ${seededDebt.remainingAmount})`
	);

	const seededReceivable = await prisma.debtRecord.upsert({
		where: { id: SEED_RECEIVABLE_RECORD_ID },
		create: {
			id: SEED_RECEIVABLE_RECORD_ID,
			type: 'RECEIVABLE',
			creditorName: 'Budi Santoso (Rekan Tim)',
			principalAmount: 1500000,
			remainingAmount: 1000000,
			dueDate: new Date('2026-12-20T00:00:00Z'),
			status: 'PARTIAL',
			notes: 'Talangan biaya tiket perjalanan dinas',
			createdBy: SEED_USER_ID
		},
		update: {
			type: 'RECEIVABLE',
			creditorName: 'Budi Santoso (Rekan Tim)',
			principalAmount: 1500000,
			remainingAmount: 1000000,
			status: 'PARTIAL'
		}
	});
	console.log(
		`✅ Catatan Piutang berhasil di-seed: ${seededReceivable.creditorName} (Sisa: ${seededReceivable.remainingAmount})`
	);

	// 5. Seed Realistic Transactions
	const seedTransactionsData = [
		{
			id: '66666666-6666-6666-6666-666666666601',
			accountId: SEED_REGULAR_ACCOUNT_ID,
			categoryId: '55555555-5555-5555-5555-555555555510',
			debtRecordId: null,
			type: 'INCOME' as const,
			amount: 7000000,
			transactionDate: new Date('2026-11-01T08:00:00Z'),
			description: 'Gaji Bulanan PT Digital Mandiri'
		},
		{
			id: '66666666-6666-6666-6666-666666666602',
			accountId: SEED_REGULAR_ACCOUNT_ID,
			categoryId: '55555555-5555-5555-5555-555555555502',
			debtRecordId: null,
			type: 'EXPENSE' as const,
			amount: 1500000,
			transactionDate: new Date('2026-11-02T10:30:00Z'),
			description: 'Pembayaran Sewa Kost Bulan November'
		},
		{
			id: '66666666-6666-6666-6666-666666666603',
			accountId: SEED_CASH_ACCOUNT_ID,
			categoryId: '55555555-5555-5555-5555-555555555501',
			debtRecordId: null,
			type: 'EXPENSE' as const,
			amount: 45000,
			transactionDate: new Date('2026-11-05T12:15:00Z'),
			description: 'Makan Siang Nasi Padang Sederhana'
		},
		{
			id: '66666666-6666-6666-6666-666666666604',
			accountId: SEED_REGULAR_ACCOUNT_ID,
			categoryId: null,
			debtRecordId: SEED_DEBT_RECORD_ID,
			type: 'DEBT_PAYMENT' as const,
			amount: 600000,
			transactionDate: new Date('2026-11-10T09:00:00Z'),
			description: 'Cicilan Pinjaman Koperasi Karyawan Ke-2'
		},
		{
			id: '66666666-6666-6666-6666-666666666605',
			accountId: SEED_REGULAR_ACCOUNT_ID,
			categoryId: '55555555-5555-5555-5555-555555555508',
			debtRecordId: null,
			type: 'EXPENSE' as const,
			amount: 320000,
			transactionDate: new Date('2026-11-12T14:20:00Z'),
			description: 'Langganan Anthropic Claude Pro'
		},
		{
			id: '66666666-6666-6666-6666-666666666606',
			accountId: SEED_REGULAR_ACCOUNT_ID,
			categoryId: null,
			debtRecordId: SEED_RECEIVABLE_RECORD_ID,
			type: 'RECEIVABLE_PAYMENT' as const,
			amount: 500000,
			transactionDate: new Date('2026-11-15T11:00:00Z'),
			description: 'Penerimaan piutang dari Budi Santoso (Cicilan ke-1)'
		}
	];

	for (const transactionItem of seedTransactionsData) {
		await prisma.transaction.upsert({
			where: { id: transactionItem.id },
			create: {
				id: transactionItem.id,
				accountId: transactionItem.accountId,
				categoryId: transactionItem.categoryId,
				debtRecordId: transactionItem.debtRecordId,
				type: transactionItem.type,
				amount: transactionItem.amount,
				transactionDate: transactionItem.transactionDate,
				description: transactionItem.description,
				createdBy: SEED_USER_ID
			},
			update: {
				accountId: transactionItem.accountId,
				categoryId: transactionItem.categoryId,
				debtRecordId: transactionItem.debtRecordId,
				type: transactionItem.type,
				amount: transactionItem.amount,
				transactionDate: transactionItem.transactionDate,
				description: transactionItem.description
			}
		});
	}
	console.log(`✅ ${seedTransactionsData.length} Transaksi uji coba berhasil di-seed.`);

	console.log('🎉 Seeding database selesai secara idempotent!');
}

seedDatabase()
	.catch((seedExecutionError: unknown) => {
		console.error('❌ Gagal menjalankan seed:', seedExecutionError);
		process.exit(1);
	})
	.finally(async () => {
		await prisma.$disconnect();
	});
