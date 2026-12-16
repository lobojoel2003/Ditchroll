import type { DB } from '../db';
import type { Settings } from '../db/schema';
import { rollTotals } from './roll';
import { cashBalance, recentPayments } from './money';
import { liveTurns } from './turns';
import { listEvents } from './cleaning';
import { listMeetings, listRecordsRequests } from './governance';
import { currentAndNext } from '../../domain/turns';
import {
	deadlineState,
	ipraDeadlines,
	minutesDraftDue,
	type DeadlineState
} from '../../domain/compliance';
import { CLOSED_RECORDS_STATUSES } from '../../domain/ledger';
import { parseHolidays, todayIn } from '../../domain/dates';

export interface DeadlineItem {
	kind: 'minutes' | 'ipraAck' | 'ipraDecide';
	label: string;
	due: string;
	state: DeadlineState;
	href: string;
}

export async function complianceDeadlines(
	db: DB,
	s: Settings,
	now = new Date()
): Promise<DeadlineItem[]> {
	const today = todayIn(s.timezone, now);
	const holidays = parseHolidays(s.holidays);
	const items: DeadlineItem[] = [];
	for (const m of await listMeetings(db)) {
		if (m.heldOn > today || m.status === 'approved' || m.draftReadyOn) continue;
		const due = minutesDraftDue(m.heldOn, holidays);
		items.push({
			kind: 'minutes',
			label: m.heldOn,
			due,
			state: deadlineState(due, today),
			href: `/meetings/${m.id}`
		});
	}
	for (const r of await listRecordsRequests(db)) {
		if (CLOSED_RECORDS_STATUSES.has(r.status)) continue;
		const d = ipraDeadlines(r.receivedOn, holidays);
		if (!r.acknowledgedOn) {
			items.push({
				kind: 'ipraAck',
				label: r.requesterName,
				due: d.acknowledge,
				state: deadlineState(d.acknowledge, today),
				href: '/records'
			});
		}
		items.push({
			kind: 'ipraDecide',
			label: r.requesterName,
			due: d.decide,
			state: deadlineState(d.decide, today),
			href: '/records'
		});
	}
	const order: Record<DeadlineState, number> = { overdue: 0, due: 1, soon: 2, ok: 3, done: 4 };
	return items.sort((a, b) => order[a.state] - order[b.state] || a.due.localeCompare(b.due));
}

export async function dashboard(db: DB, s: Settings, now = new Date()) {
	const today = todayIn(s.timezone, now);
	const [totals, cash, payments, live, events, deadlines] = await Promise.all([
		rollTotals(db),
		cashBalance(db),
		recentPayments(db, 6),
		liveTurns(db, now, 1),
		listEvents(db),
		complianceDeadlines(db, s, now)
	]);
	const { current, next } = currentAndNext(live, now, 4);
	const upcomingEvent =
		events.find((e) => e.status === 'open') ??
		[...events].reverse().find((e) => e.date >= today) ??
		null;
	return {
		totals,
		cashCents: cash,
		payments,
		current: current ?? null,
		next,
		event: upcomingEvent,
		deadlines
	};
}
