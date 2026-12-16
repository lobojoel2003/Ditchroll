import { error, fail, redirect } from '@sveltejs/kit';
import type { Settings } from './db/schema';
import type { SessionUser } from './auth';
import type { DB } from './db';
import { can, type Permission } from '../domain/roles';
import { buildI18n, type I18n } from '../i18n/format';
import { createTranslator } from '../i18n';
import { Form, formMessages } from './forms';

export interface Ctx {
	db: DB;
	s: Settings;
	user: SessionUser;
	i18n: I18n;
}

/** Everything a signed-in page needs. Throws a redirect if not signed in. */
export function ctx(locals: App.Locals, permission?: Permission): Ctx {
	if (!locals.settings) redirect(303, '/setup');
	if (!locals.user) redirect(303, '/login');
	if (permission && !can(locals.user.role, permission)) {
		error(403, { message: createTranslator(locals.locale).t('common.forbidden') });
	}
	return {
		db: locals.db,
		s: locals.settings,
		user: locals.user,
		i18n: buildI18n(locals.locale, locals.settings.timezone)
	};
}

/** For form actions: a 403 `fail` instead of an error page. */
export function allowed(locals: App.Locals, permission: Permission) {
	if (!locals.user || !can(locals.user.role, permission)) {
		return fail(403, { error: createTranslator(locals.locale).t('common.forbidden') });
	}
	return null;
}

export function idParam(value: string | undefined): number {
	const id = Number(value);
	if (!Number.isInteger(id) || id <= 0) error(404, { message: 'Not found' });
	return id;
}

/** Read a submitted form with error messages in the user's language. */
export async function readForm(request: Request, locals: App.Locals): Promise<Form> {
	const { t } = createTranslator(locals.locale);
	return Form.from(request, formMessages(t));
}
