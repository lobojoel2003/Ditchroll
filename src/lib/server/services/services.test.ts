import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { and, eq } from 'drizzle-orm';
import { openDatabase, type Database, type DB } from '../db';
import { charges, transactions, turns } from '../db/schema';
import {
	authenticate,
	createSession,
	invalidateSession,
	validateSession,
	verifyPassword,
	hashPassword
} from '../auth';
import { getSettings, isSetUp, requireSettings, setupAcequia, updateSettings } from './settings';
import { createParciante, createTract, listRoll, parcianteDetail, rollTotals } from './roll';
import {
	billAnnualDues,
	certification,
	recordPayment,
	voidPayment,
	addTransaction,
	cashBalance
} from './money';
import { createSchedule, getSchedule, setScheduleStatus, turnsDueForReminder } from './turns';
import { assessFines, checkIn, createEvent, roster } from './cleaning';
import { applyMutations, fieldSnapshot } from './sync';
import { runTurnReminders, listOutbox } from './sms';
import { complianceDeadlines, dashboard } from './dashboard';
import { createRecordsRequest, createMeeting } from './governance';
import { logProvider } from '../sms/providers';
import { seedDemo } from '../seed';

let handle: Database;
let db: DB;

beforeAll(async () => {
	handle = await openDatabase({ url: 'memory://' });
	db = handle.db;
});

afterAll(async () => {
	await handle.close();
});

describe('auth', () => {
	it('hashes and verifies passwords', async () => {
		const hash = await hashPassword('correct horse');
		expect(await verifyPassword('correct horse', hash)).toBe(true);
		expect(await verifyPassword('wrong horse', hash)).toBe(false);
		expect(await verifyPassword('x', 'garbage')).toBe(false);
	});
});

describe('an acequia from scratch', () => {
	let rosa: number;
	let ben: number;

	it('sets up the acequia and its first commissioner', async () => {
		expect(await isSetUp(db)).toBe(false);
		const userId = await setupAcequia(db, {
			acequiaName: 'Acequia de Prueba',
			county: 'Taos',
			state: 'NM',
			defaultLocale: 'es',
			adminName: 'Ana',
			username: 'Ana',
			password: 'una-clave-larga'
		});
		expect(await isSetUp(db)).toBe(true);
		expect((await getSettings(db))?.acequiaName).toBe('Acequia de Prueba');
		const user = await authenticate(db, 'ana', 'una-clave-larga');
		expect(user?.id).toBe(userId);
		expect(await authenticate(db, 'ana', 'nope')).toBeNull();

		const session = await createSession(db, userId);
		expect((await validateSession(db, session.token))?.user.username).toBe('ana');
		await invalidateSession(db, session.token);
		expect(await validateSession(db, session.token)).toBeNull();

		await updateSettings(db, {
			duesMode: 'per_acre',
			duesRateCents: 2000,
			duesBaseCents: 500,
			laborMode: 'per_acre',
			laborRate: 1,
			laborMinimum: 1,
			fineCentsPerPeon: 4000
		});
	});

	it('keeps a roll of parciantes with tracts', async () => {
		const base = { phone: '', email: '', address: '', smsOptIn: true, notes: '' };
		rosa = (
			await createParciante(db, {
				...base,
				firstName: 'Rosa',
				lastName: 'Archuleta',
				phone: '505-555-0102',
				locale: 'es'
			})
		).id;
		ben = (
			await createParciante(db, { ...base, firstName: 'Ben', lastName: 'Romero', locale: 'en' })
		).id;
		const t = { waterRightFile: '', priorityDate: '', headgate: '', notes: '', active: true };
		await createTract(db, rosa, {
			...t,
			name: 'Los Alfalfares',
			acres: 3,
			shares: 3,
			sortOrder: 10
		});
		await createTract(db, ben, {
			...t,
			name: 'Upper Pasture',
			acres: 1.5,
			shares: 1,
			sortOrder: 20
		});

		const s = await requireSettings(db);
		const roll = await listRoll(db, s);
		expect(roll.map((r) => r.lastName)).toEqual(['Archuleta', 'Romero']);
		expect(roll[0].laborOwed).toBe(3);
		expect(roll[1].laborOwed).toBe(2);
		expect((await listRoll(db, s, { q: 'pasture' })).map((r) => r.id)).toEqual([ben]);
		expect((await listRoll(db, s, { q: '0102' })).map((r) => r.id)).toEqual([rosa]);
		expect(await rollTotals(db)).toMatchObject({ parciantes: 2, acres: 4.5, shares: 4 });
	});

	it('bills dues once per year', async () => {
		const s = await requireSettings(db);
		expect(await billAnnualDues(db, s, 2026, '2026-04-30')).toEqual({
			count: 2,
			totalCents: 6500 + 3500
		});
		expect(await billAnnualDues(db, s, 2026, null)).toEqual({ count: 0, totalCents: 0 });
		const rosaCharges = await db.select().from(charges).where(eq(charges.parcianteId, rosa));
		expect(rosaCharges[0].description).toBe('Cuota anual 2026');
	});

	it('numbers receipts and posts payments to the ledger', async () => {
		const p1 = await recordPayment(db, {
			parcianteId: rosa,
			paidOn: '2026-04-02',
			amountCents: 6500,
			method: 'cash',
			reference: '',
			note: '',
			userId: null
		});
		const p2 = await recordPayment(db, {
			parcianteId: ben,
			paidOn: '2026-04-03',
			amountCents: 1000,
			method: 'check',
			reference: '101',
			note: '',
			userId: null
		});
		expect([p1.receiptNo, p2.receiptNo]).toEqual([1, 2]);
		const posted = await db.select().from(transactions).where(eq(transactions.paymentId, p1.id));
		expect(posted).toHaveLength(1);
		expect(posted[0]).toMatchObject({ kind: 'income', category: 'dues', amountCents: 6500 });

		const s = await requireSettings(db);
		expect((await parcianteDetail(db, s, rosa))?.balanceCents).toBe(0);
		expect((await parcianteDetail(db, s, ben))?.balanceCents).toBe(2500);

		await voidPayment(db, p2.id);
		expect((await parcianteDetail(db, s, ben))?.balanceCents).toBe(3500);
		const voided = await db.select().from(transactions).where(eq(transactions.paymentId, p2.id));
		expect(voided.every((t) => t.voided)).toBe(true);
		const p3 = await recordPayment(db, {
			parcianteId: ben,
			paidOn: '2026-04-04',
			amountCents: 500,
			method: 'cash',
			reference: '',
			note: '',
			userId: null
		});
		expect(p3.receiptNo).toBe(3);
	});

	it('turns missed labor into fines, and recalculates without doubling', async () => {
		const s = await requireSettings(db);
		const eventId = await createEvent(db, {
			name: 'Limpia 2026',
			date: '2026-03-21',
			meetTime: '07:00',
			location: '',
			notes: ''
		});
		await checkIn(db, { eventId, parcianteId: rosa, peones: 1, method: 'qr' });
		expect(await checkIn(db, { eventId, parcianteId: rosa, peones: 2, method: 'qr' })).toBe(
			'updated'
		);
		const r = await roster(db, s, eventId);
		expect(r.find((x) => x.parcianteId === rosa)).toMatchObject({
			owed: 3,
			provided: 2,
			missing: 1,
			fineCents: 4000
		});
		expect(r.find((x) => x.parcianteId === ben)).toMatchObject({
			owed: 2,
			provided: 0,
			fineCents: 8000
		});

		expect(await assessFines(db, s, eventId)).toEqual({ count: 2, totalCents: 12000 });
		expect(await assessFines(db, s, eventId)).toEqual({ count: 2, totalCents: 12000 });
		const fines = await db
			.select()
			.from(charges)
			.where(and(eq(charges.kind, 'labor_fine'), eq(charges.cleaningEventId, eventId)));
		expect(fines).toHaveLength(2);
		expect(fines.find((f) => f.parcianteId === ben)?.description).toBe(
			'Missed labor: Limpia 2026 (2 of 2 peones)'
		);
		expect(fines.find((f) => f.parcianteId === rosa)?.description).toBe(
			'Trabajo que faltó: Limpia 2026 (1 de 3 peones)'
		);
	});

	it('schedules water turns and reminds people before their gate opens', async () => {
		const s = await requireSettings(db);
		const startsAt = new Date('2026-06-01T12:00:00Z');
		const { id, plan } = await createSchedule(db, s, {
			name: 'Junio',
			startsAt,
			cycleHours: 24,
			cycles: 1,
			supplyPercent: 50,
			basis: 'shares',
			notes: ''
		});
		expect(plan.availableMinutes).toBe(720);
		const found = await getSchedule(db, id);
		expect(found?.turns.map((t) => [t.firstName, t.minutes])).toEqual([
			['Rosa', 540],
			['Ben', 180]
		]);

		const before = new Date('2026-06-01T11:30:00Z');
		expect(await turnsDueForReminder(db, before, 60)).toHaveLength(0);
		await setScheduleStatus(db, id, 'published');
		expect(await turnsDueForReminder(db, before, 60)).toHaveLength(1);

		const sent = await runTurnReminders(db, s, logProvider(), before);
		expect(sent).toBe(1);
		expect(await turnsDueForReminder(db, before, 60)).toHaveLength(0);
		const [msg] = await listOutbox(db);
		expect(msg.to).toBe('+15055550102');
		expect(msg.body).toContain('Los Alfalfares');
		expect(msg.body).toContain('9 h');

		// Ben has no phone: marked so the loop does not retry, but nothing is sent.
		const later = new Date('2026-06-01T20:30:00Z');
		expect(await runTurnReminders(db, s, logProvider(), later)).toBe(0);
	});

	it('syncs changes made offline exactly once', async () => {
		const s = await requireSettings(db);
		const eventId = await createEvent(db, {
			name: 'Día de trabajo',
			date: '2026-06-02',
			meetTime: '08:00',
			location: '',
			notes: ''
		});
		const snap = await fieldSnapshot(db, s, new Date('2026-06-01T13:00:00Z'));
		expect(snap.event?.id).toBe(eventId);
		expect(snap.parciantes).toHaveLength(2);
		expect(snap.turns.length).toBeGreaterThan(0);

		const turnId = snap.turns[0].id;
		const batch = [
			{
				id: 'aaaaaaaa-1',
				at: '2026-06-02T14:00:00Z',
				type: 'checkin',
				eventId,
				parcianteId: ben,
				peones: 2,
				method: 'qr'
			},
			{ id: 'aaaaaaaa-2', at: '2026-06-02T14:01:00Z', type: 'turnStatus', turnId, status: 'done' },
			{
				id: 'aaaaaaaa-3',
				at: '2026-06-02T14:02:00Z',
				type: 'turnStatus',
				turnId,
				status: 'flooded'
			},
			{ id: 'x', type: 'checkin' }
		];
		const first = await applyMutations(db, 'mayordomo', batch);
		expect(first.applied).toBe(2);
		expect(first.rejected.map((r) => r.id)).toEqual(['aaaaaaaa-3', 'x']);
		const again = await applyMutations(db, 'mayordomo', batch.slice(0, 2));
		expect(again).toMatchObject({ applied: 0, skipped: 2 });

		const [turn] = await db.select().from(turns).where(eq(turns.id, turnId));
		expect(turn.status).toBe('done');
		const r = await roster(db, s, eventId);
		expect(r.find((x) => x.parcianteId === ben)?.provided).toBe(2);

		const viewer = await applyMutations(db, 'viewer', [
			{ id: 'bbbbbbbb-1', at: '2026-06-02T15:00:00Z', type: 'turnNotified', turnId }
		]);
		expect(viewer.rejected[0]?.reason).toBe('forbidden');
	});

	it('fills in the State Auditor certification from the ledger', async () => {
		const s = await requireSettings(db);
		await addTransaction(db, {
			date: '2025-12-15',
			kind: 'income',
			category: 'dues',
			description: 'Last year',
			amountCents: 10000,
			payee: '',
			reference: ''
		});
		await addTransaction(db, {
			date: '2026-02-01',
			kind: 'income',
			category: 'grants',
			description: 'Grant',
			amountCents: 2_000_000,
			payee: '',
			reference: ''
		});
		await addTransaction(db, {
			date: '2026-05-01',
			kind: 'expense',
			category: 'insurance',
			description: 'Policy',
			amountCents: 45000,
			payee: '',
			reference: ''
		});
		const cert = await certification(db, s, 2026);
		expect(cert.beginningCashCents).toBe(10000);
		expect(cert.totalRevenueCents).toBe(6500 + 500 + 2_000_000);
		expect(cert.tierRevenueCents).toBe(6500 + 500);
		expect(cert.tier).toBe(1);
		expect(cert.endingCashCents).toBe(10000 + cert.totalRevenueCents - 45000);
		expect(await cashBalance(db)).toBe(cert.endingCashCents);
	});

	it('tracks minutes and records-request deadlines', async () => {
		const s = await requireSettings(db);
		await createMeeting(db, {
			kind: 'regular',
			heldOn: '2026-06-01',
			startTime: '18:00',
			location: '',
			agenda: ''
		});
		await createRecordsRequest(db, {
			requesterName: 'Reporter',
			contact: '',
			receivedOn: '2026-06-05',
			description: 'Minutes'
		});
		const items = await complianceDeadlines(db, s, new Date('2026-06-09T18:00:00Z'));
		expect(items.map((i) => [i.kind, i.due, i.state])).toEqual([
			['ipraAck', '2026-06-10', 'soon'],
			['minutes', '2026-06-15', 'ok'],
			['ipraDecide', '2026-06-20', 'ok']
		]);
	});
});

describe('the demo acequia', () => {
	it('loads and produces a working dashboard', async () => {
		const demo = await openDatabase({ url: 'memory://' });
		try {
			const now = new Date('2026-07-15T18:00:00Z');
			await seedDemo(demo.db, now);
			const s = await requireSettings(demo.db);
			const d = await dashboard(demo.db, s, now);
			expect(d.totals.parciantes).toBe(14);
			expect(d.current).not.toBeNull();
			expect(d.next.length).toBeGreaterThan(0);
			expect(d.deadlines.length).toBeGreaterThan(0);
			const cert = await certification(demo.db, s, 2026);
			expect(cert.beginningCashCents).toBeGreaterThan(0);
			expect(cert.revenue.find((r) => r.category === 'grants')).toBeDefined();
		} finally {
			await demo.close();
		}
	});
});
