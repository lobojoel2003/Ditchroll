import type { RequestHandler } from './$types';
import { and, eq } from 'drizzle-orm';
import { ctx } from '#lib/server/guard.ts';
import { listRoll } from '#lib/server/services/roll.ts';
import { charges, payments } from '#lib/server/db/schema.ts';
import { cents, csvResponse, toCsv } from '#lib/server/csv.ts';
import { todayIn } from '#lib/domain/dates.ts';

/** The membership spreadsheet the NMAA handbook asks every acequia to keep. */
export const GET: RequestHandler = async ({ locals }) => {
	const { db, s, i18n } = ctx(locals, 'money.read');
	const rows = await listRoll(db, s, { includeInactive: true });
	const allCharges = await db.select().from(charges).where(eq(charges.voided, false));
	const allPayments = await db
		.select()
		.from(payments)
		.where(and(eq(payments.voided, false)));
	const t = i18n.t;
	const header = [
		t('roll.lastName'),
		t('roll.firstName'),
		t('common.status'),
		t('common.phone'),
		t('common.locale'),
		t('roll.tracts'),
		t('tract.waterRight'),
		t('roll.acres'),
		t('roll.shares'),
		t('roll.labor'),
		t('dues.kind.dues'),
		t('dues.kind.assessment'),
		t('dues.kind.labor_fine'),
		t('dues.kind.other'),
		t('dues.paid'),
		t('roll.balance')
	];
	const body = rows.map((r) => {
		const own = allCharges.filter((c) => c.parcianteId === r.id);
		const byKind = (k: string) =>
			own.filter((c) => c.kind === k).reduce((a, c) => a + c.amountCents, 0);
		const paid = allPayments
			.filter((p) => p.parcianteId === r.id)
			.reduce((a, p) => a + p.amountCents, 0);
		const active = r.tracts.filter((x) => x.active);
		return [
			r.lastName,
			r.firstName,
			r.active ? t('common.active') : t('common.inactive'),
			r.phone,
			r.locale,
			active.map((x) => x.name).join('; '),
			active
				.map((x) => x.waterRightFile)
				.filter(Boolean)
				.join('; '),
			r.acres.toFixed(2),
			r.shares.toFixed(2),
			r.laborOwed,
			cents(byKind('dues')),
			cents(byKind('assessment')),
			cents(byKind('labor_fine')),
			cents(byKind('other')),
			cents(paid),
			cents(r.balanceCents)
		];
	});
	return csvResponse(`membership-${todayIn(s.timezone)}.csv`, toCsv([header, ...body]));
};
