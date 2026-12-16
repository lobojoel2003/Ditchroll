import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { isLocale, LANG_COOKIE } from '#lib/i18n/index.ts';
import { setUserLocale } from '#lib/server/services/settings.ts';

function safeNext(value: string | null): string {
	return value && value.startsWith('/') && !value.startsWith('//') ? value : '/';
}

export const POST: RequestHandler = async ({ request, cookies, locals, url }) => {
	const fd = await request.formData();
	const to = fd.get('to');
	const nextRaw = fd.get('next');
	const next = safeNext(typeof nextRaw === 'string' ? nextRaw : null);
	if (isLocale(to)) {
		cookies.set(LANG_COOKIE, to, {
			path: '/',
			httpOnly: false,
			sameSite: 'lax',
			secure: url.protocol === 'https:',
			maxAge: 60 * 60 * 24 * 365
		});
		if (locals.user) await setUserLocale(locals.db, locals.user.id, to);
	}
	redirect(303, next);
};
