import { error } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import type { RequestHandler } from './$types';
import { ctx, idParam } from '#lib/server/guard.ts';
import { balanceAfterPayment, getPayment } from '#lib/server/services/money.ts';
import { pdfResponse, receiptPdf } from '#lib/server/pdf/documents.ts';
import { users } from '#lib/server/db/schema.ts';
import { isLocale } from '#lib/i18n/index.ts';

export const GET: RequestHandler = async ({ locals, params, url }) => {
	const { db, s } = ctx(locals, 'money.read');
	const row = await getPayment(db, idParam(params.id));
	if (!row) error(404, { message: 'Not found' });
	const [by] = row.payment.createdBy
		? await db.select({ name: users.name }).from(users).where(eq(users.id, row.payment.createdBy))
		: [];
	const lang = url.searchParams.get('lang');
	const locale = isLocale(lang)
		? lang
		: isLocale(row.parciante.locale)
			? row.parciante.locale
			: 'es';
	const pdf = await receiptPdf({
		settings: s,
		payment: row.payment,
		parciante: row.parciante,
		balanceAfterCents: await balanceAfterPayment(db, row.payment),
		receivedBy: by?.name ?? '',
		locale
	});
	return pdfResponse(`receipt-${String(row.payment.receiptNo).padStart(5, '0')}.pdf`, pdf);
};
