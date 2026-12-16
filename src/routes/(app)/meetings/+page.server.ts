import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { allowed, ctx, readForm } from '#lib/server/guard.ts';
import { createMeeting, listMeetings } from '#lib/server/services/governance.ts';
import { MEETING_KINDS } from '#lib/domain/ledger.ts';
import { deadlineState, minutesDraftDue } from '#lib/domain/compliance.ts';
import { parseHolidays, todayIn } from '#lib/domain/dates.ts';

export const load: PageServerLoad = async ({ locals }) => {
	const { db, s } = ctx(locals);
	const today = todayIn(s.timezone);
	const holidays = parseHolidays(s.holidays);
	const meetings = (await listMeetings(db)).map((m) => {
		const due = minutesDraftDue(m.heldOn, holidays);
		const done = m.draftReadyOn ?? m.approvedOn;
		return {
			...m,
			draftDue: due,
			draftState: m.heldOn > today ? null : deadlineState(due, today, done)
		};
	});
	return { meetings, today };
};

export const actions: Actions = {
	create: async ({ request, locals }) => {
		const denied = allowed(locals, 'meetings.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const kind = f.oneOf('kind', MEETING_KINDS, 'regular');
		const heldOn = f.date('heldOn', { required: true });
		const startTime = f.time('startTime', '18:00');
		const location = f.text('location', { max: 200 });
		const agenda = f.longText('agenda', 5000);
		if (!f.ok || !heldOn) return fail(400, { values: f.values(), errors: f.errors });
		const id = await createMeeting(locals.db, { kind, heldOn, startTime, location, agenda });
		redirect(303, `/meetings/${id}`);
	}
};
