/**
 * Public-body compliance for New Mexico acequias: draft minutes under the Open
 * Meetings Act, Inspection of Public Records Act deadlines, and the State
 * Auditor's tiered reporting. The thresholds are settings, because the rules
 * change; check them against the current statutes and 2.2.2.16 NMAC each year.
 */
import { addDays, addWorkingDays, daysBetween } from './dates';

/** Draft minutes are due within 10 working days of the meeting. */
export const MINUTES_DRAFT_WORKING_DAYS = 10;
/** IPRA: written response within 3 business days if records are not available at once. */
export const IPRA_ACK_BUSINESS_DAYS = 3;
/** IPRA: records produced, or the request denied, within 15 calendar days. */
export const IPRA_DECISION_CALENDAR_DAYS = 15;

export type DeadlineState = 'done' | 'ok' | 'soon' | 'due' | 'overdue';

export function deadlineState(
	dueIso: string,
	todayIso: string,
	doneIso?: string | null,
	soonDays = 3
): DeadlineState {
	if (doneIso) return 'done';
	const left = daysBetween(todayIso, dueIso);
	if (left < 0) return 'overdue';
	if (left === 0) return 'due';
	if (left <= soonDays) return 'soon';
	return 'ok';
}

export function minutesDraftDue(meetingIso: string, holidays: Set<string>): string {
	return addWorkingDays(meetingIso, MINUTES_DRAFT_WORKING_DAYS, holidays);
}

export function ipraDeadlines(
	receivedIso: string,
	holidays: Set<string>
): { acknowledge: string; decide: string } {
	return {
		acknowledge: addWorkingDays(receivedIso, IPRA_ACK_BUSINESS_DAYS, holidays),
		decide: addDays(receivedIso, IPRA_DECISION_CALENDAR_DAYS)
	};
}

export type AuditorTier = 1 | 2 | 3;

export interface TierThresholds {
	tier1MaxCents: number;
	tier2MaxCents: number;
}

/**
 * Categories left out of "annual revenue" when the tier is determined:
 * the rule excludes capital outlay appropriations and federal or private grants.
 */
export const TIER_EXCLUDED_CATEGORIES = new Set(['capital_outlay', 'grants']);

export function auditorTier(revenueCents: number, t: TierThresholds): AuditorTier {
	if (revenueCents < t.tier1MaxCents) return 1;
	if (revenueCents < t.tier2MaxCents) return 2;
	return 3;
}

export type MotionResult = 'carried' | 'failed' | 'no_vote';

export function motionResult(votes: Record<string, string>): MotionResult {
	const values = Object.values(votes);
	const yes = values.filter((v) => v === 'yes').length;
	const no = values.filter((v) => v === 'no').length;
	if (yes === 0 && no === 0) return 'no_vote';
	return yes > no ? 'carried' : 'failed';
}

export function voteTally(
	votes: Record<string, string>
): Record<'yes' | 'no' | 'abstain' | 'absent', number> {
	const tally = { yes: 0, no: 0, abstain: 0, absent: 0 };
	for (const v of Object.values(votes)) {
		if (v in tally) tally[v as keyof typeof tally] += 1;
	}
	return tally;
}
