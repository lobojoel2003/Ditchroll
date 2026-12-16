import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import * as schema from './schema';

export { schema };

/** Either driver: node-postgres in production, PGlite for local use and tests. */
export type DB = PgDatabase<PgQueryResultHKT, typeof schema>;

export interface Database {
	db: DB;
	driver: 'postgres' | 'pglite';
	close: () => Promise<void>;
}

export interface OpenOptions {
	/**
	 * A `postgres://` URL, `pglite://<dir>` for an on-disk PGlite database,
	 * or `memory://` for a throwaway in-memory one.
	 */
	url: string;
	migrationsFolder?: string;
}

function defaultMigrationsFolder(): string {
	return path.resolve(process.env.MIGRATIONS_DIR ?? 'drizzle');
}

export async function openDatabase({ url, migrationsFolder }: OpenOptions): Promise<Database> {
	const folder = migrationsFolder ?? defaultMigrationsFolder();

	if (/^postgres(ql)?:\/\//.test(url)) {
		const { default: pg } = await import('pg');
		const { drizzle } = await import('drizzle-orm/node-postgres');
		const { migrate } = await import('drizzle-orm/node-postgres/migrator');
		const pool = new pg.Pool({ connectionString: url, max: 10 });
		const db = drizzle(pool, { schema });
		await migrate(db, { migrationsFolder: folder });
		return { db: db as unknown as DB, driver: 'postgres', close: () => pool.end() };
	}

	const { PGlite } = await import('@electric-sql/pglite');
	const { drizzle } = await import('drizzle-orm/pglite');
	const { migrate } = await import('drizzle-orm/pglite/migrator');
	let client: InstanceType<typeof PGlite>;
	if (url === 'memory://' || url === '') {
		client = new PGlite();
	} else {
		const dir = url.replace(/^pglite:\/\//, '');
		if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
		client = new PGlite(dir);
	}
	const db = drizzle(client, { schema });
	await migrate(db, { migrationsFolder: folder });
	return { db: db as unknown as DB, driver: 'pglite', close: () => client.close() };
}
