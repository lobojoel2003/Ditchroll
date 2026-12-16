/**
 * Dues and labor obligations, computed from a parciante's tracts and the rules
 * the bylaws set (per acre, per tract, or per water-right share).
 */

export type UnitMode = 'per_acre' | 'per_tract' | 'per_share';

export const UNIT_MODES: UnitMode[] = ['per_acre', 'per_tract', 'per_share'];

export interface TractMeasure {
	acres: number;
	shares: number;
	active?: boolean;
}

export function units(tracts: TractMeasure[], mode: UnitMode): number {
	const active = tracts.filter((t) => t.active !== false);
	switch (mode) {
		case 'per_tract':
			return active.length;
		case 'per_share':
			return active.reduce((sum, t) => sum + (t.shares || 0), 0);
		case 'per_acre':
		default:
			return active.reduce((sum, t) => sum + (t.acres || 0), 0);
	}
}

export interface DuesRule {
	duesMode: UnitMode;
	duesRateCents: number;
	duesBaseCents: number;
}

/** Annual dues in cents. A member with no active tract owes nothing. */
export function duesFor(tracts: TractMeasure[], rule: DuesRule): number {
	const active = tracts.filter((t) => t.active !== false);
	if (active.length === 0) return 0;
	return Math.round(units(active, rule.duesMode) * rule.duesRateCents) + rule.duesBaseCents;
}

export interface LaborRule {
	laborMode: UnitMode;
	laborRate: number;
	laborMinimum: number;
}

/** Peones (worker-days) owed at the cleaning. Rounded up, never below the minimum. */
export function laborOwed(tracts: TractMeasure[], rule: LaborRule): number {
	const active = tracts.filter((t) => t.active !== false);
	if (active.length === 0) return 0;
	const raw = units(active, rule.laborMode) * rule.laborRate;
	const owed = Math.ceil(raw - 1e-9);
	return Math.max(rule.laborMinimum, owed);
}

/** The fine for labor not provided, as the bylaws set it per missing peón. */
export function laborFine(owed: number, provided: number, fineCentsPerPeon: number): number {
	const missing = Math.max(0, owed - Math.max(0, provided));
	return missing * fineCentsPerPeon;
}

export function balanceCents(
	charges: { amountCents: number; voided?: boolean }[],
	payments: { amountCents: number; voided?: boolean }[]
): number {
	const owed = charges.filter((c) => !c.voided).reduce((s, c) => s + c.amountCents, 0);
	const paid = payments.filter((p) => !p.voided).reduce((s, p) => s + p.amountCents, 0);
	return owed - paid;
}
