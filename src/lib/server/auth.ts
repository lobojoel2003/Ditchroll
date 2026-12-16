import {
	createHash,
	randomBytes,
	scrypt,
	timingSafeEqual,
	type BinaryLike,
	type ScryptOptions
} from 'node:crypto';
import { and, eq, gt, lt } from 'drizzle-orm';
import type { DB } from './db';
import { sessions, users, type User } from './db/schema';

const KEY_LENGTH = 64;
const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 } satisfies ScryptOptions;
export const SESSION_COOKIE = 'ditchroll_session';
const SESSION_DAYS = 30;

function scryptAsync(
	password: BinaryLike,
	salt: BinaryLike,
	keylen: number,
	options: ScryptOptions
): Promise<Buffer> {
	return new Promise((resolve, reject) => {
		scrypt(password, salt, keylen, options, (err, key) => (err ? reject(err) : resolve(key)));
	});
}

export async function hashPassword(password: string): Promise<string> {
	const salt = randomBytes(16);
	const key = await scryptAsync(password.normalize('NFKC'), salt, KEY_LENGTH, SCRYPT);
	return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
	const [scheme, n, r, p, saltB64, keyB64] = stored.split('$');
	if (scheme !== 'scrypt' || !saltB64 || !keyB64) return false;
	const expected = Buffer.from(keyB64, 'base64');
	const actual = await scryptAsync(
		password.normalize('NFKC'),
		Buffer.from(saltB64, 'base64'),
		expected.length,
		{
			N: Number(n),
			r: Number(r),
			p: Number(p),
			maxmem: SCRYPT.maxmem
		}
	);
	return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function randomToken(bytes = 24): string {
	return randomBytes(bytes).toString('base64url');
}

function hashToken(token: string): string {
	return createHash('sha256').update(token).digest('hex');
}

export async function createSession(
	db: DB,
	userId: number
): Promise<{ token: string; expiresAt: Date }> {
	const token = randomToken(32);
	const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
	await db.insert(sessions).values({ id: hashToken(token), userId, expiresAt });
	return { token, expiresAt };
}

export type SessionUser = Pick<User, 'id' | 'username' | 'name' | 'role' | 'locale'>;

export async function validateSession(
	db: DB,
	token: string
): Promise<{ user: SessionUser; expiresAt: Date } | null> {
	const id = hashToken(token);
	const [row] = await db
		.select({
			expiresAt: sessions.expiresAt,
			id: users.id,
			username: users.username,
			name: users.name,
			role: users.role,
			locale: users.locale,
			active: users.active
		})
		.from(sessions)
		.innerJoin(users, eq(users.id, sessions.userId))
		.where(and(eq(sessions.id, id), gt(sessions.expiresAt, new Date())));
	if (!row || !row.active) return null;

	let expiresAt = row.expiresAt;
	// Slide the expiry forward once half the session has elapsed.
	if (expiresAt.getTime() - Date.now() < (SESSION_DAYS / 2) * 86_400_000) {
		expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
		await db.update(sessions).set({ expiresAt }).where(eq(sessions.id, id));
	}
	const { id: userId, username, name, role, locale } = row;
	return { user: { id: userId, username, name, role, locale }, expiresAt };
}

export async function invalidateSession(db: DB, token: string): Promise<void> {
	await db.delete(sessions).where(eq(sessions.id, hashToken(token)));
}

export async function purgeExpiredSessions(db: DB): Promise<void> {
	await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
}

export async function authenticate(
	db: DB,
	username: string,
	password: string
): Promise<User | null> {
	const [user] = await db
		.select()
		.from(users)
		.where(eq(users.username, username.trim().toLowerCase()));
	if (!user || !user.active) {
		// Spend the same time as a real check so usernames cannot be probed by timing.
		await hashPassword(password);
		return null;
	}
	return (await verifyPassword(password, user.passwordHash)) ? user : null;
}
