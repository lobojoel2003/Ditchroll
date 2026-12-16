import type { DB } from '#lib/server/db/index.ts';
import type { SessionUser } from '#lib/server/auth.ts';
import type { Settings } from '#lib/server/db/schema.ts';
import type { Locale } from '#lib/i18n/index.ts';

declare global {
	const __APP_VERSION__: string;
	const __BUILD_NUMBER__: string;
	const __GIT_SHA__: string;
	const __BUILD_DATE__: string;

	namespace App {
		interface Error {
			message: string;
		}
		interface Locals {
			db: DB;
			user: SessionUser | null;
			settings: Settings | null;
			locale: Locale;
		}
	}
}

export {};
