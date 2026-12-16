/**
 * SMS providers. Each one is a plain `fetch` call, so there is no SDK to keep
 * up to date and the providers are easy to test with a stubbed fetch.
 */

export interface SmsResult {
	ok: boolean;
	providerId?: string;
	error?: string;
}

export interface SmsProvider {
	name: string;
	/** False when messages are only recorded (no provider set up). */
	delivers: boolean;
	send(to: string, body: string): Promise<SmsResult>;
}

type Fetch = typeof fetch;

export interface TwilioConfig {
	accountSid: string;
	authToken: string;
	from: string;
}

export function twilioProvider(config: TwilioConfig, fetchImpl: Fetch = fetch): SmsProvider {
	return {
		name: 'Twilio',
		delivers: true,
		async send(to, body) {
			const form = new URLSearchParams({ To: to, Body: body });
			if (config.from.startsWith('MG')) form.set('MessagingServiceSid', config.from);
			else form.set('From', config.from);
			const auth = Buffer.from(`${config.accountSid}:${config.authToken}`).toString('base64');
			try {
				const res = await fetchImpl(
					`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(config.accountSid)}/Messages.json`,
					{
						method: 'POST',
						headers: {
							Authorization: `Basic ${auth}`,
							'Content-Type': 'application/x-www-form-urlencoded'
						},
						body: form
					}
				);
				const data = (await res.json().catch(() => ({}))) as { sid?: string; message?: string };
				if (!res.ok) return { ok: false, error: data.message ?? `HTTP ${res.status}` };
				return { ok: true, providerId: data.sid };
			} catch (err) {
				return { ok: false, error: err instanceof Error ? err.message : String(err) };
			}
		}
	};
}

export interface AndroidGatewayConfig {
	url: string;
	username: string;
	password: string;
}

/**
 * SMS Gateway for Android (https://sms-gate.app): an old Android phone with a
 * local SIM sends the texts. Works with the cloud relay or the phone's own
 * local server.
 */
export function androidGatewayProvider(
	config: AndroidGatewayConfig,
	fetchImpl: Fetch = fetch
): SmsProvider {
	return {
		name: 'Android SMS gateway',
		delivers: true,
		async send(to, body) {
			const auth = Buffer.from(`${config.username}:${config.password}`).toString('base64');
			try {
				const res = await fetchImpl(config.url, {
					method: 'POST',
					headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
					body: JSON.stringify({ message: body, phoneNumbers: [to] })
				});
				const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
				if (!res.ok) return { ok: false, error: data.message ?? `HTTP ${res.status}` };
				return { ok: true, providerId: data.id };
			} catch (err) {
				return { ok: false, error: err instanceof Error ? err.message : String(err) };
			}
		}
	};
}

/** Records messages without sending them: the default, and what tests use. */
export function logProvider(): SmsProvider {
	return {
		name: 'log',
		delivers: false,
		send() {
			return Promise.resolve({ ok: true, providerId: 'logged' });
		}
	};
}

/** Normalise a US phone number to E.164 (+15055551234). Returns null if it cannot. */
export function toE164(phone: string, defaultCountry = '1'): string | null {
	const trimmed = phone.trim();
	if (!trimmed) return null;
	const digits = trimmed.replace(/\D/g, '');
	if (trimmed.startsWith('+')) return digits.length >= 8 ? `+${digits}` : null;
	if (digits.length === 10) return `+${defaultCountry}${digits}`;
	if (digits.length === 11 && digits.startsWith(defaultCountry)) return `+${digits}`;
	return null;
}
