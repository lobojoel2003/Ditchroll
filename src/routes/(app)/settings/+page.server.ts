import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { allowed, ctx, readForm } from '#lib/server/guard.ts';
import {
	createOfficer,
	createUser,
	listOfficers,
	listUsers,
	updateOfficer,
	updateSettings,
	updateUser
} from '#lib/server/services/settings.ts';
import { UNIT_MODES } from '#lib/domain/obligations.ts';
import { OFFICER_TITLES } from '#lib/domain/ledger.ts';
import { ROLES } from '#lib/domain/roles.ts';
import { parseHolidays } from '#lib/domain/dates.ts';
import { createTranslator } from '#lib/i18n/index.ts';

const TIMEZONES = ['America/Denver', 'America/Phoenix', 'America/Chicago', 'America/Los_Angeles'];

export const load: PageServerLoad = async ({ locals }) => {
	const { db, s } = ctx(locals, 'settings.write');
	return {
		settings: s,
		officers: await listOfficers(db),
		users: await listUsers(db),
		timezones: TIMEZONES,
		me: locals.user!.id
	};
};

export const actions: Actions = {
	save: async ({ request, locals }) => {
		const denied = allowed(locals, 'settings.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const tier1 = f.money('tier1', { required: true, positive: true });
		const tier2 = f.money('tier2', { required: true, positive: true });
		const patch = {
			acequiaName: f.text('acequiaName', { required: true, max: 200 }),
			county: f.text('county', { max: 100 }),
			state: f.oneOf('state', ['NM', 'CO'] as const, 'NM'),
			timezone: f.oneOf('timezone', TIMEZONES, 'America/Denver'),
			defaultLocale: f.oneOf('defaultLocale', ['es', 'en'] as const, 'es'),
			fiscalYearStartMonth: f.int('fiscalYearStartMonth', { min: 1, max: 12, fallback: 1 }),
			duesMode: f.oneOf('duesMode', UNIT_MODES, 'per_acre'),
			duesRateCents: f.money('duesRate', { required: true }) ?? 0,
			duesBaseCents: f.money('duesBase') ?? 0,
			laborMode: f.oneOf('laborMode', UNIT_MODES, 'per_acre'),
			laborRate: f.float('laborRate', { min: 0, max: 1000 }),
			laborMinimum: f.int('laborMinimum', { min: 0, max: 100 }),
			fineCentsPerPeon: f.money('fine', { required: true }) ?? 0,
			turnLeadMinutes: f.int('turnLeadMinutes', { min: 0, max: 24 * 60, fallback: 60 }),
			turnMinMinutes: f.int('turnMinMinutes', { min: 0, max: 24 * 60, fallback: 15 }),
			turnRoundingMinutes: f.int('turnRoundingMinutes', { min: 1, max: 60, fallback: 5 }),
			auditorTier1MaxCents: tier1 ?? 0,
			auditorTier2MaxCents: tier2 ?? 0,
			holidays: [...parseHolidays(f.text('holidays', { max: 4000 }))].sort().join(', '),
			smsSignature: f.text('smsSignature', { max: 60 })
		};
		const { t } = createTranslator(locals.locale);
		if (tier1 !== null && tier2 !== null && tier2 <= tier1) f.errors.tier2 = t('common.invalid');
		if (!f.ok) return fail(400, { errors: f.errors, error: Object.values(f.errors)[0] });
		await updateSettings(locals.db, patch);
		return { success: t('common.saved') };
	},
	addOfficer: async ({ request, locals }) => {
		const denied = allowed(locals, 'settings.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const name = f.text('name', { required: true, max: 200 });
		if (!f.ok) return fail(400, { error: Object.values(f.errors)[0] });
		await createOfficer(locals.db, {
			name,
			title: f.oneOf('title', OFFICER_TITLES, 'commissioner'),
			termEnd: f.date('termEnd')
		});
		return { success: createTranslator(locals.locale).t('common.saved') };
	},
	updateOfficer: async ({ request, locals }) => {
		const denied = allowed(locals, 'settings.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		await updateOfficer(locals.db, f.int('id', { min: 1 }), {
			name: f.text('name', { max: 200 }),
			title: f.oneOf('title', OFFICER_TITLES, 'commissioner'),
			termEnd: f.date('termEnd'),
			active: f.bool('active')
		});
		return { success: createTranslator(locals.locale).t('common.saved') };
	},
	addUser: async ({ request, locals }) => {
		const denied = allowed(locals, 'settings.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const { t } = createTranslator(locals.locale);
		const username = f.text('username', { required: true, max: 60 }).toLowerCase();
		const name = f.text('name', { required: true, max: 200 });
		const password = f.raw('password');
		if (password.length < 8) f.errors.password = t('setup.passwordShort');
		if (username && !/^[a-z0-9._-]{2,60}$/.test(username)) f.errors.username = t('common.invalid');
		if (!f.ok) return fail(400, { error: Object.values(f.errors)[0] });
		const r = await createUser(locals.db, {
			username,
			name,
			role: f.oneOf('role', ROLES, 'viewer'),
			password
		});
		if (!r.ok) return fail(400, { error: t('settings.userExists') });
		return { success: t('common.saved') };
	},
	updateUser: async ({ request, locals }) => {
		const denied = allowed(locals, 'settings.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const { t } = createTranslator(locals.locale);
		const id = f.int('id', { min: 1 });
		const active = f.bool('active');
		const password = f.raw('password');
		if (id === locals.user!.id && !active)
			return fail(400, { error: t('settings.cannotDeactivateSelf') });
		if (password && password.length < 8) return fail(400, { error: t('setup.passwordShort') });
		await updateUser(locals.db, id, {
			role: id === locals.user!.id ? undefined : f.oneOf('role', ROLES, 'viewer'),
			active,
			password: password || undefined
		});
		return { success: t('common.saved') };
	}
};
