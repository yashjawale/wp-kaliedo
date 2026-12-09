/**
 * @file Runs once before the end-to-end tests: activates the plugin and logs in.
 */

/**
 * External dependencies
 */
import { request, type FullConfig } from '@playwright/test';
import { RequestUtils } from '@wordpress/e2e-test-utils-playwright';

/**
 * Activates the plugin and saves the admin login for the tests to reuse.
 *
 * @param config Playwright configuration.
 */
export default async function globalSetup( config: FullConfig ) {
	const { baseURL, storageState } = config.projects[ 0 ].use;
	const requestContext = await request.newContext( { baseURL } );
	const requestUtils = new RequestUtils( requestContext, {
		storageStatePath:
			typeof storageState === 'string' ? storageState : undefined,
	} );

	// Logs in and saves the cookies and nonce to the storage state.
	await requestUtils.setupRest();
	await requestUtils.activatePlugin( 'wp-kaliedo' );

	// A site needs a theme to show anything on the front end, which some tests visit.
	await requestUtils.activateTheme( 'twentytwentythree' );

	await requestContext.dispose();
}
