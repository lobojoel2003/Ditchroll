import { expect, test } from '@playwright/test';

test.use({ baseURL: 'http://localhost:4174' });

test('a new acequia is set up and its first commissioner signed in', async ({ page }) => {
	await page.goto('/');
	await expect(page).toHaveURL(/\/setup$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Configure su acequia');

	await page.locator('input[name=acequiaName]').fill('Acequia del Ojo Nuevo');
	await page.locator('input[name=county]').fill('Mora');
	await page.locator('input[name=adminName]').fill('Teresa Gallegos');
	await page.locator('input[name=username]').fill('teresa');
	// Too short: the browser refuses to submit.
	await page.locator('input[name=password]').fill('short');
	await page.getByRole('button', { name: 'Crear acequia' }).click();
	await expect(page).toHaveURL(/\/setup$/);
	expect(
		await page.locator('input[name=password]').evaluate((el: HTMLInputElement) => el.validity.valid)
	).toBe(false);

	await page.locator('input[name=password]').fill('una-clave-segura');
	await page.getByRole('button', { name: 'Crear acequia' }).click();
	await expect(page).toHaveURL('http://localhost:4174/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bienvenido, Teresa');
	await expect(page.locator('.brand small')).toHaveText('Acequia del Ojo Nuevo');

	// Setup cannot be run twice.
	await page.goto('/setup');
	await expect(page).not.toHaveURL(/\/setup$/);
});
