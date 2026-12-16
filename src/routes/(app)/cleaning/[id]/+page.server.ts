import { error, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { allowed, ctx, idParam, readForm } from '#lib/server/guard.ts';
import {
	assessFines,
	checkIn,
	deleteEvent,
	eventFineTotals,
	getEvent,
	removeCheckIn,
	roster,
	updateEvent
} from '#lib/server/services/cleaning.ts';
import { createTranslator } from '#lib/i18n/index.ts';
import { formatMoney } from '#lib/domain/money.ts';

export const load: PageServerLoad = async ({ locals, params }) => {
	const { db, s } = ctx(locals, 'roll.read');
	const id = idParam(params.id);
	const event = await getEvent(db, id);
	if (!event) error(404, { message: 'Not found' });
	return {
		event,
		roster: await roster(db, s, id),
		fines: await eventFineTotals(db, id),
		finePerPeon: s.fineCentsPerPeon
	};
};

export const actions: Actions = {
	checkIn: async ({ request, locals, params }) => {
		const denied = allowed(locals, 'cleaning.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		await checkIn(locals.db, {
			eventId: idParam(params.id),
			parcianteId: f.int('parcianteId', { min: 1 }),
			peones: f.int('peones', { min: 0, max: 50, fallback: 1 }),
			method: 'manual'
		});
		return {};
	},
	remove: async ({ request, locals, params }) => {
		const denied = allowed(locals, 'cleaning.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		await removeCheckIn(locals.db, idParam(params.id), f.int('parcianteId', { min: 1 }));
		return {};
	},
	status: async ({ request, locals, params }) => {
		const denied = allowed(locals, 'cleaning.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		await updateEvent(locals.db, idParam(params.id), {
			status: f.oneOf('status', ['open', 'closed'] as const, 'open')
		});
		return {};
	},
	assess: async ({ locals, params }) => {
		const denied = allowed(locals, 'money.write') ?? allowed(locals, 'cleaning.write');
		if (denied) return denied;
		const r = await assessFines(locals.db, locals.settings!, idParam(params.id));
		const { t } = createTranslator(locals.locale);
		return {
			success: t('cleaning.assessed', {
				date: new Date().toISOString().slice(0, 10),
				count: r.count,
				total: formatMoney(r.totalCents, locals.locale)
			})
		};
	},
	delete: async ({ locals, params }) => {
		const denied = allowed(locals, 'cleaning.write');
		if (denied) return denied;
		await deleteEvent(locals.db, idParam(params.id));
		redirect(303, '/cleaning');
	}
};
