import { describe, expect, it } from 'vitest';
import { tokenFromQr } from './types';
import { applyLocally } from './store';
import type { FieldSnapshot } from './types';

describe('tokenFromQr', () => {
	it('reads a roll-card link or a bare token', () => {
		expect(tokenFromQr('https://acequia.example/p/AbCdEf123456_-x')).toBe('AbCdEf123456_-x');
		expect(tokenFromQr('  AbCdEf123456  ')).toBe('AbCdEf123456');
		expect(tokenFromQr('https://example.com/other')).toBeNull();
		expect(tokenFromQr('short')).toBeNull();
	});
});

describe('applyLocally', () => {
	const snap: FieldSnapshot = {
		version: 1,
		generatedAt: '2026-06-01T00:00:00Z',
		acequia: { name: 'A', signature: '', timezone: 'America/Denver', leadMinutes: 60 },
		parciantes: [],
		turns: [
			{
				id: 1,
				scheduleName: '',
				cycle: 1,
				seq: 1,
				startsAt: '',
				endsAt: '',
				minutes: 60,
				status: 'scheduled',
				notifiedAt: null,
				tractName: 'T',
				headgate: '',
				parcianteId: 5
			}
		],
		event: { id: 3, name: 'Limpia', date: '2026-03-21', meetTime: '07:00', location: '' },
		attendance: []
	};

	it('signs people in and out without touching the original', () => {
		const a = applyLocally(snap, {
			id: 'x1',
			at: '2026-06-01T01:00:00Z',
			type: 'checkin',
			eventId: 3,
			parcianteId: 5,
			peones: 2,
			method: 'qr'
		});
		expect(a.attendance).toEqual([
			{ parcianteId: 5, peones: 2, method: 'qr', checkedInAt: '2026-06-01T01:00:00Z' }
		]);
		expect(snap.attendance).toEqual([]);
		const b = applyLocally(a, {
			id: 'x2',
			at: '2026-06-01T01:05:00Z',
			type: 'checkout',
			eventId: 3,
			parcianteId: 5
		});
		expect(b.attendance).toEqual([]);
	});

	it('updates turns', () => {
		const a = applyLocally(snap, {
			id: 'x3',
			at: '2026-06-01T01:00:00Z',
			type: 'turnStatus',
			turnId: 1,
			status: 'done'
		});
		expect(a.turns[0].status).toBe('done');
		const b = applyLocally(a, {
			id: 'x4',
			at: '2026-06-01T01:00:00Z',
			type: 'turnNotified',
			turnId: 1
		});
		expect(b.turns[0].notifiedAt).toBe('2026-06-01T01:00:00Z');
	});
});
