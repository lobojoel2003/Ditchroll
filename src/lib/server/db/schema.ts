import {
	boolean,
	date,
	doublePrecision,
	index,
	integer,
	jsonb,
	pgTable,
	serial,
	text,
	timestamp,
	uniqueIndex
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp('updated_at', { withTimezone: true }).notNull().defaultNow();

/** One row (id = 1): the acequia itself plus the rules its bylaws set. */
export const settings = pgTable('settings', {
	id: integer('id').primaryKey().default(1),
	acequiaName: text('acequia_name').notNull(),
	county: text('county').notNull().default(''),
	state: text('state').notNull().default('NM'),
	timezone: text('timezone').notNull().default('America/Denver'),
	defaultLocale: text('default_locale').notNull().default('es'),
	fiscalYearStartMonth: integer('fiscal_year_start_month').notNull().default(1),
	duesMode: text('dues_mode').notNull().default('per_acre'),
	duesRateCents: integer('dues_rate_cents').notNull().default(2500),
	duesBaseCents: integer('dues_base_cents').notNull().default(0),
	laborMode: text('labor_mode').notNull().default('per_acre'),
	laborRate: doublePrecision('labor_rate').notNull().default(1),
	laborMinimum: integer('labor_minimum').notNull().default(1),
	fineCentsPerPeon: integer('fine_cents_per_peon').notNull().default(5000),
	turnLeadMinutes: integer('turn_lead_minutes').notNull().default(60),
	turnMinMinutes: integer('turn_min_minutes').notNull().default(15),
	turnRoundingMinutes: integer('turn_rounding_minutes').notNull().default(5),
	auditorTier1MaxCents: integer('auditor_tier1_max_cents').notNull().default(1_000_000),
	auditorTier2MaxCents: integer('auditor_tier2_max_cents').notNull().default(5_000_000),
	holidays: text('holidays').notNull().default(''),
	smsSignature: text('sms_signature').notNull().default(''),
	updatedAt: updatedAt()
});

export const users = pgTable('users', {
	id: serial('id').primaryKey(),
	username: text('username').notNull().unique(),
	name: text('name').notNull(),
	passwordHash: text('password_hash').notNull(),
	role: text('role').notNull().default('viewer'),
	locale: text('locale'),
	active: boolean('active').notNull().default(true),
	createdAt: createdAt()
});

export const sessions = pgTable(
	'sessions',
	{
		id: text('id').primaryKey(),
		userId: integer('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		expiresAt: timestamp('expires_at', { withTimezone: true }).notNull()
	},
	(t) => [index('sessions_user_idx').on(t.userId)]
);

/** Parciantes: the members of the acequia. */
export const parciantes = pgTable(
	'parciantes',
	{
		id: serial('id').primaryKey(),
		firstName: text('first_name').notNull(),
		lastName: text('last_name').notNull(),
		phone: text('phone').notNull().default(''),
		email: text('email').notNull().default(''),
		address: text('address').notNull().default(''),
		locale: text('locale').notNull().default('es'),
		smsOptIn: boolean('sms_opt_in').notNull().default(true),
		active: boolean('active').notNull().default(true),
		notes: text('notes').notNull().default(''),
		token: text('token').notNull().unique(),
		createdAt: createdAt(),
		updatedAt: updatedAt()
	},
	(t) => [index('parciantes_name_idx').on(t.lastName, t.firstName)]
);

/** Tracts of irrigated land, each with its water right and headgate. */
export const tracts = pgTable(
	'tracts',
	{
		id: serial('id').primaryKey(),
		parcianteId: integer('parciante_id')
			.notNull()
			.references(() => parciantes.id, { onDelete: 'cascade' }),
		name: text('name').notNull(),
		acres: doublePrecision('acres').notNull().default(0),
		shares: doublePrecision('shares').notNull().default(1),
		waterRightFile: text('water_right_file').notNull().default(''),
		priorityDate: text('priority_date').notNull().default(''),
		headgate: text('headgate').notNull().default(''),
		sortOrder: integer('sort_order').notNull().default(0),
		active: boolean('active').notNull().default(true),
		notes: text('notes').notNull().default(''),
		createdAt: createdAt()
	},
	(t) => [index('tracts_parciante_idx').on(t.parcianteId)]
);

export const turnSchedules = pgTable('turn_schedules', {
	id: serial('id').primaryKey(),
	name: text('name').notNull(),
	startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
	cycleHours: doublePrecision('cycle_hours').notNull(),
	cycles: integer('cycles').notNull().default(1),
	supplyPercent: integer('supply_percent').notNull().default(100),
	basis: text('basis').notNull().default('acres'),
	status: text('status').notNull().default('draft'),
	notes: text('notes').notNull().default(''),
	createdAt: createdAt()
});

export const turns = pgTable(
	'turns',
	{
		id: serial('id').primaryKey(),
		scheduleId: integer('schedule_id')
			.notNull()
			.references(() => turnSchedules.id, { onDelete: 'cascade' }),
		tractId: integer('tract_id')
			.notNull()
			.references(() => tracts.id, { onDelete: 'cascade' }),
		parcianteId: integer('parciante_id')
			.notNull()
			.references(() => parciantes.id, { onDelete: 'cascade' }),
		cycle: integer('cycle').notNull().default(1),
		seq: integer('seq').notNull(),
		startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
		endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
		minutes: integer('minutes').notNull(),
		status: text('status').notNull().default('scheduled'),
		notifiedAt: timestamp('notified_at', { withTimezone: true }),
		note: text('note').notNull().default('')
	},
	(t) => [
		index('turns_schedule_idx').on(t.scheduleId, t.startsAt),
		index('turns_starts_idx').on(t.startsAt)
	]
);

/** La limpia: the spring ditch cleaning and other work days. */
export const cleaningEvents = pgTable('cleaning_events', {
	id: serial('id').primaryKey(),
	name: text('name').notNull(),
	date: date('date', { mode: 'string' }).notNull(),
	meetTime: text('meet_time').notNull().default('07:00'),
	location: text('location').notNull().default(''),
	status: text('status').notNull().default('open'),
	finesAssessedAt: timestamp('fines_assessed_at', { withTimezone: true }),
	notes: text('notes').notNull().default(''),
	createdAt: createdAt()
});

export const attendance = pgTable(
	'attendance',
	{
		id: serial('id').primaryKey(),
		eventId: integer('event_id')
			.notNull()
			.references(() => cleaningEvents.id, { onDelete: 'cascade' }),
		parcianteId: integer('parciante_id')
			.notNull()
			.references(() => parciantes.id, { onDelete: 'cascade' }),
		peones: integer('peones').notNull().default(1),
		method: text('method').notNull().default('manual'),
		checkedInAt: timestamp('checked_in_at', { withTimezone: true }).notNull().defaultNow(),
		clientId: text('client_id')
	},
	(t) => [uniqueIndex('attendance_event_parciante_uq').on(t.eventId, t.parcianteId)]
);

/** What a parciante owes: dues, special assessments, labor fines. */
export const charges = pgTable(
	'charges',
	{
		id: serial('id').primaryKey(),
		parcianteId: integer('parciante_id')
			.notNull()
			.references(() => parciantes.id, { onDelete: 'cascade' }),
		kind: text('kind').notNull(),
		year: integer('year').notNull(),
		description: text('description').notNull(),
		amountCents: integer('amount_cents').notNull(),
		dueDate: date('due_date', { mode: 'string' }),
		cleaningEventId: integer('cleaning_event_id').references(() => cleaningEvents.id, {
			onDelete: 'set null'
		}),
		voided: boolean('voided').notNull().default(false),
		createdAt: createdAt()
	},
	(t) => [index('charges_parciante_idx').on(t.parcianteId), index('charges_year_idx').on(t.year)]
);

/** Money received from a parciante, each with a numbered receipt. */
export const payments = pgTable(
	'payments',
	{
		id: serial('id').primaryKey(),
		parcianteId: integer('parciante_id')
			.notNull()
			.references(() => parciantes.id, { onDelete: 'restrict' }),
		receiptNo: integer('receipt_no').notNull().unique(),
		paidOn: date('paid_on', { mode: 'string' }).notNull(),
		amountCents: integer('amount_cents').notNull(),
		method: text('method').notNull().default('cash'),
		reference: text('reference').notNull().default(''),
		note: text('note').notNull().default(''),
		createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
		voided: boolean('voided').notNull().default(false),
		createdAt: createdAt()
	},
	(t) => [index('payments_parciante_idx').on(t.parcianteId)]
);

/** The general ledger: every dollar in and out of the acequia. */
export const transactions = pgTable(
	'transactions',
	{
		id: serial('id').primaryKey(),
		date: date('date', { mode: 'string' }).notNull(),
		kind: text('kind').notNull(),
		category: text('category').notNull(),
		description: text('description').notNull(),
		amountCents: integer('amount_cents').notNull(),
		payee: text('payee').notNull().default(''),
		reference: text('reference').notNull().default(''),
		paymentId: integer('payment_id').references(() => payments.id, { onDelete: 'cascade' }),
		voided: boolean('voided').notNull().default(false),
		createdAt: createdAt()
	},
	(t) => [
		index('transactions_date_idx').on(t.date),
		index('transactions_payment_idx').on(t.paymentId)
	]
);

/** Commissioners, mayordomo and other officers, for roll-call votes. */
export const officers = pgTable('officers', {
	id: serial('id').primaryKey(),
	name: text('name').notNull(),
	title: text('title').notNull().default('commissioner'),
	termStart: date('term_start', { mode: 'string' }),
	termEnd: date('term_end', { mode: 'string' }),
	active: boolean('active').notNull().default(true),
	sortOrder: integer('sort_order').notNull().default(0)
});

export type VoteValue = 'yes' | 'no' | 'abstain' | 'absent';

export const meetings = pgTable('meetings', {
	id: serial('id').primaryKey(),
	kind: text('kind').notNull().default('regular'),
	heldOn: date('held_on', { mode: 'string' }).notNull(),
	startTime: text('start_time').notNull().default('18:00'),
	location: text('location').notNull().default(''),
	agenda: text('agenda').notNull().default(''),
	presentOfficerIds: jsonb('present_officer_ids').$type<number[]>().notNull().default([]),
	publicAttendees: text('public_attendees').notNull().default(''),
	minutes: text('minutes').notNull().default(''),
	status: text('status').notNull().default('scheduled'),
	draftReadyOn: date('draft_ready_on', { mode: 'string' }),
	approvedOn: date('approved_on', { mode: 'string' }),
	createdAt: createdAt()
});

export const motions = pgTable('motions', {
	id: serial('id').primaryKey(),
	meetingId: integer('meeting_id')
		.notNull()
		.references(() => meetings.id, { onDelete: 'cascade' }),
	seq: integer('seq').notNull(),
	text: text('text').notNull(),
	movedBy: integer('moved_by').references(() => officers.id, { onDelete: 'set null' }),
	secondedBy: integer('seconded_by').references(() => officers.id, { onDelete: 'set null' }),
	votes: jsonb('votes').$type<Record<string, VoteValue>>().notNull().default({})
});

/** Requests under the Inspection of Public Records Act. */
export const recordsRequests = pgTable('records_requests', {
	id: serial('id').primaryKey(),
	requesterName: text('requester_name').notNull(),
	contact: text('contact').notNull().default(''),
	receivedOn: date('received_on', { mode: 'string' }).notNull(),
	description: text('description').notNull(),
	status: text('status').notNull().default('received'),
	acknowledgedOn: date('acknowledged_on', { mode: 'string' }),
	closedOn: date('closed_on', { mode: 'string' }),
	responseNotes: text('response_notes').notNull().default(''),
	createdAt: createdAt()
});

export const assets = pgTable('assets', {
	id: serial('id').primaryKey(),
	name: text('name').notNull(),
	category: text('category').notNull().default('other'),
	location: text('location').notNull().default(''),
	acquiredOn: date('acquired_on', { mode: 'string' }),
	costCents: integer('cost_cents'),
	condition: text('condition').notNull().default('good'),
	notes: text('notes').notNull().default(''),
	active: boolean('active').notNull().default(true),
	createdAt: createdAt()
});

export const smsOutbox = pgTable(
	'sms_outbox',
	{
		id: serial('id').primaryKey(),
		to: text('to').notNull(),
		body: text('body').notNull(),
		kind: text('kind').notNull(),
		parcianteId: integer('parciante_id').references(() => parciantes.id, {
			onDelete: 'set null'
		}),
		turnId: integer('turn_id').references(() => turns.id, { onDelete: 'set null' }),
		status: text('status').notNull().default('queued'),
		provider: text('provider').notNull().default(''),
		providerId: text('provider_id').notNull().default(''),
		error: text('error').notNull().default(''),
		createdAt: createdAt(),
		sentAt: timestamp('sent_at', { withTimezone: true })
	},
	(t) => [index('sms_outbox_created_idx').on(t.createdAt)]
);

/** Offline mutations already applied, so a retried sync is a no-op. */
export const syncReceipts = pgTable('sync_receipts', {
	clientId: text('client_id').primaryKey(),
	appliedAt: timestamp('applied_at', { withTimezone: true }).notNull().defaultNow()
});

export const parciantesRelations = relations(parciantes, ({ many }) => ({
	tracts: many(tracts),
	charges: many(charges),
	payments: many(payments),
	attendance: many(attendance)
}));

export const tractsRelations = relations(tracts, ({ one }) => ({
	parciante: one(parciantes, { fields: [tracts.parcianteId], references: [parciantes.id] })
}));

export const chargesRelations = relations(charges, ({ one }) => ({
	parciante: one(parciantes, { fields: [charges.parcianteId], references: [parciantes.id] })
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
	parciante: one(parciantes, { fields: [payments.parcianteId], references: [parciantes.id] })
}));

export const attendanceRelations = relations(attendance, ({ one }) => ({
	parciante: one(parciantes, { fields: [attendance.parcianteId], references: [parciantes.id] }),
	event: one(cleaningEvents, { fields: [attendance.eventId], references: [cleaningEvents.id] })
}));

export const turnsRelations = relations(turns, ({ one }) => ({
	schedule: one(turnSchedules, { fields: [turns.scheduleId], references: [turnSchedules.id] }),
	tract: one(tracts, { fields: [turns.tractId], references: [tracts.id] }),
	parciante: one(parciantes, { fields: [turns.parcianteId], references: [parciantes.id] })
}));

export const meetingsRelations = relations(meetings, ({ many }) => ({
	motions: many(motions)
}));

export const motionsRelations = relations(motions, ({ one }) => ({
	meeting: one(meetings, { fields: [motions.meetingId], references: [meetings.id] })
}));

export type Settings = typeof settings.$inferSelect;
export type User = typeof users.$inferSelect;
export type Parciante = typeof parciantes.$inferSelect;
export type Tract = typeof tracts.$inferSelect;
export type TurnSchedule = typeof turnSchedules.$inferSelect;
export type Turn = typeof turns.$inferSelect;
export type CleaningEvent = typeof cleaningEvents.$inferSelect;
export type Attendance = typeof attendance.$inferSelect;
export type Charge = typeof charges.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type Officer = typeof officers.$inferSelect;
export type Meeting = typeof meetings.$inferSelect;
export type Motion = typeof motions.$inferSelect;
export type RecordsRequest = typeof recordsRequests.$inferSelect;
export type Asset = typeof assets.$inferSelect;
export type SmsMessage = typeof smsOutbox.$inferSelect;
