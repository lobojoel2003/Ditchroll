/**
 * Water-turn scheduling (el repartimiento).
 *
 * Each tract receives a share of the cycle in proportion to its weight
 * (irrigated acres or water-right shares). In a dry year the acequia sets a
 * supply percentage: only that fraction of the cycle carries water, so every
 * turn shrinks by the same proportion and the rest of the cycle is dry.
 *
 * Durations are rounded to whole multiples of `roundingMinutes` with the
 * largest-remainder method, so the rounded turns always add up exactly to the
 * water available — nobody gains or loses time to rounding drift.
 */

export interface TurnTractInput {
	tractId: number;
	parcianteId: number;
	weight: number;
	order: number;
}

export interface TurnParams {
	startsAt: Date;
	cycleHours: number;
	cycles?: number;
	supplyPercent: number;
	roundingMinutes: number;
	minMinutes: number;
}

export interface PlannedTurn {
	tractId: number;
	parcianteId: number;
	cycle: number;
	seq: number;
	startsAt: Date;
	endsAt: Date;
	minutes: number;
}

export interface TurnPlan {
	turns: PlannedTurn[];
	cycleMinutes: number;
	availableMinutes: number;
	allocatedMinutes: number;
	/** True when the minimum turn could not be honoured for every tract. */
	minimumRelaxed: boolean;
	skippedTractIds: number[];
}

const MINUTE = 60_000;

export function availableMinutes(cycleHours: number, supplyPercent: number): number {
	const pct = Math.min(100, Math.max(0, supplyPercent));
	return Math.floor((cycleHours * 60 * pct) / 100);
}

/**
 * Split `totalUnits` among `weights` proportionally, as integers that sum to
 * exactly `totalUnits` (Hamilton / largest remainder). Ties go to the earlier index.
 */
export function apportion(weights: number[], totalUnits: number): number[] {
	const sum = weights.reduce((a, b) => a + b, 0);
	if (weights.length === 0 || sum <= 0 || totalUnits <= 0) return weights.map(() => 0);
	const exact = weights.map((w) => (w / sum) * totalUnits);
	const floors = exact.map((x) => Math.floor(x + 1e-9));
	let remaining = totalUnits - floors.reduce((a, b) => a + b, 0);
	const order = exact
		.map((x, i) => ({ i, frac: x - Math.floor(x + 1e-9) }))
		.sort((a, b) => b.frac - a.frac || a.i - b.i);
	for (let k = 0; remaining > 0 && k < order.length; k++, remaining--) {
		floors[order[k].i] += 1;
	}
	return floors;
}

/** Raise every allocation to at least `minUnits`, taking the time from the largest turns. */
export function enforceMinimum(
	units: number[],
	minUnits: number
): { units: number[]; relaxed: boolean } {
	const total = units.reduce((a, b) => a + b, 0);
	if (minUnits <= 0 || units.length === 0) return { units: [...units], relaxed: false };
	if (units.length * minUnits > total) return { units: [...units], relaxed: true };
	const out = [...units];
	let deficit = 0;
	for (let i = 0; i < out.length; i++) {
		if (out[i] < minUnits) {
			deficit += minUnits - out[i];
			out[i] = minUnits;
		}
	}
	while (deficit > 0) {
		let donor = -1;
		for (let i = 0; i < out.length; i++) {
			if (out[i] > minUnits && (donor === -1 || out[i] > out[donor])) donor = i;
		}
		if (donor === -1) break;
		out[donor] -= 1;
		deficit -= 1;
	}
	return { units: out, relaxed: false };
}

export function planTurns(tracts: TurnTractInput[], params: TurnParams): TurnPlan {
	const rounding = Math.max(1, Math.floor(params.roundingMinutes));
	const cycleMinutes = Math.round(params.cycleHours * 60);
	const available = availableMinutes(params.cycleHours, params.supplyPercent);
	const cycles = Math.max(1, Math.min(52, Math.floor(params.cycles ?? 1)));

	const eligible = tracts
		.filter((t) => Number.isFinite(t.weight) && t.weight > 0)
		.sort((a, b) => a.order - b.order || a.tractId - b.tractId);
	const skippedTractIds = tracts
		.filter((t) => !(Number.isFinite(t.weight) && t.weight > 0))
		.map((t) => t.tractId);

	const totalUnits = Math.floor(available / rounding);
	const base = apportion(
		eligible.map((t) => t.weight),
		totalUnits
	);
	const { units, relaxed } = enforceMinimum(base, Math.ceil(params.minMinutes / rounding));

	const turns: PlannedTurn[] = [];
	for (let c = 0; c < cycles; c++) {
		let cursor = params.startsAt.getTime() + c * cycleMinutes * MINUTE;
		let seq = 0;
		eligible.forEach((t, i) => {
			const minutes = units[i] * rounding;
			if (minutes <= 0) return;
			seq += 1;
			const start = new Date(cursor);
			cursor += minutes * MINUTE;
			turns.push({
				tractId: t.tractId,
				parcianteId: t.parcianteId,
				cycle: c + 1,
				seq,
				startsAt: start,
				endsAt: new Date(cursor),
				minutes
			});
		});
	}

	return {
		turns,
		cycleMinutes,
		availableMinutes: available,
		allocatedMinutes: units.reduce((a, b) => a + b, 0) * rounding,
		minimumRelaxed: relaxed,
		skippedTractIds
	};
}

/** The turn whose gate is open at `now`, and the next ones in line. */
export function currentAndNext<T extends { startsAt: Date | string; endsAt: Date | string }>(
	turns: T[],
	now: Date,
	nextCount = 3
): { current: T | undefined; next: T[] } {
	const ms = now.getTime();
	const sorted = [...turns].sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));
	const current = sorted.find((t) => +new Date(t.startsAt) <= ms && ms < +new Date(t.endsAt));
	const next = sorted.filter((t) => +new Date(t.startsAt) > ms).slice(0, nextCount);
	return { current, next };
}

export function formatDuration(minutes: number): string {
	const h = Math.floor(minutes / 60);
	const m = minutes % 60;
	if (h === 0) return `${m} min`;
	if (m === 0) return `${h} h`;
	return `${h} h ${m} min`;
}
