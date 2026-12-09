/**
 * @file Vitest configuration for the unit tests, run with `npm run test:unit`.
 */

/**
 * External dependencies
 */
import { defineConfig } from 'vitest/config';

export default defineConfig( {
	test: {
		// Unit tests sit next to the code they test.
		include: [ 'packages/*/src/**/*.test.{ts,tsx}' ],
		environment: 'jsdom',
		setupFiles: [ './test/unit/setup.ts' ],
		// WordPress packages import JSON files, which Node only accepts when Vite processes them.
		server: { deps: { inline: [ /@wordpress\// ] } },
	},
} );
