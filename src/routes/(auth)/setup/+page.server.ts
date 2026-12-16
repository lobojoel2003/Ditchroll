import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { isSetUp, setupAcequia } from '#lib/server/services/settings.ts';
import { createSession, SESSION_COOKIE } from '#lib/server/auth.ts';
import { readForm } from '#lib/server/guard.ts';
import { createTranslator } from '#lib/i18n/index.ts';

export const load: PageServerLoad = async ({ locals }) => {
	if (await isSetUp(locals.db)) redirect(303, '/login');
	return {};
};

export const actions: Actions = {
	default: async ({ request, locals, cookies, url }) => {
		if (await isSetUp(locals.db)) redirect(303, '/login');
		const { t } = createTranslator(locals.locale);
		const f = await readForm(request, locals);
		const acequiaName = f.text('acequiaName', { required: true, max: 200 });
		const county = f.text('county', { max: 100 });
		const state = f.oneOf('state', ['NM', 'CO'] as const, 'NM');
		const defaultLocale = f.oneOf('defaultLocale', ['es', 'en'] as const, 'es');
		const adminName = f.text('adminName', { required: true, max: 200 });
		const username = f.text('username', { required: true, max: 60 }).toLowerCase();
		const password = f.raw('password');
		if (password.length < 8) f.errors.password = t('setup.passwordShort');
		if (username && !/^[a-z0-9._-]{2,60}$/.test(username)) f.errors.username = t('common.invalid');
		if (!f.ok) return fail(400, { values: f.values(), errors: f.errors });

		const userId = await setupAcequia(locals.db, {
			acequiaName,
			county,
			state,
			defaultLocale,
			adminName,
			username,
			password
		});
		const session = await createSession(locals.db, userId);
		cookies.set(SESSION_COOKIE, session.token, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			secure: url.protocol === 'https:',
			expires: session.expiresAt
		});
		redirect(303, '/');
	}
};
