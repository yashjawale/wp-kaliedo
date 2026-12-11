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

	test( 'starts as a pattern, so it needs no image', async ( {
		editor,
		page,
	} ) => {
		await editor.insertBlock( { name: 'wp-kaliedo/kaliedo' } );

		await expect(
			editor.canvas.locator( '.wp-block-wp-kaliedo-kaliedo__background' )
		).toBeVisible();
		await expect(
			editor.canvas.getByText( 'Choose an image' )
		).toBeHidden();
		await expect(
			page.getByRole( 'button', { name: 'Upload' } )
		).toBeHidden();
	} );

	test( 'saves the chosen pattern', async ( { editor, page } ) => {
		await editor.insertBlock( { name: 'wp-kaliedo/kaliedo' } );
		await editor.openDocumentSettingsSidebar();

		await page
			.getByRole( 'combobox', { name: 'Made from' } )
			.selectOption( 'ripples' );

		const [ block ] = await editor.getBlocks();

		expect( block.attributes.backdrop ).toBe( 'ripples' );
		expect( await editor.getEditedPostContent() ).toContain(
			'"backdrop":"ripples"'
		);
	} );

	test( 'asks for an image when the source is changed to image', async ( {
		editor,
		page,
	} ) => {
		await editor.insertBlock( { name: 'wp-kaliedo/kaliedo' } );
		await editor.openDocumentSettingsSidebar();

		await page
			.getByRole( 'combobox', { name: 'Made from' } )
			.selectOption( 'image' );

		await expect(
			editor.canvas.getByText( 'Choose an image' )
		).toBeVisible();

		// The source stays in the sidebar, so a pattern can be chosen without an image.
		await page
			.getByRole( 'combobox', { name: 'Made from' } )
			.selectOption( 'dots' );

		const [ block ] = await editor.getBlocks();

		expect( block.attributes.backdrop ).toBe( 'dots' );
	} );
} );
