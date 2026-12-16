import type { RequestHandler } from './$types';
import { ctx } from '#lib/server/guard.ts';
import { listAssets } from '#lib/server/services/governance.ts';
import { cents, csvResponse, toCsv } from '#lib/server/csv.ts';
import type { MessageKey } from '#lib/i18n/index.ts';

export const GET: RequestHandler = async ({ locals }) => {
	const { db, i18n } = ctx(locals);
	const t = i18n.t;
	const rows = (await listAssets(db)).map((a) => [
		a.name,
		t(`assets.cat.${a.category}` as MessageKey),
		a.location,
		a.acquiredOn ?? '',
		cents(a.costCents),
		t(`assets.cond.${a.condition}` as MessageKey),
		a.notes
	]);
	return csvResponse(
		'assets.csv',
		toCsv([
			[
				t('common.name'),
				t('assets.category'),
				t('common.location'),
				t('assets.acquiredOn'),
				t('assets.cost'),
				t('assets.condition'),
				t('common.notes')
			],
			...rows
		])
	);
};
