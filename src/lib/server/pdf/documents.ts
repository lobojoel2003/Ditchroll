import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import type { Meeting, Motion, Officer, Parciante, Payment, Settings } from '../db/schema';
import type { Certification } from '../services/money';
import { buildI18n, type I18n } from '../../i18n/format';
import type { Locale, MessageKey } from '../../i18n';
import { motionResult } from '../../domain/compliance';

const INK = '#1f2a2e';
const MUTED = '#5b6b70';
const ACCENT = '#1d6b7a';
const RULE = '#c9d4d6';

type Doc = PDFKit.PDFDocument;

function render(
	build: (doc: Doc) => void | Promise<void>,
	info: { Title: string; Author: string },
	margin = 54
): Promise<Buffer> {
	return new Promise((resolve, reject) => {
		const doc = new PDFDocument({
			size: 'LETTER',
			margin,
			info: { ...info, Creator: 'Ditchroll' },
			bufferPages: true
		});
		const chunks: Buffer[] = [];
		doc.on('data', (c: Buffer) => chunks.push(c));
		doc.on('end', () => resolve(Buffer.concat(chunks)));
		doc.on('error', reject);
		Promise.resolve(build(doc))
			.then(() => doc.end())
			.catch(reject);
	});
}

function header(doc: Doc, s: Settings, title: string, subtitle?: string) {
	const left = doc.page.margins.left;
	const width = doc.page.width - left - doc.page.margins.right;
	doc.save();
	doc.rect(left, doc.y, 6, 40).fill(ACCENT);
	doc.restore();
	const top = doc.y;
	doc
		.fillColor(INK)
		.font('Helvetica-Bold')
		.fontSize(16)
		.text(s.acequiaName, left + 16, top, { width: width - 16 });
	const place = [s.county, s.state].filter(Boolean).join(', ');
	if (place)
		doc
			.font('Helvetica')
			.fontSize(10)
			.fillColor(MUTED)
			.text(place, left + 16);
	doc.moveDown(1.2);
	doc.x = left;
	doc.font('Helvetica-Bold').fontSize(20).fillColor(INK).text(title, left, doc.y, { width });
	if (subtitle) doc.font('Helvetica').fontSize(11).fillColor(MUTED).text(subtitle, { width });
	doc.moveDown(0.6);
	hr(doc);
}

function hr(doc: Doc) {
	const left = doc.page.margins.left;
	const right = doc.page.width - doc.page.margins.right;
	doc
		.save()
		.moveTo(left, doc.y)
		.lineTo(right, doc.y)
		.lineWidth(0.75)
		.strokeColor(RULE)
		.stroke()
		.restore();
	doc.moveDown(0.6);
}

function label(doc: Doc, text: string) {
	doc
		.font('Helvetica-Bold')
		.fontSize(9)
		.fillColor(MUTED)
		.text(text.toUpperCase(), { characterSpacing: 0.6 });
	doc.fillColor(INK);
}

function sectionTitle(doc: Doc, text: string) {
	doc.moveDown(0.4);
	doc.font('Helvetica-Bold').fontSize(12).fillColor(ACCENT).text(text);
	doc.moveDown(0.2);
	doc.fillColor(INK).font('Helvetica').fontSize(10.5);
}

function signatureLine(doc: Doc, x: number, y: number, width: number, caption: string) {
	doc
		.save()
		.moveTo(x, y)
		.lineTo(x + width, y)
		.lineWidth(0.75)
		.strokeColor(INK)
		.stroke()
		.restore();
	doc
		.font('Helvetica')
		.fontSize(9)
		.fillColor(MUTED)
		.text(caption, x, y + 4, { width });
	doc.fillColor(INK);
}

function footer(doc: Doc, i: I18n, note: string) {
	const range = doc.bufferedPageRange();
	for (let p = range.start; p < range.start + range.count; p++) {
		doc.switchToPage(p);
		const bottom = doc.page.height - 36;
		const left = doc.page.margins.left;
		const width = doc.page.width - left - doc.page.margins.right;
		doc.page.margins.bottom = 0;
		doc.font('Helvetica').fontSize(8).fillColor(MUTED);
		doc.text(note, left, bottom, { width: width - 60, lineBreak: false });
		doc.text(i.t('pdf.page', { n: p + 1 }), left + width - 60, bottom, {
			width: 60,
			align: 'right',
			lineBreak: false
		});
	}
}

function amountRow(doc: Doc, name: string, value: string, opts: { bold?: boolean } = {}) {
	const left = doc.page.margins.left;
	const width = doc.page.width - left - doc.page.margins.right;
	const y = doc.y;
	doc
		.font(opts.bold ? 'Helvetica-Bold' : 'Helvetica')
		.fontSize(10.5)
		.fillColor(INK);
	doc.text(name, left, y, { width: width - 140 });
	const after = doc.y;
	doc.text(value, left + width - 140, y, { width: 140, align: 'right' });
	doc.y = Math.max(after, doc.y);
	doc.x = left;
}

/* ------------------------------------------------------------- receipt */

export function receiptPdf(args: {
	settings: Settings;
	payment: Payment;
	parciante: Parciante;
	balanceAfterCents: number;
	receivedBy: string;
	locale: Locale;
}): Promise<Buffer> {
	const { settings: s, payment, parciante, locale } = args;
	const i = buildI18n(locale, s.timezone);
	const no = String(payment.receiptNo).padStart(5, '0');
	return render(
		(doc) => {
			header(
				doc,
				s,
				`${i.t('receipt.title')} ${no}`,
				i.date(payment.paidOn, { dateStyle: 'long' })
			);
			if (payment.voided) {
				doc
					.save()
					.rotate(-20, { origin: [300, 360] })
					.font('Helvetica-Bold')
					.fontSize(90)
					.fillColor('#b3261e')
					.opacity(0.15)
					.text(i.t('common.voided').toUpperCase(), 80, 300)
					.restore();
				doc.opacity(1);
			}
			label(doc, i.t('receipt.receivedFrom'));
			doc.font('Helvetica-Bold').fontSize(16).text(`${parciante.firstName} ${parciante.lastName}`);
			if (parciante.address)
				doc.font('Helvetica').fontSize(10).fillColor(MUTED).text(parciante.address).fillColor(INK);
			doc.moveDown(0.8);
			label(doc, i.t('common.amount'));
			doc.font('Helvetica-Bold').fontSize(28).fillColor(ACCENT).text(i.money(payment.amountCents));
			doc.fillColor(INK).moveDown(0.6);
			amountRow(doc, i.t('payment.method'), i.t(`payment.method.${payment.method}` as MessageKey));
			if (payment.reference) amountRow(doc, i.t('payment.reference'), payment.reference);
			if (payment.note) amountRow(doc, i.t('common.notes'), payment.note);
			amountRow(doc, i.t('receipt.balanceAfter'), i.money(args.balanceAfterCents), { bold: true });
			doc.moveDown(2.5);
			const left = doc.page.margins.left;
			signatureLine(doc, left, doc.y, 220, `${i.t('receipt.signature')}: ${args.receivedBy}`);
			doc.moveDown(2);
			doc.font('Helvetica-Oblique').fontSize(10).fillColor(MUTED).text(i.t('receipt.thanks'), left);
			footer(doc, i, `${s.acequiaName} · ${i.t('payment.receiptNo', { no })}`);
		},
		{ Title: `${i.t('receipt.title')} ${no}`, Author: s.acequiaName }
	);
}

/* ------------------------------------------------------------- minutes */

export function minutesPdf(args: {
	settings: Settings;
	meeting: Meeting;
	motions: Motion[];
	officers: Officer[];
	locale: Locale;
}): Promise<Buffer> {
	const { settings: s, meeting, motions, officers, locale } = args;
	const i = buildI18n(locale, s.timezone);
	const kind = i.t(`meetings.kind.${meeting.kind}` as MessageKey);
	const nameOf = (id: number | null | undefined) => officers.find((o) => o.id === id)?.name ?? '—';
	return render(
		(doc) => {
			header(
				doc,
				s,
				`${i.t('pdf.minutesTitle')} — ${kind}`,
				`${i.date(meeting.heldOn, { dateStyle: 'full' })} · ${meeting.startTime}${meeting.location ? ` · ${meeting.location}` : ''}`
			);
			if (meeting.status !== 'approved') {
				doc
					.save()
					.font('Helvetica-Bold')
					.fontSize(11)
					.fillColor('#9a5b00')
					.text(i.t('pdf.draft'), { align: 'right' })
					.restore();
			}
			doc.font('Helvetica').fontSize(10.5).fillColor(INK);
			doc.text(i.t('meetings.callToOrder', { time: meeting.startTime }));
			const voting = officers.filter((o) => o.title !== 'mayordomo');
			const present = voting.filter((o) => meeting.presentOfficerIds.includes(o.id));
			doc.text(i.t('meetings.quorum', { present: present.length, total: voting.length }));

			sectionTitle(doc, i.t('meetings.present'));
			if (officers.length === 0) doc.text('—');
			for (const o of officers) {
				const isPresent = meeting.presentOfficerIds.includes(o.id);
				doc.text(
					`•  ${o.name} — ${i.t(`office.${o.title}` as MessageKey)}${isPresent ? '' : ` (${i.t('meetings.vote.absent').toLowerCase()})`}`
				);
			}
			if (meeting.publicAttendees.trim()) {
				sectionTitle(doc, i.t('meetings.publicAttendees'));
				doc.text(meeting.publicAttendees.trim());
			}
			if (meeting.agenda.trim()) {
				sectionTitle(doc, i.t('meetings.agenda'));
				meeting.agenda
					.split('\n')
					.map((l) => l.trim())
					.filter(Boolean)
					.forEach((line, n) =>
						doc.text(`${n + 1}. ${line.replace(/^\d+[.)]\s*/, '')}`, { indent: 0 })
					);
			}
			if (motions.length) {
				sectionTitle(doc, i.t('meetings.motions'));
				for (const m of motions) {
					const result = motionResult(m.votes);
					doc.font('Helvetica-Bold').text(`${m.seq}. ${m.text}`);
					doc
						.font('Helvetica')
						.fillColor(MUTED)
						.text(
							`${i.t('meetings.movedBy')}: ${nameOf(m.movedBy)} · ${i.t('meetings.secondedBy')}: ${nameOf(m.secondedBy)}`
						);
					doc.fillColor(INK);
					const votes = voting
						.map(
							(o) =>
								`${o.name}: ${i.t(`meetings.vote.${m.votes[String(o.id)] ?? 'absent'}` as MessageKey)}`
						)
						.join(' · ');
					doc.text(`${i.t('pdf.votesFor')}: ${votes || '—'}`);
					doc
						.font('Helvetica-Bold')
						.fillColor(result === 'carried' ? '#1b6e3a' : result === 'failed' ? '#b3261e' : MUTED)
						.text(i.t(`meetings.result.${result}` as MessageKey));
					doc.fillColor(INK).font('Helvetica').moveDown(0.5);
				}
			}
			if (meeting.minutes.trim()) {
				sectionTitle(doc, i.t('meetings.minutes'));
				doc.text(meeting.minutes.trim(), { align: 'left', lineGap: 2 });
			}
			doc.moveDown(3);
			const left = doc.page.margins.left;
			if (doc.y > doc.page.height - 140) doc.addPage();
			signatureLine(doc, left, doc.y, 230, i.t('pdf.secretary'));
			if (meeting.approvedOn) {
				doc.moveDown(1.5);
				doc
					.font('Helvetica-Oblique')
					.fontSize(10)
					.fillColor(MUTED)
					.text(
						i.t('pdf.approved', { date: i.date(meeting.approvedOn, { dateStyle: 'long' }) }),
						left
					);
			}
			footer(doc, i, `${s.acequiaName} · ${i.t('pdf.minutesTitle')} ${meeting.heldOn}`);
		},
		{ Title: `${i.t('pdf.minutesTitle')} ${meeting.heldOn}`, Author: s.acequiaName }
	);
}

/* ------------------------------------------------------- certification */

export function certificationPdf(args: {
	settings: Settings;
	cert: Certification;
	locale: Locale;
}): Promise<Buffer> {
	const { settings: s, cert, locale } = args;
	const i = buildI18n(locale, s.timezone);
	const tierText =
		cert.tier === 1
			? i.t('reports.tier1', { max: i.money(s.auditorTier1MaxCents) })
			: cert.tier === 2
				? i.t('reports.tier2', {
						min: i.money(s.auditorTier1MaxCents),
						max: i.money(s.auditorTier2MaxCents)
					})
				: i.t('reports.tier3', { min: i.money(s.auditorTier2MaxCents) });
	return render(
		(doc) => {
			header(
				doc,
				s,
				i.t('reports.certification'),
				`${i.t('ledger.fiscalYear', { year: cert.fiscalYear })} · ${i.t('reports.period', { start: i.date(cert.start), end: i.date(cert.end) })}`
			);
			sectionTitle(doc, i.t('reports.revenue'));
			if (!cert.revenue.length) doc.text('—');
			for (const r of cert.revenue)
				amountRow(doc, i.t(`ledger.cat.${r.category}` as MessageKey), i.money(r.cents));
			amountRow(doc, i.t('common.total'), i.money(cert.totalRevenueCents), { bold: true });
			doc.moveDown(0.3);
			amountRow(doc, i.t('reports.tierRevenue'), i.money(cert.tierRevenueCents), { bold: true });
			doc
				.font('Helvetica')
				.fontSize(9)
				.fillColor(MUTED)
				.text(i.t('reports.tierRevenueHelp'))
				.fillColor(INK);

			sectionTitle(doc, i.t('reports.expenditures'));
			if (!cert.expenditures.length) doc.text('—');
			for (const r of cert.expenditures)
				amountRow(doc, i.t(`ledger.cat.${r.category}` as MessageKey), i.money(r.cents));
			amountRow(doc, i.t('common.total'), i.money(cert.totalExpenditureCents), { bold: true });

			sectionTitle(doc, i.t('nav.ledger'));
			amountRow(doc, i.t('reports.beginningCash'), i.money(cert.beginningCashCents));
			amountRow(doc, i.t('reports.endingCash'), i.money(cert.endingCashCents), { bold: true });

			doc.moveDown(0.8);
			const left = doc.page.margins.left;
			const width = doc.page.width - left - doc.page.margins.right;
			const boxTop = doc.y;
			doc
				.font('Helvetica-Bold')
				.fontSize(13)
				.fillColor(ACCENT)
				.text(i.t('reports.tier', { tier: cert.tier }), left + 12, boxTop + 10, {
					width: width - 24
				});
			doc
				.font('Helvetica')
				.fontSize(10.5)
				.fillColor(INK)
				.text(tierText, { width: width - 24 });
			doc
				.font('Helvetica')
				.fontSize(8.5)
				.fillColor(MUTED)
				.text(i.t('reports.tierCheck'), { width: width - 24 });
			const boxBottom = doc.y + 10;
			doc
				.save()
				.roundedRect(left, boxTop, width, boxBottom - boxTop, 6)
				.lineWidth(1)
				.strokeColor(ACCENT)
				.stroke()
				.restore();
			doc.y = boxBottom + 14;
			doc.x = left;

			doc
				.font('Helvetica')
				.fontSize(10.5)
				.fillColor(INK)
				.text(i.t('reports.certifyStatement'), left, doc.y, { width });
			doc.moveDown(3.5);
			if (doc.y > doc.page.height - 120) doc.addPage();
			const y = doc.y;
			signatureLine(doc, left, y, 220, `${i.t('reports.chair')} · ${i.t('common.date')}`);
			signatureLine(
				doc,
				left + width - 220,
				y,
				220,
				`${i.t('reports.treasurer')} · ${i.t('common.date')}`
			);
			footer(doc, i, i.t('reports.preparedFrom'));
		},
		{ Title: `${i.t('reports.certification')} ${cert.fiscalYear}`, Author: s.acequiaName }
	);
}

/* ---------------------------------------------------------- roll cards */

export async function rollCardsPdf(args: {
	settings: Settings;
	people: {
		firstName: string;
		lastName: string;
		token: string;
		tracts: string[];
		locale: string;
	}[];
	origin: string;
}): Promise<Buffer> {
	const { settings: s, people, origin } = args;
	const codes = await Promise.all(
		people.map((p) =>
			QRCode.toBuffer(`${origin}/p/${p.token}`, {
				margin: 1,
				width: 300,
				errorCorrectionLevel: 'M'
			})
		)
	);
	return render(
		(doc) => {
			const cols = 2;
			const rows = 4;
			const margin = 36;
			const gap = 12;
			const cardW = (doc.page.width - margin * 2 - gap * (cols - 1)) / cols;
			const cardH = (doc.page.height - margin * 2 - gap * (rows - 1)) / rows;
			people.forEach((p, n) => {
				const slot = n % (cols * rows);
				if (n > 0 && slot === 0) doc.addPage({ size: 'LETTER', margin: 0 });
				const x = margin + (slot % cols) * (cardW + gap);
				const y = margin + Math.floor(slot / cols) * (cardH + gap);
				const i = buildI18n(p.locale === 'en' ? 'en' : 'es', s.timezone);
				doc
					.save()
					.roundedRect(x, y, cardW, cardH, 8)
					.lineWidth(0.75)
					.dash(3, { space: 3 })
					.strokeColor(RULE)
					.stroke()
					.undash()
					.restore();
				doc.save().rect(x, y, 5, cardH).fill(ACCENT).restore();
				const qr = cardH - 36;
				doc.image(codes[n], x + cardW - qr - 14, y + 18, { width: qr, height: qr });
				const textW = cardW - qr - 40;
				doc
					.font('Helvetica')
					.fontSize(8)
					.fillColor(MUTED)
					.text(`${s.acequiaName} · ${i.t('pdf.rollCardTitle')}`.toUpperCase(), x + 16, y + 16, {
						width: textW,
						characterSpacing: 0.4
					});
				doc
					.font('Helvetica-Bold')
					.fontSize(14)
					.fillColor(INK)
					.text(`${p.firstName} ${p.lastName}`, x + 16, doc.y + 6, { width: textW });
				doc
					.font('Helvetica')
					.fontSize(9)
					.fillColor(INK)
					.text(p.tracts.slice(0, 4).join('\n') || '—', x + 16, doc.y + 4, {
						width: textW,
						height: cardH - 90,
						ellipsis: true
					});
				doc
					.font('Helvetica-Oblique')
					.fontSize(8)
					.fillColor(MUTED)
					.text(i.t('pdf.rollCardScan'), x + 16, y + cardH - 26, { width: textW });
			});
			if (people.length === 0) doc.font('Helvetica').fontSize(12).text('—');
		},
		{ Title: `${s.acequiaName} — roll cards`, Author: s.acequiaName },
		0
	);
}

export function pdfResponse(filename: string, body: Buffer, inline = true): Response {
	return new Response(new Uint8Array(body), {
		headers: {
			'Content-Type': 'application/pdf',
			'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${filename}"`,
			'Cache-Control': 'no-store'
		}
	});
}
