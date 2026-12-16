/**
 * The phone's own copy of the roll, the published turns and the open cleaning,
 * plus a queue of changes made without signal. Everything is in IndexedDB so it
 * survives the browser being closed out on the ditch.
 */
import type { FieldMutation, FieldSnapshot, SyncResponse } from './types';

const DB_NAME = 'ditchroll';
const DB_VERSION = 1;

function open(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		const req = indexedDB.open(DB_NAME, DB_VERSION);
		req.onupgradeneeded = () => {
			const db = req.result;
			if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
			if (!db.objectStoreNames.contains('outbox'))
				db.createObjectStore('outbox', { keyPath: 'id' });
		};
		req.onsuccess = () => resolve(req.result);
		req.onerror = () => reject(req.error ?? new Error('IndexedDB failed to open'));
	});
}

async function tx<T>(
	store: string,
	mode: IDBTransactionMode,
	run: (s: IDBObjectStore) => IDBRequest<T> | void
): Promise<T | undefined> {
	const db = await open();
	return new Promise((resolve, reject) => {
		const t = db.transaction(store, mode);
		const req = run(t.objectStore(store));
		t.oncomplete = () => {
			db.close();
			resolve(req ? req.result : undefined);
		};
		t.onerror = () => reject(t.error ?? new Error('IndexedDB transaction failed'));
		t.onabort = () => reject(t.error ?? new Error('IndexedDB transaction aborted'));
	});
}

export async function loadSnapshot(): Promise<FieldSnapshot | null> {
	return (await tx<FieldSnapshot>('kv', 'readonly', (s) => s.get('snapshot'))) ?? null;
}

export async function saveSnapshot(snapshot: FieldSnapshot): Promise<void> {
	await tx('kv', 'readwrite', (s) => {
		s.put(snapshot, 'snapshot');
	});
}

export async function pendingMutations(): Promise<FieldMutation[]> {
	const all = (await tx<FieldMutation[]>('outbox', 'readonly', (s) => s.getAll())) ?? [];
	return all.sort((a, b) => a.at.localeCompare(b.at));
}

export async function queueMutation(m: FieldMutation): Promise<void> {
	await tx('outbox', 'readwrite', (s) => {
		s.put(m);
	});
}

export async function dropMutations(ids: string[]): Promise<void> {
	if (!ids.length) return;
	await tx('outbox', 'readwrite', (s) => {
		for (const id of ids) s.delete(id);
	});
}

export function newId(): string {
	if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
	return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/** Apply a change to the local snapshot right away, so the screen updates without waiting. */
export function applyLocally(snapshot: FieldSnapshot, m: FieldMutation): FieldSnapshot {
	const next: FieldSnapshot = structuredClone(snapshot);
	switch (m.type) {
		case 'checkin': {
			const existing = next.attendance.find((a) => a.parcianteId === m.parcianteId);
			if (existing) {
				existing.peones = m.peones;
				existing.method = m.method;
			} else {
				next.attendance.push({
					parcianteId: m.parcianteId,
					peones: m.peones,
					method: m.method,
					checkedInAt: m.at
				});
			}
			break;
		}
		case 'checkout':
			next.attendance = next.attendance.filter((a) => a.parcianteId !== m.parcianteId);
			break;
		case 'turnStatus': {
			const t = next.turns.find((x) => x.id === m.turnId);
			if (t) t.status = m.status;
			break;
		}
		case 'turnNotified': {
			const t = next.turns.find((x) => x.id === m.turnId);
			if (t) t.notifiedAt = m.at;
			break;
		}
	}
	return next;
}

/**
 * Send queued changes and fetch a fresh snapshot. Offline, it throws and the
 * queue stays as it is; the next sync sends it again (the server ignores repeats).
 */
export async function sync(
	fetchImpl: typeof fetch = fetch
): Promise<{ snapshot: FieldSnapshot; sent: number }> {
	const queued = await pendingMutations();
	const res = await fetchImpl('/api/sync', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ mutations: queued }),
		credentials: 'same-origin'
	});
	if (!res.ok) throw new Error(`sync failed: ${res.status}`);
	const body = (await res.json()) as SyncResponse;
	// Applied, already-seen and permanently rejected changes all leave the queue.
	await dropMutations(queued.map((m) => m.id));
	let snapshot = body.snapshot;
	for (const m of await pendingMutations()) snapshot = applyLocally(snapshot, m);
	await saveSnapshot(snapshot);
	return { snapshot, sent: body.applied };
}
