/**
 * Apply database migrations and exit. The server also migrates on start,
 * so this is only needed for deployments that migrate as a separate step.
 *
 *   DATABASE_URL=postgres://… npm run db:migrate
 */
import { openDatabase } from '../src/lib/server/db/index.ts';

const url = process.env.DATABASE_URL ?? 'pglite://./data/pglite';
const db = await openDatabase({ url });
console.info(`[ditchroll] migrations applied (${db.driver})`);
await db.close();
