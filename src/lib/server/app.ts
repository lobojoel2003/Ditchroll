import {
	ANDROID_SMS_PASSWORD,
	ANDROID_SMS_URL,
	ANDROID_SMS_USERNAME,
	DATABASE_URL,
	DEMO,
	SMS_PROVIDER,
	TWILIO_ACCOUNT_SID,
	TWILIO_AUTH_TOKEN,
	TWILIO_FROM
} from '$app/env/private';
import { openDatabase, type Database, type DB } from './db';
import {
	androidGatewayProvider,
	logProvider,
	twilioProvider,
	type SmsProvider
} from './sms/providers';
import { isEmpty, seedDemo } from './seed';

let database: Promise<Database> | null = null;

async function boot(): Promise<Database> {
	const opened = await openDatabase({ url: DATABASE_URL });
	if (DEMO && (await isEmpty(opened.db))) {
		console.info('[ditchroll] empty database and DEMO=true: loading the sample acequia');
		await seedDemo(opened.db);
	}
	return opened;
}

export function ready(): Promise<Database> {
	database ??= boot().catch((err) => {
		database = null;
		throw err;
	});
	return database;
}

export async function getDb(): Promise<DB> {
	return (await ready()).db;
}

let provider: SmsProvider | null = null;

export function smsProvider(): SmsProvider {
	if (provider) return provider;
	if (SMS_PROVIDER === 'twilio' && TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN && TWILIO_FROM) {
		provider = twilioProvider({
			accountSid: TWILIO_ACCOUNT_SID,
			authToken: TWILIO_AUTH_TOKEN,
			from: TWILIO_FROM
		});
	} else if (SMS_PROVIDER === 'android' && ANDROID_SMS_URL) {
		provider = androidGatewayProvider({
			url: ANDROID_SMS_URL,
			username: ANDROID_SMS_USERNAME,
			password: ANDROID_SMS_PASSWORD
		});
	} else {
		if (SMS_PROVIDER !== 'log')
			console.warn(
				`[ditchroll] SMS_PROVIDER=${SMS_PROVIDER} is missing settings; texts will only be logged`
			);
		provider = logProvider();
	}
	return provider;
}

export const isDemo = DEMO;
