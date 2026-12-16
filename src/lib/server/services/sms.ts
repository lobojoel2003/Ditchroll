import { desc, eq } from 'drizzle-orm';
import type { DB } from '../db';
import { parciantes, smsOutbox, turns, type Settings } from '../db/schema';
import { toE164, type SmsProvider } from '../sms/providers';
import { createTranslator, isLocale, type Locale } from '../../i18n';
import { turnReminderText as reminderText } from '../../domain/messages';
import { getTurn, turnsDueForReminder } from './turns';

export interface SendInput {
	to: string;
	body: string;
	kind: 'turn_reminder' | 'broadcast' | 'test';
	parcianteId?: number | null;
	turnId?: number | null;
}

export async function sendSms(
	db: DB,
	provider: SmsProvider,
	input: SendInput
): Promise<{ ok: boolean; error?: string }> {
	const to = toE164(input.to);
	const [row] = await db
		.insert(smsOutbox)
		.values({
			to: to ?? input.to,
			body: input.body,
			kind: input.kind,
			parcianteId: input.parcianteId ?? null,
			turnId: input.turnId ?? null,
			provider: provider.name
		})
		.returning({ id: smsOutbox.id });
	if (!to) {
		await db
			.update(smsOutbox)
			.set({ status: 'failed', error: 'Invalid phone number' })
			.where(eq(smsOutbox.id, row.id));
		return { ok: false, error: 'Invalid phone number' };
	}
	const result = await provider.send(to, input.body);
	await db
		.update(smsOutbox)
		.set({
			status: result.ok ? 'sent' : 'failed',
			providerId: result.providerId ?? '',
			error: result.error ?? '',
			sentAt: result.ok ? new Date() : null
		})
		.where(eq(smsOutbox.id, row.id));
	return { ok: result.ok, error: result.error };
}

export function turnReminderText(
	s: Pick<Settings, 'acequiaName' | 'timezone' | 'smsSignature'>,
	locale: Locale,
	turn: { tractName: string; startsAt: Date; minutes: number }
): string {
	return reminderText(
		{ name: s.acequiaName, signature: s.smsSignature, timezone: s.timezone },
		locale,
		turn
	);
}

export async function sendTurnReminder(
	db: DB,
	s: Settings,
	provider: SmsProvider,
	turnId: number
): Promise<{ ok: boolean; error?: string }> {
	const turn = await getTurn(db, turnId);
	if (!turn) return { ok: false, error: 'not found' };
	const locale: Locale = isLocale(turn.locale) ? turn.locale : 'es';
	if (!turn.phone) return { ok: false, error: 'no phone' };
	const result = await sendSms(db, provider, {
		to: turn.phone,
		body: turnReminderText(s, locale, turn),
		kind: 'turn_reminder',
		parcianteId: turn.parcianteId,
		turnId: turn.id
	});
	if (result.ok) await db.update(turns).set({ notifiedAt: new Date() }).where(eq(turns.id, turnId));
	return result;
}

/** Text every parciante whose gate opens within the lead time. Returns how many were sent. */
export async function runTurnReminders(
	db: DB,
	s: Settings,
	provider: SmsProvider,
	now = new Date()
): Promise<number> {
	const due = await turnsDueForReminder(db, now, s.turnLeadMinutes);
	let sent = 0;
	for (const turn of due) {
		if (!turn.smsOptIn || !turn.phone) {
			// Mark it so the loop does not look at it every minute; the mayordomo still sees it.
			await db.update(turns).set({ notifiedAt: now }).where(eq(turns.id, turn.id));
			continue;
		}
		const r = await sendTurnReminder(db, s, provider, turn.id);
		if (r.ok) sent += 1;
		else await db.update(turns).set({ notifiedAt: now }).where(eq(turns.id, turn.id));
	}
	return sent;
}

export async function broadcast(
	db: DB,
	provider: SmsProvider,
	bodies: { es: string; en: string }
): Promise<number> {
	const people = await db.select().from(parciantes).where(eq(parciantes.active, true));
	let count = 0;
	for (const p of people) {
		if (!p.smsOptIn || !p.phone) continue;
		const body = (p.locale === 'en' ? bodies.en || bodies.es : bodies.es || bodies.en).trim();
		if (!body) continue;
		await sendSms(db, provider, { to: p.phone, body, kind: 'broadcast', parcianteId: p.id });
		count += 1;
	}
	return count;
}

export async function broadcastAudience(db: DB): Promise<number> {
	const people = await db
		.select({ phone: parciantes.phone, opt: parciantes.smsOptIn })
		.from(parciantes)
		.where(eq(parciantes.active, true));
	return people.filter((p) => p.opt && p.phone).length;
}

export async function listOutbox(db: DB, limit = 100) {
	return db
		.select({
			id: smsOutbox.id,
			to: smsOutbox.to,
			body: smsOutbox.body,
			kind: smsOutbox.kind,
			status: smsOutbox.status,
			error: smsOutbox.error,
			provider: smsOutbox.provider,
			createdAt: smsOutbox.createdAt,
			firstName: parciantes.firstName,
			lastName: parciantes.lastName
		})
		.from(smsOutbox)
		.leftJoin(parciantes, eq(parciantes.id, smsOutbox.parcianteId))
		.orderBy(desc(smsOutbox.createdAt), desc(smsOutbox.id))
		.limit(limit);
}

export function testMessage(s: Settings, locale: Locale): string {
	return createTranslator(locale).t('sms.test', { acequia: s.smsSignature || s.acequiaName });
}
