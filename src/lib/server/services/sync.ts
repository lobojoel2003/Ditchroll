import { eq } from 'drizzle-orm';
import type { DB } from '../db';
import { attendance, syncReceipts, turns, type Settings } from '../db/schema';
import type { FieldMutation, FieldSnapshot } from '../../offline/types';
import { can } from '../../domain/roles';
import { listRoll } from './roll';
import { liveTurns } from './turns';
import { checkIn, openEvent, removeCheckIn } from './cleaning';
import { TURN_STATUSES } from './turns';

export async function fieldSnapshot(db: DB, s: Settings, now = new Date()): Promise<FieldSnapshot> {
	const [roll, live, event] = await Promise.all([
		listRoll(db, s),
		liveTurns(db, now, 24),
		openEvent(db)
	]);
	const present = event
		? await db.select().from(attendance).where(eq(attendance.eventId, event.id))
		: [];
	return {
		version: 1,
		generatedAt: now.toISOString(),
		acequia: {
			name: s.acequiaName,
			signature: s.smsSignature,
			timezone: s.timezone,
			leadMinutes: s.turnLeadMinutes
		},
		parciantes: roll.map((r) => ({
			id: r.id,
			firstName: r.firstName,
			lastName: r.lastName,
			phone: r.phone,
			locale: r.locale === 'en' ? 'en' : 'es',
			token: r.token,
			laborOwed: r.laborOwed,
			tracts: r.tracts.filter((t) => t.active).map((t) => t.name),
			balanceCents: r.balanceCents
		})),
		turns: live.slice(0, 500).map((t) => ({
			id: t.id,
			scheduleName: '',
			cycle: t.cycle,
			seq: t.seq,
			startsAt: t.startsAt.toISOString(),
			endsAt: t.endsAt.toISOString(),
			minutes: t.minutes,
			status: t.status as FieldSnapshot['turns'][number]['status'],
			notifiedAt: t.notifiedAt ? t.notifiedAt.toISOString() : null,
			tractName: t.tractName,
			headgate: t.headgate,
			parcianteId: t.parcianteId
		})),
		event: event
			? {
					id: event.id,
					name: event.name,
					date: event.date,
					meetTime: event.meetTime,
					location: event.location
				}
			: null,
		attendance: present.map((a) => ({
			parcianteId: a.parcianteId,
			peones: a.peones,
			method: a.method === 'qr' ? 'qr' : 'manual',
			checkedInAt: a.checkedInAt.toISOString()
		}))
	};
}

function isMutation(value: unknown): value is FieldMutation {
	if (!value || typeof value !== 'object') return false;
	const m = value as Record<string, unknown>;
	return (
		typeof m.id === 'string' && m.id.length >= 8 && m.id.length <= 64 && typeof m.type === 'string'
	);
}

/** Apply mutations queued on a phone while offline. Each one is applied at most once. */
export async function applyMutations(
	db: DB,
	role: string,
	mutations: unknown[]
): Promise<{ applied: number; skipped: number; rejected: { id: string; reason: string }[] }> {
	let applied = 0;
	let skipped = 0;
	const rejected: { id: string; reason: string }[] = [];
	for (const raw of mutations.slice(0, 500)) {
		if (!isMutation(raw)) {
			const id = (raw as { id?: unknown } | null)?.id;
			rejected.push({ id: typeof id === 'string' ? id : '?', reason: 'invalid' });
			continue;
		}
		const m = raw;
		const [seen] = await db.select().from(syncReceipts).where(eq(syncReceipts.clientId, m.id));
		if (seen) {
			skipped += 1;
			continue;
		}
		const at = new Date(m.at);
		const when = Number.isNaN(at.getTime()) ? new Date() : at;
		try {
			switch (m.type) {
				case 'checkin':
				case 'checkout':
					if (!can(role, 'cleaning.write')) throw new Error('forbidden');
					if (m.type === 'checkin') {
						await checkIn(db, {
							eventId: Number(m.eventId),
							parcianteId: Number(m.parcianteId),
							peones: Number(m.peones) || 0,
							method: m.method === 'qr' ? 'qr' : 'manual',
							clientId: m.id,
							at: when
						});
					} else {
						await removeCheckIn(db, Number(m.eventId), Number(m.parcianteId));
					}
					break;
				case 'turnStatus':
					if (!can(role, 'turns.write')) throw new Error('forbidden');
					if (!(TURN_STATUSES as readonly string[]).includes(m.status))
						throw new Error('invalid status');
					await db
						.update(turns)
						.set({ status: m.status })
						.where(eq(turns.id, Number(m.turnId)));
					break;
				case 'turnNotified':
					if (!can(role, 'turns.write')) throw new Error('forbidden');
					await db
						.update(turns)
						.set({ notifiedAt: when })
						.where(eq(turns.id, Number(m.turnId)));
					break;
				default:
					throw new Error('unknown type');
			}
			await db.insert(syncReceipts).values({ clientId: m.id });
			applied += 1;
		} catch (err) {
			rejected.push({ id: m.id, reason: err instanceof Error ? err.message : 'error' });
		}
	}
	return { applied, skipped, rejected };
}
