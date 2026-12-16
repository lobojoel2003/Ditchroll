import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { allowed, ctx, readForm } from '#lib/server/guard.ts';
import { createEvent, listEvents } from '#lib/server/services/cleaning.ts';
import { todayIn } from '#lib/domain/dates.ts';

export const load: PageServerLoad = async ({ locals }) => {
	const { db, s } = ctx(locals, 'roll.read');
	return { events: await listEvents(db), today: todayIn(s.timezone) };
};

export const actions: Actions = {
	create: async ({ request, locals }) => {
		const denied = allowed(locals, 'cleaning.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const name = f.text('name', { required: true, max: 200 });
		const date = f.date('date', { required: true });
		const meetTime = f.time('meetTime', '07:00');
		const location = f.text('location', { max: 200 });
		if (!f.ok || !date) return fail(400, { values: f.values(), errors: f.errors });
		const id = await createEvent(locals.db, { name, date, meetTime, location, notes: '' });
		redirect(303, `/cleaning/${id}`);
	}
};
