/** Data the mayordomo's phone keeps for working on the ditch without signal. */
export interface FieldSnapshot {
	version: 1;
	generatedAt: string;
	acequia: { name: string; signature: string; timezone: string; leadMinutes: number };
	parciantes: FieldParciante[];
	turns: FieldTurn[];
	event: FieldEvent | null;
	attendance: FieldAttendance[];
}

export interface FieldParciante {
	id: number;
	firstName: string;
	lastName: string;
	phone: string;
	locale: 'es' | 'en';
	token: string;
	laborOwed: number;
	tracts: string[];
	balanceCents: number;
}

export interface FieldTurn {
	id: number;
	scheduleName: string;
	cycle: number;
	seq: number;
	startsAt: string;
	endsAt: string;
	minutes: number;
	status: 'scheduled' | 'open' | 'done' | 'skipped';
	notifiedAt: string | null;
	tractName: string;
	headgate: string;
	parcianteId: number;
}

export interface FieldEvent {
	id: number;
	name: string;
	date: string;
	meetTime: string;
	location: string;
}

export interface FieldAttendance {
	parcianteId: number;
	peones: number;
	method: 'qr' | 'manual';
	checkedInAt: string;
}

interface MutationBase {
	/** Client-generated UUID, so a retried sync never applies twice. */
	id: string;
	at: string;
}

export type FieldMutation =
	| (MutationBase & {
			type: 'checkin';
			eventId: number;
			parcianteId: number;
			peones: number;
			method: 'qr' | 'manual';
	  })
	| (MutationBase & { type: 'checkout'; eventId: number; parcianteId: number })
	| (MutationBase & { type: 'turnStatus'; turnId: number; status: FieldTurn['status'] })
	| (MutationBase & { type: 'turnNotified'; turnId: number });

export interface SyncResponse {
	applied: number;
	skipped: number;
	rejected: { id: string; reason: string }[];
	snapshot: FieldSnapshot;
}

/** Pull a roll-card token out of a scanned QR code (a /p/<token> link or the bare token). */
export function tokenFromQr(text: string): string | null {
	const trimmed = text.trim();
	const match = trimmed.match(/\/p\/([A-Za-z0-9_-]{10,})/);
	if (match) return match[1];
	if (/^[A-Za-z0-9_-]{10,}$/.test(trimmed)) return trimmed;
	return null;
}
