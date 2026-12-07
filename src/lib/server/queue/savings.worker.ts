import { Worker, type Job } from 'bullmq';
import { prisma } from '#lib/db';
import { getBullMqConnectionOptions } from './connection';
import { CacheManager } from '#lib/server/cache';

export const SAVINGS_QUEUE_NAME = 'savings-interest';

export interface DailyAccrualJobPayload {
	accrualDateString?: string; // Format: YYYY-MM-DD
}

export interface MonthlySettlementJobPayload {
	targetPeriodKey?: string; // Format: YYYY-MM
}

/**
 * Menghitung akrual bunga harian untuk seluruh rekening tabungan aktif.
 * Rumus: (Saldo Akhir Hari * (Bunga % p.a. / 100)) / 365
 */
export async function executeDailyAccrual(accrualDateString?: string): Promise<{
	processedCount: number;
	totalAccruedGross: number;
}> {
	const targetDate = accrualDateString ? new Date(accrualDateString) : new Date();
	const normalizedDateOnly = new Date(
		Date.UTC(
			targetDate.getUTCFullYear(),
			targetDate.getUTCMonth(),
			targetDate.getUTCDate(),
			0,
			0,
			0
		)
	);

	const activeSavingsAccounts = await prisma.account.findMany({
		where: {
			type: 'SAVINGS',
			deletedAt: null,
			interestRatePa: { not: null, gt: 0 }
		}
	});

	let processedCount = 0;
	let totalAccruedGross = 0;

	for (const savingsAccount of activeSavingsAccounts) {
		const closingBalance = Number(savingsAccount.balance);
		const interestRatePa = Number(savingsAccount.interestRatePa);

		if (closingBalance <= 0 || interestRatePa <= 0) {
			continue;
		}

		// Rumus akrual harian gross
		const dailyGrossAccrual = (closingBalance * (interestRatePa / 100)) / 365;

		await prisma.savingsInterestAccrual.upsert({
			where: {
				accountId_accrualDate: {
					accountId: savingsAccount.id,
					accrualDate: normalizedDateOnly
				}
			},
			create: {
				accountId: savingsAccount.id,
				accrualDate: normalizedDateOnly,
				closingBalance,
				interestRatePa,
				accruedGross: dailyGrossAccrual,
				posted: false
			},
			update: {
				closingBalance,
				interestRatePa,
				accruedGross: dailyGrossAccrual
			}
		});

		processedCount++;
		totalAccruedGross += dailyGrossAccrual;
	}

	return {
		processedCount,
		totalAccruedGross
	};
}

/**
 * Menjumlahkan seluruh akrual harian bulan ini, menerapkan pajak PPh 20% (jika saldo > 7.5jt),
 * dan membuat transaksi pencairan bunga otomatis ke saldo tabungan.
 */
export async function executeMonthlySettlement(periodKeyParam?: string): Promise<{
	settledAccountsCount: number;
	totalNetPaid: number;
}> {
	const currentDate = new Date();
	const periodKey =
		periodKeyParam ||
		`${currentDate.getUTCFullYear()}-${String(currentDate.getUTCMonth() + 1).padStart(2, '0')}`;

	const [yearString, monthString] = periodKey.split('-');
	const targetYear = parseInt(yearString, 10);
	const targetMonth = parseInt(monthString, 10);

	const periodStartDate = new Date(Date.UTC(targetYear, targetMonth - 1, 1, 0, 0, 0));
	const periodEndDate = new Date(Date.UTC(targetYear, targetMonth, 0, 23, 59, 59, 999));

	const activeSavingsAccounts = await prisma.account.findMany({
		where: {
			type: 'SAVINGS',
			deletedAt: null,
			interestRatePa: { not: null, gt: 0 }
		},
		include: {
			interestCategory: true
		}
	});

	let settledAccountsCount = 0;
	let totalNetPaid = 0;

	for (const savingsAccount of activeSavingsAccounts) {
		const unpostedAccruals = await prisma.savingsInterestAccrual.findMany({
			where: {
				accountId: savingsAccount.id,
				posted: false,
				accrualDate: {
					gte: periodStartDate,
					lte: periodEndDate
				}
			}
		});

		if (unpostedAccruals.length === 0) {
			continue;
		}

		const totalGrossAccrued = unpostedAccruals.reduce(
			(runningSum, accrualItem) => runningSum + Number(accrualItem.accruedGross),
			0
		);

		if (totalGrossAccrued <= 0) {
			continue;
		}

		// Evaluasi Pajak PPh 20% (Pasal 4 Ayat 2) jika saldo > Rp 7.500.000
		const currentAccountBalance = Number(savingsAccount.balance);
		const isSubjectToTax = currentAccountBalance > 7500000;
		const taxRate = isSubjectToTax ? 0.2 : 0;
		const taxAmount = totalGrossAccrued * taxRate;
		const netInterestAmount = Math.max(0, totalGrossAccrued - taxAmount);
		const roundedNetInterest = Math.round(netInterestAmount);

		if (roundedNetInterest <= 0) {
			continue;
		}

		// Cari atau buat kategori pemasukan default "Bunga Tabungan" jika tidak ada custom category
		let targetCategoryId = savingsAccount.interestCategoryId;
		if (!targetCategoryId) {
			let defaultCategory = await prisma.budgetCategory.findFirst({
				where: {
					name: 'Bunga Tabungan',
					flowType: 'INCOME',
					deletedAt: null
				}
			});

			if (!defaultCategory) {
				defaultCategory = await prisma.budgetCategory.create({
					data: {
						name: 'Bunga Tabungan',
						flowType: 'INCOME',
						categoryType: 'MANDATORY',
						incomeType: 'VARIABLE',
						iconName: 'savings',
						colorHex: '#6FCF97',
						createdBy: savingsAccount.createdBy
					}
				});
			}

			targetCategoryId = defaultCategory.id;
		}

		// Eksekusi transaksi posting secara atomic
		await prisma.$transaction(async (transactionClient) => {
			const formattedGross = Math.round(totalGrossAccrued).toLocaleString('id-ID');
			const formattedTax = Math.round(taxAmount).toLocaleString('id-ID');
			const taxDescription = isSubjectToTax
				? `, Pajak PPh 20%: Rp ${formattedTax}`
				: ', Bebas Pajak';

			const createdTransaction = await transactionClient.transaction.create({
				data: {
					accountId: savingsAccount.id,
					categoryId: targetCategoryId,
					type: 'INCOME',
					amount: roundedNetInterest,
					transactionDate: periodEndDate,
					description: `Bunga Tabungan Periode ${periodKey} (Gross: Rp ${formattedGross}${taxDescription})`,
					createdBy: savingsAccount.createdBy
				}
			});

			// Tambah saldo rekening tabungan
			await transactionClient.account.update({
				where: { id: savingsAccount.id },
				data: {
					balance: {
						increment: roundedNetInterest
					}
				}
			});

			// Tandai seluruh baris akrual menjadi posted
			const accrualRecordIds = unpostedAccruals.map((item) => item.id);
			await transactionClient.savingsInterestAccrual.updateMany({
				where: {
					id: { in: accrualRecordIds }
				},
				data: {
					posted: true,
					postedAt: new Date(),
					transactionId: createdTransaction.id
				}
			});
		});

		if (savingsAccount.createdBy) {
			await CacheManager.invalidateUserDashboardCache(savingsAccount.createdBy);
		}

		settledAccountsCount++;
		totalNetPaid += roundedNetInterest;
	}

	return {
		settledAccountsCount,
		totalNetPaid
	};
}

export function initializeSavingsWorker(): Worker | null {
	try {
		const connectionOptions = getBullMqConnectionOptions();

		const savingsWorker = new Worker(
			SAVINGS_QUEUE_NAME,
			async (job: Job) => {
				console.log(`[BullMQ Savings] Memproses job: ${job.name} (ID: ${job.id})`);

				if (job.name === 'savings-daily-accrual') {
					const payload = job.data as DailyAccrualJobPayload | undefined;
					const result = await executeDailyAccrual(payload?.accrualDateString);
					console.log(
						`[BullMQ Savings] Selesai akrual: ${result.processedCount} rekening, Gross: Rp ${Math.round(result.totalAccruedGross)}`
					);
					return result;
				}

				if (job.name === 'savings-monthly-settlement') {
					const payload = job.data as MonthlySettlementJobPayload | undefined;
					const result = await executeMonthlySettlement(payload?.targetPeriodKey);
					console.log(
						`[BullMQ Savings] Selesai posting bulanan: ${result.settledAccountsCount} rekening, Total Netto: Rp ${result.totalNetPaid}`
					);
					return result;
				}

				throw new Error(`Job name ${job.name} tidak dikenali pada queue ${SAVINGS_QUEUE_NAME}`);
			},
			{
				connection: connectionOptions,
				concurrency: 1
			}
		);

		savingsWorker.on('failed', (job, caughtError) => {
			console.error(`[BullMQ Savings Worker Error] Job ${job?.name} gagal:`, caughtError.message);
		});

		return savingsWorker;
	} catch (caughtError) {
		console.warn('[BullMQ] Gagal menginisialisasi savings worker:', caughtError);
		return null;
	}
}
