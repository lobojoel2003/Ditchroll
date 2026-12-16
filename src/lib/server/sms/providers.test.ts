import { describe, expect, it, vi } from 'vitest';
import { androidGatewayProvider, logProvider, toE164, twilioProvider } from './providers';

describe('toE164', () => {
	it('normalises US numbers', () => {
		expect(toE164('505-555-0101')).toBe('+15055550101');
		expect(toE164('(505) 555 0101')).toBe('+15055550101');
		expect(toE164('1 505 555 0101')).toBe('+15055550101');
		expect(toE164('+52 55 1234 5678')).toBe('+525512345678');
		expect(toE164('555-0101')).toBeNull();
		expect(toE164('')).toBeNull();
	});
});

describe('Twilio', () => {
	it('posts the message with basic auth', async () => {
		const fetch = vi.fn(() =>
			Promise.resolve(new Response(JSON.stringify({ sid: 'SM123' }), { status: 201 }))
		);
		const p = twilioProvider(
			{ accountSid: 'AC1', authToken: 'secret', from: '+15055550000' },
			fetch
		);
		const r = await p.send('+15055550101', 'Hola');
		expect(r).toEqual({ ok: true, providerId: 'SM123' });
		const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
		expect(url).toBe('https://api.twilio.com/2010-04-01/Accounts/AC1/Messages.json');
		expect((init.headers as Record<string, string>).Authorization).toBe(
			`Basic ${Buffer.from('AC1:secret').toString('base64')}`
		);
		const body = init.body as URLSearchParams;
		expect(body.get('To')).toBe('+15055550101');
		expect(body.get('From')).toBe('+15055550000');
		expect(body.get('Body')).toBe('Hola');
	});

	it('uses a messaging service when given one, and reports errors', async () => {
		const fetch = vi.fn(() =>
			Promise.resolve(new Response(JSON.stringify({ message: 'bad number' }), { status: 400 }))
		);
		const p = twilioProvider({ accountSid: 'AC1', authToken: 't', from: 'MG999' }, fetch);
		const r = await p.send('+1', 'x');
		expect(r).toEqual({ ok: false, error: 'bad number' });
		const body = (fetch.mock.calls[0] as unknown as [string, RequestInit])[1]
			.body as URLSearchParams;
		expect(body.get('MessagingServiceSid')).toBe('MG999');
	});
});

describe('Android gateway', () => {
	it('sends JSON to the phone', async () => {
		const fetch = vi.fn(() =>
			Promise.resolve(new Response(JSON.stringify({ id: 'abc' }), { status: 202 }))
		);
		const p = androidGatewayProvider(
			{ url: 'http://phone:8080/message', username: 'u', password: 'p' },
			fetch
		);
		expect(await p.send('+15055550101', 'Turno')).toEqual({ ok: true, providerId: 'abc' });
		const init = (fetch.mock.calls[0] as unknown as [string, RequestInit])[1];
		expect(JSON.parse(init.body as string)).toEqual({
			message: 'Turno',
			phoneNumbers: ['+15055550101']
		});
	});

	it('survives a network failure', async () => {
		const fetch = vi.fn(() => Promise.reject(new Error('offline')));
		const p = androidGatewayProvider({ url: 'http://phone', username: '', password: '' }, fetch);
		expect(await p.send('+1', 'x')).toEqual({ ok: false, error: 'offline' });
	});
});

describe('log provider', () => {
	it('records without delivering', async () => {
		const p = logProvider();
		expect(p.delivers).toBe(false);
		expect((await p.send('+1', 'x')).ok).toBe(true);
	});
});
