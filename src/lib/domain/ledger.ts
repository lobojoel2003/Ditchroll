export type LedgerKind = 'income' | 'expense';

export const INCOME_CATEGORIES = [
	'dues',
	'assessments',
	'fines',
	'grants',
	'capital_outlay',
	'interest',
	'donations',
	'other_income'
] as const;

export const EXPENSE_CATEGORIES = [
	'maintenance',
	'materials',
	'equipment',
	'mayordomo',
	'insurance',
	'legal',
	'professional',
	'administrative',
	'capital',
	'other_expense'
] as const;

export type IncomeCategory = (typeof INCOME_CATEGORIES)[number];
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type LedgerCategory = IncomeCategory | ExpenseCategory;

export function isCategory(kind: LedgerKind, category: string): boolean {
	return kind === 'income'
		? (INCOME_CATEGORIES as readonly string[]).includes(category)
		: (EXPENSE_CATEGORIES as readonly string[]).includes(category);
}

/** The ledger category a payment is posted to, from the kind of charge it mostly pays. */
export function categoryForChargeKind(kind: string): IncomeCategory {
	switch (kind) {
		case 'assessment':
			return 'assessments';
		case 'labor_fine':
			return 'fines';
		case 'dues':
			return 'dues';
		default:
			return 'other_income';
	}
}

export const PAYMENT_METHODS = ['cash', 'check', 'card', 'transfer', 'other'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const CHARGE_KINDS = ['dues', 'assessment', 'labor_fine', 'other'] as const;
export type ChargeKind = (typeof CHARGE_KINDS)[number];

export const ASSET_CATEGORIES = [
	'headgate',
	'diversion',
	'culvert',
	'pipe',
	'tool',
	'equipment',
	'vehicle',
	'land',
	'water_right',
	'other'
] as const;

export const ASSET_CONDITIONS = ['good', 'fair', 'poor', 'needs_repair'] as const;

export const OFFICER_TITLES = [
	'chair',
	'vice_chair',
	'secretary',
	'treasurer',
	'commissioner',
	'mayordomo'
] as const;

export const MEETING_KINDS = ['regular', 'special', 'annual', 'emergency'] as const;

export const RECORDS_STATUSES = [
	'received',
	'acknowledged',
	'fulfilled',
	'partially_fulfilled',
	'denied',
	'withdrawn'
] as const;

export const CLOSED_RECORDS_STATUSES = new Set([
	'fulfilled',
	'partially_fulfilled',
	'denied',
	'withdrawn'
]);

export interface AllocationCharge {
	kind: string;
	amountCents: number;
}

/**
 * Apply a payment to the oldest unpaid charges first (FIFO), so the ledger can
 * post it to the right revenue categories (dues, assessments, fines). Earlier
 * payments (`priorPaidCents`) are assumed to have settled the oldest charges.
 * Anything left over is a credit, `unappliedCents`.
 */
export function allocatePayment(
	chargesOldestFirst: AllocationCharge[],
	priorPaidCents: number,
	amountCents: number
): { byCategory: Map<IncomeCategory, number>; unappliedCents: number } {
	let prior = Math.max(0, priorPaidCents);
	let left = Math.max(0, amountCents);
	const byCategory = new Map<IncomeCategory, number>();
	for (const charge of chargesOldestFirst) {
		if (left <= 0) break;
		let open = Math.max(0, charge.amountCents);
		const settled = Math.min(open, prior);
		prior -= settled;
		open -= settled;
		if (open <= 0) continue;
		const applied = Math.min(open, left);
		left -= applied;
		const category = categoryForChargeKind(charge.kind);
		byCategory.set(category, (byCategory.get(category) ?? 0) + applied);
	}
	return { byCategory, unappliedCents: left };
}
