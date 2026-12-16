import type { RequestHandler } from './$types';
import { ctx } from '#lib/server/guard.ts';
import { receiptRegister } from '#lib/server/services/money.ts';
import { cents, csvResponse, toCsv } from '#lib/server/csv.ts';
import type { MessageKey } from '#lib/i18n/index.ts';

export const GET: RequestHandler = async ({ locals }) => {
	const { db, i18n } = ctx(locals, 'money.read');
	const t = i18n.t;
	const rows = (await receiptRegister(db)).map((r) => [
		String(r.receiptNo).padStart(5, '0'),
		r.paidOn,
		`${r.firstName} ${r.lastName}`,
		t(`payment.method.${r.method}` as MessageKey),
		r.reference,
		cents(r.amountCents),
		r.voided ? t('common.voided') : ''
	]);
	return csvResponse(
		'receipts.csv',
		toCsv([
			[
				t('payment.receipt'),
				t('common.date'),
				t('roll.parciante'),
				t('payment.method'),
				t('payment.reference'),
				t('common.amount'),
				t('common.status')
			],
			...rows
		])
	);
};
