import type { Settings } from './db/schema';
import { fiscalYearOf, todayIn } from '../domain/dates';

/** The fiscal year asked for in `?fy=`, or the one before the current one (the year being reported). */
export function requestedFiscalYear(
	s: Settings,
	url: URL,
	fallback: 'current' | 'previous' = 'current'
): number {
	const asked = Number(url.searchParams.get('fy'));
	if (Number.isInteger(asked) && asked > 1900 && asked < 2200) return asked;
	const current = fiscalYearOf(todayIn(s.timezone), s.fiscalYearStartMonth);
	return fallback === 'current' ? current : current - 1;
}
