import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { and, eq, gte, lte, sql } from 'drizzle-orm';
import { allowed, ctx, readForm } from '#lib/server/guard.ts';
import {
	billAnnualDues,
	billAssessment,
	chargesSummaryByYear
} from '#lib/server/services/money.ts';
import { listRoll } from '#lib/server/services/roll.ts';
import { payments } from '#lib/server/db/schema.ts';
import { todayIn } from '#lib/domain/dates.ts';
import { UNIT_MODES } from '#lib/domain/obligations.ts';
import { formatMoney } from '#lib/domain/money.ts';
import { createTranslator } from '#lib/i18n/index.ts';

export const load: PageServerLoad = async ({ locals, url }) => {
	const { db, s } = ctx(locals, 'money.read');
	const today = todayIn(s.timezone);
	const year = Number(url.searchParams.get('year')) || Number(today.slice(0, 4));
	const [summary, roll, [paid]] = await Promise.all([
		chargesSummaryByYear(db, year),
		listRoll(db, s, { includeInactive: true }),
		db
			.select({ total: sql<number>`coalesce(sum(${payments.amountCents}), 0)`.mapWith(Number) })
			.from(payments)
			.where(
				and(
					eq(payments.voided, false),
					gte(payments.paidOn, `${year}-01-01`),
					lte(payments.paidOn, `${year}-12-31`)
				)
			)
	]);
	return {
		year,
		today,
		summary,
		paidCents: paid?.total ?? 0,
		outstanding: roll
			.filter((r) => r.balanceCents > 0)
			.sort((a, b) => b.balanceCents - a.balanceCents),
		credits: roll.filter((r) => r.balanceCents < 0),
		rule: { mode: s.duesMode, rate: s.duesRateCents, base: s.duesBaseCents }
	};
};

export const actions: Actions = {
	bill: async ({ request, locals }) => {
		const denied = allowed(locals, 'money.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const year = f.int('year', { required: true, min: 1900, max: 2200 });
		const dueDate = f.date('dueDate');
		if (!f.ok) return fail(400, { error: Object.values(f.errors)[0] });
		const r = await billAnnualDues(locals.db, locals.settings!, year, dueDate);
		const { t } = createTranslator(locals.locale);
		return {
			success: t('dues.generated', {
				count: r.count,
				total: formatMoney(r.totalCents, locals.locale)
			})
		};
	},
	assess: async ({ request, locals }) => {
		const denied = allowed(locals, 'money.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const description = f.text('description', { required: true, max: 300 });
		const rate = f.money('rate', { required: true, positive: true });
		const mode = f.oneOf('mode', UNIT_MODES, 'per_share');
		const year = f.int('year', { required: true, min: 1900, max: 2200 });
		const dueDate = f.date('dueDate');
		if (!f.ok || rate === null) return fail(400, { error: Object.values(f.errors)[0] });
		const r = await billAssessment(locals.db, {
			description,
			mode,
			rateCents: rate,
			year,
			dueDate
		});
		const { t } = createTranslator(locals.locale);
		return {
			success: t('dues.generated', {
				count: r.count,
				total: formatMoney(r.totalCents, locals.locale)
			})
		};
	}
};
