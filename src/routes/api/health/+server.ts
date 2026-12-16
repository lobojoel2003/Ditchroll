import { json } from '@sveltejs/kit';
import { sql } from 'drizzle-orm';
import type { RequestHandler } from './$types';
import { APP_VERSION, BUILD_DATE, BUILD_NUMBER, GIT_SHA } from '#lib/version.ts';

export const GET: RequestHandler = async ({ locals }) => {
	let database = 'ok';
	try {
		await locals.db.execute(sql`select 1`);
	} catch {
		database = 'error';
	}
	return json(
		{
			status: database === 'ok' ? 'ok' : 'degraded',
			version: APP_VERSION,
			build: BUILD_NUMBER,
			commit: GIT_SHA,
			builtAt: BUILD_DATE,
			database,
			setUp: Boolean(locals.settings)
		},
		{ status: database === 'ok' ? 200 : 503, headers: { 'Cache-Control': 'no-store' } }
	);
};
