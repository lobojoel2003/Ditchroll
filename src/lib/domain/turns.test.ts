import { describe, expect, it } from 'vitest';
import {
	apportion,
	availableMinutes,
	currentAndNext,
	enforceMinimum,
	formatDuration,
	planTurns
} from './turns';

const start = new Date('2026-06-01T12:00:00Z');
const tracts = [
	{ tractId: 1, parcianteId: 10, weight: 5, order: 10 },
	{ tractId: 2, parcianteId: 11, weight: 3, order: 20 },
	{ tractId: 3, parcianteId: 12, weight: 2, order: 30 }
];

describe('apportion', () => {
	it('splits exactly the total, proportionally', () => {
		expect(apportion([5, 3, 2], 10)).toEqual([5, 3, 2]);
		const out = apportion([1, 1, 1], 10);
		expect(out.reduce((a, b) => a + b, 0)).toBe(10);
		expect(out).toEqual([4, 3, 3]);
	});

	it('never loses or invents units, whatever the weights', () => {
		for (let i = 0; i < 200; i++) {
			const weights = Array.from(
				{ length: 1 + (i % 9) },
				(_, k) => ((k * 7919 + i * 104729) % 97) / 7 + 0.01
			);
			const total = (i * 37) % 2000;
			const out = apportion(weights, total);
			expect(out.reduce((a, b) => a + b, 0)).toBe(total);
			expect(out.every((n) => n >= 0 && Number.isInteger(n))).toBe(true);
		}
	});

	it('returns zeros when there is nothing to split', () => {
		expect(apportion([0, 0], 10)).toEqual([0, 0]);
		expect(apportion([1, 2], 0)).toEqual([0, 0]);
		expect(apportion([], 10)).toEqual([]);
	});
});

describe('enforceMinimum', () => {
	it('lifts small turns and takes the time from the largest', () => {
		const { units, relaxed } = enforceMinimum([20, 1, 9], 3);
		expect(relaxed).toBe(false);
		expect(units).toEqual([18, 3, 9]);
		expect(units.reduce((a, b) => a + b, 0)).toBe(30);
	});

	it('gives up when the minimum cannot fit', () => {
		expect(enforceMinimum([1, 1, 1], 2)).toEqual({ units: [1, 1, 1], relaxed: true });
	});
});

describe('planTurns', () => {
	it('gives each tract time in proportion to its weight, back to back, upstream first', () => {
		const plan = planTurns(tracts, {
			startsAt: start,
			cycleHours: 10,
			supplyPercent: 100,
			roundingMinutes: 5,
			minMinutes: 0
		});
		expect(plan.turns.map((t) => t.minutes)).toEqual([300, 180, 120]);
		expect(plan.allocatedMinutes).toBe(600);
		expect(plan.turns[0].startsAt).toEqual(start);
		for (let i = 1; i < plan.turns.length; i++) {
			expect(plan.turns[i].startsAt).toEqual(plan.turns[i - 1].endsAt);
		}
		expect(plan.turns.map((t) => t.tractId)).toEqual([1, 2, 3]);
	});

	it('shrinks every turn by the same proportion in a dry year', () => {
		const normal = planTurns(tracts, {
			startsAt: start,
			cycleHours: 100,
			supplyPercent: 100,
			roundingMinutes: 1,
			minMinutes: 0
		});
		const dry = planTurns(tracts, {
			startsAt: start,
			cycleHours: 100,
			supplyPercent: 60,
			roundingMinutes: 1,
			minMinutes: 0
		});
		expect(dry.availableMinutes).toBe(3600);
		dry.turns.forEach((t, i) => expect(t.minutes).toBe(normal.turns[i].minutes * 0.6));
		const lastEnd = dry.turns.at(-1)!.endsAt.getTime();
		expect((lastEnd - start.getTime()) / 60_000).toBe(3600);
	});

	it('rounds to whole blocks without drifting from the water available', () => {
		const odd = [
			{ tractId: 1, parcianteId: 1, weight: 1.37, order: 1 },
			{ tractId: 2, parcianteId: 2, weight: 2.11, order: 2 },
			{ tractId: 3, parcianteId: 3, weight: 0.52, order: 3 }
		];
		const plan = planTurns(odd, {
			startsAt: start,
			cycleHours: 168,
			supplyPercent: 75,
			roundingMinutes: 15,
			minMinutes: 30
		});
		expect(plan.turns.every((t) => t.minutes % 15 === 0)).toBe(true);
		expect(plan.allocatedMinutes).toBe(Math.floor(plan.availableMinutes / 15) * 15);
	});

	it('repeats the rotation for each cycle', () => {
		const plan = planTurns(tracts, {
			startsAt: start,
			cycleHours: 24,
			cycles: 3,
			supplyPercent: 100,
			roundingMinutes: 5,
			minMinutes: 0
		});
		expect(plan.turns).toHaveLength(9);
		expect(plan.turns[3].cycle).toBe(2);
		expect(plan.turns[3].startsAt.getTime() - start.getTime()).toBe(24 * 3_600_000);
	});

	it('skips tracts with no acres or shares', () => {
		const plan = planTurns([...tracts, { tractId: 9, parcianteId: 9, weight: 0, order: 5 }], {
			startsAt: start,
			cycleHours: 10,
			supplyPercent: 100,
			roundingMinutes: 5,
			minMinutes: 0
		});
		expect(plan.skippedTractIds).toEqual([9]);
		expect(plan.turns.some((t) => t.tractId === 9)).toBe(false);
	});
});

describe('helpers', () => {
	it('computes available water', () => {
		expect(availableMinutes(168, 100)).toBe(10080);
		expect(availableMinutes(168, 50)).toBe(5040);
		expect(availableMinutes(10, 150)).toBe(600);
	});

	it('finds the open gate and who is next', () => {
		const turns = [
			{ id: 1, startsAt: '2026-06-01T00:00:00Z', endsAt: '2026-06-01T02:00:00Z' },
			{ id: 2, startsAt: '2026-06-01T02:00:00Z', endsAt: '2026-06-01T03:00:00Z' },
			{ id: 3, startsAt: '2026-06-01T03:00:00Z', endsAt: '2026-06-01T04:00:00Z' }
		];
		const { current, next } = currentAndNext(turns, new Date('2026-06-01T01:00:00Z'));
		expect(current?.id).toBe(1);
		expect(next.map((t) => t.id)).toEqual([2, 3]);
	});

	it('formats durations', () => {
		expect(formatDuration(45)).toBe('45 min');
		expect(formatDuration(120)).toBe('2 h');
		expect(formatDuration(135)).toBe('2 h 15 min');
	});
});
