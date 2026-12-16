import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { allowed, ctx, readForm } from '#lib/server/guard.ts';
import {
	addTransaction,
	cashBalance,
	listTransactions,
	totalsByCategory,
	voidTransaction
} from '#lib/server/services/money.ts';
import { fiscalYearOf, fiscalYearRange, todayIn } from '#lib/domain/dates.ts';
import { isCategory } from '#lib/domain/ledger.ts';
import { createTranslator } from '#lib/i18n/index.ts';

export const load: PageServerLoad = async ({ locals, url }) => {
	const { db, s } = ctx(locals, 'money.read');
	const today = todayIn(s.timezone);
	const currentFy = fiscalYearOf(today, s.fiscalYearStartMonth);
	const fy = Number(url.searchParams.get('fy')) || currentFy;
	const { start, end } = fiscalYearRange(fy, s.fiscalYearStartMonth);
	const [entries, totals, opening] = await Promise.all([
		listTransactions(db, start, end),
		totalsByCategory(db, start, end),
		cashBalance(db, start)
	]);
	return { fy, currentFy, start, end, entries, totals, opening, today };
};

export const actions: Actions = {
	add: async ({ request, locals }) => {
		const denied = allowed(locals, 'money.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const kind = f.oneOf('kind', ['income', 'expense'] as const, 'expense');
		const category = f.text('category', { required: true, max: 40 });
		const date = f.date('date', { required: true });
		const amount = f.money('amount', { required: true, positive: true });
		const description = f.text('description', { required: true, max: 300 });
		const { t } = createTranslator(locals.locale);
		if (category && !isCategory(kind, category)) f.errors.category = t('common.invalid');
		if (!f.ok || !date || amount === null)
			return fail(400, { values: f.values(), errors: f.errors });
		await addTransaction(locals.db, {
			date,
			kind,
			category,
			description,
			amountCents: amount,
			payee: f.text('payee', { max: 200 }),
			reference: f.text('reference', { max: 100 })
		});
		return { success: t('common.saved') };
	},
	void: async ({ request, locals }) => {
		const denied = allowed(locals, 'money.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		await voidTransaction(locals.db, f.int('id', { min: 1 }));
		return { success: createTranslator(locals.locale).t('common.saved') };
	}
};
