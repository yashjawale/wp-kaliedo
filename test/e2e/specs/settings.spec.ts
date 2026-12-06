/**
 * @file End-to-end tests for the Kaliedo settings page under Appearance.
 */

/**
 * External dependencies
 */
import { expect, test } from '@wordpress/e2e-test-utils-playwright';

/**
 * Internal dependencies
 */
import { CHECKBOX_LABEL, saveRenderImage } from '../render-image-setting';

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
