import { describe, expect, it } from 'vitest';
import { en } from './en';
import { es } from './es';
import { createTranslator, interpolate, negotiateLocale } from './index';

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('translations', () => {
	it('has every English string in Spanish, and nothing extra', () => {
		expect(Object.keys(es).sort()).toEqual(Object.keys(en).sort());
	});

	it('has no empty strings', () => {
		for (const [key, value] of [...Object.entries(en), ...Object.entries(es)]) {
			expect(value.trim(), key).not.toBe('');
		}
	});

	it('uses the same placeholders in both languages', () => {
		for (const key of Object.keys(en) as (keyof typeof en)[]) {
			expect(placeholders(es[key]), key).toEqual(placeholders(en[key]));
		}
	});
});

describe('translator', () => {
	it('fills in placeholders', () => {
		expect(createTranslator('es').t('payment.receiptNo', { no: 7 })).toBe('Recibo n.º 7');
		expect(createTranslator('en').t('payment.receiptNo', { no: 7 })).toBe('Receipt no. 7');
		expect(interpolate('{a} {b}', { a: 1 })).toBe('1 {b}');
	});

	it('negotiates a language from the browser', () => {
		expect(negotiateLocale('es-MX,es;q=0.9,en;q=0.8', 'en')).toBe('es');
		expect(negotiateLocale('en-US,en;q=0.9', 'es')).toBe('en');
		expect(negotiateLocale('fr-FR', 'es')).toBe('es');
		expect(negotiateLocale(null, 'en')).toBe('en');
	});
});
