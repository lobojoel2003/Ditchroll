import { buildI18n } from '../i18n/format';
import type { Locale } from '../i18n';
import { formatDuration } from './turns';

/** The turn reminder text, shared by the server's SMS sender and the phone's sms: links. */
export function turnReminderText(
	acequia: { name: string; signature?: string; timezone: string },
	locale: Locale,
	turn: { tractName: string; startsAt: Date | string; minutes: number }
): string {
	const i = buildI18n(locale, acequia.timezone);
	return i.t('sms.turnReminder', {
		acequia: acequia.signature || acequia.name,
		tract: turn.tractName,
		when: i.dateTime(turn.startsAt),
		duration: formatDuration(turn.minutes)
	});
}

/** An sms: link that opens the phone's messaging app with the text filled in. */
export function smsHref(phone: string, body: string): string {
	const number = phone.replace(/[^\d+]/g, '');
	return `sms:${number}?&body=${encodeURIComponent(body)}`;
}
