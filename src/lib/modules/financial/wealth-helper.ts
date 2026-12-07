import type { DebtRecordEntity, NetWorthSnapshotEntity } from './types';

export type DebtPayoffStrategy = 'SNOWBALL' | 'AVALANCHE';

export interface DebtPayoffSimulationResult {
	strategy: DebtPayoffStrategy;
	monthsToDebtFree: number;
	totalInterestPaid: number;
	totalPrincipalPaid: number;
	payoffOrder: Array<{
		id: string;
		creditorName: string;
		payoffMonth: number;
	}>;
}

/**
 * Mensimulasikan pelunasan utang dengan metode Snowball (saldo terkecil dulu)
 * atau Avalanche (bunga p.a. tertinggi dulu).
 */
export function simulateDebtPayoff(
	debts: Array<
		Pick<DebtRecordEntity, 'id' | 'creditorName' | 'remainingAmount' | 'interestRatePa' | 'minimumPayment' | 'status' | 'type'>
	>,
	extraMonthlyPayment: number,
	strategy: DebtPayoffStrategy
): DebtPayoffSimulationResult {
	const activePayables = debts
		.filter((debt) => debt.type === 'PAYABLE' && debt.status !== 'PAID' && debt.remainingAmount > 0)
		.map((debt) => ({
			id: debt.id,
			creditorName: debt.creditorName,
			balance: debt.remainingAmount,
			monthlyRate: ((debt.interestRatePa ?? 0) / 100) / 12,
			minPayment: debt.minimumPayment && debt.minimumPayment > 0
				? debt.minimumPayment
				: Math.max(100_000, Math.round(debt.remainingAmount * 0.05))
		}));

	if (activePayables.length === 0) {
		return {
			strategy,
			monthsToDebtFree: 0,
			totalInterestPaid: 0,
			totalPrincipalPaid: 0,
			payoffOrder: []
		};
	}

	const totalPrincipalPaid = activePayables.reduce((sum, item) => sum + item.balance, 0);
	let totalInterestPaid = 0;
	let month = 0;
	const payoffOrder: Array<{ id: string; creditorName: string; payoffMonth: number }> = [];
	const maxMonths = 360;

	while (activePayables.some((item) => item.balance > 0.01) && month < maxMonths) {
		month++;

		// 1. Tambah bunga bulanan
		for (const item of activePayables) {
			if (item.balance <= 0) continue;
			const monthlyInterest = item.balance * item.monthlyRate;
			item.balance += monthlyInterest;
			totalInterestPaid += monthlyInterest;
		}

		// 2. Bayar minimum payment semua utang aktif, kumpulkan sisa budget ekstra
		let availableExtra = Math.max(0, extraMonthlyPayment);
		for (const item of activePayables) {
			if (item.balance <= 0) {
				// Cicilan minimum dari utang yang sudah lunas ikut digulung (snowball/avalanche effect)
				availableExtra += item.minPayment;
				continue;
			}
			const payment = Math.min(item.balance, item.minPayment);
			item.balance -= payment;
			if (item.balance <= 0.01) {
				availableExtra += item.minPayment - payment;
				item.balance = 0;
				payoffOrder.push({ id: item.id, creditorName: item.creditorName, payoffMonth: month });
			}
		}

		// 3. Arahkan dana ekstra sesuai strategi
		const remainingDebts = activePayables.filter((item) => item.balance > 0.01);
		if (strategy === 'SNOWBALL') {
			remainingDebts.sort((a, b) => a.balance - b.balance);
		} else {
			remainingDebts.sort((a, b) => b.monthlyRate - a.monthlyRate || a.balance - b.balance);
		}

		for (const target of remainingDebts) {
			if (availableExtra <= 0) break;
			const extraApplied = Math.min(target.balance, availableExtra);
			target.balance -= extraApplied;
			availableExtra -= extraApplied;
			if (target.balance <= 0.01) {
				target.balance = 0;
				payoffOrder.push({ id: target.id, creditorName: target.creditorName, payoffMonth: month });
			}
		}
	}

	return {
		strategy,
		monthsToDebtFree: month,
		totalInterestPaid: Math.round(totalInterestPaid),
		totalPrincipalPaid: Math.round(totalPrincipalPaid),
		payoffOrder
	};
}

/**
 * Menggabungkan riwayat snapshot Net Worth bulanan dengan posisi aset/liabilitas bulan berjalan.
 */
export function buildNetWorthTrend(
	snapshots: NetWorthSnapshotEntity[],
	currentPeriodKey: string,
	currentTotalAssets: number,
	currentTotalLiabilities: number
): Array<{ periodKey: string; totalAssets: number; totalLiabilities: number; netWorth: number }> {
	const byPeriod = new Map<
		string,
		{ periodKey: string; totalAssets: number; totalLiabilities: number; netWorth: number }
	>();

	for (const snapshot of snapshots) {
		byPeriod.set(snapshot.periodKey, {
			periodKey: snapshot.periodKey,
			totalAssets: snapshot.totalAssets,
			totalLiabilities: snapshot.totalLiabilities,
			netWorth: snapshot.netWorth
		});
	}

	byPeriod.set(currentPeriodKey, {
		periodKey: currentPeriodKey,
		totalAssets: currentTotalAssets,
		totalLiabilities: currentTotalLiabilities,
		netWorth: currentTotalAssets - currentTotalLiabilities
	});

	return Array.from(byPeriod.values()).sort((a, b) => a.periodKey.localeCompare(b.periodKey));
}
