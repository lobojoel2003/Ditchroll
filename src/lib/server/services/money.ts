import { and, asc, desc, eq, gte, lte, lt, sql } from 'drizzle-orm';
import type { DB } from '../db';
import {
	charges,
	parciantes,
	payments,
	tracts,
	transactions,
	type Charge,
	type Payment,
	type Settings
} from '../db/schema';
import { duesFor, units, type UnitMode } from '../../domain/obligations';
import { allocatePayment, type LedgerKind } from '../../domain/ledger';
import { auditorTier, TIER_EXCLUDED_CATEGORIES, type AuditorTier } from '../../domain/compliance';
import { fiscalYearRange } from '../../domain/dates';
import { createTranslator, isLocale } from '../../i18n';

export interface PaymentInput {
	parcianteId: number;
	paidOn: string;
	amountCents: number;
	method: string;
	reference: string;
	note: string;
	userId: number | null;
}

/** Record a payment, give it the next receipt number, and post it to the ledger. */
export async function recordPayment(
	db: DB,
	input: PaymentInput,
	locale: 'es' | 'en' = 'es'
): Promise<Payment> {
	const { t } = createTranslator(locale);
	return db.transaction(async (tx) => {
		const [{ next }] = await tx
			.select({ next: sql<number>`coalesce(max(${payments.receiptNo}), 0) + 1`.mapWith(Number) })
			.from(payments);

		const openCharges = await tx
			.select({ kind: charges.kind, amountCents: charges.amountCents })
			.from(charges)
			.where(and(eq(charges.parcianteId, input.parcianteId), eq(charges.voided, false)))
			.orderBy(asc(charges.createdAt), asc(charges.id));
		const [{ prior }] = await tx
			.select({ prior: sql<number>`coalesce(sum(${payments.amountCents}), 0)`.mapWith(Number) })
			.from(payments)
			.where(and(eq(payments.parcianteId, input.parcianteId), eq(payments.voided, false)));

		const [payment] = await tx
			.insert(payments)
			.values({
				parcianteId: input.parcianteId,
				receiptNo: next,
				paidOn: input.paidOn,
				amountCents: input.amountCents,
				method: input.method,
				reference: input.reference,
				note: input.note,
				createdBy: input.userId
			})
			.returning();

		const [person] = await tx
			.select({ firstName: parciantes.firstName, lastName: parciantes.lastName })
			.from(parciantes)
			.where(eq(parciantes.id, input.parcianteId));
		const who = person ? `${person.firstName} ${person.lastName}` : '';

		const { byCategory, unappliedCents } = allocatePayment(openCharges, prior, input.amountCents);
		if (unappliedCents > 0) byCategory.set('dues', (byCategory.get('dues') ?? 0) + unappliedCents);
		for (const [category, amount] of byCategory) {
			if (amount <= 0) continue;
			await tx.insert(transactions).values({
				date: input.paidOn,
				kind: 'income',
				category,
				description: `${t('payment.receiptNo', { no: next })} — ${who}`,
				amountCents: amount,
				payee: who,
				reference: input.reference,
				paymentId: payment.id
			});
		}
		return payment;
	});
}

export async function voidPayment(db: DB, id: number): Promise<void> {
	await db.transaction(async (tx) => {
		await tx.update(payments).set({ voided: true }).where(eq(payments.id, id));
		await tx.update(transactions).set({ voided: true }).where(eq(transactions.paymentId, id));
	});
}

export async function getPayment(db: DB, id: number) {
	const [row] = await db
		.select({ payment: payments, parciante: parciantes })
		.from(payments)
		.innerJoin(parciantes, eq(parciantes.id, payments.parcianteId))
		.where(eq(payments.id, id));
	return row ?? null;
}

/** Balance on the account right after a given payment (by receipt order). */
export async function balanceAfterPayment(db: DB, payment: Payment): Promise<number> {
	const [c] = await db
		.select({ total: sql<number>`coalesce(sum(${charges.amountCents}), 0)`.mapWith(Number) })
		.from(charges)
		.where(
			and(
				eq(charges.parcianteId, payment.parcianteId),
				eq(charges.voided, false),
				lte(charges.createdAt, payment.createdAt)
			)
		);
	const [p] = await db
		.select({ total: sql<number>`coalesce(sum(${payments.amountCents}), 0)`.mapWith(Number) })
		.from(payments)
		.where(
			and(
				eq(payments.parcianteId, payment.parcianteId),
				eq(payments.voided, false),
				lte(payments.receiptNo, payment.receiptNo)
			)
		);
	return (c?.total ?? 0) - (p?.total ?? 0);
}

export interface ChargeInput {
	parcianteId: number;
	kind: string;
	year: number;
	description: string;
	amountCents: number;
	dueDate: string | null;
	cleaningEventId?: number | null;
}

export async function addCharge(db: DB, input: ChargeInput): Promise<Charge> {
	const [row] = await db.insert(charges).values(input).returning();
	return row;
}

export async function voidCharge(db: DB, id: number): Promise<void> {
	await db.update(charges).set({ voided: true }).where(eq(charges.id, id));
}

async function activeMembersWithTracts(db: DB) {
	const people = await db
		.select({ id: parciantes.id, locale: parciantes.locale })
		.from(parciantes)
		.where(eq(parciantes.active, true));
	const land = await db
		.select({ parcianteId: tracts.parcianteId, acres: tracts.acres, shares: tracts.shares })
		.from(tracts)
		.where(eq(tracts.active, true));
	return people.map((p) => ({ ...p, tracts: land.filter((t) => t.parcianteId === p.id) }));
}

/** Bill the year's dues to every active parciante with land. Already-billed members are skipped. */
export async function billAnnualDues(
	db: DB,
	s: Settings,
	year: number,
	dueDate: string | null
): Promise<{ count: number; totalCents: number }> {
	const members = await activeMembersWithTracts(db);
	const already = await db
		.select({ id: charges.parcianteId })
		.from(charges)
		.where(and(eq(charges.kind, 'dues'), eq(charges.year, year), eq(charges.voided, false)));
	const billed = new Set(already.map((r) => r.id));
	let count = 0;
	let totalCents = 0;
	const rule = {
		duesMode: s.duesMode as UnitMode,
		duesRateCents: s.duesRateCents,
		duesBaseCents: s.duesBaseCents
	};
	for (const m of members) {
		if (billed.has(m.id) || m.tracts.length === 0) continue;
		const amount = duesFor(m.tracts, rule);
		if (amount <= 0) continue;
		const { t } = createTranslator(isLocale(m.locale) ? m.locale : 'es');
		await db.insert(charges).values({
			parcianteId: m.id,
			kind: 'dues',
			year,
			description: t('dues.duesDescription', { year }),
			amountCents: amount,
			dueDate
		});
		count += 1;
		totalCents += amount;
	}
	return { count, totalCents };
}

export async function billAssessment(
	db: DB,
	input: {
		description: string;
		mode: UnitMode;
		rateCents: number;
		year: number;
		dueDate: string | null;
	}
): Promise<{ count: number; totalCents: number }> {
	const members = await activeMembersWithTracts(db);
	let count = 0;
	let totalCents = 0;
	for (const m of members) {
		if (m.tracts.length === 0) continue;
		const amount = Math.round(units(m.tracts, input.mode) * input.rateCents);
		if (amount <= 0) continue;
		await db.insert(charges).values({
			parcianteId: m.id,
			kind: 'assessment',
			year: input.year,
			description: input.description,
			amountCents: amount,
			dueDate: input.dueDate
		});
		count += 1;
		totalCents += amount;
	}
	return { count, totalCents };
}

export async function chargesSummaryByYear(db: DB, year: number) {
	return db
		.select({
			kind: charges.kind,
			total: sql<number>`coalesce(sum(${charges.amountCents}), 0)`.mapWith(Number),
			count: sql<number>`count(*)`.mapWith(Number)
		})
		.from(charges)
		.where(and(eq(charges.year, year), eq(charges.voided, false)))
		.groupBy(charges.kind);
}

export async function recentPayments(db: DB, limit = 6) {
	return db
		.select({
			id: payments.id,
			receiptNo: payments.receiptNo,
			paidOn: payments.paidOn,
			amountCents: payments.amountCents,
			method: payments.method,
			voided: payments.voided,
			parcianteId: parciantes.id,
			firstName: parciantes.firstName,
			lastName: parciantes.lastName
		})
		.from(payments)
		.innerJoin(parciantes, eq(parciantes.id, payments.parcianteId))
		.orderBy(desc(payments.receiptNo))
		.limit(limit);
}

export async function receiptRegister(db: DB) {
	return db
		.select({
			receiptNo: payments.receiptNo,
			paidOn: payments.paidOn,
			amountCents: payments.amountCents,
			method: payments.method,
			reference: payments.reference,
			voided: payments.voided,
			firstName: parciantes.firstName,
			lastName: parciantes.lastName
		})
		.from(payments)
		.innerJoin(parciantes, eq(parciantes.id, payments.parcianteId))
		.orderBy(asc(payments.receiptNo));
}

/* ---------------------------------------------------------------- ledger */

export interface TransactionInput {
	date: string;
	kind: LedgerKind;
	category: string;
	description: string;
	amountCents: number;
	payee: string;
	reference: string;
}

export async function addTransaction(db: DB, input: TransactionInput): Promise<void> {
	await db.insert(transactions).values(input);
}

export async function voidTransaction(db: DB, id: number): Promise<void> {
	await db.update(transactions).set({ voided: true }).where(eq(transactions.id, id));
}

export async function listTransactions(db: DB, from: string, to: string) {
	return db
		.select()
		.from(transactions)
		.where(and(gte(transactions.date, from), lte(transactions.date, to)))
		.orderBy(desc(transactions.date), desc(transactions.id));
}

export async function totalsByCategory(db: DB, from: string, to: string) {
	return db
		.select({
			kind: transactions.kind,
			category: transactions.category,
			total: sql<number>`coalesce(sum(${transactions.amountCents}), 0)`.mapWith(Number)
		})
		.from(transactions)
		.where(
			and(gte(transactions.date, from), lte(transactions.date, to), eq(transactions.voided, false))
		)
		.groupBy(transactions.kind, transactions.category);
}

/** Cash on hand from the ledger: income minus expenses, optionally before a date. */
export async function cashBalance(db: DB, before?: string): Promise<number> {
	const [row] = await db
		.select({
			total:
				sql<number>`coalesce(sum(case when ${transactions.kind} = 'income' then ${transactions.amountCents} else -${transactions.amountCents} end), 0)`.mapWith(
					Number
				)
		})
		.from(transactions)
		.where(and(eq(transactions.voided, false), before ? lt(transactions.date, before) : undefined));
	return row?.total ?? 0;
}

export interface Certification {
	fiscalYear: number;
	start: string;
	end: string;
	revenue: { category: string; cents: number }[];
	expenditures: { category: string; cents: number }[];
	totalRevenueCents: number;
	tierRevenueCents: number;
	totalExpenditureCents: number;
	beginningCashCents: number;
	endingCashCents: number;
	tier: AuditorTier;
}

export async function certification(
	db: DB,
	s: Settings,
	fiscalYear: number
): Promise<Certification> {
	const { start, end } = fiscalYearRange(fiscalYear, s.fiscalYearStartMonth);
	const rows = await totalsByCategory(db, start, end);
	const revenue = rows
		.filter((r) => r.kind === 'income')
		.map((r) => ({ category: r.category, cents: r.total }))
		.sort((a, b) => b.cents - a.cents);
	const expenditures = rows
		.filter((r) => r.kind === 'expense')
		.map((r) => ({ category: r.category, cents: r.total }))
		.sort((a, b) => b.cents - a.cents);
	const totalRevenueCents = revenue.reduce((a, r) => a + r.cents, 0);
	const tierRevenueCents = revenue
		.filter((r) => !TIER_EXCLUDED_CATEGORIES.has(r.category))
		.reduce((a, r) => a + r.cents, 0);
	const totalExpenditureCents = expenditures.reduce((a, r) => a + r.cents, 0);
	const beginningCashCents = await cashBalance(db, start);
	return {
		fiscalYear,
		start,
		end,
		revenue,
		expenditures,
		totalRevenueCents,
		tierRevenueCents,
		totalExpenditureCents,
		beginningCashCents,
		endingCashCents: beginningCashCents + totalRevenueCents - totalExpenditureCents,
		tier: auditorTier(tierRevenueCents, {
			tier1MaxCents: s.auditorTier1MaxCents,
			tier2MaxCents: s.auditorTier2MaxCents
		})
	};
}
