import { describe, expect, it } from 'vitest';
import { balanceCents, duesFor, laborFine, laborOwed, units } from './obligations';

const land = [
	{ acres: 2.5, shares: 2 },
	{ acres: 1.25, shares: 1 },
	{ acres: 9, shares: 9, active: false }
];

describe('units', () => {
	it('counts acres, tracts or shares of active land only', () => {
		expect(units(land, 'per_acre')).toBe(3.75);
		expect(units(land, 'per_tract')).toBe(2);
		expect(units(land, 'per_share')).toBe(3);
	});
});

describe('duesFor', () => {
	it('charges the rate per unit plus the base', () => {
		expect(duesFor(land, { duesMode: 'per_acre', duesRateCents: 2500, duesBaseCents: 1000 })).toBe(
			10375
		);
		expect(duesFor(land, { duesMode: 'per_tract', duesRateCents: 3000, duesBaseCents: 0 })).toBe(
			6000
		);
	});

	it('charges nothing to a member without active land', () => {
		expect(duesFor([], { duesMode: 'per_acre', duesRateCents: 2500, duesBaseCents: 1000 })).toBe(0);
	});
});

describe('labor', () => {
	it('rounds peones up and applies the minimum', () => {
		expect(laborOwed(land, { laborMode: 'per_acre', laborRate: 1, laborMinimum: 1 })).toBe(4);
		expect(
			laborOwed([{ acres: 0.3, shares: 0.5 }], {
				laborMode: 'per_acre',
				laborRate: 1,
				laborMinimum: 1
			})
		).toBe(1);
		expect(
			laborOwed([{ acres: 4, shares: 4 }], {
				laborMode: 'per_acre',
				laborRate: 0.5,
				laborMinimum: 1
			})
		).toBe(2);
		expect(laborOwed([], { laborMode: 'per_acre', laborRate: 1, laborMinimum: 1 })).toBe(0);
	});

	it('fines only the missing peones', () => {
		expect(laborFine(3, 1, 5000)).toBe(10000);
		expect(laborFine(2, 4, 5000)).toBe(0);
		expect(laborFine(2, -1, 5000)).toBe(10000);
	});
});

describe('balanceCents', () => {
	it('ignores voided rows', () => {
		expect(
			balanceCents(
				[{ amountCents: 1000 }, { amountCents: 500, voided: true }],
				[{ amountCents: 300 }, { amountCents: 9999, voided: true }]
			)
		).toBe(700);
	});
});
