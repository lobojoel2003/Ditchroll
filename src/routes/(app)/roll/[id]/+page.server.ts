import { error, fail } from '@sveltejs/kit';
import QRCode from 'qrcode';
import type { Actions, PageServerLoad } from './$types';
import { allowed, ctx, idParam, readForm } from '#lib/server/guard.ts';
import {
	createTract,
	deleteTract,
	nextTractOrder,
	parcianteDetail,
	updateParciante,
	updateTract
} from '#lib/server/services/roll.ts';
import { addCharge, recordPayment, voidCharge, voidPayment } from '#lib/server/services/money.ts';
import { parseTract } from '#lib/server/tract-form.ts';
import { CHARGE_KINDS, PAYMENT_METHODS } from '#lib/domain/ledger.ts';
import { todayIn } from '#lib/domain/dates.ts';
import { createTranslator, isLocale } from '#lib/i18n/index.ts';

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const { db, s } = ctx(locals, 'roll.read');
	const detail = await parcianteDetail(db, s, idParam(params.id));
	if (!detail) error(404, { message: 'Not found' });
	const memberUrl = `${url.origin}/p/${detail.parciante.token}`;
	const qr = await QRCode.toString(memberUrl, {
		type: 'svg',
		margin: 1,
		errorCorrectionLevel: 'M'
	});
	return {
		...detail,
		memberUrl,
		qr,
		today: todayIn(s.timezone),
		nextOrder: await nextTractOrder(db),
		created: url.searchParams.has('created')
	};
};

export const actions: Actions = {
	addTract: async ({ request, locals, params }) => {
		const denied = allowed(locals, 'roll.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const input = parseTract(f);
		if (!f.ok) return fail(400, { tractErrors: f.errors, tractValues: f.values() });
		await createTract(locals.db, idParam(params.id), input);
		return { success: createTranslator(locals.locale).t('common.saved') };
	},
	updateTract: async ({ request, locals }) => {
		const denied = allowed(locals, 'roll.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const id = f.int('tractId', { required: true, min: 1 });
		const input = parseTract(f);
		if (!f.ok) return fail(400, { error: Object.values(f.errors)[0] });
		await updateTract(locals.db, id, input);
		return { success: createTranslator(locals.locale).t('common.saved') };
	},
	deleteTract: async ({ request, locals }) => {
		const denied = allowed(locals, 'roll.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		await deleteTract(locals.db, f.int('tractId', { required: true, min: 1 }));
		return { success: createTranslator(locals.locale).t('common.saved') };
	},
	toggleActive: async ({ request, locals, params }) => {
		const denied = allowed(locals, 'roll.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		await updateParciante(locals.db, idParam(params.id), { active: f.bool('active') });
		return { success: createTranslator(locals.locale).t('common.saved') };
	},
	recordPayment: async ({ request, locals, params }) => {
		const denied = allowed(locals, 'money.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const amount = f.money('amount', { required: true, positive: true });
		const paidOn = f.date('paidOn', { required: true });
		const method = f.oneOf('method', PAYMENT_METHODS, 'cash');
		if (!f.ok || amount === null || !paidOn)
			return fail(400, { paymentErrors: f.errors, paymentValues: f.values() });
		const { t } = createTranslator(locals.locale);
		const parcianteId = idParam(params.id);
		const payment = await recordPayment(
			locals.db,
			{
				parcianteId,
				paidOn,
				amountCents: amount,
				method,
				reference: f.text('reference', { max: 100 }),
				note: f.text('note', { max: 500 }),
				userId: locals.user?.id ?? null
			},
			isLocale(locals.locale) ? locals.locale : 'es'
		);
		return { success: t('payment.recorded', { no: payment.receiptNo }), receiptId: payment.id };
	},
	addCharge: async ({ request, locals, params }) => {
		const denied = allowed(locals, 'money.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const amount = f.money('amount', { required: true, positive: true });
		const description = f.text('description', { required: true, max: 300 });
		const kind = f.oneOf('kind', CHARGE_KINDS, 'other');
		const year = f.int('year', { required: true, min: 1900, max: 2200 });
		const dueDate = f.date('dueDate');
		if (!f.ok || amount === null)
			return fail(400, { chargeErrors: f.errors, chargeValues: f.values() });
		await addCharge(locals.db, {
			parcianteId: idParam(params.id),
			kind,
			year,
			description,
			amountCents: amount,
			dueDate
		});
		return { success: createTranslator(locals.locale).t('common.saved') };
	},
	voidCharge: async ({ request, locals }) => {
		const denied = allowed(locals, 'money.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		await voidCharge(locals.db, f.int('chargeId', { required: true, min: 1 }));
		return { success: createTranslator(locals.locale).t('common.saved') };
	},
	voidPayment: async ({ request, locals }) => {
		const denied = allowed(locals, 'money.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		await voidPayment(locals.db, f.int('paymentId', { required: true, min: 1 }));
		return { success: createTranslator(locals.locale).t('common.saved') };
	}
};
