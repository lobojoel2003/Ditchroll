import type { PageServerLoad } from './$types';
import { ctx } from '#lib/server/guard.ts';
import { certification } from '#lib/server/services/money.ts';
import { requestedFiscalYear } from '#lib/server/fiscal.ts';
import { fiscalYearOf, todayIn } from '#lib/domain/dates.ts';

export const load: PageServerLoad = async ({ locals, url }) => {
	const { db, s } = ctx(locals, 'money.read');
	const fy = requestedFiscalYear(s, url);
	return {
		fy,
		currentFy: fiscalYearOf(todayIn(s.timezone), s.fiscalYearStartMonth),
		cert: await certification(db, s, fy),
		thresholds: { tier1: s.auditorTier1MaxCents, tier2: s.auditorTier2MaxCents }
	};
};
