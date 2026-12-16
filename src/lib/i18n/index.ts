import { en, type MessageKey } from './en';
import { es } from './es';

export type Locale = 'es' | 'en';
export type { MessageKey };

export const LOCALES: Locale[] = ['es', 'en'];
export const LANG_COOKIE = 'ditchroll_lang';

const dictionaries: Record<Locale, Record<MessageKey, string>> = { en, es };

export function isLocale(value: unknown): value is Locale {
	return value === 'es' || value === 'en';
}

export function interpolate(template: string, params?: Record<string, string | number>): string {
	if (!params) return template;
	return template.replace(/\{(\w+)\}/g, (match, name: string) =>
		name in params ? String(params[name]) : match
	);
}

export interface Translator {
	locale: Locale;
	t: (key: MessageKey, params?: Record<string, string | number>) => string;
	/** BCP-47 tag for Intl formatting. */
	intl: string;
}

export function createTranslator(locale: Locale): Translator {
	const dict = dictionaries[locale] ?? en;
	return {
		locale,
		intl: locale === 'es' ? 'es-US' : 'en-US',
		t: (key, params) => interpolate(dict[key] ?? en[key] ?? key, params)
	};
}

/** Pick a locale from an Accept-Language header. */
export function negotiateLocale(header: string | null | undefined, fallback: Locale): Locale {
	if (!header) return fallback;
	const ranked = header
		.split(',')
		.map((part) => {
			const [tag, q] = part.trim().split(';q=');
			return { tag: tag.toLowerCase(), q: q ? Number(q) : 1 };
		})
		.sort((a, b) => b.q - a.q);
	for (const { tag } of ranked) {
		const base = tag.split('-')[0];
		if (isLocale(base)) return base;
	}
	return fallback;
}

export function dictionary(locale: Locale): Record<MessageKey, string> {
	return dictionaries[locale];
}
