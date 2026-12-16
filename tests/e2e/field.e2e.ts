import { expect, test } from '@playwright/test';
import { DEMO, signIn } from './helpers';

test('the mayordomo signs people in with no signal and the changes sync later', async ({
	page,
	context
}, testInfo) => {
	// Each device signs in a different parciante, since both share one server.
	const who =
		testInfo.project.name === 'phone'
			? { first: 'Carmen', name: 'Carmen Espinoza' }
			: { first: 'Fidel', name: 'Fidel Maestas' };
	await signIn(page, DEMO.mayordomo);
	await page.goto('/field');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('En la acequia');
	await expect(page.getByText(/Última sincronización/)).toBeVisible();
	await expect(page.getByText('Compuerta abierta ahora')).toBeVisible();

	await page.getByRole('tab', { name: 'Lista de la limpia' }).click();
	await expect(page.getByRole('heading', { name: 'Día de trabajo en la presa' })).toBeVisible();

	// Wait until the page itself is stored on the phone before losing the signal.
	await expect(page.getByText('Lista para usar sin señal')).toBeVisible({ timeout: 15_000 });
	await context.setOffline(true);
	await expect(page.getByText('Sin conexión', { exact: false }).first()).toBeVisible();

	const row = page.locator('.roster li', { hasText: who.name });
	await row.getByRole('button', { name: 'Apuntar' }).click();
	await expect(page.getByText(`${who.name} quedó apuntado`)).toBeVisible();
	await expect(page.getByText('1 cambios esperando sincronizarse')).toBeVisible();

	// The change survives a reload while offline: it lives on the phone.
	await page.reload();
	await page.getByRole('tab', { name: 'Lista de la limpia' }).click();
	await expect(page.locator('.roster li.in', { hasText: who.name })).toBeVisible();

	await context.setOffline(false);
	await page.getByRole('button', { name: 'Sincronizar' }).click();
	await expect(page.getByText(/cambios esperando sincronizarse/)).toHaveCount(0);

	const snapshot = (await (await page.request.get('/api/sync')).json()) as {
		parciantes: { id: number; firstName: string }[];
		attendance: { parcianteId: number }[];
	};
	const person = snapshot.parciantes.find((p) => p.firstName === who.first)!;
	expect(snapshot.attendance.some((a) => a.parcianteId === person.id)).toBe(true);
});
