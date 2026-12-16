import { redirect } from '@sveltejs/kit';
import type { Handle, ServerInit } from '@sveltejs/kit/hooks';
import { building } from '$app/env';
import { REMINDERS } from '$app/env/private';
import { getDb, smsProvider } from '#lib/server/app.ts';
import { SESSION_COOKIE, validateSession } from '#lib/server/auth.ts';
import { getSettings } from '#lib/server/services/settings.ts';
import { startReminderLoop } from '#lib/server/reminders.ts';
import { isLocale, LANG_COOKIE, negotiateLocale, type Locale } from '#lib/i18n/index.ts';

export const init: ServerInit = async () => {
	if (building) return;
	const db = await getDb();
	if (REMINDERS) startReminderLoop(db, smsProvider());
};

/** Paths anyone may open without signing in. */
function isPublic(pathname: string): boolean {
	return (
		pathname === '/login' ||
		pathname === '/setup' ||
		pathname === '/lang' ||
		pathname.startsWith('/p/') ||
		pathname.startsWith('/api/health') ||
		pathname.startsWith('/api/cron/') ||
		pathname === '/manifest.webmanifest' ||
		pathname === '/service-worker.js'
	);
}

const SECURITY_HEADERS: Record<string, string> = {
	'X-Content-Type-Options': 'nosniff',
	'Referrer-Policy': 'same-origin',
	'X-Frame-Options': 'DENY',
	'Permissions-Policy': 'camera=(self), geolocation=(), microphone=()'
};

export const handle: Handle = async ({ event, resolve }) => {
	const db = await getDb();
	event.locals.db = db;
	event.locals.user = null;
	event.locals.settings = await getSettings(db);

	const token = event.cookies.get(SESSION_COOKIE);
	if (token) {
		const session = await validateSession(db, token);
		if (session) {
			event.locals.user = session.user;
			event.cookies.set(SESSION_COOKIE, token, {
				path: '/',
				httpOnly: true,
				sameSite: 'lax',
				secure: event.url.protocol === 'https:',
				expires: session.expiresAt
			});
		} else {
			event.cookies.delete(SESSION_COOKIE, { path: '/' });
		}
	}

	const fallback: Locale = isLocale(event.locals.settings?.defaultLocale)
		? event.locals.settings.defaultLocale
		: 'es';
	const cookieLocale = event.cookies.get(LANG_COOKIE);
	event.locals.locale = isLocale(cookieLocale)
		? cookieLocale
		: isLocale(event.locals.user?.locale)
			? event.locals.user.locale
			: negotiateLocale(event.request.headers.get('accept-language'), fallback);

	const { pathname } = event.url;
	const isAsset =
		pathname.startsWith('/_app/') ||
		/\.(png|svg|ico|webmanifest|txt|js|css|woff2?)$/.test(pathname);
	if (!isAsset && !isPublic(pathname)) {
		if (!event.locals.settings || !event.locals.user) {
			const setUp = Boolean(event.locals.settings);
			if (pathname.startsWith('/api/')) {
				return new Response(JSON.stringify({ message: 'Unauthorized' }), {
					status: 401,
					headers: { 'Content-Type': 'application/json' }
				});
			}
			if (!setUp) redirect(303, '/setup');
			const next = pathname + event.url.search;
			redirect(303, next === '/' ? '/login' : `/login?next=${encodeURIComponent(next)}`);
		}
	}

	const response = await resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%lang%', event.locals.locale)
	});
	for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
		if (!response.headers.has(k)) response.headers.set(k, v);
	}
	return response;
};
