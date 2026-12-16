import { defineEnvVars } from '@sveltejs/kit/env';

const optional = (value: string | undefined) =>
	value === undefined || value.trim() === '' ? undefined : value.trim();
const text = (value: string | undefined) => optional(value) ?? '';
const flag = (fallback: boolean) => (value: string | undefined) => {
	const v = optional(value)?.toLowerCase();
	if (v === undefined) return fallback;
	return v === 'true' || v === '1' || v === 'yes';
};

export const variables = defineEnvVars({
	DATABASE_URL: {
		description:
			'postgres:// URL, pglite://<dir> for an embedded database, or memory:// for a throwaway one.',
		schema: (value) => optional(value) ?? 'pglite://./data/pglite'
	},
	DEMO: {
		description: 'Set to "true" to load the demo acequia into an empty database.',
		schema: flag(false)
	},
	REMINDERS: {
		description: 'Send turn reminders from this server every minute (default true).',
		schema: flag(true)
	},
	CRON_SECRET: {
		description: 'Bearer token for POST /api/cron/reminders, for hosts that run jobs externally.',
		schema: text
	},
	SMS_PROVIDER: {
		description: 'twilio, android, or log (the default: messages are recorded but not sent).',
		schema: (value) => {
			const v = optional(value)?.toLowerCase() ?? 'log';
			if (!['twilio', 'android', 'log'].includes(v)) {
				throw new Error('SMS_PROVIDER must be twilio, android or log');
			}
			return v as 'twilio' | 'android' | 'log';
		}
	},
	TWILIO_ACCOUNT_SID: { description: 'Twilio account SID.', schema: text },
	TWILIO_AUTH_TOKEN: { description: 'Twilio auth token.', schema: text },
	TWILIO_FROM: {
		description: 'Twilio sending number (+1505…) or Messaging Service SID (MG…).',
		schema: text
	},
	ANDROID_SMS_URL: {
		description:
			'SMS Gateway for Android message endpoint, e.g. https://api.sms-gate.app/3rdparty/v1/message or http://phone:8080/message.',
		schema: text
	},
	ANDROID_SMS_USERNAME: { description: 'SMS Gateway for Android username.', schema: text },
	ANDROID_SMS_PASSWORD: { description: 'SMS Gateway for Android password.', schema: text }
});
