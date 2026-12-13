/**
 * @file End-to-end test for rendering a block into an image. The browser draws it, so
 * this needs a real one.
 */

/**
 * External dependencies
 */
import path from 'node:path';
import { expect, test } from '@wordpress/e2e-test-utils-playwright';

const IMAGE = path.resolve( import.meta.dirname, '../assets/kaliedo-test.jpg' );

test.describe( 'Rendered image', () => {
	test.afterEach( async ( { requestUtils } ) => {
		await requestUtils.deleteAllPosts();
		await requestUtils.deleteAllMedia();
	} );

	test( 'is made from the inspector and shown instead of the CSS effect', async ( {
		page,
		admin,
		editor,
		requestUtils,
	} ) => {
		const media = await requestUtils.uploadMedia( IMAGE );
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'wp-kaliedo/kaliedo',
			attributes: {
				backdrop: 'image',
				mediaId: media.id,
				url: media.source_url,
			},
		} );
		await editor.openDocumentSettingsSidebar();
		await page.getByRole( 'button', { name: 'Render image' } ).click();

		const inEditor = editor.canvas.locator(
			'.wp-block-wp-kaliedo-kaliedo__image'
		);
		// Drawing, uploading and resizing the image in the browser takes several seconds.
		await expect( inEditor ).toHaveAttribute( 'src', /\.webp$/, {
			timeout: 30_000,
		} );
		const postId = await editor.publishPost();

		// An upright phone screen, where the image is shown wider than the screen.
		await page.setViewportSize( { width: 390, height: 844 } );
		await page.goto( `/?p=${ postId }` );

		// The CSS layers are gone, and WordPress offers the smaller sizes too.
		const image = page.locator( '.wp-block-wp-kaliedo-kaliedo__image' );
		await expect(
			page.locator( '.wp-block-wp-kaliedo-kaliedo__background' )
		).toHaveCount( 0 );
		await expect( image ).toHaveAttribute( 'srcset', /768w/ );
		await expect( image ).toHaveAttribute( 'sizes', /max\(120vw, 120vh\)/ );

		// Shown about 1000px wide, so the 1024px file is picked. It is a picture, not a flat color.
		await expect
			.poll( () =>
				image.evaluate( ( element: HTMLImageElement ) =>
					element.complete ? element.currentSrc : ''
				)
			)
			.toMatch( /-1024x1024\.webp$/ );
		const colors = await image.evaluate( ( element: HTMLImageElement ) => {
			const canvas = document.createElement( 'canvas' );
			canvas.width = element.naturalWidth;
			canvas.height = element.naturalHeight;
			const context = canvas.getContext( '2d' )!;
			context.drawImage( element, 0, 0 );

			const found = new Set< string >();
			for ( let y = 0; y < canvas.height; y += 40 ) {
				for ( let x = 0; x < canvas.width; x += 40 ) {
					found.add( context.getImageData( x, y, 1, 1 ).data.join() );
				}
			}
			return found.size;
		} );
		expect( colors ).toBeGreaterThan( 50 );

		// Changing how the block looks removes the image, which would be out of date.
		await page.setViewportSize( { width: 1280, height: 800 } );
		await admin.editPost( postId! );
		await editor.selectBlocks(
			editor.canvas.locator( '[data-type="wp-kaliedo/kaliedo"]' )
		);
		await editor.openDocumentSettingsSidebar();
		await page
			.getByRole( 'combobox', { name: 'Direction' } )
			.selectOption( 'vertical' );
		await expect( inEditor ).toHaveCount( 0 );
		// The button is back. Once the new image is saved, the old one is deleted.
		await page.getByRole( 'button', { name: 'Render image' } ).click();
		await expect( inEditor ).toHaveAttribute( 'src', /vertical.*\.webp$/ );
		await page
			.getByRole( 'region', { name: 'Editor top bar' } )
			.getByRole( 'button', { name: 'Save', exact: true } )
			.click();

		await expect
			.poll( async () => {
				const files = await requestUtils.rest< { slug: string }[] >( {
					path: '/wp/v2/media',
				} );
				return files.map( ( file ) => file.slug ).sort();
			} )
			.toEqual( [ 'kaliedo-image-vertical', 'kaliedo-test' ] );
	} );
} );
