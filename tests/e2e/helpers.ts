import { expect, type Page } from '@playwright/test';

export const DEMO = {
	admin: 'comision',
	mayordomo: 'mayordomo',
	treasurer: 'tesorera',
	password: 'acequia-demo'
};

export async function signIn(
	page: Page,
	username = DEMO.admin,
	password = DEMO.password
): Promise<void> {
	await page.goto('/login');
	await page.locator('input[name=username]').fill(username);
	await page.locator('input[name=password]').fill(password);
	await page.locator('form:has(input[name=username]) button[type=submit]').click();
	await expect(page).not.toHaveURL(/\/login/);
}
