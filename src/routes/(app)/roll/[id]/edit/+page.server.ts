import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { allowed, ctx, idParam, readForm } from '#lib/server/guard.ts';
import { getParciante, updateParciante } from '#lib/server/services/roll.ts';
import { parseParciante } from '#lib/server/parciante-form.ts';

export const load: PageServerLoad = async ({ locals, params }) => {
	const { db } = ctx(locals, 'roll.write');
	const p = await getParciante(db, idParam(params.id));
	if (!p) error(404, { message: 'Not found' });
	return { parciante: p };
};

export const actions: Actions = {
	default: async ({ request, locals, params }) => {
		const denied = allowed(locals, 'roll.write');
		if (denied) return denied;
		const id = idParam(params.id);
		const f = await readForm(request, locals);
		const input = parseParciante(f);
		if (!f.ok) return fail(400, { values: f.values(), errors: f.errors });
		await updateParciante(locals.db, id, input);
		redirect(303, `/roll/${id}`);
	}
};
