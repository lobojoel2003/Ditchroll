import { and, asc, desc, eq, sql } from 'drizzle-orm';
import type { DB } from '../db';
import {
	attendance,
	charges,
	cleaningEvents,
	parciantes,
	tracts,
	type Settings
} from '../db/schema';
import { laborFine, laborOwed } from '../../domain/obligations';
import { laborRule } from './roll';
import { createTranslator, isLocale } from '../../i18n';

export async function listEvents(db: DB) {
	const events = await db.select().from(cleaningEvents).orderBy(desc(cleaningEvents.date));
	const counts = await db
		.select({
			eventId: attendance.eventId,
			present: sql<number>`count(*)`.mapWith(Number),
			peones: sql<number>`coalesce(sum(${attendance.peones}), 0)`.mapWith(Number)
		})
		.from(attendance)
		.groupBy(attendance.eventId);
	return events.map((e) => {
		const c = counts.find((x) => x.eventId === e.id);
		return { ...e, present: c?.present ?? 0, peones: c?.peones ?? 0 };
	});
}

export async function createEvent(
	db: DB,
	input: { name: string; date: string; meetTime: string; location: string; notes: string }
): Promise<number> {
	const [row] = await db.insert(cleaningEvents).values(input).returning({ id: cleaningEvents.id });
	return row.id;
}

export async function updateEvent(
	db: DB,
	id: number,
	patch: Partial<{
		name: string;
		date: string;
		meetTime: string;
		location: string;
		notes: string;
		status: string;
	}>
): Promise<void> {
	await db.update(cleaningEvents).set(patch).where(eq(cleaningEvents.id, id));
}

export async function deleteEvent(db: DB, id: number): Promise<void> {
	await db.delete(cleaningEvents).where(eq(cleaningEvents.id, id));
}

export async function getEvent(db: DB, id: number) {
	const [row] = await db.select().from(cleaningEvents).where(eq(cleaningEvents.id, id));
	return row ?? null;
}

export async function openEvent(db: DB) {
	const [row] = await db
		.select()
		.from(cleaningEvents)
		.where(eq(cleaningEvents.status, 'open'))
		.orderBy(desc(cleaningEvents.date))
		.limit(1);
	return row ?? null;
}

export interface RosterRow {
	parcianteId: number;
	firstName: string;
	lastName: string;
	token: string;
	owed: number;
	provided: number;
	missing: number;
	fineCents: number;
	checkedInAt: Date | null;
	method: string | null;
}

/** Every active parciante with what they owe for this event and what they brought. */
export async function roster(db: DB, s: Settings, eventId: number): Promise<RosterRow[]> {
	const people = await db
		.select()
		.from(parciantes)
		.where(eq(parciantes.active, true))
		.orderBy(asc(parciantes.lastName), asc(parciantes.firstName));
	const land = await db.select().from(tracts).where(eq(tracts.active, true));
	const present = await db.select().from(attendance).where(eq(attendance.eventId, eventId));
	const rule = laborRule(s);
	return people
		.map((p) => {
			const owed = laborOwed(
				land.filter((t) => t.parcianteId === p.id),
				rule
			);
			const a = present.find((x) => x.parcianteId === p.id);
			const provided = a?.peones ?? 0;
			const missing = Math.max(0, owed - provided);
			return {
				parcianteId: p.id,
				firstName: p.firstName,
				lastName: p.lastName,
				token: p.token,
				owed,
				provided,
				missing,
				fineCents: laborFine(owed, provided, s.fineCentsPerPeon),
				checkedInAt: a?.checkedInAt ?? null,
				method: a?.method ?? null
			};
		})
		.filter((r) => r.owed > 0 || r.provided > 0);
}

export async function checkIn(
	db: DB,
	input: {
		eventId: number;
		parcianteId: number;
		peones: number;
		method: 'qr' | 'manual';
		clientId?: string | null;
		at?: Date;
	}
): Promise<'created' | 'updated'> {
	const peones = Math.max(0, Math.min(50, Math.floor(input.peones)));
	const [existing] = await db
		.select({ id: attendance.id })
		.from(attendance)
		.where(
			and(eq(attendance.eventId, input.eventId), eq(attendance.parcianteId, input.parcianteId))
		);
	if (existing) {
		await db
			.update(attendance)
			.set({ peones, method: input.method })
			.where(eq(attendance.id, existing.id));
		return 'updated';
	}
	await db.insert(attendance).values({
		eventId: input.eventId,
		parcianteId: input.parcianteId,
		peones,
		method: input.method,
		clientId: input.clientId ?? null,
		checkedInAt: input.at ?? new Date()
	});
	return 'created';
}

export async function removeCheckIn(db: DB, eventId: number, parcianteId: number): Promise<void> {
	await db
		.delete(attendance)
		.where(and(eq(attendance.eventId, eventId), eq(attendance.parcianteId, parcianteId)));
}

/**
 * Turn missed labor into fines. Re-running replaces the event's earlier fines,
 * so a late sign-in can be corrected and fines recalculated.
 */
export async function assessFines(
	db: DB,
	s: Settings,
	eventId: number
): Promise<{ count: number; totalCents: number }> {
	const event = await getEvent(db, eventId);
	if (!event) throw new Error('Cleaning event not found');
	const rows = await roster(db, s, eventId);
	const people = await db.select({ id: parciantes.id, locale: parciantes.locale }).from(parciantes);
	const year = Number(event.date.slice(0, 4));
	return db.transaction(async (tx) => {
		await tx
			.delete(charges)
			.where(and(eq(charges.cleaningEventId, eventId), eq(charges.kind, 'labor_fine')));
		let count = 0;
		let totalCents = 0;
		for (const r of rows) {
			if (r.fineCents <= 0) continue;
			const locale = people.find((p) => p.id === r.parcianteId)?.locale;
			const { t } = createTranslator(isLocale(locale) ? locale : 'es');
			await tx.insert(charges).values({
				parcianteId: r.parcianteId,
				kind: 'labor_fine',
				year,
				description: t('cleaning.fineDescription', {
					event: event.name,
					missing: r.missing,
					owed: r.owed
				}),
				amountCents: r.fineCents,
				dueDate: null,
				cleaningEventId: eventId
			});
			count += 1;
			totalCents += r.fineCents;
		}
		await tx
			.update(cleaningEvents)
			.set({ finesAssessedAt: new Date(), status: 'closed' })
			.where(eq(cleaningEvents.id, eventId));
		return { count, totalCents };
	});
}

export async function eventFineTotals(db: DB, eventId: number) {
	const [row] = await db
		.select({
			count: sql<number>`count(*)`.mapWith(Number),
			total: sql<number>`coalesce(sum(${charges.amountCents}), 0)`.mapWith(Number)
		})
		.from(charges)
		.where(and(eq(charges.cleaningEventId, eventId), eq(charges.voided, false)));
	return { count: row?.count ?? 0, totalCents: row?.total ?? 0 };
}
