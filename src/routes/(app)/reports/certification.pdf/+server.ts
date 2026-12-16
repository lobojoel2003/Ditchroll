import type { RequestHandler } from './$types';
import { ctx } from '#lib/server/guard.ts';
import { certification } from '#lib/server/services/money.ts';
import { certificationPdf, pdfResponse } from '#lib/server/pdf/documents.ts';
import { requestedFiscalYear } from '#lib/server/fiscal.ts';
import { isLocale } from '#lib/i18n/index.ts';

export const GET: RequestHandler = async ({ locals, url }) => {
	const { db, s } = ctx(locals, 'money.read');
	const fy = requestedFiscalYear(s, url);
	const lang = url.searchParams.get('lang');
	const pdf = await certificationPdf({
		settings: s,
		cert: await certification(db, s, fy),
		locale: isLocale(lang) ? lang : locals.locale
	});
	return pdfResponse(`certification-fy${fy}.pdf`, pdf);
};
