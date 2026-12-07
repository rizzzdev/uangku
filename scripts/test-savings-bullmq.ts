import { prisma } from '../src/lib/db';
import {
	executeDailyAccrual,
	executeMonthlySettlement
} from '../src/lib/server/queue/savings.worker';
import { CacheManager } from '../src/lib/server/cache';
import { isRedisHealthy } from '../src/lib/server/redis';
import { container } from '../src/lib/container';

console.log('====================================================');
console.log('🧪 TESTING SAVINGS INTEREST, REDIS, & BULLMQ ENGINE');
console.log('====================================================\n');

let totalTestsExecuted = 0;
let totalTestsPassed = 0;
let totalTestsFailed = 0;

function assertCondition(
	testDescription: string,
	conditionPassed: boolean,
	detailedMessage?: string
): void {
	totalTestsExecuted++;
	if (conditionPassed) {
		totalTestsPassed++;
		console.log(`  [PASS] ${testDescription}`);
	} else {
		totalTestsFailed++;
		console.error(`  [FAIL] ${testDescription}${detailedMessage ? ` -> ${detailedMessage}` : ''}`);
	}
}

async function runTestSuite() {
	// 1. Redis Health Check
	console.log('📁 1. Testing Redis Connection & Health...');
	const redisOnline = await isRedisHealthy();
	assertCondition('Redis connection is healthy (PONG)', redisOnline);

	// 2. Redis Caching Fast-Path
	console.log('\n📁 2. Testing Redis Fast-Path Caching...');
	const testCacheKey = 'test:benchmark:key';
	await CacheManager.getOrSet(testCacheKey, async () => ({ value: 'UangKu-Performance' }), 60);
	const readCachedValue = await CacheManager.getOrSet(testCacheKey, async () => ({
		value: 'Fresh'
	}));
	assertCondition(
		'Redis getOrSet retrieves cached item without re-fetching',
		readCachedValue.value === 'UangKu-Performance'
	);

	// 3. User Setup for Testing
	const defaultUser = await prisma.user.findFirst({
		where: { username: 'admin', deletedAt: null }
	});

	if (!defaultUser) {
		console.error('❌ User admin tidak ditemukan di database.');
		process.exit(1);
	}

	// 4. Test Suku Bunga Storage & Prefill on Savings Account
	console.log('\n📁 3. Testing Savings Account Creation with Interest Rate & Category...');
	const createdSavingsAccount = await container.financialService.createAccount({
		name: 'Seabank Test Tabungan',
		type: 'SAVINGS',
		balance: 10000000,
		accountNumber: '0895801201195',
		interestRatePa: 5.0,
		interestCategoryId: null
	});

	assertCondition(
		'Savings account persists interestRatePa 5.0%',
		createdSavingsAccount.interestRatePa === 5.0 && createdSavingsAccount.type === 'SAVINGS'
	);

	const createdSmallSavingsAccount = await container.financialService.createAccount({
		name: 'BCA Tabungan Test',
		type: 'SAVINGS',
		balance: 2660000,
		accountNumber: '8830192841',
		interestRatePa: 0.5,
		interestCategoryId: null
	});

	assertCondition(
		'Second savings account persists interestRatePa 0.5%',
		createdSmallSavingsAccount.interestRatePa === 0.5
	);

	// 5. Test Dashboard Option A (Weighted Average Interest Rate)
	console.log('\n📁 4. Testing Dashboard Option A Weighted Average Interest Rate...');
	const metrics = await container.financialService.getDashboardMetrics('2026-11');
	// Total: 10jt @ 5% + 2.66jt @ 0.5% = 500k + 13.3k = 513.3k / 12.66jt ≈ 4.054%
	const isWeightedAverageAccurate =
		metrics.savingsWeightedInterestRate >= 4.0 && metrics.savingsWeightedInterestRate <= 4.1;
	assertCondition(
		`Dashboard calculates accurate weighted average rate (~4.1%): Got ${metrics.savingsWeightedInterestRate.toFixed(2)}%`,
		isWeightedAverageAccurate
	);
	assertCondition(
		`Dashboard reports accurate savings accounts count: Got ${metrics.savingsAccountsCount}`,
		metrics.savingsAccountsCount >= 2
	);

	// 6. Test Daily Accrual Execution
	console.log('\n📁 5. Testing Daily Accrual Worker Execution...');
	const todayDateString = '2026-11-24';
	const dailyAccrualResult = await executeDailyAccrual(todayDateString);
	assertCondition(
		`Daily accrual executed successfully for ${dailyAccrualResult.processedCount} accounts`,
		dailyAccrualResult.processedCount >= 2 && dailyAccrualResult.totalAccruedGross > 0
	);

	// Verifikasi row di database
	const savedAccrualRecord = await prisma.savingsInterestAccrual.findFirst({
		where: { accountId: createdSavingsAccount.id }
	});
	// 10.000.000 * 5% / 365 ≈ 1369.86
	const isDailyAccrualMathCorrect =
		savedAccrualRecord !== null &&
		Math.round(Number(savedAccrualRecord.accruedGross)) >= 1360 &&
		Math.round(Number(savedAccrualRecord.accruedGross)) <= 1380;
	assertCondition(
		`Daily gross accrual for 10jt @ 5% p.a. is ~Rp 1.370/day: Got Rp ${savedAccrualRecord ? Math.round(Number(savedAccrualRecord.accruedGross)) : 0}`,
		isDailyAccrualMathCorrect
	);

	// 7. Test Monthly Settlement Execution with Tax Withholding
	console.log('\n📁 6. Testing Monthly Settlement & Tax Withholding...');
	const monthlySettlementResult = await executeMonthlySettlement('2026-11');
	assertCondition(
		`Monthly settlement settled ${monthlySettlementResult.settledAccountsCount} accounts`,
		monthlySettlementResult.settledAccountsCount >= 2
	);

	// Periksa mutasi transaksi yang terbentuk otomatis
	const postedTransaction = await prisma.transaction.findFirst({
		where: {
			accountId: createdSavingsAccount.id,
			type: 'INCOME'
		},
		orderBy: { createdAt: 'desc' }
	});

	assertCondition(
		'Automated transaction created for savings interest with category Bunga Tabungan',
		postedTransaction !== null && postedTransaction.description.includes('Bunga Tabungan')
	);

	// Cleanup test data
	console.log('\n🧹 Cleaning up test accounts...');
	await prisma.transaction.deleteMany({
		where: { accountId: { in: [createdSavingsAccount.id, createdSmallSavingsAccount.id] } }
	});
	await prisma.savingsInterestAccrual.deleteMany({
		where: { accountId: { in: [createdSavingsAccount.id, createdSmallSavingsAccount.id] } }
	});
	await prisma.account.deleteMany({
		where: { id: { in: [createdSavingsAccount.id, createdSmallSavingsAccount.id] } }
	});
	await CacheManager.invalidateUserDashboardCache(defaultUser.id);
	console.log('✅ Cleanup completed.');

	// Summary
	console.log('\n====================================================');
	console.log(`📊 TEST SUITE SUMMARY: ${totalTestsPassed}/${totalTestsExecuted} PASSED`);
	if (totalTestsFailed > 0) {
		console.error(`❌ ${totalTestsFailed} TESTS FAILED!`);
		process.exit(1);
	} else {
		console.log('✅ ALL TESTS PASSED SUCCESSFULLY! ZERO FAILURES.');
		console.log('====================================================\n');
		process.exit(0);
	}
}

runTestSuite().catch((caughtError) => {
	console.error('Fatal Test Error:', caughtError);
	process.exit(1);
});
