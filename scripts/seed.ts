/**
 * Load the sample acequia ("Acequia de Muestra") into an empty database.
 *
 *   DATABASE_URL=postgres://… npm run db:seed
 */
import { openDatabase } from '../src/lib/server/db/index.ts';
import { DEMO_PASSWORD, DEMO_USERS, isEmpty, seedDemo } from '../src/lib/server/seed.ts';

const url = process.env.DATABASE_URL ?? 'pglite://./data/pglite';
const db = await openDatabase({ url });
try {
	if (!(await isEmpty(db.db))) {
		console.error('[ditchroll] the database already has an acequia; not seeding');
		process.exitCode = 1;
	} else {
		await seedDemo(db.db);
		console.info(
			`[ditchroll] demo loaded. Sign in as "${DEMO_USERS.admin}" or "${DEMO_USERS.mayordomo}" with password "${DEMO_PASSWORD}".`
		);
	}
} finally {
	await db.close();
}
