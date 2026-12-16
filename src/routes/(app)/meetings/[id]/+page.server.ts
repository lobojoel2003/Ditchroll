import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { allowed, ctx, idParam, readForm } from '#lib/server/guard.ts';
import {
	addMotion,
	deleteMeeting,
	deleteMotion,
	getMeeting,
	updateMeeting,
	updateMotion
} from '#lib/server/services/governance.ts';
import { listOfficers } from '#lib/server/services/settings.ts';
import { MEETING_KINDS } from '#lib/domain/ledger.ts';
import { minutesDraftDue, deadlineState } from '#lib/domain/compliance.ts';
import { parseHolidays, todayIn } from '#lib/domain/dates.ts';
import type { VoteValue } from '#lib/server/db/schema.ts';
import type { Form } from '#lib/server/forms.ts';
import { createTranslator } from '#lib/i18n/index.ts';

const VOTES: VoteValue[] = ['yes', 'no', 'abstain', 'absent'];

export const load: PageServerLoad = async ({ locals, params }) => {
	const { db, s } = ctx(locals);
	const found = await getMeeting(db, idParam(params.id));
	if (!found) error(404, { message: 'Not found' });
	const today = todayIn(s.timezone);
	const due = minutesDraftDue(found.meeting.heldOn, parseHolidays(s.holidays));
	return {
		...found,
		officers: await listOfficers(db),
		today,
		draftDue: due,
		draftState:
			found.meeting.heldOn > today
				? null
				: deadlineState(due, today, found.meeting.draftReadyOn ?? found.meeting.approvedOn)
	};
};

function readVotes(f: Form, officerIds: number[]): Record<string, VoteValue> {
	const votes: Record<string, VoteValue> = {};
	for (const id of officerIds) votes[String(id)] = f.oneOf(`vote_${id}`, VOTES, 'absent');
	return votes;
}

export const actions: Actions = {
	save: async ({ request, locals, params }) => {
		const denied = allowed(locals, 'meetings.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const heldOn = f.date('heldOn', { required: true });
		if (!f.ok || !heldOn) return fail(400, { error: Object.values(f.errors)[0] });
		await updateMeeting(locals.db, idParam(params.id), {
			kind: f.oneOf('kind', MEETING_KINDS, 'regular'),
			heldOn,
			startTime: f.time('startTime', '18:00'),
			location: f.text('location', { max: 200 }),
			agenda: f.longText('agenda', 5000),
			presentOfficerIds: f
				.all('present')
				.map(Number)
				.filter((n) => Number.isInteger(n) && n > 0),
			publicAttendees: f.longText('publicAttendees', 4000),
			minutes: f.longText('minutes', 100_000)
		});
		return { success: createTranslator(locals.locale).t('common.saved') };
	},
	addMotion: async ({ request, locals, params }) => {
		const denied = allowed(locals, 'meetings.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const text = f.text('text', { required: true, max: 2000 });
		if (!f.ok) return fail(400, { error: Object.values(f.errors)[0] });
		const officerIds = (await listOfficers(locals.db))
			.filter((o) => o.title !== 'mayordomo')
			.map((o) => o.id);
		await addMotion(locals.db, idParam(params.id), {
			text,
			movedBy: f.optionalInt('movedBy'),
			secondedBy: f.optionalInt('secondedBy'),
			votes: readVotes(f, officerIds)
		});
		return { success: createTranslator(locals.locale).t('common.saved') };
	},
	updateMotion: async ({ request, locals }) => {
		const denied = allowed(locals, 'meetings.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const officerIds = (await listOfficers(locals.db))
			.filter((o) => o.title !== 'mayordomo')
			.map((o) => o.id);
		await updateMotion(locals.db, f.int('motionId', { min: 1 }), {
			text: f.text('text', { max: 2000 }),
			movedBy: f.optionalInt('movedBy'),
			secondedBy: f.optionalInt('secondedBy'),
			votes: readVotes(f, officerIds)
		});
		return { success: createTranslator(locals.locale).t('common.saved') };
	},
	deleteMotion: async ({ request, locals }) => {
		const denied = allowed(locals, 'meetings.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		await deleteMotion(locals.db, f.int('motionId', { min: 1 }));
		return {};
	},
	draftReady: async ({ locals, params }) => {
		const denied = allowed(locals, 'meetings.write');
		if (denied) return denied;
		await updateMeeting(locals.db, idParam(params.id), {
			status: 'draft',
			draftReadyOn: todayIn(locals.settings!.timezone)
		});
		return { success: createTranslator(locals.locale).t('common.saved') };
	},
	approve: async ({ request, locals, params }) => {
		const denied = allowed(locals, 'meetings.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const approvedOn = f.date('approvedOn') ?? todayIn(locals.settings!.timezone);
		const id = idParam(params.id);
		const found = await getMeeting(locals.db, id);
		await updateMeeting(locals.db, id, {
			status: 'approved',
			approvedOn,
			draftReadyOn: found?.meeting.draftReadyOn ?? approvedOn
		});
		return { success: createTranslator(locals.locale).t('common.saved') };
	},
	delete: async ({ locals, params }) => {
		const denied = allowed(locals, 'meetings.write');
		if (denied) return denied;
		await deleteMeeting(locals.db, idParam(params.id));
		redirect(303, '/meetings');
	}
};
