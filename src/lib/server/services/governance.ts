import { asc, desc, eq, sql } from 'drizzle-orm';
import type { DB } from '../db';
import {
	assets,
	meetings,
	motions,
	recordsRequests,
	type Meeting,
	type VoteValue
} from '../db/schema';

/* ------------------------------------------------------------ meetings */

export interface MeetingInput {
	kind: string;
	heldOn: string;
	startTime: string;
	location: string;
	agenda: string;
}

export async function listMeetings(db: DB) {
	return db.select().from(meetings).orderBy(desc(meetings.heldOn), desc(meetings.id));
}

export async function createMeeting(db: DB, input: MeetingInput): Promise<number> {
	const [row] = await db.insert(meetings).values(input).returning({ id: meetings.id });
	return row.id;
}

export async function getMeeting(db: DB, id: number) {
	const [meeting] = await db.select().from(meetings).where(eq(meetings.id, id));
	if (!meeting) return null;
	const list = await db
		.select()
		.from(motions)
		.where(eq(motions.meetingId, id))
		.orderBy(asc(motions.seq));
	return { meeting, motions: list };
}

export async function updateMeeting(
	db: DB,
	id: number,
	patch: Partial<Omit<Meeting, 'id' | 'createdAt'>>
): Promise<void> {
	await db.update(meetings).set(patch).where(eq(meetings.id, id));
}

export async function deleteMeeting(db: DB, id: number): Promise<void> {
	await db.delete(meetings).where(eq(meetings.id, id));
}

export async function addMotion(
	db: DB,
	meetingId: number,
	input: {
		text: string;
		movedBy: number | null;
		secondedBy: number | null;
		votes: Record<string, VoteValue>;
	}
): Promise<void> {
	const [{ next }] = await db
		.select({ next: sql<number>`coalesce(max(${motions.seq}), 0) + 1`.mapWith(Number) })
		.from(motions)
		.where(eq(motions.meetingId, meetingId));
	await db.insert(motions).values({ meetingId, seq: next, ...input });
}

export async function updateMotion(
	db: DB,
	id: number,
	patch: Partial<{
		text: string;
		movedBy: number | null;
		secondedBy: number | null;
		votes: Record<string, VoteValue>;
	}>
): Promise<void> {
	await db.update(motions).set(patch).where(eq(motions.id, id));
}

export async function deleteMotion(db: DB, id: number): Promise<void> {
	await db.delete(motions).where(eq(motions.id, id));
}

/* ---------------------------------------------------- records requests */

export async function listRecordsRequests(db: DB) {
	return db
		.select()
		.from(recordsRequests)
		.orderBy(desc(recordsRequests.receivedOn), desc(recordsRequests.id));
}

export async function createRecordsRequest(
	db: DB,
	input: { requesterName: string; contact: string; receivedOn: string; description: string }
): Promise<void> {
	await db.insert(recordsRequests).values(input);
}

export async function updateRecordsRequest(
	db: DB,
	id: number,
	patch: Partial<{
		status: string;
		acknowledgedOn: string | null;
		closedOn: string | null;
		responseNotes: string;
	}>
): Promise<void> {
	await db.update(recordsRequests).set(patch).where(eq(recordsRequests.id, id));
}

export async function deleteRecordsRequest(db: DB, id: number): Promise<void> {
	await db.delete(recordsRequests).where(eq(recordsRequests.id, id));
}

/* --------------------------------------------------------------- assets */

export interface AssetInput {
	name: string;
	category: string;
	location: string;
	acquiredOn: string | null;
	costCents: number | null;
	condition: string;
	notes: string;
}

export async function listAssets(db: DB) {
	return db.select().from(assets).orderBy(asc(assets.category), asc(assets.name));
}

export async function createAsset(db: DB, input: AssetInput): Promise<void> {
	await db.insert(assets).values(input);
}

export async function updateAsset(
	db: DB,
	id: number,
	input: Partial<AssetInput> & { active?: boolean }
): Promise<void> {
	await db.update(assets).set(input).where(eq(assets.id, id));
}

export async function deleteAsset(db: DB, id: number): Promise<void> {
	await db.delete(assets).where(eq(assets.id, id));
}
