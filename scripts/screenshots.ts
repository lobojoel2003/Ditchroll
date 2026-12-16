/**
 * Regenerate the README screenshots from the demo acequia.
 *
 *   npm run build
 *   DEMO=true DATABASE_URL=memory:// PORT=4173 ORIGIN=http://localhost:4173 node build &
 *   npm run screenshots
 */
import { mkdirSync } from 'node:fs';
import {
	chromium,
	devices,
	type Browser,
	type BrowserContextOptions,
	type Page
} from '@playwright/test';

const BASE = process.env.BASE_URL ?? 'http://localhost:4173';
const OUT = 'docs/screenshots';

async function session(
	browser: Browser,
	options: BrowserContextOptions,
	user = 'comision',
	lang: 'es' | 'en' = 'es'
): Promise<Page> {
	const context = await browser.newContext({ timezoneId: 'America/Denver', ...options });
	await context.addCookies([{ name: 'ditchroll_lang', value: lang, url: BASE }]);
	const page = await context.newPage();
	await page.goto(`${BASE}/login`);
	await page.locator('input[name=username]').fill(user);
	await page.locator('input[name=password]').fill('acequia-demo');
	await page.locator('form:has(input[name=username]) button[type=submit]').click();
	await page.waitForURL(`${BASE}/`);
	return page;
}

async function shot(page: Page, path: string, name: string, prepare?: (p: Page) => Promise<void>) {
	await page.goto(`${BASE}${path}`);
	await page.waitForLoadState('networkidle');
	if (prepare) await prepare(page);
	await page.waitForTimeout(300);
	await page.screenshot({ path: `${OUT}/${name}.png` });
	console.info(`  ${name}.png`);
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const desktop = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 };

const es = await session(browser, { ...desktop, locale: 'es-US' });
await shot(es, '/', 'dashboard');
await shot(es, '/turns/1', 'turns');
await shot(es, '/roll/1', 'parciante');
await shot(es, '/meetings/1', 'minutes');

const en = await session(browser, { ...desktop, locale: 'en-US' }, 'comision', 'en');
await shot(en, '/roll', 'roll-en');
await shot(en, '/reports', 'certification-en');

const dark = await session(browser, { ...desktop, locale: 'es-US', colorScheme: 'dark' });
await shot(dark, '/', 'dashboard-dark');

const phone = await session(browser, { ...devices['iPhone 13'], locale: 'es-US' }, 'mayordomo');
await shot(phone, '/field', 'field-turns');
await shot(phone, '/field', 'field-cleaning', async (p) => {
	await p.getByRole('tab', { name: 'Lista de la limpia' }).click();
});
const token = (
	(await (await phone.request.get(`${BASE}/api/sync`)).json()) as {
		parciantes: { token: string }[];
	}
).parciantes[3].token;
await shot(phone, `/p/${token}`, 'member');

await browser.close();
