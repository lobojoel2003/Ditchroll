import { getContext, setContext } from 'svelte';
import type { Locale, MessageKey } from './index';
import { buildI18n, type I18n } from './format';

const KEY = Symbol('i18n');

/**
 * Reactive i18n for components: `i18n.t('nav.roll')` re-renders when the
 * locale changes, because every call reads the `$state` below.
 */
export class I18nState implements I18n {
	#current: I18n = $state() as I18n;

	constructor(locale: Locale, tz: string) {
		this.#current = buildI18n(locale, tz);
	}

	update(locale: Locale, tz: string): void {
		if (locale !== this.#current.locale || tz !== this.#current.tz) {
			this.#current = buildI18n(locale, tz);
		}
	}

	get locale() {
		return this.#current.locale;
	}
	get intl() {
		return this.#current.intl;
	}
	get tz() {
		return this.#current.tz;
	}
	t = (key: MessageKey, params?: Record<string, string | number>) => this.#current.t(key, params);
	money = (cents: number) => this.#current.money(cents);
	date = (value: string | Date | null | undefined, opts?: Intl.DateTimeFormatOptions) =>
		this.#current.date(value, opts);
	dateTime = (value: string | Date | null | undefined) => this.#current.dateTime(value);
	time = (value: string | Date | null | undefined) => this.#current.time(value);
	number = (value: number, digits?: number) => this.#current.number(value, digits);
}

export function setI18n(state: I18nState): void {
	setContext(KEY, state);
}

export function getI18n(): I18nState {
	return getContext<I18nState>(KEY);
}
