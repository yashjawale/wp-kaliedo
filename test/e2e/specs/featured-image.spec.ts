/**
 * @file End-to-end test for creating a featured image from the Featured image panel. The
 * browser draws the image, so this needs a real one.
 */

/**
 * External dependencies
 */
import { expect, test } from '@wordpress/e2e-test-utils-playwright';

test.describe( 'Featured image', () => {
	test.afterEach( async ( { requestUtils } ) => {
		await requestUtils.deleteAllPosts();
		await requestUtils.deleteAllMedia();
	} );

	test( 'is created from the panel, and can be edited again', async ( {
		page,
		admin,
		editor,
		requestUtils,
	} ) => {
		await admin.createNewPost();
		await editor.openDocumentSettingsSidebar();

		await page
			.getByRole( 'button', { name: 'Create with Kaliedo' } )
			.click();
		const dialog = page.getByRole( 'dialog', {
			name: 'Create a featured image',
		} );

		// The preview is drawn from the same SVG as the image.
		await expect(
			dialog.getByRole( 'img', { name: 'Preview of the featured image' } )
		).toHaveAttribute( 'src', /^data:image\/svg\+xml/ );

		// It has the same controls as the block's sidebar, as both use look-controls.tsx.
		await expect(
			dialog.getByRole( 'slider', { name: 'Diamond size' } )
		).toBeVisible();
		// The glass starts off, and its sliders appear when it is turned on.
		const frost = dialog.getByRole( 'slider', { name: 'Frost' } );
		await expect( frost ).toBeHidden();
		await dialog
			.getByRole( 'checkbox', { name: 'Glass', exact: true } )
			.check();
		await expect( frost ).toBeVisible();

		await dialog
			.getByRole( 'combobox', { name: 'Direction' } )
			.selectOption( 'vertical' );

		// A duotone from the theme's presets is in the picture, so in the preview too.
		const preview = dialog.getByRole( 'img', {
			name: 'Preview of the featured image',
		} );
		await expect( preview ).not.toHaveAttribute(
			'src',
			/wp-kaliedo-duotone/
		);
		await dialog.getByRole( 'button', { name: 'Duotone' } ).click();
		await page.getByRole( 'option', { name: 'Dark grayscale' } ).click();
		await page.keyboard.press( 'Escape' );
		await expect( preview ).toHaveAttribute( 'src', /wp-kaliedo-duotone/ );

		await dialog
			.getByRole( 'button', { name: 'Set as featured image' } )
			.click();

		// Drawing, uploading and resizing the image in the browser takes several seconds.
		await expect( dialog ).toBeHidden( { timeout: 30_000 } );
		const button = page.getByRole( 'button', {
			name: 'Edit Kaliedo image',
		} );
		await expect( button ).toBeVisible();

		const id = await page.evaluate( () =>
			(
				window as unknown as {
					wp: {
						data: {
							select: ( store: string ) => {
								getEditedPostAttribute: (
									name: string
								) => number;
							};
						};
					};
				}
			 ).wp.data
				.select( 'core/editor' )
				.getEditedPostAttribute( 'featured_media' )
		);
		expect( id ).toBeGreaterThan( 0 );

		// A JPEG with the shape of a link preview, at twice its usual size. It is marked, so
		// it is cleaned up once unused.
		const media = await requestUtils.rest< {
			mime_type: string;
			media_details: { width: number; height: number };
			meta: Record< string, unknown >;
		} >( { path: `/wp/v2/media/${ id }` } );
		expect( media.mime_type ).toBe( 'image/jpeg' );
		expect( media.media_details.width ).toBe( 2400 );
		expect( media.media_details.height ).toBe( 1260 );
		expect( media.meta._wp_kaliedo_render ).toBe( true );
		expect(
			JSON.parse( String( media.meta._wp_kaliedo_attributes ) )
		).toMatchObject( {
			duotone: [ '#000000', '#7f7f7f' ],
		} );

		// The settings come back when the image is edited.
		await button.click();
		await expect(
			dialog.getByRole( 'combobox', { name: 'Direction' } )
		).toHaveValue( 'vertical' );
		await expect(
			dialog.getByRole( 'img', { name: 'Preview of the featured image' } )
		).toHaveAttribute( 'src', /wp-kaliedo-duotone/ );
	} );

	test( 'needs an image when it is made from one', async ( {
		page,
		admin,
		editor,
	} ) => {
		await admin.createNewPost();
		await editor.openDocumentSettingsSidebar();
		await page
			.getByRole( 'button', { name: 'Create with Kaliedo' } )
			.click();

		const dialog = page.getByRole( 'dialog', {
			name: 'Create a featured image',
		} );
		await dialog
			.getByRole( 'combobox', { name: 'Made from' } )
			.selectOption( 'image' );

		await expect(
			dialog.getByRole( 'button', { name: 'Set as featured image' } )
		).toBeDisabled();
		await expect(
			dialog.getByRole( 'button', { name: 'Choose image' } )
		).toBeVisible();
	} );
} );
