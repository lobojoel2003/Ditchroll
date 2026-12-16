import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { allowed, ctx, readForm } from '#lib/server/guard.ts';
import {
	createAsset,
	deleteAsset,
	listAssets,
	updateAsset,
	type AssetInput
} from '#lib/server/services/governance.ts';
import { ASSET_CATEGORIES, ASSET_CONDITIONS } from '#lib/domain/ledger.ts';
import type { Form } from '#lib/server/forms.ts';
import { createTranslator } from '#lib/i18n/index.ts';

export const load: PageServerLoad = async ({ locals }) => {
	const { db } = ctx(locals);
	return { assets: await listAssets(db) };
};

function parse(f: Form): AssetInput {
	return {
		name: f.text('name', { required: true, max: 200 }),
		category: f.oneOf('category', ASSET_CATEGORIES, 'other'),
		location: f.text('location', { max: 200 }),
		acquiredOn: f.date('acquiredOn'),
		costCents: f.money('cost'),
		condition: f.oneOf('condition', ASSET_CONDITIONS, 'good'),
		notes: f.longText('notes', 2000)
	};
}

export const actions: Actions = {
	create: async ({ request, locals }) => {
		const denied = allowed(locals, 'assets.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const input = parse(f);
		if (!f.ok) return fail(400, { values: f.values(), errors: f.errors });
		await createAsset(locals.db, input);
		return { success: createTranslator(locals.locale).t('common.saved') };
	},
	update: async ({ request, locals }) => {
		const denied = allowed(locals, 'assets.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		const id = f.int('id', { min: 1 });
		const input = parse(f);
		if (!f.ok) return fail(400, { error: Object.values(f.errors)[0] });
		await updateAsset(locals.db, id, input);
		return { success: createTranslator(locals.locale).t('common.saved') };
	},
	delete: async ({ request, locals }) => {
		const denied = allowed(locals, 'assets.write');
		if (denied) return denied;
		const f = await readForm(request, locals);
		await deleteAsset(locals.db, f.int('id', { min: 1 }));
		return {};
	}
};
