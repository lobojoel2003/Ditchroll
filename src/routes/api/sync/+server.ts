import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { applyMutations, fieldSnapshot } from '#lib/server/services/sync.ts';
import type { SyncResponse } from '#lib/offline/types.ts';

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.user || !locals.settings) error(401, { message: 'Unauthorized' });
	return json(await fieldSnapshot(locals.db, locals.settings), {
		headers: { 'Cache-Control': 'no-store' }
	});
};

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user || !locals.settings) error(401, { message: 'Unauthorized' });
	const body = (await request.json().catch(() => null)) as { mutations?: unknown } | null;
	const mutations = Array.isArray(body?.mutations) ? body.mutations : [];
	const result = await applyMutations(locals.db, locals.user.role, mutations);
	const response: SyncResponse = {
		...result,
		snapshot: await fieldSnapshot(locals.db, locals.settings)
	};
	return json(response, { headers: { 'Cache-Control': 'no-store' } });
};
