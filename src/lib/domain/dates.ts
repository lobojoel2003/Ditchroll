/**
 * Calendar helpers. Date-only values are ISO strings (YYYY-MM-DD) and are
 * handled in UTC so they never shift with the server's time zone.
 */

export function parseISODate(iso: string): Date {
	const [y, m, d] = iso.split('-').map(Number);
	return new Date(Date.UTC(y, m - 1, d));
}

export function toISODate(date: Date): string {
	return date.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
	const d = parseISODate(iso);
	d.setUTCDate(d.getUTCDate() + days);
	return toISODate(d);
}

export function isWeekend(iso: string): boolean {
	const day = parseISODate(iso).getUTCDay();
	return day === 0 || day === 6;
}

export function parseHolidays(list: string): Set<string> {
	return new Set(
		list
			.split(/[\s,;]+/)
			.map((s) => s.trim())
			.filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s))
	);
}

export function isWorkingDay(iso: string, holidays: Set<string>): boolean {
	return !isWeekend(iso) && !holidays.has(iso);
}

/** The date that is `n` working days after `iso` (weekends and listed holidays skipped). */
export function addWorkingDays(iso: string, n: number, holidays: Set<string> = new Set()): string {
	let current = iso;
	let left = n;
	while (left > 0) {
		current = addDays(current, 1);
		if (isWorkingDay(current, holidays)) left -= 1;
	}
	return current;
}

/** Whole days from `fromIso` to `toIso` (negative when `toIso` is earlier). */
export function daysBetween(fromIso: string, toIso: string): number {
	return Math.round((+parseISODate(toIso) - +parseISODate(fromIso)) / 86_400_000);
}

/** Today's date in a given IANA time zone, as YYYY-MM-DD. */
export function todayIn(timeZone: string, now: Date = new Date()): string {
	const parts = new Intl.DateTimeFormat('en-CA', {
		timeZone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit'
	}).formatToParts(now);
	const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
	return `${get('year')}-${get('month')}-${get('day')}`;
}

/** Offset of `timeZone` from UTC at `instant`, in minutes (Denver in summer → -360). */
export function zoneOffsetMinutes(timeZone: string, instant: Date): number {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone,
		hourCycle: 'h23',
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit'
	}).formatToParts(instant);
	const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
	const asUtc = Date.UTC(
		get('year'),
		get('month') - 1,
		get('day'),
		get('hour'),
		get('minute'),
		get('second')
	);
	return Math.round((asUtc - instant.getTime()) / 60_000);
}

/** Interpret a wall-clock date and time in `timeZone` as an instant. */
export function zonedTimeToUtc(isoDate: string, time: string, timeZone: string): Date {
	const [y, mo, d] = isoDate.split('-').map(Number);
	const [h, mi] = time.split(':').map(Number);
	const guess = Date.UTC(y, mo - 1, d, h || 0, mi || 0);
	let offset = zoneOffsetMinutes(timeZone, new Date(guess));
	let result = guess - offset * 60_000;
	const second = zoneOffsetMinutes(timeZone, new Date(result));
	if (second !== offset) {
		offset = second;
		result = guess - offset * 60_000;
	}
	return new Date(result);
}

/** Split an instant into wall-clock date and time in `timeZone`, for form inputs. */
export function utcToZonedParts(instant: Date, timeZone: string): { date: string; time: string } {
	const parts = new Intl.DateTimeFormat('en-CA', {
		timeZone,
		hourCycle: 'h23',
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit'
	}).formatToParts(instant);
	const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00';
	return {
		date: `${get('year')}-${get('month')}-${get('day')}`,
		time: `${get('hour')}:${get('minute')}`
	};
}

/** The fiscal year containing `iso`, labelled by the calendar year it ends in. */
export function fiscalYearOf(iso: string, startMonth: number): number {
	const d = parseISODate(iso);
	const year = d.getUTCFullYear();
	const month = d.getUTCMonth() + 1;
	if (startMonth <= 1) return year;
	return month >= startMonth ? year + 1 : year;
}

export function fiscalYearRange(fy: number, startMonth: number): { start: string; end: string } {
	if (startMonth <= 1) return { start: `${fy}-01-01`, end: `${fy}-12-31` };
	const startYear = fy - 1;
	const start = `${startYear}-${String(startMonth).padStart(2, '0')}-01`;
	const end = addDays(`${fy}-${String(startMonth).padStart(2, '0')}-01`, -1);
	return { start, end };
}
