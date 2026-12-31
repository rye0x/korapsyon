import { defineConfig, devices } from 'playwright/test';

export default defineConfig({
	webServer: [
		{
			command: 'pnpm exec wrangler dev --port 2073',
			port: 2073,
			reuseExistingServer: !process.env.CI,
			timeout: 120_000
		},
		{
			command: 'pnpm exec vite dev --port 5373 --strictPort',
			url: 'http://localhost:5373',
			env: { VITE_REALTIME_HOST: '127.0.0.1:2073' },
			reuseExistingServer: !process.env.CI,
			timeout: 120_000
		}
	],
	testDir: 'e2e',
	testMatch: '**/*.spec.ts',
	timeout: 90_000,
	expect: { timeout: 10_000 },
	fullyParallel: false,
	workers: 1,
	use: {
		baseURL: 'http://localhost:5373',
		trace: 'on-first-retry'
	},
	projects: [
		{
			name: 'chromium',
			use: { ...devices['Desktop Chrome'] }
		}
	]
});
