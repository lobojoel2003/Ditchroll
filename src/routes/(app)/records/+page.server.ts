import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { allowed, ctx, readForm } from '#lib/server/guard.ts';
import {
	createRecordsRequest,
	deleteRecordsRequest,
	listRecordsRequests,
	updateRecordsRequest
} from '#lib/server/services/governance.ts';
import { deadlineState, ipraDeadlines } from '#lib/domain/compliance.ts';
import { CLOSED_RECORDS_STATUSES, RECORDS_STATUSES } from '#lib/domain/ledger.ts';
import { parseHolidays, todayIn } from '#lib/domain/dates.ts';
import { createTranslator } from '#lib/i18n/index.ts';

export const load: PageServerLoad = async ({ locals }) => {
	const { db, s } = ctx(locals);
	const today = todayIn(s.timezone);
	const holidays = parseHolidays(s.holidays);
	const requests = (await listRecordsRequests(db)).map((r) => {
		const d = ipraDeadlines(r.receivedOn, holidays);
		const closed = CLOSED_RECORDS_STATUSES.has(r.status);
		return {
			...r,
			ackDue: d.acknowledge,
			decideDue: d.decide,
			ackState: deadlineState(
				d.acknowledge,
				today,
				r.acknowledgedOn ?? (closed ? r.closedOn : null)
			),
			decideState: deadlineState(d.decide, today, closed ? r.closedOn : null),
			closed
		};
	});
	return { requests, today };
};

export const actions: Actions = {
	create: async ({ request, locals }) => {
		const denied = allowed(locals, 'records.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const requesterName = f.text('requesterName', { required: true, max: 200 });
		const receivedOn = f.date('receivedOn', { required: true });
		const description = f.longText('description', 4000);
		if (!description) f.errors.description = createTranslator(locals.locale).t('common.required');
		if (!f.ok || !receivedOn) return fail(400, { values: f.values(), errors: f.errors });
		await createRecordsRequest(locals.db, {
			requesterName,
			contact: f.text('contact', { max: 200 }),
			receivedOn,
			description
		});
		return { success: createTranslator(locals.locale).t('common.saved') };
	},
	acknowledge: async ({ request, locals }) => {
		const denied = allowed(locals, 'records.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		await updateRecordsRequest(locals.db, f.int('id', { min: 1 }), {
			status: 'acknowledged',
			acknowledgedOn: f.date('date') ?? todayIn(locals.settings!.timezone)
		});
		return { success: createTranslator(locals.locale).t('common.saved') };
	},
	close: async ({ request, locals }) => {
		const denied = allowed(locals, 'records.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const status = f.oneOf('status', RECORDS_STATUSES, 'fulfilled');
		const today = todayIn(locals.settings!.timezone);
		await updateRecordsRequest(locals.db, f.int('id', { min: 1 }), {
			status,
			closedOn: CLOSED_RECORDS_STATUSES.has(status) ? (f.date('date') ?? today) : null,
			responseNotes: f.longText('responseNotes', 4000)
		});
		return { success: createTranslator(locals.locale).t('common.saved') };
	},
	delete: async ({ request, locals }) => {
		const denied = allowed(locals, 'records.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		await deleteRecordsRequest(locals.db, f.int('id', { min: 1 }));
		return {};
	}
};
