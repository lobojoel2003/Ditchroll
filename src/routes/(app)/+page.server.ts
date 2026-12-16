import type { PageServerLoad } from './$types';
import { ctx } from '#lib/server/guard.ts';
import { dashboard } from '#lib/server/services/dashboard.ts';
import { todayIn } from '#lib/domain/dates.ts';

export const load: PageServerLoad = async ({ locals }) => {
	const { db, s } = ctx(locals);
	const d = await dashboard(db, s);
	return { ...d, today: todayIn(s.timezone), now: new Date().toISOString() };
};
