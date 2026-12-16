import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { allowed, ctx, readForm } from '#lib/server/guard.ts';
import {
	broadcast,
	broadcastAudience,
	listOutbox,
	sendSms,
	testMessage
} from '#lib/server/services/sms.ts';
import { smsProvider } from '#lib/server/app.ts';
import { createTranslator } from '#lib/i18n/index.ts';

export const load: PageServerLoad = async ({ locals }) => {
	const { db } = ctx(locals, 'sms.send');
	const provider = smsProvider();
	return {
		outbox: await listOutbox(db),
		audience: await broadcastAudience(db),
		provider: { name: provider.name, delivers: provider.delivers }
	};
};

export const actions: Actions = {
	broadcast: async ({ request, locals }) => {
		const denied = allowed(locals, 'sms.send');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const es = f.longText('es', 640);
		const en = f.longText('en', 640);
		const { t } = createTranslator(locals.locale);
		if (!es && !en) return fail(400, { error: t('common.required') });
		const count = await broadcast(locals.db, smsProvider(), { es, en });
		return { success: t('messages.sent', { count }) };
	},
	test: async ({ request, locals }) => {
		const denied = allowed(locals, 'sms.send');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const to = f.text('to', { required: true, max: 40 });
		const { t } = createTranslator(locals.locale);
		if (!f.ok) return fail(400, { error: t('common.required') });
		const r = await sendSms(locals.db, smsProvider(), {
			to,
			body: testMessage(locals.settings!, locals.locale),
			kind: 'test'
		});
		return r.ok
			? { success: t('messages.sent', { count: 1 }) }
			: fail(400, { error: r.error ?? t('common.invalid') });
	}
};
