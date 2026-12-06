/**
 * @file Playwright configuration for the end-to-end tests, run with `npm run test:e2e`.
 */

/**
 * External dependencies
 */
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

// `wp-scripts test-playwright` sets WP_BASE_URL from the port in .wp-env.test.json.
const baseURL = process.env.WP_BASE_URL ?? 'http://localhost:8889';
const artifacts = process.env.WP_ARTIFACTS_PATH ?? path.resolve( 'artifacts' );

export default defineConfig( {
	testDir: './test/e2e/specs',
	globalSetup: './test/e2e/global-setup.ts',
	outputDir: path.join( artifacts, 'test-results' ),
	reporter: process.env.CI ? 'github' : 'list',
	forbidOnly: !! process.env.CI,
	retries: process.env.CI ? 2 : 0,
	// The tests share one WordPress site, so they run one after another.
	workers: 1,
	timeout: 100_000,
	use: {
		baseURL,
		storageState: path.join( artifacts, 'storage-states/admin.json' ),
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure',
	},
	webServer: {
		command: 'npm run env -- start --config=.wp-env.test.json',
		url: baseURL,
		timeout: 300_000,
		reuseExistingServer: true,
	},
	projects: [ { name: 'chromium', use: { ...devices[ 'Desktop Chrome' ] } } ],
} );
