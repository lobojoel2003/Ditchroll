import { and, asc, desc, eq, gt, gte, inArray, isNull, lte } from 'drizzle-orm';
import type { DB } from '../db';
import { parciantes, tracts, turnSchedules, turns, type Settings } from '../db/schema';
import { planTurns, type TurnPlan } from '../../domain/turns';

export const TURN_STATUSES = ['scheduled', 'open', 'done', 'skipped'] as const;
export type TurnStatus = (typeof TURN_STATUSES)[number];
export const SCHEDULE_STATUSES = ['draft', 'published', 'archived'] as const;

export interface ScheduleInput {
	name: string;
	startsAt: Date;
	cycleHours: number;
	cycles: number;
	supplyPercent: number;
	basis: 'acres' | 'shares';
	notes: string;
}

async function planFor(
	db: DB,
	s: Settings,
	input: Omit<ScheduleInput, 'name' | 'notes'>
): Promise<TurnPlan> {
	const rows = await db
		.select({
			tractId: tracts.id,
			parcianteId: tracts.parcianteId,
			acres: tracts.acres,
			shares: tracts.shares,
			order: tracts.sortOrder
		})
		.from(tracts)
		.innerJoin(parciantes, eq(parciantes.id, tracts.parcianteId))
		.where(and(eq(tracts.active, true), eq(parciantes.active, true)));
	return planTurns(
		rows.map((r) => ({
			tractId: r.tractId,
			parcianteId: r.parcianteId,
			order: r.order,
			weight: input.basis === 'shares' ? r.shares : r.acres
		})),
		{
			startsAt: input.startsAt,
			cycleHours: input.cycleHours,
			cycles: input.cycles,
			supplyPercent: input.supplyPercent,
			roundingMinutes: s.turnRoundingMinutes,
			minMinutes: s.turnMinMinutes
		}
	);
}

export async function createSchedule(
	db: DB,
	s: Settings,
	input: ScheduleInput
): Promise<{ id: number; plan: TurnPlan }> {
	const plan = await planFor(db, s, input);
	const id = await db.transaction(async (tx) => {
		const [schedule] = await tx
			.insert(turnSchedules)
			.values(input)
			.returning({ id: turnSchedules.id });
		if (plan.turns.length) {
			await tx.insert(turns).values(plan.turns.map((t) => ({ ...t, scheduleId: schedule.id })));
		}
		return schedule.id;
	});
	return { id, plan };
}

export async function updateSchedule(
	db: DB,
	s: Settings,
	id: number,
	input: ScheduleInput
): Promise<TurnPlan> {
	const plan = await planFor(db, s, input);
	await db.transaction(async (tx) => {
		await tx.update(turnSchedules).set(input).where(eq(turnSchedules.id, id));
		await tx.delete(turns).where(eq(turns.scheduleId, id));
		if (plan.turns.length) {
			await tx.insert(turns).values(plan.turns.map((t) => ({ ...t, scheduleId: id })));
		}
	});
	return plan;
}

export async function listSchedules(db: DB) {
	return db.select().from(turnSchedules).orderBy(desc(turnSchedules.startsAt));
}

export async function getSchedule(db: DB, id: number) {
	const [schedule] = await db.select().from(turnSchedules).where(eq(turnSchedules.id, id));
	if (!schedule) return null;
	const rows = await scheduleTurns(db, [id]);
	return { schedule, turns: rows };
}

export async function scheduleTurns(db: DB, scheduleIds: number[]) {
	if (scheduleIds.length === 0) return [];
	return db
		.select({
			id: turns.id,
			scheduleId: turns.scheduleId,
			cycle: turns.cycle,
			seq: turns.seq,
			startsAt: turns.startsAt,
			endsAt: turns.endsAt,
			minutes: turns.minutes,
			status: turns.status,
			notifiedAt: turns.notifiedAt,
			tractId: tracts.id,
			tractName: tracts.name,
			headgate: tracts.headgate,
			acres: tracts.acres,
			shares: tracts.shares,
			parcianteId: parciantes.id,
			firstName: parciantes.firstName,
			lastName: parciantes.lastName,
			phone: parciantes.phone,
			locale: parciantes.locale,
			smsOptIn: parciantes.smsOptIn
		})
		.from(turns)
		.innerJoin(tracts, eq(tracts.id, turns.tractId))
		.innerJoin(parciantes, eq(parciantes.id, turns.parcianteId))
		.where(inArray(turns.scheduleId, scheduleIds))
		.orderBy(asc(turns.startsAt));
}

export type ScheduleTurn = Awaited<ReturnType<typeof scheduleTurns>>[number];

export async function setScheduleStatus(
	db: DB,
	id: number,
	status: (typeof SCHEDULE_STATUSES)[number]
): Promise<void> {
	await db.update(turnSchedules).set({ status }).where(eq(turnSchedules.id, id));
}

export async function deleteSchedule(db: DB, id: number): Promise<void> {
	await db.delete(turnSchedules).where(eq(turnSchedules.id, id));
}

export async function setTurnStatus(db: DB, id: number, status: TurnStatus): Promise<void> {
	await db.update(turns).set({ status }).where(eq(turns.id, id));
}

export async function markNotified(db: DB, id: number, at = new Date()): Promise<void> {
	await db.update(turns).set({ notifiedAt: at }).where(eq(turns.id, id));
}

export async function publishedScheduleIds(db: DB): Promise<number[]> {
	const rows = await db
		.select({ id: turnSchedules.id })
		.from(turnSchedules)
		.where(eq(turnSchedules.status, 'published'));
	return rows.map((r) => r.id);
}

/** Turns from published schedules that have not ended yet (plus the last few hours). */
export async function liveTurns(db: DB, now = new Date(), lookbackHours = 12) {
	const ids = await publishedScheduleIds(db);
	if (ids.length === 0) return [];
	const since = new Date(now.getTime() - lookbackHours * 3_600_000);
	const all = await scheduleTurns(db, ids);
	return all.filter((t) => t.endsAt >= since);
}

/** Turns whose gate opens within `leadMinutes` and whose parciante has not been texted yet. */
export async function turnsDueForReminder(db: DB, now: Date, leadMinutes: number) {
	const horizon = new Date(now.getTime() + leadMinutes * 60_000);
	return db
		.select({
			id: turns.id,
			startsAt: turns.startsAt,
			minutes: turns.minutes,
			tractName: tracts.name,
			parcianteId: parciantes.id,
			firstName: parciantes.firstName,
			phone: parciantes.phone,
			locale: parciantes.locale,
			smsOptIn: parciantes.smsOptIn
		})
		.from(turns)
		.innerJoin(turnSchedules, eq(turnSchedules.id, turns.scheduleId))
		.innerJoin(tracts, eq(tracts.id, turns.tractId))
		.innerJoin(parciantes, eq(parciantes.id, turns.parcianteId))
		.where(
			and(
				eq(turnSchedules.status, 'published'),
				eq(turns.status, 'scheduled'),
				isNull(turns.notifiedAt),
				gt(turns.startsAt, now),
				lte(turns.startsAt, horizon)
			)
		)
		.orderBy(asc(turns.startsAt));
}

export async function turnsStartingBetween(db: DB, from: Date, to: Date) {
	const ids = await publishedScheduleIds(db);
	if (!ids.length) return [];
	return (await scheduleTurns(db, ids)).filter((t) => t.startsAt >= from && t.startsAt <= to);
}

export async function getTurn(db: DB, id: number) {
	const [row] = await db
		.select({
			id: turns.id,
			startsAt: turns.startsAt,
			minutes: turns.minutes,
			status: turns.status,
			scheduleId: turns.scheduleId,
			tractName: tracts.name,
			parcianteId: parciantes.id,
			firstName: parciantes.firstName,
			phone: parciantes.phone,
			locale: parciantes.locale,
			smsOptIn: parciantes.smsOptIn
		})
		.from(turns)
		.innerJoin(tracts, eq(tracts.id, turns.tractId))
		.innerJoin(parciantes, eq(parciantes.id, turns.parcianteId))
		.where(eq(turns.id, id));
	return row ?? null;
}

export async function turnExists(db: DB, id: number): Promise<boolean> {
	const [row] = await db
		.select({ id: turns.id })
		.from(turns)
		.where(and(eq(turns.id, id), gte(turns.id, 1)));
	return Boolean(row);
}
