/**
 * @file Turns the Render image setting on or off in the end-to-end tests.
 */

/**
 * External dependencies
 */
import { expect, type Admin } from '@wordpress/e2e-test-utils-playwright';
import type { Page } from '@playwright/test';

/**
 * Label of the checkbox on the settings page.
 */
export const CHECKBOX_LABEL =
	'Show the Kaliedo effect as an image on the front end';

/**
 * Opens the settings page, sets the Render image checkbox and saves.
 *
 * @param page    Playwright page.
 * @param admin   Admin helpers.
 * @param enabled Whether the box should be checked.
 */
export async function saveRenderImage(
	page: Page,
	admin: Admin,
	enabled: boolean
) {
	await admin.visitAdminPage( 'themes.php', 'page=wp-kaliedo' );
	await page.getByLabel( CHECKBOX_LABEL ).setChecked( enabled );
	await page.getByRole( 'button', { name: 'Save Changes' } ).click();
	await expect(
		page.locator( '#setting-error-settings_updated' )
	).toBeVisible();
}
