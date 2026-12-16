import { describe, expect, it } from 'vitest';
import { centsToInput, formatMoney, parseMoney } from './money';
import { allocatePayment } from './ledger';

describe('money', () => {
	it('parses amounts typed by people', () => {
		expect(parseMoney('12')).toBe(1200);
		expect(parseMoney('$1,234.5')).toBe(123450);
		expect(parseMoney(' 0.07 ')).toBe(7);
		expect(parseMoney('-3.10')).toBe(-310);
		expect(parseMoney('')).toBeNull();
		expect(parseMoney('12.345')).toBeNull();
		expect(parseMoney('abc')).toBeNull();
	});

	it('round-trips to form inputs', () => {
		expect(centsToInput(123450)).toBe('1234.50');
		expect(centsToInput(-5)).toBe('-0.05');
		expect(centsToInput(null)).toBe('');
	});

	it('formats dollars in both languages', () => {
		expect(formatMoney(123456, 'en')).toBe('$1,234.56');
		expect(formatMoney(123456, 'es')).toMatch(/1,234\.56/);
	});
});

describe('allocatePayment', () => {
	const charges = [
		{ kind: 'labor_fine', amountCents: 5000 },
		{ kind: 'dues', amountCents: 10000 },
		{ kind: 'assessment', amountCents: 3000 }
	];

	it('pays the oldest charges first, by category', () => {
		const r = allocatePayment(charges, 0, 12000);
		expect(Object.fromEntries(r.byCategory)).toEqual({ fines: 5000, dues: 7000 });
		expect(r.unappliedCents).toBe(0);
	});

	it('accounts for what earlier payments already settled', () => {
		const r = allocatePayment(charges, 9000, 7000);
		expect(Object.fromEntries(r.byCategory)).toEqual({ dues: 6000, assessments: 1000 });
	});

	it('leaves any overpayment as a credit', () => {
		const r = allocatePayment(charges, 0, 20000);
		expect(r.unappliedCents).toBe(2000);
	});
});
