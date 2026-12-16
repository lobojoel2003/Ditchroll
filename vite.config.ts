import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
	version: string;
};

function gitSha(): string {
	if (process.env.GIT_SHA) return process.env.GIT_SHA.slice(0, 7);
	if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 7);
	try {
		return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
			.toString()
			.trim();
	} catch {
		return 'local';
	}
}

const version = pkg.version;
const buildNumber = process.env.BUILD_NUMBER ?? process.env.GITHUB_RUN_NUMBER ?? '0';
const sha = gitSha();
const buildDate = new Date().toISOString();

export default defineConfig({
	define: {
		__APP_VERSION__: JSON.stringify(version),
		__BUILD_NUMBER__: JSON.stringify(buildNumber),
		__GIT_SHA__: JSON.stringify(sha),
		__BUILD_DATE__: JSON.stringify(buildDate)
	},
	plugins: [
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter({ out: 'build' }),
			version: { name: `${version}+${buildNumber}.${sha}` },
			csrf: { trustedOrigins: [] }
		})
	],
	server: { port: 5173 },
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}'],
					testTimeout: 30_000,
					hookTimeout: 60_000
				}
			}
		]
	}
});
