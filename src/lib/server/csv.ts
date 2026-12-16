/** RFC 4180 CSV with a BOM so Excel opens accented names correctly. */
export function toCsv(rows: (string | number | boolean | null | undefined)[][]): string {
	const escape = (value: string | number | boolean | null | undefined) => {
		if (value === null || value === undefined) return '';
		let s = String(value);
		// Neutralise spreadsheet formulas in user-entered text.
		if (/^[=+\-@\t\r]/.test(s) && typeof value === 'string') s = `'${s}`;
		return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
	};
	return '﻿' + rows.map((r) => r.map(escape).join(',')).join('\r\n') + '\r\n';
}

export function csvResponse(filename: string, body: string): Response {
	return new Response(body, {
		headers: {
			'Content-Type': 'text/csv; charset=utf-8',
			'Content-Disposition': `attachment; filename="${filename}"`,
			'Cache-Control': 'no-store'
		}
	});
}

export const cents = (value: number | null | undefined) =>
	value === null || value === undefined ? '' : (value / 100).toFixed(2);
