import type { SavingsGoalEntity } from './types';

export interface SavingsGoalProjection {
	progressPercent: number;
	remainingAmount: number;
	monthsRemaining: number | null;
	recommendedMonthlyContribution: number | null;
}

/**
 * Menghitung progres, sisa target, dan rekomendasi setoran bulanan
 * untuk sebuah target tabungan / sinking fund.
 */
export function computeGoalProjection(
	goal: Pick<SavingsGoalEntity, 'targetAmount' | 'currentAmount' | 'targetDate'>,
	referenceDate: Date = new Date()
): SavingsGoalProjection {
	const safeTarget = Math.max(0, goal.targetAmount);
	const safeCurrent = Math.max(0, goal.currentAmount);
	const remainingAmount = Math.max(0, safeTarget - safeCurrent);

	const progressPercent =
		safeTarget > 0 ? Math.min(100, Math.round((safeCurrent / safeTarget) * 100)) : 0;

	if (!goal.targetDate || remainingAmount <= 0) {
		return {
			progressPercent,
			remainingAmount,
			monthsRemaining: goal.targetDate ? 0 : null,
			recommendedMonthlyContribution: remainingAmount <= 0 ? 0 : null
		};
	}

	const diffMs = goal.targetDate.getTime() - referenceDate.getTime();
	const rawMonths = Math.ceil(diffMs / (30 * 86_400_000));
	const monthsRemaining = Math.max(1, rawMonths);
	const recommendedMonthlyContribution = Math.ceil(remainingAmount / monthsRemaining);

	return {
		progressPercent,
		remainingAmount,
		monthsRemaining,
		recommendedMonthlyContribution
	};
}
