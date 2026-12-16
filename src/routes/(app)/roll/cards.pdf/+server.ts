import type { RequestHandler } from './$types';
import { ctx } from '#lib/server/guard.ts';
import { listRoll } from '#lib/server/services/roll.ts';
import { pdfResponse, rollCardsPdf } from '#lib/server/pdf/documents.ts';

export const GET: RequestHandler = async ({ locals, url }) => {
	const { db, s } = ctx(locals, 'roll.read');
	const rows = await listRoll(db, s);
	const only = url.searchParams.get('id');
	const people = rows
		.filter((r) => !only || String(r.id) === only)
		.map((r) => ({
			firstName: r.firstName,
			lastName: r.lastName,
			token: r.token,
			locale: r.locale,
			tracts: r.tracts
				.filter((t) => t.active)
				.map((t) => `${t.name}${t.headgate ? ` · ${t.headgate}` : ''}`)
		}));
	const pdf = await rollCardsPdf({ settings: s, people, origin: url.origin });
	return pdfResponse('roll-cards.pdf', pdf);
};
