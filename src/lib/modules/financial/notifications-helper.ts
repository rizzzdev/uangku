import type { BudgetAllocationEntity, DebtRecordEntity, NotificationTypeEnum } from './types';

export interface PendingAlertCandidate {
	type: NotificationTypeEnum;
	title: string;
	message: string;
	actionUrl: string;
	dedupeKey: string;
}

/**
 * Mengevaluasi ambang batas anggaran (85% & >100%) serta utang/piutang yang jatuh tempo
 * dalam 3 hari ke depan atau sudah melewati jatuh tempo.
 */
export function evaluateBudgetAndDebtAlerts(
	periodKey: string,
	allocations: BudgetAllocationEntity[],
	debts: DebtRecordEntity[],
	referenceDate: Date = new Date()
): PendingAlertCandidate[] {
	const alerts: PendingAlertCandidate[] = [];

	for (const allocationItem of allocations) {
		const effectiveQuota =
			allocationItem.allocatedAmount + (allocationItem.carryoverAmount ?? 0);
		if (effectiveQuota <= 0) continue;

		const spent = allocationItem.spentAmount ?? 0;
		const ratio = spent / effectiveQuota;
		const categoryName = allocationItem.category?.name ?? 'Kategori';

		if (ratio > 1) {
			const overPercent = Math.round(ratio * 100);
			alerts.push({
				type: 'BUDGET_OVER_100',
				title: `Anggaran ${categoryName} Terlampaui (${overPercent}%)`,
				message: `Pengeluaran ${categoryName} pada periode ${periodKey} sudah mencapai Rp ${spent.toLocaleString('id-ID')} dari batas Rp ${effectiveQuota.toLocaleString('id-ID')}.`,
				actionUrl: `/budgets?period=${periodKey}`,
				dedupeKey: `budget-over:${periodKey}:${allocationItem.categoryId}`
			});
		} else if (ratio >= 0.85) {
			const usedPercent = Math.round(ratio * 100);
			alerts.push({
				type: 'BUDGET_WARN_85',
				title: `Anggaran ${categoryName} Hampir Habis (${usedPercent}%)`,
				message: `Kuota ${categoryName} tersisa Rp ${Math.max(0, effectiveQuota - spent).toLocaleString('id-ID')} untuk periode ${periodKey}.`,
				actionUrl: `/budgets?period=${periodKey}`,
				dedupeKey: `budget-warn85:${periodKey}:${allocationItem.categoryId}`
			});
		}
	}

	const threeDaysLaterMs = referenceDate.getTime() + 3 * 86_400_000;
	for (const debtItem of debts) {
		if (debtItem.status === 'PAID' || !debtItem.dueDate) continue;

		const dueMs = debtItem.dueDate.getTime();
		if (dueMs <= threeDaysLaterMs) {
			const isOverdue = dueMs < referenceDate.getTime();
			const kindLabel = debtItem.type === 'PAYABLE' ? 'Utang' : 'Piutang';
			alerts.push({
				type: 'DEBT_DUE',
				title: isOverdue
					? `${kindLabel} ke ${debtItem.creditorName} Melewati Jatuh Tempo`
					: `${kindLabel} ke ${debtItem.creditorName} Segera Jatuh Tempo`,
				message: `Sisa nominal Rp ${debtItem.remainingAmount.toLocaleString('id-ID')} (jatuh tempo ${debtItem.dueDate.toISOString().slice(0, 10)}).`,
				actionUrl: debtItem.type === 'PAYABLE' ? '/debts?tab=utang' : '/debts?tab=piutang',
				dedupeKey: `debt-due:${debtItem.id}:${debtItem.dueDate.toISOString().slice(0, 10)}`
			});
		}
	}

	return alerts;
}
