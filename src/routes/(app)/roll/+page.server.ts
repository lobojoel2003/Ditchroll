import type { PageServerLoad } from './$types';
import { ctx } from '#lib/server/guard.ts';
import { listRoll } from '#lib/server/services/roll.ts';

export const load: PageServerLoad = async ({ locals, url }) => {
	const { db, s } = ctx(locals, 'roll.read');
	const q = url.searchParams.get('q') ?? '';
	const includeInactive = url.searchParams.has('inactive');
	const rows = await listRoll(db, s, { q, includeInactive });
	return { rows, q, includeInactive };
};
