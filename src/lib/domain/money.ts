/** Money is stored as integer cents. */

export function parseMoney(input: string | null | undefined): number | null {
	if (input === null || input === undefined) return null;
	const cleaned = String(input).replace(/[$,\s]/g, '');
	if (cleaned === '') return null;
	if (!/^-?\d+(\.\d{0,2})?$/.test(cleaned)) return null;
	const negative = cleaned.startsWith('-');
	const [whole, frac = ''] = cleaned.replace('-', '').split('.');
	const cents = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
	return negative ? -cents : cents;
}

export function centsToInput(cents: number | null | undefined): string {
	if (cents === null || cents === undefined) return '';
	const sign = cents < 0 ? '-' : '';
	const abs = Math.abs(cents);
	return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

export function formatMoney(cents: number, locale: string = 'en'): string {
	return new Intl.NumberFormat(locale === 'es' ? 'es-US' : 'en-US', {
		style: 'currency',
		currency: 'USD'
	}).format(cents / 100);
}
