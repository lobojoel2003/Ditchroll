import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { allowed, ctx, readForm } from '#lib/server/guard.ts';
import { createSchedule, listSchedules } from '#lib/server/services/turns.ts';
import { parseSchedule } from '#lib/server/schedule-form.ts';
import { rollTotals } from '#lib/server/services/roll.ts';
import { todayIn } from '#lib/domain/dates.ts';

export const load: PageServerLoad = async ({ locals }) => {
	const { db, s } = ctx(locals, 'roll.read');
	const [schedules, totals] = await Promise.all([listSchedules(db), rollTotals(db)]);
	return { schedules, totals, today: todayIn(s.timezone) };
};

export const actions: Actions = {
	create: async ({ request, locals }) => {
		const denied = allowed(locals, 'turns.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const input = parseSchedule(f, locals.settings!.timezone);
		if (!input) return fail(400, { values: f.values(), errors: f.errors });
		const { id } = await createSchedule(locals.db, locals.settings!, input);
		redirect(303, `/turns/${id}`);
	}
};
