import { and, asc, desc, eq, gte, inArray, sql } from 'drizzle-orm';
import type { DB } from '../db';
import {
	attendance,
	charges,
	cleaningEvents,
	parciantes,
	payments,
	tracts,
	turnSchedules,
	turns,
	type Parciante,
	type Settings,
	type Tract
} from '../db/schema';
import { laborOwed, type UnitMode } from '../../domain/obligations';
import { randomToken } from '../auth';

export interface RollRow {
	id: number;
	firstName: string;
	lastName: string;
	phone: string;
	locale: string;
	active: boolean;
	smsOptIn: boolean;
	token: string;
	tracts: Pick<
		Tract,
		'id' | 'name' | 'acres' | 'shares' | 'waterRightFile' | 'headgate' | 'active'
	>[];
	acres: number;
	shares: number;
	balanceCents: number;
	laborOwed: number;
}

export function fullName(p: Pick<Parciante, 'firstName' | 'lastName'>): string {
	return `${p.firstName} ${p.lastName}`.trim();
}

/** Balance per parciante: charges minus payments, voided rows excluded. */
export async function balances(db: DB, ids?: number[]): Promise<Map<number, number>> {
	const chargeRows = await db
		.select({
			id: charges.parcianteId,
			total: sql<number>`coalesce(sum(${charges.amountCents}), 0)`.mapWith(Number)
		})
		.from(charges)
		.where(and(eq(charges.voided, false), ids ? inArray(charges.parcianteId, ids) : undefined))
		.groupBy(charges.parcianteId);
	const paymentRows = await db
		.select({
			id: payments.parcianteId,
			total: sql<number>`coalesce(sum(${payments.amountCents}), 0)`.mapWith(Number)
		})
		.from(payments)
		.where(and(eq(payments.voided, false), ids ? inArray(payments.parcianteId, ids) : undefined))
		.groupBy(payments.parcianteId);
	const map = new Map<number, number>();
	for (const r of chargeRows) map.set(r.id, (map.get(r.id) ?? 0) + r.total);
	for (const r of paymentRows) map.set(r.id, (map.get(r.id) ?? 0) - r.total);
	return map;
}

export function laborRule(s: Settings) {
	return {
		laborMode: s.laborMode as UnitMode,
		laborRate: s.laborRate,
		laborMinimum: s.laborMinimum
	};
}

export async function listRoll(
	db: DB,
	s: Settings,
	opts: { q?: string; includeInactive?: boolean } = {}
): Promise<RollRow[]> {
	const people = await db
		.select()
		.from(parciantes)
		.where(opts.includeInactive ? undefined : eq(parciantes.active, true))
		.orderBy(asc(parciantes.lastName), asc(parciantes.firstName));
	if (people.length === 0) return [];
	const allTracts = await db
		.select()
		.from(tracts)
		.where(
			inArray(
				tracts.parcianteId,
				people.map((p) => p.id)
			)
		)
		.orderBy(asc(tracts.sortOrder), asc(tracts.id));
	const bal = await balances(db);
	const rule = laborRule(s);

	const rows: RollRow[] = people.map((p) => {
		const own = allTracts.filter((t) => t.parcianteId === p.id);
		const activeTracts = own.filter((t) => t.active);
		return {
			id: p.id,
			firstName: p.firstName,
			lastName: p.lastName,
			phone: p.phone,
			locale: p.locale,
			active: p.active,
			smsOptIn: p.smsOptIn,
			token: p.token,
			tracts: own.map(({ id, name, acres, shares, waterRightFile, headgate, active }) => ({
				id,
				name,
				acres,
				shares,
				waterRightFile,
				headgate,
				active
			})),
			acres: activeTracts.reduce((s2, t) => s2 + t.acres, 0),
			shares: activeTracts.reduce((s2, t) => s2 + t.shares, 0),
			balanceCents: bal.get(p.id) ?? 0,
			laborOwed: p.active ? laborOwed(activeTracts, rule) : 0
		};
	});

	const q = opts.q?.trim().toLowerCase();
	if (!q) return rows;
	const digits = q.replace(/\D/g, '');
	return rows.filter(
		(r) =>
			`${r.firstName} ${r.lastName}`.toLowerCase().includes(q) ||
			`${r.lastName} ${r.firstName}`.toLowerCase().includes(q) ||
			r.tracts.some(
				(t) =>
					t.name.toLowerCase().includes(q) ||
					t.waterRightFile.toLowerCase().includes(q) ||
					t.headgate.toLowerCase().includes(q)
			) ||
			(digits.length >= 3 && r.phone.replace(/\D/g, '').includes(digits))
	);
}

export interface ParcianteInput {
	firstName: string;
	lastName: string;
	phone: string;
	email: string;
	address: string;
	locale: string;
	smsOptIn: boolean;
	notes: string;
}

export async function createParciante(db: DB, input: ParcianteInput): Promise<Parciante> {
	const [row] = await db
		.insert(parciantes)
		.values({ ...input, token: randomToken(18) })
		.returning();
	return row;
}

export async function updateParciante(
	db: DB,
	id: number,
	input: Partial<ParcianteInput> & { active?: boolean }
): Promise<void> {
	await db
		.update(parciantes)
		.set({ ...input, updatedAt: new Date() })
		.where(eq(parciantes.id, id));
}

export async function getParciante(db: DB, id: number): Promise<Parciante | null> {
	const [row] = await db.select().from(parciantes).where(eq(parciantes.id, id));
	return row ?? null;
}

export async function getParcianteByToken(db: DB, token: string): Promise<Parciante | null> {
	if (!token || token.length < 10) return null;
	const [row] = await db.select().from(parciantes).where(eq(parciantes.token, token));
	return row ?? null;
}

export async function parcianteDetail(db: DB, s: Settings, id: number, now = new Date()) {
	const p = await getParciante(db, id);
	if (!p) return null;
	const [ownTracts, ownCharges, ownPayments, ownAttendance, upcoming] = await Promise.all([
		db
			.select()
			.from(tracts)
			.where(eq(tracts.parcianteId, id))
			.orderBy(asc(tracts.sortOrder), asc(tracts.id)),
		db.select().from(charges).where(eq(charges.parcianteId, id)).orderBy(desc(charges.createdAt)),
		db
			.select()
			.from(payments)
			.where(eq(payments.parcianteId, id))
			.orderBy(desc(payments.paidOn), desc(payments.receiptNo)),
		db
			.select({
				id: attendance.id,
				peones: attendance.peones,
				method: attendance.method,
				checkedInAt: attendance.checkedInAt,
				eventId: cleaningEvents.id,
				eventName: cleaningEvents.name,
				eventDate: cleaningEvents.date
			})
			.from(attendance)
			.innerJoin(cleaningEvents, eq(cleaningEvents.id, attendance.eventId))
			.where(eq(attendance.parcianteId, id))
			.orderBy(desc(cleaningEvents.date)),
		upcomingTurnsFor(db, id, now)
	]);
	const balanceCents =
		ownCharges.filter((c) => !c.voided).reduce((a, c) => a + c.amountCents, 0) -
		ownPayments.filter((x) => !x.voided).reduce((a, x) => a + x.amountCents, 0);
	const activeTracts = ownTracts.filter((t) => t.active);
	return {
		parciante: p,
		tracts: ownTracts,
		charges: ownCharges,
		payments: ownPayments,
		attendance: ownAttendance,
		upcomingTurns: upcoming,
		balanceCents,
		laborOwed: p.active ? laborOwed(activeTracts, laborRule(s)) : 0
	};
}

export async function upcomingTurnsFor(db: DB, parcianteId: number, now = new Date(), limit = 6) {
	return db
		.select({
			id: turns.id,
			startsAt: turns.startsAt,
			endsAt: turns.endsAt,
			minutes: turns.minutes,
			status: turns.status,
			tractName: tracts.name,
			headgate: tracts.headgate,
			scheduleName: turnSchedules.name
		})
		.from(turns)
		.innerJoin(turnSchedules, eq(turnSchedules.id, turns.scheduleId))
		.innerJoin(tracts, eq(tracts.id, turns.tractId))
		.where(
			and(
				eq(turns.parcianteId, parcianteId),
				eq(turnSchedules.status, 'published'),
				gte(turns.endsAt, now)
			)
		)
		.orderBy(asc(turns.startsAt))
		.limit(limit);
}

export interface TractInput {
	name: string;
	acres: number;
	shares: number;
	waterRightFile: string;
	priorityDate: string;
	headgate: string;
	sortOrder: number;
	notes: string;
	active: boolean;
}

export async function createTract(db: DB, parcianteId: number, input: TractInput): Promise<Tract> {
	const [row] = await db
		.insert(tracts)
		.values({ ...input, parcianteId })
		.returning();
	return row;
}

export async function updateTract(db: DB, id: number, input: Partial<TractInput>): Promise<void> {
	await db.update(tracts).set(input).where(eq(tracts.id, id));
}

export async function deleteTract(db: DB, id: number): Promise<void> {
	await db.delete(tracts).where(eq(tracts.id, id));
}

export async function nextTractOrder(db: DB): Promise<number> {
	const [row] = await db
		.select({ max: sql<number>`coalesce(max(${tracts.sortOrder}), 0)`.mapWith(Number) })
		.from(tracts);
	return (row?.max ?? 0) + 10;
}

export async function rollTotals(db: DB) {
	const [people] = await db
		.select({ count: sql<number>`count(*)`.mapWith(Number) })
		.from(parciantes)
		.where(eq(parciantes.active, true));
	const [land] = await db
		.select({
			acres: sql<number>`coalesce(sum(${tracts.acres}), 0)`.mapWith(Number),
			shares: sql<number>`coalesce(sum(${tracts.shares}), 0)`.mapWith(Number)
		})
		.from(tracts)
		.innerJoin(parciantes, eq(parciantes.id, tracts.parcianteId))
		.where(and(eq(tracts.active, true), eq(parciantes.active, true)));
	const bal = await balances(db);
	let outstanding = 0;
	for (const v of bal.values()) if (v > 0) outstanding += v;
	return {
		parciantes: people?.count ?? 0,
		acres: land?.acres ?? 0,
		shares: land?.shares ?? 0,
		outstandingCents: outstanding
	};
}
