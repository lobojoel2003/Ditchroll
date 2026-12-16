import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests run against the production build (`npm run build` first).
 * Two servers: one with the demo acequia loaded, one empty for the setup flow.
 * Set E2E_DATABASE_URL to run the demo server against PostgreSQL instead of PGlite.
 */
const demoDb = process.env.E2E_DATABASE_URL ?? 'memory://';

export default defineConfig({
	testDir: 'tests/e2e',
	testMatch: '**/*.e2e.ts',
	fullyParallel: false,
	workers: 1,
	retries: process.env.CI ? 1 : 0,
	forbidOnly: Boolean(process.env.CI),
	reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
	use: {
		baseURL: 'http://localhost:4173',
		trace: 'off',
		locale: 'es-US',
		timezoneId: 'America/Denver'
	},
	projects: [
		{ name: 'desktop', use: { ...devices['Desktop Chrome'] } },
		{ name: 'phone', use: { ...devices['Pixel 7'] }, testMatch: '**/field.e2e.ts' }
	],
	webServer: [
		{
			command: 'node build',
			port: 4173,
			reuseExistingServer: !process.env.CI,
			env: {
				PORT: '4173',
				ORIGIN: 'http://localhost:4173',
				DATABASE_URL: demoDb,
				DEMO: 'true',
				REMINDERS: 'false'
			}
		},
		{
			command: 'node build',
			port: 4174,
			reuseExistingServer: !process.env.CI,
			env: {
				PORT: '4174',
				ORIGIN: 'http://localhost:4174',
				DATABASE_URL: 'memory://',
				DEMO: 'false',
				REMINDERS: 'false'
			}
		}
	]
});
