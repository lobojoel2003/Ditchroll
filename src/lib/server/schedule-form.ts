import type { Form } from './forms';
import type { ScheduleInput } from './services/turns';
import { zonedTimeToUtc } from '../domain/dates';

export function parseSchedule(f: Form, tz: string): ScheduleInput | null {
	const name = f.text('name', { required: true, max: 200 });
	const date = f.date('startDate', { required: true });
	const time = f.time('startTime', '06:00');
	const cycleHours = f.float('cycleHours', { required: true, min: 1, max: 24 * 60 });
	const cycles = f.int('cycles', { min: 1, max: 52, fallback: 1 });
	const supplyPercent = f.int('supplyPercent', { min: 5, max: 100, fallback: 100 });
	const basis = f.oneOf('basis', ['acres', 'shares'] as const, 'acres');
	const notes = f.longText('notes', 2000);
	if (!f.ok || !date) return null;
	return {
		name,
		startsAt: zonedTimeToUtc(date, time, tz),
		cycleHours,
		cycles,
		supplyPercent,
		basis,
		notes
	};
}
