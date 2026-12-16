import { describe, expect, it } from 'vitest';
import { cents, toCsv } from './csv';

describe('toCsv', () => {
	it('quotes what needs quoting and starts with a BOM', () => {
		const out = toCsv([
			['Name', 'Note'],
			['Córdova, Josefina', 'said "hi"\nthen left']
		]);
		expect(out.startsWith('﻿')).toBe(true);
		expect(out).toContain('"Córdova, Josefina","said ""hi""\nthen left"');
	});

	it('defuses spreadsheet formulas in text', () => {
		expect(toCsv([['=HYPERLINK("x")', -5]])).toContain(`"'=HYPERLINK(""x"")",-5`);
	});

	it('formats cents', () => {
		expect(cents(12345)).toBe('123.45');
		expect(cents(null)).toBe('');
	});
});
