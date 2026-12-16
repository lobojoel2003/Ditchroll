import { createTranslator, type Locale, type Translator } from './index';
import { formatMoney } from '../domain/money';

export interface I18n extends Translator {
	tz: string;
	money: (cents: number) => string;
	date: (value: string | Date | null | undefined, opts?: Intl.DateTimeFormatOptions) => string;
	dateTime: (value: string | Date | null | undefined) => string;
	time: (value: string | Date | null | undefined) => string;
	number: (value: number, digits?: number) => string;
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** Translator plus locale- and time-zone-aware formatters. Safe on server and client. */
export function buildI18n(locale: Locale, tz: string): I18n {
	const tr = createTranslator(locale);
	const isDateOnly = (v: string | Date): v is string => typeof v === 'string' && DATE_ONLY.test(v);
	return {
		...tr,
		tz,
		money: (cents) => formatMoney(cents, locale),
		date: (value, opts) => {
			if (!value) return '—';
			const dateOnly = isDateOnly(value);
			return new Intl.DateTimeFormat(tr.intl, {
				timeZone: dateOnly ? 'UTC' : tz,
				...(opts ?? { year: 'numeric', month: 'short', day: 'numeric' })
			}).format(dateOnly ? new Date(`${value}T12:00:00Z`) : new Date(value));
		},
		dateTime: (value) => {
			if (!value) return '—';
			return new Intl.DateTimeFormat(tr.intl, {
				timeZone: tz,
				weekday: 'short',
				month: 'short',
				day: 'numeric',
				hour: 'numeric',
				minute: '2-digit'
			}).format(new Date(value));
		},
		time: (value) => {
			if (!value) return '—';
			return new Intl.DateTimeFormat(tr.intl, {
				timeZone: tz,
				hour: 'numeric',
				minute: '2-digit'
			}).format(new Date(value));
		},
		number: (value, digits = 2) =>
			new Intl.NumberFormat(tr.intl, { maximumFractionDigits: digits }).format(value)
	};
}
