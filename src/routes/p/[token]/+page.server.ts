import { error } from '@sveltejs/kit';
import QRCode from 'qrcode';
import type { PageServerLoad } from './$types';
import { getParcianteByToken, parcianteDetail } from '#lib/server/services/roll.ts';

/** A parciante's private page, reached from the link or QR on their roll card. No sign-in. */
export const load: PageServerLoad = async ({ locals, params, url, setHeaders }) => {
	setHeaders({ 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' });
	if (!locals.settings) error(404, { message: 'Not found' });
	const p = await getParcianteByToken(locals.db, params.token);
	if (!p || !p.active) error(404, { message: 'Not found' });
	const detail = await parcianteDetail(locals.db, locals.settings, p.id);
	if (!detail) error(404, { message: 'Not found' });
	const qr = await QRCode.toString(`${url.origin}/p/${p.token}`, {
		type: 'svg',
		margin: 1,
		errorCorrectionLevel: 'M'
	});
	return {
		firstName: p.firstName,
		lastName: p.lastName,
		tracts: detail.tracts
			.filter((t) => t.active)
			.map((t) => ({ name: t.name, acres: t.acres, headgate: t.headgate })),
		turns: detail.upcomingTurns,
		balanceCents: detail.balanceCents,
		laborOwed: detail.laborOwed,
		qr
	};
};
