/**
 * @file End-to-end tests for the Kaliedo settings page under Appearance.
 */

/**
 * External dependencies
 */
import { expect, test, type Admin } from '@wordpress/e2e-test-utils-playwright';
import type { Page } from '@playwright/test';

const CHECKBOX_LABEL = 'Show the Kaliedo effect as an image on the front end';

/**
 * Opens the settings page, sets the Render image checkbox and saves.
 *
 * @param page    Playwright page.
 * @param admin   Admin helpers.
 * @param enabled Whether the box should be checked.
 */
async function saveRenderImage( page: Page, admin: Admin, enabled: boolean ) {
	await admin.visitAdminPage( 'themes.php', 'page=wp-kaliedo' );
	await page.getByLabel( CHECKBOX_LABEL ).setChecked( enabled );
	await page.getByRole( 'button', { name: 'Save Changes' } ).click();
	await expect(
		page.locator( '#setting-error-settings_updated' )
	).toBeVisible();
}

test.describe( 'Kaliedo settings page', () => {
	// Leaves the option off, even if a test fails halfway.
	test.afterEach( async ( { page, admin } ) => {
		await saveRenderImage( page, admin, false );
	} );

	test( 'is listed under Appearance', async ( { page, admin } ) => {
		await admin.visitAdminPage( 'themes.php', 'page=wp-kaliedo' );

		await expect(
			page
				.locator( '#menu-appearance' )
				.getByRole( 'link', { name: 'Kaliedo' } )
		).toBeAttached();
		await expect(
			page.getByRole( 'heading', { name: 'Kaliedo', level: 1 } )
		).toBeVisible();
	} );

	test( 'saves the Render image option', async ( { page, admin } ) => {
		const checkbox = page.getByLabel( CHECKBOX_LABEL );

		await saveRenderImage( page, admin, true );
		await expect( checkbox ).toBeChecked();

		// Still on after a fresh visit.
		await admin.visitAdminPage( 'themes.php', 'page=wp-kaliedo' );
		await expect( checkbox ).toBeChecked();

		await saveRenderImage( page, admin, false );
		await expect( checkbox ).not.toBeChecked();
	} );
} );
