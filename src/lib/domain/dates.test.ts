import { describe, expect, it } from 'vitest';
import {
	addDays,
	addWorkingDays,
	daysBetween,
	fiscalYearOf,
	fiscalYearRange,
	parseHolidays,
	todayIn,
	utcToZonedParts,
	zonedTimeToUtc
} from './dates';

describe('working days', () => {
	it('skips weekends', () => {
		// Friday 2026-06-05 + 1 working day = Monday 2026-06-08
		expect(addWorkingDays('2026-06-05', 1)).toBe('2026-06-08');
		// Monday + 10 working days = two weeks later
		expect(addWorkingDays('2026-06-01', 10)).toBe('2026-06-15');
	});

	it('skips listed holidays', () => {
		const holidays = parseHolidays('2026-07-03, bad, 2026-07-06');
		expect(holidays.size).toBe(2);
		expect(addWorkingDays('2026-07-02', 1, holidays)).toBe('2026-07-07');
	});
});

describe('calendar', () => {
	it('adds days across months and leap years', () => {
		expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
		expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
		expect(daysBetween('2026-01-01', '2026-03-01')).toBe(59);
	});

	it('works out fiscal years', () => {
		expect(fiscalYearOf('2026-05-01', 1)).toBe(2026);
		expect(fiscalYearOf('2026-07-01', 7)).toBe(2027);
		expect(fiscalYearOf('2026-06-30', 7)).toBe(2026);
		expect(fiscalYearRange(2027, 7)).toEqual({ start: '2026-07-01', end: '2027-06-30' });
		expect(fiscalYearRange(2026, 1)).toEqual({ start: '2026-01-01', end: '2026-12-31' });
	});
});

describe('time zones', () => {
	it('reads wall-clock time in Mountain Time across daylight saving', () => {
		expect(zonedTimeToUtc('2026-07-01', '06:00', 'America/Denver').toISOString()).toBe(
			'2026-07-01T12:00:00.000Z'
		);
		expect(zonedTimeToUtc('2026-01-15', '06:00', 'America/Denver').toISOString()).toBe(
			'2026-01-15T13:00:00.000Z'
		);
	});

	it('round-trips through form fields', () => {
		const instant = zonedTimeToUtc('2026-03-21', '07:30', 'America/Denver');
		expect(utcToZonedParts(instant, 'America/Denver')).toEqual({
			date: '2026-03-21',
			time: '07:30'
		});
	});

	it('knows the local date', () => {
		expect(todayIn('America/Denver', new Date('2026-06-02T03:00:00Z'))).toBe('2026-06-01');
	});
});
