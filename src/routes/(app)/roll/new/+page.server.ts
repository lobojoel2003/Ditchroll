import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { allowed, ctx, readForm } from '#lib/server/guard.ts';
import { createParciante } from '#lib/server/services/roll.ts';
import { parseParciante } from '#lib/server/parciante-form.ts';

export const load: PageServerLoad = ({ locals }) => {
	ctx(locals, 'roll.write');
	return {};
};

export const actions: Actions = {
	default: async ({ request, locals }) => {
		const denied = allowed(locals, 'roll.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const input = parseParciante(f);
		if (!f.ok) return fail(400, { values: f.values(), errors: f.errors });
		const p = await createParciante(locals.db, input);
		redirect(303, `/roll/${p.id}?created=1`);
	}
};
