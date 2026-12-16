import type { DB } from './db';
import type { SmsProvider } from './sms/providers';
import { getSettings } from './services/settings';
import { runTurnReminders } from './services/sms';
import { purgeExpiredSessions } from './auth';

let timer: ReturnType<typeof setInterval> | null = null;
let running = false;

export async function tick(db: DB, provider: SmsProvider, now = new Date()): Promise<number> {
	const s = await getSettings(db);
	if (!s) return 0;
	return runTurnReminders(db, s, provider, now);
}

/** Check for turns about to open once a minute, in this process. */
export function startReminderLoop(db: DB, provider: SmsProvider, intervalMs = 60_000): void {
	if (timer) return;
	let ticks = 0;
	const run = async () => {
		if (running) return;
		running = true;
		try {
			const sent = await tick(db, provider);
			if (sent) console.info(`[ditchroll] sent ${sent} turn reminder(s)`);
			if (++ticks % 60 === 0) await purgeExpiredSessions(db);
		} catch (err) {
			console.error('[ditchroll] reminder loop failed', err);
		} finally {
			running = false;
		}
	};
	timer = setInterval(() => void run(), intervalMs);
	timer.unref?.();
}

export function stopReminderLoop(): void {
	if (timer) clearInterval(timer);
	timer = null;
}
