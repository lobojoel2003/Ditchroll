import { expect, test } from '@playwright/test';
import { DEMO, signIn } from './helpers';

test.describe.configure({ mode: 'serial' });

test('sends signed-out visitors to the sign-in page and rejects a bad password', async ({
	page
}) => {
	await page.goto('/roll');
	await expect(page).toHaveURL(/\/login\?next=%2Froll/);
	await page.locator('input[name=username]').fill('comision');
	await page.locator('input[name=password]').fill('wrong-password');
	await page.locator('form:has(input[name=username]) button[type=submit]').click();
	await expect(page.getByRole('alert')).toHaveText('El usuario y la contraseña no coinciden.');
});

test('shows the dashboard in Spanish and switches to English', async ({ page }) => {
	await signIn(page);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bienvenido, Gloria');
	await expect(page.getByText('Ahora en la acequia')).toBeVisible();
	await expect(page.locator('html')).toHaveAttribute('lang', 'es');

	await page.locator('.sidebar').getByRole('button', { name: 'Idioma' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome, Gloria');
	await expect(page.getByText('Now on the ditch')).toBeVisible();
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');

	await page.locator('.sidebar').getByRole('button', { name: 'Language' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bienvenido, Gloria');
});

test('adds a parciante with a tract and records a payment with a receipt', async ({ page }) => {
	await signIn(page);
	await page.goto('/roll/new');
	await page.locator('input[name=firstName]').fill('Prudencio');
	await page.locator('input[name=lastName]').fill('Sena');
	await page.locator('input[name=phone]').fill('505-555-0199');
	await page.getByRole('button', { name: 'Guardar' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Prudencio Sena');

	const addTract = page.locator('form[action="?/addTract"]');
	await addTract.locator('input[name=name]').fill('La Vega del Río');
	await addTract.locator('input[name=acres]').fill('2.5');
	await addTract.locator('input[name=shares]').fill('2');
	await addTract.getByRole('button', { name: 'Agregar terreno' }).click();
	await expect(page.getByRole('cell', { name: /La Vega del Río/ })).toBeVisible();

	await page.locator('summary', { hasText: 'Agregar cargo' }).click();
	const charge = page.locator('form[action="?/addCharge"]');
	await charge.locator('input[name=description]').fill('Cuota anual');
	await charge.locator('input[name=amount]').fill('72.50');
	await charge.getByRole('button', { name: 'Agregar cargo' }).click();
	await expect(page.getByText('Debe $72.50')).toBeVisible();

	await page.locator('summary', { hasText: 'Registrar pago' }).click();
	const pay = page.locator('form[action="?/recordPayment"]');
	await pay.locator('input[name=amount]').fill('72.50');
	await pay.getByRole('button', { name: 'Registrar pago' }).click();
	await expect(page.getByText(/Pago registrado\. Recibo n\.º \d+\./)).toBeVisible();
	await expect(page.getByText('Al corriente')).toBeVisible();

	const receipt = await page.request.get(
		(await page.locator('a[href^="/receipts/"]').first().getAttribute('href')) ?? ''
	);
	expect(receipt.status()).toBe(200);
	expect(receipt.headers()['content-type']).toBe('application/pdf');

	await page.goto('/roll?q=sena');
	await expect(page.getByRole('link', { name: 'Sena, Prudencio' })).toBeVisible();
});

test('builds a dry-year schedule where every turn shrinks in proportion', async ({ page }) => {
	await signIn(page);
	await page.goto('/turns');
	const form = page.locator('form[action="?/create"]');
	await form.locator('input[name=name]').fill('Prueba de año seco');
	await form.locator('input[name=cycleHours]').fill('24');
	await form.locator('input[name=supplyPercent]').fill('50');
	await form.getByRole('button', { name: 'Calcular turnos' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Prueba de año seco');
	await expect(page.getByText('Año seco: 50% del agua')).toBeVisible();
	await expect(page.getByText('12 h de agua en un ciclo de 24 h')).toBeVisible();
	await expect(page.locator('tbody tr')).toHaveCount(16);

	await page.getByRole('button', { name: 'Publicar' }).click();
	await expect(page.locator('.page-header .badge')).toHaveText('Publicado');
});

test('signs people in at the cleaning and assesses fines from the bylaws', async ({ page }) => {
	await signIn(page);
	// The open work day: sign someone in by hand.
	await page.goto('/cleaning/2');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Día de trabajo en la presa');
	const row = page.locator('tr', { hasText: 'Córdova, Josefina' });
	await row.getByRole('button', { name: 'Apuntar' }).click();
	await expect(row.locator('.badge.sage')).toContainText('A mano');

	// The spring cleaning: recalculate its fines, which replaces the earlier ones.
	await page.goto('/cleaning/1');
	await expect(page.getByText(/Multas aplicadas el/)).toBeVisible();
	page.once('dialog', (d) => void d.accept());
	await page.getByRole('button', { name: 'Recalcular multas' }).click();
	await expect(page.getByRole('status')).toContainText(/Multas aplicadas el .*: \d+ parciantes/);
});

test('produces the State Auditor certification and the spreadsheets', async ({ page }) => {
	await signIn(page);
	await page.goto('/reports');
	await expect(page.locator('.tier-badge')).toHaveText(/Nivel [123]/);
	for (const path of ['/reports/certification.pdf', '/roll/cards.pdf', '/meetings/1/minutes.pdf']) {
		const res = await page.request.get(path);
		expect(res.headers()['content-type'], path).toBe('application/pdf');
	}
	for (const path of [
		'/roll/export.csv',
		'/reports/ledger.csv',
		'/reports/receipts.csv',
		'/reports/assets.csv'
	]) {
		const res = await page.request.get(path);
		expect(res.headers()['content-type'], path).toContain('text/csv');
		expect((await res.text()).length, path).toBeGreaterThan(10);
	}
});

test('logs a public records request with its legal deadlines', async ({ page }) => {
	await signIn(page);
	await page.goto('/records');
	const form = page.locator('form[action="?/create"]');
	await form.locator('input[name=requesterName]').fill('Vecino curioso');
	await form.locator('textarea[name=description]').fill('Copia del presupuesto.');
	await form.getByRole('button', { name: 'Guardar' }).click();
	const card = page.locator('section.card', { hasText: 'Vecino curioso' });
	await expect(
		card
			.getByText('Quedan 3 días')
			.or(card.getByText(/Quedan \d+ días/))
			.first()
	).toBeVisible();
	await card.getByRole('button', { name: 'Marcar como respondida' }).click();
	await expect(card.getByText('Respondida', { exact: true })).toBeVisible();
});

test('a parciante opens their personal page from the QR link', async ({ page }) => {
	await signIn(page);
	const snapshot = (await (await page.request.get('/api/sync')).json()) as {
		parciantes: { token: string; firstName: string }[];
	};
	const member = snapshot.parciantes.find((p) => p.firstName === 'Eloy')!;
	await page.context().clearCookies();
	await page.goto(`/p/${member.token}`);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hola, Eloy');
	await expect(page.locator('.qr svg')).toBeVisible();
	const missing = await page.goto('/p/not-a-real-token-123');
	expect(missing?.status()).toBe(404);
});

test('the mayordomo cannot open settings or the ledger', async ({ page }) => {
	await signIn(page, DEMO.mayordomo);
	await expect(page.locator('.sidebar a[href="/settings"]')).toHaveCount(0);
	await expect(page.locator('.sidebar a[href="/ledger"]')).toHaveCount(0);
	const res = await page.goto('/settings');
	expect(res?.status()).toBe(403);
	const ledger = await page.goto('/ledger');
	expect(ledger?.status()).toBe(403);
});

test('reports its version for monitoring', async ({ request }) => {
	const res = await request.get('/api/health');
	expect(res.ok()).toBe(true);
	const body = (await res.json()) as { status: string; version: string; database: string };
	expect(body.status).toBe('ok');
	expect(body.database).toBe('ok');
	expect(body.version).toMatch(/^\d+\.\d+\.\d+/);
});
