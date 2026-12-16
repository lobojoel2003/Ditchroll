/** Turn a stored or submitted value into the text a form input shows. */
export function fieldText(values: Record<string, unknown>, key: string, fallback = ''): string {
	const value = values[key];
	if (typeof value === 'string') return value;
	if (typeof value === 'number' || typeof value === 'boolean') return String(value);
	return fallback;
}
