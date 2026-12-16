import { describe, expect, it } from 'vitest';
import {
	auditorTier,
	deadlineState,
	ipraDeadlines,
	minutesDraftDue,
	motionResult,
	voteTally
} from './compliance';

describe('Open Meetings Act', () => {
	it('puts draft minutes 10 working days after the meeting', () => {
		expect(minutesDraftDue('2026-06-01', new Set())).toBe('2026-06-15');
		expect(minutesDraftDue('2026-06-01', new Set(['2026-06-10']))).toBe('2026-06-16');
	});
});

describe('Inspection of Public Records Act', () => {
	it('gives 3 business days to answer and 15 calendar days to decide', () => {
		expect(ipraDeadlines('2026-06-05', new Set())).toEqual({
			acknowledge: '2026-06-10',
			decide: '2026-06-20'
		});
	});
});

describe('deadlines', () => {
	it('classifies how close a deadline is', () => {
		expect(deadlineState('2026-06-10', '2026-06-01')).toBe('ok');
		expect(deadlineState('2026-06-10', '2026-06-08')).toBe('soon');
		expect(deadlineState('2026-06-10', '2026-06-10')).toBe('due');
		expect(deadlineState('2026-06-10', '2026-06-11')).toBe('overdue');
		expect(deadlineState('2026-06-10', '2026-06-11', '2026-06-09')).toBe('done');
	});
});

describe('State Auditor tiers', () => {
	const t = { tier1MaxCents: 1_000_000, tier2MaxCents: 5_000_000 };
	it('places revenue in a tier', () => {
		expect(auditorTier(999_999, t)).toBe(1);
		expect(auditorTier(1_000_000, t)).toBe(2);
		expect(auditorTier(4_999_999, t)).toBe(2);
		expect(auditorTier(5_000_000, t)).toBe(3);
	});
});

describe('roll-call votes', () => {
	it('decides the result by yes over no', () => {
		expect(motionResult({ 1: 'yes', 2: 'yes', 3: 'no' })).toBe('carried');
		expect(motionResult({ 1: 'yes', 2: 'no' })).toBe('failed');
		expect(motionResult({ 1: 'abstain', 2: 'absent' })).toBe('no_vote');
		expect(voteTally({ 1: 'yes', 2: 'abstain', 3: 'absent' })).toEqual({
			yes: 1,
			no: 0,
			abstain: 1,
			absent: 1
		});
	});
});
