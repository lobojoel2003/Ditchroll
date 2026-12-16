/**
 * A sample acequia for demos, screenshots and end-to-end tests. Every name in
 * it is invented. Dates are relative to "now" so the demo always looks current.
 */
import { eq } from 'drizzle-orm';
import type { DB } from './db';
import { officers, recordsRequests, settings, users } from './db/schema';
import { hashPassword } from './auth';
import { addDays, todayIn, zonedTimeToUtc } from '../domain/dates';
import { createParciante, createTract } from './services/roll';
import { addTransaction, billAnnualDues, billAssessment, recordPayment } from './services/money';
import { createSchedule, setScheduleStatus } from './services/turns';
import { assessFines, checkIn, createEvent } from './services/cleaning';
import {
	addMotion,
	createAsset,
	createMeeting,
	createRecordsRequest,
	updateMeeting
} from './services/governance';
import { requireSettings } from './services/settings';

export const DEMO_PASSWORD = 'acequia-demo';
export const DEMO_USERS = { admin: 'comision', mayordomo: 'mayordomo' } as const;

const PEOPLE: {
	first: string;
	last: string;
	phone: string;
	locale: 'es' | 'en';
	tracts: {
		name: string;
		acres: number;
		shares: number;
		file: string;
		priority: string;
		gate: string;
	}[];
}[] = [
	{
		first: 'Eloy',
		last: 'Martínez',
		phone: '505-555-0101',
		locale: 'es',
		tracts: [
			{
				name: 'La Vega de Arriba',
				acres: 3.5,
				shares: 3.5,
				file: 'Subfile 1.01',
				priority: '1712',
				gate: 'Compuerta 1'
			},
			{
				name: 'El Huerto',
				acres: 0.75,
				shares: 0.75,
				file: 'Subfile 1.02',
				priority: '1712',
				gate: 'Compuerta 1'
			}
		]
	},
	{
		first: 'Rosa',
		last: 'Archuleta',
		phone: '505-555-0102',
		locale: 'es',
		tracts: [
			{
				name: 'Los Alfalfares',
				acres: 5.2,
				shares: 5,
				file: 'Subfile 1.03',
				priority: '1712',
				gate: 'Compuerta 2'
			}
		]
	},
	{
		first: 'Margaret',
		last: 'Lucero',
		phone: '505-555-0103',
		locale: 'en',
		tracts: [
			{
				name: 'Orchard by the Church',
				acres: 1.8,
				shares: 2,
				file: 'Subfile 1.04',
				priority: '1750',
				gate: 'Compuerta 2'
			}
		]
	},
	{
		first: 'Juan',
		last: 'Jaramillo',
		phone: '505-555-0104',
		locale: 'es',
		tracts: [
			{
				name: 'El Bosque',
				acres: 2.4,
				shares: 2.5,
				file: 'Subfile 1.05',
				priority: '1750',
				gate: 'Compuerta 3'
			}
		]
	},
	{
		first: 'Celestina',
		last: 'Trujillo',
		phone: '505-555-0105',
		locale: 'es',
		tracts: [
			{
				name: 'La Joya',
				acres: 4.1,
				shares: 4,
				file: 'Subfile 1.06',
				priority: '1750',
				gate: 'Compuerta 3'
			}
		]
	},
	{
		first: 'Ben',
		last: 'Romero',
		phone: '505-555-0106',
		locale: 'en',
		tracts: [
			{
				name: 'Upper Pasture',
				acres: 6,
				shares: 6,
				file: 'Subfile 1.07',
				priority: '1801',
				gate: 'Compuerta 4'
			}
		]
	},
	{
		first: 'Fidel',
		last: 'Maestas',
		phone: '505-555-0107',
		locale: 'es',
		tracts: [
			{
				name: 'El Chile',
				acres: 0.6,
				shares: 0.5,
				file: 'Subfile 1.08',
				priority: '1801',
				gate: 'Compuerta 4'
			}
		]
	},
	{
		first: 'Ana',
		last: 'Vigil',
		phone: '505-555-0108',
		locale: 'es',
		tracts: [
			{
				name: 'La Loma',
				acres: 2.9,
				shares: 3,
				file: 'Subfile 1.09',
				priority: '1801',
				gate: 'Compuerta 5'
			}
		]
	},
	{
		first: 'David',
		last: 'Sandoval',
		phone: '505-555-0109',
		locale: 'en',
		tracts: [
			{
				name: 'Cottonwood Field',
				acres: 3.3,
				shares: 3,
				file: 'Subfile 1.10',
				priority: '1850',
				gate: 'Compuerta 5'
			}
		]
	},
	{
		first: 'Lorenzo',
		last: 'Quintana',
		phone: '505-555-0110',
		locale: 'es',
		tracts: [
			{
				name: 'El Llano',
				acres: 4.7,
				shares: 4.5,
				file: 'Subfile 1.11',
				priority: '1850',
				gate: 'Compuerta 6'
			}
		]
	},
	{
		first: 'Josefina',
		last: 'Córdova',
		phone: '505-555-0111',
		locale: 'es',
		tracts: [
			{
				name: 'Las Milpas',
				acres: 1.2,
				shares: 1,
				file: 'Subfile 1.12',
				priority: '1850',
				gate: 'Compuerta 6'
			}
		]
	},
	{
		first: 'Pete',
		last: 'Montoya',
		phone: '505-555-0112',
		locale: 'en',
		tracts: [
			{
				name: 'South Hayfield',
				acres: 5.5,
				shares: 5.5,
				file: 'Subfile 1.13',
				priority: '1890',
				gate: 'Compuerta 7'
			}
		]
	},
	{
		first: 'Carmen',
		last: 'Espinoza',
		phone: '505-555-0113',
		locale: 'es',
		tracts: [
			{
				name: 'El Jardín',
				acres: 0.4,
				shares: 0.5,
				file: 'Subfile 1.14',
				priority: '1890',
				gate: 'Compuerta 7'
			}
		]
	},
	{
		first: 'Tomás',
		last: 'Gallegos',
		phone: '',
		locale: 'es',
		tracts: [
			{
				name: 'La Cañada',
				acres: 2.2,
				shares: 2,
				file: 'Subfile 1.15',
				priority: '1890',
				gate: 'Compuerta 8'
			}
		]
	}
];

export async function isEmpty(db: DB): Promise<boolean> {
	const [u] = await db.select({ id: users.id }).from(users).limit(1);
	return !u;
}

export async function seedDemo(db: DB, now = new Date()): Promise<void> {
	const tz = 'America/Denver';
	const today = todayIn(tz, now);
	const year = Number(today.slice(0, 4));

	await db
		.insert(settings)
		.values({
			id: 1,
			acequiaName: 'Acequia de Muestra',
			county: 'Río Arriba',
			state: 'NM',
			timezone: tz,
			defaultLocale: 'es',
			duesMode: 'per_acre',
			duesRateCents: 2500,
			duesBaseCents: 1000,
			laborMode: 'per_acre',
			laborRate: 0.5,
			laborMinimum: 1,
			fineCentsPerPeon: 6000,
			smsSignature: 'Acequia de Muestra',
			holidays: [`${year}-01-01`, `${year}-07-04`, `${year}-11-26`, `${year}-12-25`].join(', ')
		})
		.onConflictDoNothing();
	const s = await requireSettings(db);

	const passwordHash = await hashPassword(DEMO_PASSWORD);
	const [admin] = await db
		.insert(users)
		.values([
			{
				username: DEMO_USERS.admin,
				name: 'Gloria Archuleta',
				passwordHash,
				role: 'admin',
				locale: 'es'
			},
			{
				username: DEMO_USERS.mayordomo,
				name: 'Ramón Vigil',
				passwordHash,
				role: 'mayordomo',
				locale: 'es'
			},
			{ username: 'tesorera', name: 'Linda Ortiz', passwordHash, role: 'treasurer', locale: 'en' }
		])
		.returning({ id: users.id });

	const officerRows = await db
		.insert(officers)
		.values([
			{ name: 'Gloria Archuleta', title: 'chair', termEnd: `${year + 1}-12-31`, sortOrder: 0 },
			{ name: 'Manuel Ortega', title: 'secretary', termEnd: `${year + 1}-12-31`, sortOrder: 1 },
			{ name: 'Linda Ortiz', title: 'treasurer', termEnd: `${year}-12-31`, sortOrder: 2 },
			{ name: 'Ramón Vigil', title: 'mayordomo', termEnd: `${year}-12-31`, sortOrder: 3 }
		])
		.returning({ id: officers.id });
	const [chair, secretary, treasurer] = officerRows.map((o) => o.id);

	const ids: number[] = [];
	let order = 10;
	for (const p of PEOPLE) {
		const created = await createParciante(db, {
			firstName: p.first,
			lastName: p.last,
			phone: p.phone,
			email: '',
			address: '',
			locale: p.locale,
			smsOptIn: Boolean(p.phone),
			notes: ''
		});
		ids.push(created.id);
		for (const t of p.tracts) {
			await createTract(db, created.id, {
				name: t.name,
				acres: t.acres,
				shares: t.shares,
				waterRightFile: t.file,
				priorityDate: t.priority,
				headgate: t.gate,
				sortOrder: order,
				notes: '',
				active: true
			});
			order += 10;
		}
	}

	// Money: last year's fines from the spring cleaning, this year's dues and a headgate assessment.
	const spring = await createEvent(db, {
		name: `Limpia de primavera ${year}`,
		date: `${year}-03-21`,
		meetTime: '07:00',
		location: 'La presa',
		notes: ''
	});
	const springAttendance = [0, 1, 2, 3, 4, 5, 7, 8, 9, 11];
	for (const n of springAttendance) {
		await checkIn(db, {
			eventId: spring,
			parcianteId: ids[n],
			peones: n === 5 ? 2 : n === 1 ? 2 : 1,
			method: n % 3 ? 'qr' : 'manual',
			at: new Date(`${year}-03-21T13:${String(10 + n).padStart(2, '0')}:00Z`)
		});
	}
	await assessFines(db, s, spring);

	await billAnnualDues(db, s, year, `${year}-04-30`);
	await billAssessment(db, {
		description: `Compuerta nueva en la presa ${year}`,
		mode: 'per_share',
		rateCents: 1200,
		year,
		dueDate: `${year}-09-30`
	});

	const paid = [0, 1, 2, 4, 5, 7, 9, 11];
	let day = 0;
	for (const n of paid) {
		const balance = PEOPLE[n].tracts.reduce((a, t) => a + t.acres, 0) * 2500 + 1000;
		await recordPayment(
			db,
			{
				parcianteId: ids[n],
				paidOn: addDays(`${year}-04-01`, day),
				amountCents: Math.round(balance),
				method: n % 2 ? 'check' : 'cash',
				reference: n % 2 ? String(1040 + n) : '',
				note: '',
				userId: admin.id
			},
			PEOPLE[n].locale
		);
		day += 6;
	}
	await recordPayment(
		db,
		{
			parcianteId: ids[3],
			paidOn: addDays(today, -3),
			amountCents: 4000,
			method: 'cash',
			reference: '',
			note: 'Abono',
			userId: admin.id
		},
		'es'
	);

	// Last year's books, so there is cash carried into this year.
	const lastYear: [string, 'income' | 'expense', string, string, number, string][] = [
		[`${year - 1}-04-15`, 'income', 'dues', `Cuotas ${year - 1}`, 192000, 'Parciantes'],
		[
			`${year - 1}-05-01`,
			'income',
			'assessments',
			`Cuota especial ${year - 1}`,
			60000,
			'Parciantes'
		],
		[
			`${year - 1}-09-10`,
			'expense',
			'maintenance',
			'Reparación del desagüe',
			65000,
			'Excavaciones Gallegos'
		],
		[
			`${year - 1}-12-01`,
			'expense',
			'insurance',
			'Póliza de responsabilidad civil',
			45500,
			'NM Association of Counties'
		]
	];
	for (const [date, kind, category, description, amountCents, payee] of lastYear) {
		await addTransaction(db, {
			date,
			kind,
			category,
			description,
			amountCents,
			payee,
			reference: ''
		});
	}

	const expenses: [string, string, string, number, string][] = [
		[
			`${year}-01-15`,
			'insurance',
			'Póliza de responsabilidad civil',
			48000,
			'NM Association of Counties'
		],
		[
			`${year}-03-18`,
			'materials',
			'Cemento y varilla para la presa',
			31275,
			'Ferretería del Valle'
		],
		[`${year}-03-21`, 'administrative', 'Comida para la limpia', 8650, 'Tienda La Cuesta'],
		[`${year}-05-31`, 'mayordomo', 'Pago del mayordomo — mayo', 35000, 'Ramón Vigil'],
		[`${year}-06-30`, 'mayordomo', 'Pago del mayordomo — junio', 35000, 'Ramón Vigil'],
		[`${year}-07-31`, 'mayordomo', 'Pago del mayordomo — julio', 35000, 'Ramón Vigil'],
		[
			`${year}-08-12`,
			'maintenance',
			'Retroexcavadora para limpiar el desarenador',
			42500,
			'Excavaciones Gallegos'
		],
		[
			`${year}-10-05`,
			'professional',
			'Preparación del informe anual',
			35000,
			'Contadora independiente'
		]
	];
	for (const [date, category, description, amountCents, payee] of expenses) {
		if (date > today) continue;
		await addTransaction(db, {
			date,
			kind: 'expense',
			category,
			description,
			amountCents,
			payee,
			reference: ''
		});
	}
	await addTransaction(db, {
		date: `${year}-02-10`,
		kind: 'income',
		category: 'grants',
		description: 'Fondo de infraestructura para acequias — diseño de la compuerta',
		amountCents: 250000,
		payee: 'Interstate Stream Commission',
		reference: 'ACDIF'
	});
	await addTransaction(db, {
		date: `${year}-06-30`,
		kind: 'income',
		category: 'interest',
		description: 'Intereses de la cuenta',
		amountCents: 412,
		payee: 'Banco',
		reference: ''
	});

	// Water: a dry-year rotation that started yesterday morning, published.
	const startsAt = zonedTimeToUtc(addDays(today, -1), '06:00', tz);
	const { id: scheduleId } = await createSchedule(db, s, {
		name: 'Rotación semanal — año seco',
		startsAt,
		cycleHours: 168,
		cycles: 2,
		supplyPercent: 75,
		basis: 'shares',
		notes: 'El río lleva poca agua: 75% del repartimiento normal.'
	});
	await setScheduleStatus(db, scheduleId, 'published');

	// A work day open for sign-in today, with a few people already scanned in.
	const workday = await createEvent(db, {
		name: 'Día de trabajo en la presa',
		date: today,
		meetTime: '08:00',
		location: 'Compuerta 1',
		notes: ''
	});
	for (const n of [0, 2, 5, 9]) {
		await checkIn(db, {
			eventId: workday,
			parcianteId: ids[n],
			peones: 1,
			method: 'qr',
			at: new Date(now.getTime() - (40 - n) * 60_000)
		});
	}

	// Governance.
	const approved = await createMeeting(db, {
		kind: 'regular',
		heldOn: addDays(today, -40),
		startTime: '18:30',
		location: 'Sala de la capilla',
		agenda:
			'Informe del mayordomo\nInforme de la tesorera\nCompuerta nueva en la presa\nAsuntos varios'
	});
	await updateMeeting(db, approved, {
		presentOfficerIds: [chair, secretary, treasurer],
		publicAttendees: 'Eloy Martínez, Rosa Archuleta, Ben Romero',
		minutes:
			'El mayordomo informó que el desarenador quedó limpio. La tesorera presentó el estado de cuentas. Se discutió la compuerta nueva y el fondo del estado.',
		status: 'approved',
		draftReadyOn: addDays(today, -35),
		approvedOn: addDays(today, -10)
	});
	await addMotion(db, approved, {
		text: 'Aprobar la cuota especial de $12 por derecho para la compuerta nueva.',
		movedBy: treasurer,
		secondedBy: secretary,
		votes: { [chair]: 'yes', [secretary]: 'yes', [treasurer]: 'yes' }
	});
	await addMotion(db, approved, {
		text: 'Contratar la retroexcavadora por un día para el desarenador.',
		movedBy: chair,
		secondedBy: treasurer,
		votes: { [chair]: 'yes', [secretary]: 'no', [treasurer]: 'yes' }
	});

	const recent = await createMeeting(db, {
		kind: 'regular',
		heldOn: addDays(today, -6),
		startTime: '18:30',
		location: 'Sala de la capilla',
		agenda: 'Horario de turnos para el año seco\nInforme anual para el Auditor del Estado'
	});
	await updateMeeting(db, recent, { presentOfficerIds: [chair, secretary], minutes: '' });
	await addMotion(db, recent, {
		text: 'Reducir los turnos al 75% mientras el río lleve poca agua.',
		movedBy: chair,
		secondedBy: secretary,
		votes: { [chair]: 'yes', [secretary]: 'yes', [treasurer]: 'absent' }
	});
	await createMeeting(db, {
		kind: 'annual',
		heldOn: addDays(today, 24),
		startTime: '10:00',
		location: 'Sala de la capilla',
		agenda: 'Elección de comisionados\nPresupuesto del año\nLimpia de primavera'
	});

	await createRecordsRequest(db, {
		requesterName: 'Periódico del Norte',
		contact: 'news@example.org',
		receivedOn: addDays(today, -2),
		description: 'Actas de las juntas de este año y el presupuesto aprobado.'
	});
	await createRecordsRequest(db, {
		requesterName: 'Eloy Martínez',
		contact: '505-555-0101',
		receivedOn: addDays(today, -30),
		description: 'Lista de derechos de agua del padrón.'
	});
	const [fulfilled] = await db
		.select({ id: recordsRequests.id })
		.from(recordsRequests)
		.where(eq(recordsRequests.requesterName, 'Eloy Martínez'));
	await db
		.update(recordsRequests)
		.set({
			status: 'fulfilled',
			acknowledgedOn: addDays(today, -29),
			closedOn: addDays(today, -25),
			responseNotes: 'Se entregó copia del padrón.'
		})
		.where(eq(recordsRequests.id, fulfilled.id));

	await createAsset(db, {
		name: 'Compuerta principal de la presa',
		category: 'headgate',
		location: 'La presa',
		acquiredOn: '1998-05-01',
		costCents: 850000,
		condition: 'needs_repair',
		notes: 'Se va a reemplazar con la cuota especial.'
	});
	await createAsset(db, {
		name: 'Presa de piedra y troncos',
		category: 'diversion',
		location: 'Río',
		acquiredOn: null,
		costCents: null,
		condition: 'fair',
		notes: ''
	});
	await createAsset(db, {
		name: 'Alcantarilla bajo el camino del condado',
		category: 'culvert',
		location: 'Camino 41',
		acquiredOn: '2011-08-15',
		costCents: 230000,
		condition: 'good',
		notes: ''
	});
	await createAsset(db, {
		name: '12 palas y 6 talaches',
		category: 'tool',
		location: 'Casa del mayordomo',
		acquiredOn: `${year - 2}-03-01`,
		costCents: 54000,
		condition: 'good',
		notes: ''
	});
	await createAsset(db, {
		name: 'Derecho de vía de la acequia madre',
		category: 'land',
		location: '',
		acquiredOn: null,
		costCents: null,
		condition: 'good',
		notes: 'Servidumbre histórica.'
	});
}
