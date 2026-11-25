/**
 * Utility functions for date and period formatting (YYYY-MM).
 */

/**
 * Returns the period key in YYYY-MM format based on a given date (defaults to now).
 */
export function getCurrentPeriodKey(referenceDate: Date = new Date()): string {
	const year = referenceDate.getFullYear();
	const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
	return `${year}-${month}`;
}
