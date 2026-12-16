import type { RequestHandler } from './$types';
import { ctx } from '#lib/server/guard.ts';
import { listTransactions } from '#lib/server/services/money.ts';
import { requestedFiscalYear } from '#lib/server/fiscal.ts';
import { fiscalYearRange } from '#lib/domain/dates.ts';
import { cents, csvResponse, toCsv } from '#lib/server/csv.ts';
import type { MessageKey } from '#lib/i18n/index.ts';

export const GET: RequestHandler = async ({ locals, url }) => {
	const { db, s, i18n } = ctx(locals, 'money.read');
	const fy = requestedFiscalYear(s, url);
	const { start, end } = fiscalYearRange(fy, s.fiscalYearStartMonth);
	const rows = (await listTransactions(db, start, end)).reverse();
	const t = i18n.t;
	const body = rows.map((r) => [
		r.date,
		t(r.kind === 'income' ? 'ledger.income' : 'ledger.expense'),
		t(`ledger.cat.${r.category}` as MessageKey),
		r.description,
		r.payee,
		r.reference,
		r.kind === 'income' ? cents(r.amountCents) : '',
		r.kind === 'expense' ? cents(r.amountCents) : '',
		r.voided ? t('common.voided') : ''
	]);
	return csvResponse(
		`ledger-fy${fy}.csv`,
		toCsv([
			[
				t('common.date'),
				t('ledger.kind'),
				t('ledger.category'),
				t('common.description'),
				t('ledger.payee'),
				t('ledger.reference'),
				t('ledger.income'),
				t('ledger.expense'),
				t('common.status')
			],
			...body
		])
	);
};
