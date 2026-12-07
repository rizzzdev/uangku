/**
 * Utility functions for date, timezone-aware period ranges, and period formatting (YYYY-MM).
 */

export const DEFAULT_TIMEZONE_OFFSET_HOURS = 7; // WIB (Asia/Jakarta, UTC+7)
export const DEFAULT_TIMEZONE_NAME = 'Asia/Jakarta';

const INDONESIAN_MONTH_NAMES = [
	'Januari',
	'Februari',
	'Maret',
	'April',
	'Mei',
	'Juni',
	'Juli',
	'Agustus',
	'September',
	'Oktober',
	'November',
	'Desember'
] as const;

const INDONESIAN_MONTH_SHORT_NAMES = [
	'Jan',
	'Feb',
	'Mar',
	'Apr',
	'Mei',
	'Jun',
	'Jul',
	'Agu',
	'Sep',
	'Okt',
	'Nov',
	'Des'
] as const;

/**
 * Validates whether a string matches the YYYY-MM period format.
 */
export function isValidPeriodKey(periodKey: string): boolean {
	return /^\d{4}-(0[1-9]|1[0-2])$/.test(periodKey);
}

/**
 * Parses a YYYY-MM period key into numeric year and 1-based month.
 */
export function parsePeriodKey(periodKey: string): { year: number; month: number } {
	if (!isValidPeriodKey(periodKey)) {
		const fallbackDate = new Date();
		return {
			year: fallbackDate.getFullYear(),
			month: fallbackDate.getMonth() + 1
		};
	}

	const [yearString, monthString] = periodKey.split('-');
	return {
		year: parseInt(yearString, 10),
		month: parseInt(monthString, 10)
	};
}

/**
 * Returns the period key in YYYY-MM format based on a given date (defaults to now).
 */
export function getCurrentPeriodKey(referenceDate: Date = new Date()): string {
	return getLocalPeriodKey(referenceDate);
}

/**
 * Returns the YYYY-MM period key for a given timestamp in the target timezone offset (default WIB UTC+7).
 */
export function getLocalPeriodKey(
	dateInput: Date | string,
	tzOffsetHours: number = DEFAULT_TIMEZONE_OFFSET_HOURS
): string {
	const parsedDate = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
	const shiftedMillis = parsedDate.getTime() + tzOffsetHours * 3600_000;
	const shiftedDate = new Date(shiftedMillis);
	const year = shiftedDate.getUTCFullYear();
	const month = String(shiftedDate.getUTCMonth() + 1).padStart(2, '0');
	return `${year}-${month}`;
}

/**
 * Returns the 1-based day of month (1..31) in the target timezone offset (default WIB UTC+7).
 */
export function getLocalDayOfMonth(
	dateInput: Date | string,
	tzOffsetHours: number = DEFAULT_TIMEZONE_OFFSET_HOURS
): number {
	const parsedDate = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
	const shiftedMillis = parsedDate.getTime() + tzOffsetHours * 3600_000;
	return new Date(shiftedMillis).getUTCDate();
}

/**
 * Shifts a YYYY-MM period key by deltaMonths (negative for past, positive for future).
 */
export function shiftPeriodKey(periodKey: string, deltaMonths: number): string {
	const { year, month } = parsePeriodKey(periodKey);
	const shiftedDate = new Date(Date.UTC(year, month - 1 + deltaMonths, 1));
	const targetYear = shiftedDate.getUTCFullYear();
	const targetMonth = String(shiftedDate.getUTCMonth() + 1).padStart(2, '0');
	return `${targetYear}-${targetMonth}`;
}

/**
 * Returns the immediately preceding YYYY-MM period key.
 */
export function getPreviousPeriodKey(periodKey: string): string {
	return shiftPeriodKey(periodKey, -1);
}

/**
 * Returns an ordered array (oldest -> newest) of `count` period keys ending at `endPeriodKey`.
 */
export function getRecentPeriodKeys(endPeriodKey: string, count: number): string[] {
	const safeCount = Math.max(1, count);
	const keys: string[] = [];
	for (let offset = safeCount - 1; offset >= 0; offset--) {
		keys.push(shiftPeriodKey(endPeriodKey, -offset));
	}
	return keys;
}

/**
 * Returns the total number of calendar days in the given YYYY-MM period.
 */
export function getDaysInPeriod(periodKey: string): number {
	const { year, month } = parsePeriodKey(periodKey);
	return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Computes UTC start/end Date bounds corresponding to the local month in tzOffsetHours (default WIB UTC+7).
 */
export function getLocalPeriodDateRange(
	periodKey: string,
	tzOffsetHours: number = DEFAULT_TIMEZONE_OFFSET_HOURS
): { startDateTime: Date; endDateTime: Date } {
	const { year, month } = parsePeriodKey(periodKey);
	const offsetMillis = tzOffsetHours * 3600_000;
	const daysInMonth = getDaysInPeriod(periodKey);

	const startDateTime = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0) - offsetMillis);
	const endDateTime = new Date(
		Date.UTC(year, month - 1, daysInMonth, 23, 59, 59, 999) - offsetMillis
	);

	return { startDateTime, endDateTime };
}

/**
 * Formats a YYYY-MM period key into a readable Indonesian month label (e.g. "Desember 2026" or "Des 26").
 */
export function formatPeriodLabelIndonesian(periodKey: string, short: boolean = false): string {
	const { year, month } = parsePeriodKey(periodKey);
	if (short) {
		return `${INDONESIAN_MONTH_SHORT_NAMES[month - 1]} ${String(year).slice(-2)}`;
	}
	return `${INDONESIAN_MONTH_NAMES[month - 1]} ${year}`;
}

/**
 * Menghitung rentang tanggal UTC untuk siklus anggaran kustom (misal tanggal gajian ke-25:
 * periode "2026-12" berjalan dari 25 Nov 2026 00:00 WIB s.d. 24 Des 2026 23:59:59 WIB).
 * Jika cycleStartDay <= 1, otomatis memakai bulan kalender standar (tanggal 1 s.d. akhir bulan).
 */
export function getCustomCyclePeriodDateRange(
	periodKey: string,
	cycleStartDay: number = 1,
	tzOffsetHours: number = DEFAULT_TIMEZONE_OFFSET_HOURS
): { startDateTime: Date; endDateTime: Date } {
	const clampedStartDay = Math.max(1, Math.min(28, Math.floor(cycleStartDay)));
	if (clampedStartDay === 1) {
		return getLocalPeriodDateRange(periodKey, tzOffsetHours);
	}

	const { year, month } = parsePeriodKey(periodKey);
	const offsetMillis = tzOffsetHours * 3600_000;

	const prevPeriodKey = shiftPeriodKey(periodKey, -1);
	const prevParsed = parsePeriodKey(prevPeriodKey);
	const prevMonthDays = getDaysInPeriod(prevPeriodKey);
	const effectivePrevStartDay = Math.min(clampedStartDay, prevMonthDays);

	const currentMonthDays = getDaysInPeriod(periodKey);
	const effectiveEndDay = Math.min(clampedStartDay - 1, currentMonthDays);

	const startDateTime = new Date(
		Date.UTC(prevParsed.year, prevParsed.month - 1, effectivePrevStartDay, 0, 0, 0, 0) -
			offsetMillis
	);
	const endDateTime = new Date(
		Date.UTC(year, month - 1, effectiveEndDay, 23, 59, 59, 999) - offsetMillis
	);

	return { startDateTime, endDateTime };
}

/**
 * Menentukan periodKey (YYYY-MM) dari suatu tanggal berdasarkan tanggal awal siklus gajian.
 */
export function getCustomCyclePeriodKey(
	dateInput: Date | string,
	cycleStartDay: number = 1,
	tzOffsetHours: number = DEFAULT_TIMEZONE_OFFSET_HOURS
): string {
	const clampedStartDay = Math.max(1, Math.min(28, Math.floor(cycleStartDay)));
	const baseKey = getLocalPeriodKey(dateInput, tzOffsetHours);
	if (clampedStartDay === 1) {
		return baseKey;
	}
	const localDay = getLocalDayOfMonth(dateInput, tzOffsetHours);
	return localDay >= clampedStartDay ? shiftPeriodKey(baseKey, 1) : baseKey;
}
