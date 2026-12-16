import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { ctx, idParam } from '#lib/server/guard.ts';
import { getMeeting } from '#lib/server/services/governance.ts';
import { listOfficers } from '#lib/server/services/settings.ts';
import { minutesPdf, pdfResponse } from '#lib/server/pdf/documents.ts';
import { isLocale } from '#lib/i18n/index.ts';

export const GET: RequestHandler = async ({ locals, params, url }) => {
	const { db, s } = ctx(locals);
	const found = await getMeeting(db, idParam(params.id));
	if (!found) error(404, { message: 'Not found' });
	const lang = url.searchParams.get('lang');
	const pdf = await minutesPdf({
		settings: s,
		meeting: found.meeting,
		motions: found.motions,
		officers: await listOfficers(db),
		locale: isLocale(lang) ? lang : locals.locale
	});
	return pdfResponse(`minutes-${found.meeting.heldOn}.pdf`, pdf);
};
