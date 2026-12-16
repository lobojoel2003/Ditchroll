import { error, json } from '@sveltejs/kit';
import { timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from './$types';
import { CRON_SECRET } from '$app/env/private';
import { smsProvider } from '#lib/server/app.ts';
import { tick } from '#lib/server/reminders.ts';

/** For hosts that run scheduled jobs outside the app: POST with `Authorization: Bearer $CRON_SECRET`. */
export const POST: RequestHandler = async ({ request, locals }) => {
	const header = request.headers.get('authorization') ?? '';
	const given = Buffer.from(header.replace(/^Bearer\s+/i, ''));
	const expected = Buffer.from(CRON_SECRET);
	if (!CRON_SECRET || given.length !== expected.length || !timingSafeEqual(given, expected)) {
		error(401, { message: 'Unauthorized' });
	}
	const sent = await tick(locals.db, smsProvider());
	return json({ sent });
};
