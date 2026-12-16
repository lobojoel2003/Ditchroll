export type Role = 'admin' | 'mayordomo' | 'treasurer' | 'secretary' | 'viewer';

export const ROLES: Role[] = ['admin', 'mayordomo', 'treasurer', 'secretary', 'viewer'];

export type Permission =
	| 'roll.read'
	| 'roll.write'
	| 'turns.write'
	| 'cleaning.write'
	| 'money.read'
	| 'money.write'
	| 'meetings.write'
	| 'records.write'
	| 'assets.write'
	| 'sms.send'
	| 'settings.write';

const GRANTS: Record<Role, Permission[] | '*'> = {
	admin: '*',
	mayordomo: ['roll.read', 'turns.write', 'cleaning.write', 'sms.send', 'assets.write'],
	treasurer: ['roll.read', 'roll.write', 'money.read', 'money.write', 'assets.write'],
	secretary: [
		'roll.read',
		'roll.write',
		'money.read',
		'meetings.write',
		'records.write',
		'sms.send'
	],
	viewer: ['roll.read', 'money.read']
};

export function can(role: string | undefined | null, permission: Permission): boolean {
	if (!role) return false;
	const grants = GRANTS[role as Role];
	if (!grants) return false;
	return grants === '*' || grants.includes(permission);
}

export function isRole(value: unknown): value is Role {
	return typeof value === 'string' && (ROLES as string[]).includes(value);
}
