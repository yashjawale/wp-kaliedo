/**
 * @file End-to-end tests for the Kaliedo block in the block editor.
 */

/**
 * External dependencies
 */
import { expect, test } from '@wordpress/e2e-test-utils-playwright';

test.describe( 'Kaliedo block', () => {
	test.beforeEach( async ( { admin } ) => {
		await admin.createNewPost();
	} );

	test( 'can be inserted into a post', async ( { editor } ) => {
		await editor.insertBlock( { name: 'wp-kaliedo/kaliedo' } );

		const blocks = await editor.getBlocks();

		expect( blocks ).toHaveLength( 1 );
		expect( blocks[ 0 ].name ).toBe( 'wp-kaliedo/kaliedo' );
		await expect(
			editor.canvas.locator( '[data-type="wp-kaliedo/kaliedo"]' )
		).toBeVisible();
	} );

	test( 'keeps its default attributes in the post content', async ( {
		editor,
	} ) => {
		await editor.insertBlock( { name: 'wp-kaliedo/kaliedo' } );

		// Defaults are not written to the block comment, so it has no attributes.
		expect( await editor.getEditedPostContent() ).toContain(
			'<!-- wp:wp-kaliedo/kaliedo -->'
		);
	} );
} );
