import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { authenticate, createSession, SESSION_COOKIE } from '#lib/server/auth.ts';
import { isSetUp } from '#lib/server/services/settings.ts';
import { isDemo } from '#lib/server/app.ts';
import { DEMO_PASSWORD, DEMO_USERS } from '#lib/server/seed.ts';
import { createTranslator } from '#lib/i18n/index.ts';

function safeNext(value: string | null): string {
	return value && value.startsWith('/') && !value.startsWith('//') ? value : '/';
}

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!(await isSetUp(locals.db))) redirect(303, '/setup');
	if (locals.user) redirect(303, safeNext(url.searchParams.get('next')));
	return {
		signedOut: url.searchParams.has('signedOut'),
		demo: isDemo
			? { user: DEMO_USERS.admin, mayordomo: DEMO_USERS.mayordomo, password: DEMO_PASSWORD }
			: null
	};
};

export const actions: Actions = {
	default: async ({ request, locals, cookies, url }) => {
		const fd = await request.formData();
		const rawUser = fd.get('username');
		const rawPassword = fd.get('password');
		const username = (typeof rawUser === 'string' ? rawUser : '').slice(0, 100);
		const password = (typeof rawPassword === 'string' ? rawPassword : '').slice(0, 500);
		const user = await authenticate(locals.db, username, password);
		if (!user) {
			return fail(400, { username, error: createTranslator(locals.locale).t('auth.invalid') });
		}
		const session = await createSession(locals.db, user.id);
		cookies.set(SESSION_COOKIE, session.token, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			secure: url.protocol === 'https:',
			expires: session.expiresAt
		});
		redirect(303, safeNext(url.searchParams.get('next')));
	}
};
