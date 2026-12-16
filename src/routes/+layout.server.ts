import type { LayoutServerLoad } from './$types';
import { can, type Permission } from '#lib/domain/roles.ts';
import { isDemo } from '#lib/server/app.ts';
import { APP_VERSION, BUILD_NUMBER, GIT_SHA } from '#lib/version.ts';

const PERMISSIONS: Permission[] = [
	'roll.read',
	'roll.write',
	'turns.write',
	'cleaning.write',
	'money.read',
	'money.write',
	'meetings.write',
	'records.write',
	'assets.write',
	'sms.send',
	'settings.write'
];

export const load: LayoutServerLoad = ({ locals }) => {
	return {
		locale: locals.locale,
		tz: locals.settings?.timezone ?? 'America/Denver',
		acequiaName: locals.settings?.acequiaName ?? 'Ditchroll',
		user: locals.user
			? { name: locals.user.name, username: locals.user.username, role: locals.user.role }
			: null,
		perms: PERMISSIONS.filter((p) => can(locals.user?.role, p)),
		demo: isDemo,
		version: { app: APP_VERSION, build: BUILD_NUMBER, sha: GIT_SHA }
	};
};
