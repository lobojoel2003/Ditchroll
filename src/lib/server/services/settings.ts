import { asc, eq } from 'drizzle-orm';
import type { DB } from '../db';
import { officers, settings, users, type Officer, type Settings } from '../db/schema';
import { hashPassword } from '../auth';
import type { Role } from '../../domain/roles';

export async function getSettings(db: DB): Promise<Settings | null> {
	const [row] = await db.select().from(settings).where(eq(settings.id, 1));
	return row ?? null;
}

export async function requireSettings(db: DB): Promise<Settings> {
	const row = await getSettings(db);
	if (!row) throw new Error('The acequia has not been set up yet.');
	return row;
}

export type SettingsPatch = Partial<Omit<Settings, 'id' | 'updatedAt'>>;

export async function updateSettings(db: DB, patch: SettingsPatch): Promise<Settings> {
	const [row] = await db
		.update(settings)
		.set({ ...patch, updatedAt: new Date() })
		.where(eq(settings.id, 1))
		.returning();
	return row;
}

export interface SetupInput {
	acequiaName: string;
	county: string;
	state: string;
	defaultLocale: 'es' | 'en';
	adminName: string;
	username: string;
	password: string;
}

export async function isSetUp(db: DB): Promise<boolean> {
	const [row] = await db.select({ id: users.id }).from(users).limit(1);
	return Boolean(row);
}

export async function setupAcequia(db: DB, input: SetupInput): Promise<number> {
	const passwordHash = await hashPassword(input.password);
	return db.transaction(async (tx) => {
		const existing = await tx.select({ id: settings.id }).from(settings).where(eq(settings.id, 1));
		if (existing.length) {
			await tx
				.update(settings)
				.set({
					acequiaName: input.acequiaName,
					county: input.county,
					state: input.state,
					defaultLocale: input.defaultLocale
				})
				.where(eq(settings.id, 1));
		} else {
			await tx.insert(settings).values({
				id: 1,
				acequiaName: input.acequiaName,
				county: input.county,
				state: input.state,
				defaultLocale: input.defaultLocale,
				smsSignature: input.acequiaName
			});
		}
		const [user] = await tx
			.insert(users)
			.values({
				username: input.username.trim().toLowerCase(),
				name: input.adminName,
				passwordHash,
				role: 'admin',
				locale: input.defaultLocale
			})
			.returning({ id: users.id });
		return user.id;
	});
}

export async function listUsers(db: DB) {
	return db
		.select({
			id: users.id,
			username: users.username,
			name: users.name,
			role: users.role,
			active: users.active,
			createdAt: users.createdAt
		})
		.from(users)
		.orderBy(asc(users.name));
}

export async function createUser(
	db: DB,
	input: { username: string; name: string; role: Role; password: string }
): Promise<{ ok: true } | { ok: false; reason: 'exists' }> {
	const username = input.username.trim().toLowerCase();
	const [existing] = await db
		.select({ id: users.id })
		.from(users)
		.where(eq(users.username, username));
	if (existing) return { ok: false, reason: 'exists' };
	await db.insert(users).values({
		username,
		name: input.name,
		role: input.role,
		passwordHash: await hashPassword(input.password)
	});
	return { ok: true };
}

export async function updateUser(
	db: DB,
	id: number,
	patch: { role?: Role; active?: boolean; password?: string; name?: string }
): Promise<void> {
	const values: Partial<typeof users.$inferInsert> = {};
	if (patch.role) values.role = patch.role;
	if (patch.active !== undefined) values.active = patch.active;
	if (patch.name) values.name = patch.name;
	if (patch.password) values.passwordHash = await hashPassword(patch.password);
	if (Object.keys(values).length) await db.update(users).set(values).where(eq(users.id, id));
}

export async function setUserLocale(db: DB, id: number, locale: string): Promise<void> {
	await db.update(users).set({ locale }).where(eq(users.id, id));
}

export async function listOfficers(db: DB, activeOnly = false): Promise<Officer[]> {
	const rows = await db.select().from(officers).orderBy(asc(officers.sortOrder), asc(officers.id));
	return activeOnly ? rows.filter((o) => o.active) : rows;
}

export async function createOfficer(
	db: DB,
	input: { name: string; title: string; termEnd: string | null }
): Promise<void> {
	const all = await db.select({ id: officers.id }).from(officers);
	await db.insert(officers).values({ ...input, sortOrder: all.length });
}

export async function updateOfficer(
	db: DB,
	id: number,
	patch: Partial<Pick<Officer, 'name' | 'title' | 'termEnd' | 'active'>>
): Promise<void> {
	await db.update(officers).set(patch).where(eq(officers.id, id));
}
