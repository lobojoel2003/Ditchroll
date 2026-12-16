import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { allowed, ctx, idParam, readForm } from '#lib/server/guard.ts';
import {
	deleteSchedule,
	getSchedule,
	SCHEDULE_STATUSES,
	setScheduleStatus,
	setTurnStatus,
	TURN_STATUSES,
	updateSchedule
} from '#lib/server/services/turns.ts';
import { sendTurnReminder } from '#lib/server/services/sms.ts';
import { smsProvider } from '#lib/server/app.ts';
import { parseSchedule } from '#lib/server/schedule-form.ts';
import { availableMinutes } from '#lib/domain/turns.ts';
import { utcToZonedParts } from '#lib/domain/dates.ts';
import { createTranslator } from '#lib/i18n/index.ts';

export const load: PageServerLoad = async ({ locals, params }) => {
	const { db, s } = ctx(locals, 'roll.read');
	const found = await getSchedule(db, idParam(params.id));
	if (!found) error(404, { message: 'Not found' });
	const { schedule, turns } = found;
	const start = utcToZonedParts(schedule.startsAt, s.timezone);
	return {
		schedule,
		turns,
		cycleMinutes: Math.round(schedule.cycleHours * 60),
		availableMinutes: availableMinutes(schedule.cycleHours, schedule.supplyPercent),
		formValues: {
			name: schedule.name,
			startDate: start.date,
			startTime: start.time,
			cycleHours: schedule.cycleHours,
			cycles: schedule.cycles,
			supplyPercent: schedule.supplyPercent,
			basis: schedule.basis,
			notes: schedule.notes
		},
		smsDelivers: smsProvider().delivers,
		now: new Date().toISOString()
	};
};

export const actions: Actions = {
	update: async ({ request, locals, params }) => {
		const denied = allowed(locals, 'turns.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const input = parseSchedule(f, locals.settings!.timezone);
		if (!input) return fail(400, { values: f.values(), errors: f.errors });
		await updateSchedule(locals.db, locals.settings!, idParam(params.id), input);
		return { success: createTranslator(locals.locale).t('common.saved') };
	},
	status: async ({ request, locals, params }) => {
		const denied = allowed(locals, 'turns.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		await setScheduleStatus(
			locals.db,
			idParam(params.id),
			f.oneOf('status', SCHEDULE_STATUSES, 'draft')
		);
		return { success: createTranslator(locals.locale).t('common.saved') };
	},
	delete: async ({ locals, params }) => {
		const denied = allowed(locals, 'turns.write');
		if (denied) return denied;
		await deleteSchedule(locals.db, idParam(params.id));
		redirect(303, '/turns');
	},
	turnStatus: async ({ request, locals }) => {
		const denied = allowed(locals, 'turns.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		await setTurnStatus(
			locals.db,
			f.int('turnId', { min: 1 }),
			f.oneOf('status', TURN_STATUSES, 'scheduled')
		);
		return {};
	},
	notify: async ({ request, locals }) => {
		const denied = allowed(locals, 'sms.send');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const result = await sendTurnReminder(
			locals.db,
			locals.settings!,
			smsProvider(),
			f.int('turnId', { min: 1 })
		);
		const { t } = createTranslator(locals.locale);
		return result.ok
			? { success: t('messages.sent', { count: 1 }) }
			: fail(400, { error: result.error ?? t('common.invalid') });
	}
};
