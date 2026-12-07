/**
 * @file End-to-end tests for drawing the images when a post is saved. The drawing runs
 * in the browser, so this needs a real one.
 */

/**
 * External dependencies
 */
import path from 'node:path';
import {
	expect,
	test,
	type Admin,
	type Editor,
} from '@wordpress/e2e-test-utils-playwright';
import type { Page } from '@playwright/test';

/**
 * Internal dependencies
 */
import { saveRenderImage } from '../render-image-setting';

const IMAGE = path.resolve( import.meta.dirname, '../assets/kaliedo-test.jpg' );

/**
 * Tells whether a request or response is for saving images, not for the status.
 *
 * @param url Address of the request.
 * @return Whether it is the save call.
 */
function isSave( url: string ) {
	const decoded = decodeURIComponent( url );
	return (
		decoded.includes( '/wp-kaliedo/v1/images' ) &&
		! decoded.includes( '/images/status' )
	);
}

/**
 * Tells whether a request or response is for the status of the images.
 *
 * @param url Address of the request.
 * @return Whether it is the status call.
 */
function isStatus( url: string ) {
	return decodeURIComponent( url ).includes( '/wp-kaliedo/v1/images/status' );
}

/**
 * Waits for the editor to say the images are ready. Until then it asks before the page
 * is left, which would stop the test from going elsewhere.
 *
 * @param page    The editor page.
 * @param timeout How long the drawing may take, in milliseconds.
 */
async function waitForImages( page: Page, timeout?: number ) {
	await expect(
		page
			.getByTestId( 'snackbar' )
			.filter( { hasText: 'Kaliedo images are ready.' } )
	).toBeVisible( { timeout } );
}

/**
 * Tries to leave the page, as a browser would.
 *
 * @param page The editor page.
 * @return Whether the browser would ask first.
 */
function asksBeforeLeaving( page: Page ) {
	return page.evaluate(
		() =>
			! window.dispatchEvent(
				new Event( 'beforeunload', { cancelable: true } )
			)
	);
}

/**
 * An uploaded image.
 */
type Media = { id: number; source_url: string };

/**
 * Inserts a Kaliedo block that uses an uploaded image into a new post.
 *
 * @param admin  Admin helpers.
 * @param editor Editor helpers.
 * @param media  The uploaded image.
 */
async function insertImageBlock( admin: Admin, editor: Editor, media: Media ) {
	await admin.createNewPost();
	await editor.insertBlock( {
		name: 'wp-kaliedo/kaliedo',
		attributes: {
			backdrop: 'image',
			mediaId: media.id,
			url: media.source_url,
		},
	} );
}

test.describe( 'Rendering images on save', () => {
	test.afterEach( async ( { page, admin, requestUtils } ) => {
		await saveRenderImage( page, admin, false );
		await requestUtils.deleteAllPosts();
		await requestUtils.deleteAllMedia();
	} );

	test( 'draws the image in the browser and shows it on the front end', async ( {
		page,
		admin,
		editor,
		requestUtils,
	} ) => {
		await saveRenderImage( page, admin, true );
		const media = await requestUtils.uploadMedia( IMAGE );
		await insertImageBlock( admin, editor, media );

		// Count the files encoded on the page, which should be none: that is the worker's job.
		await page.evaluate( () => {
			const { toBlob } = HTMLCanvasElement.prototype;
			document.body.dataset.pageEncodes = '0';
			/**
			 * Counts the call, then encodes as usual.
			 *
			 * @param {Parameters<HTMLCanvasElement['toBlob']>} args Arguments of toBlob.
			 */
			HTMLCanvasElement.prototype.toBlob = function ( ...args ) {
				document.body.dataset.pageEncodes = String(
					Number( document.body.dataset.pageEncodes ) + 1
				);
				toBlob.apply( this, args );
			};
		} );
		const worker = page.waitForEvent( 'worker', ( started ) =>
			started.url().includes( 'render-worker' )
		);
		// Hold the upload back, to look at the editor while the images are not saved.
		/**
		 * Lets the upload go on. Replaced by the function that does so, below.
		 */
		let release = () => {};
		const held = new Promise< void >( ( resolve ) => {
			release = resolve;
		} );
		await page.route(
			( url ) => isSave( url.href ),
			async ( route ) => {
				await held;
				await route.continue();
			}
		);
		const saved = page.waitForResponse( ( response ) =>
			isSave( response.url() )
		);
		const postId = await editor.publishPost();
		await worker;

		// The editor says what it is doing, and asks before the page is left.
		await expect(
			page
				.getByTestId( 'snackbar' )
				.filter( { hasText: 'Preparing Kaliedo images.' } )
		).toBeVisible();
		expect( await asksBeforeLeaving( page ) ).toBe( true );

		release();
		expect( ( await saved ).status() ).toBe( 200 );
		await waitForImages( page );
		expect( await asksBeforeLeaving( page ) ).toBe( false );
		await expect( page.locator( 'body' ) ).toHaveAttribute(
			'data-page-encodes',
			'0'
		);

		await page.goto( `/?p=${ postId }` );

		// The CSS layers are gone, and the image has every size.
		const image = page.locator( '.wp-block-wp-kaliedo-kaliedo__image' );
		await expect(
			page.locator( '.wp-block-wp-kaliedo-kaliedo__background' )
		).toHaveCount( 0 );
		await expect( image ).toHaveAttribute(
			'srcset',
			/-480\.(webp|jpg) 480w, .+-960\.(webp|jpg) 960w, .+-1440\.(webp|jpg) 1440w/
		);

		// The browser can load it, and it is a picture, not a flat color.
		await expect
			.poll( () =>
				image.evaluate( ( element: HTMLImageElement ) =>
					element.complete ? element.naturalWidth : 0
				)
			)
			.toBeGreaterThan( 0 );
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

		// Kept with the test results, to look at.
		const source = ( await image.getAttribute( 'src' ) )!;
		await test.info().attach( 'rendered-image', {
			body: await ( await page.request.get( source ) ).body(),
			contentType: source.endsWith( '.webp' )
				? 'image/webp'
				: 'image/jpeg',
		} );
	} );

	test( 'draws on the page when the worker cannot be used', async ( {
		page,
		admin,
		editor,
		requestUtils,
	} ) => {
		await saveRenderImage( page, admin, true );
		const media = await requestUtils.uploadMedia( IMAGE );
		await insertImageBlock( admin, editor, media );
		await page.evaluate( () => {
			window.wpKaliedoRenderWorkerUrl = '/no-such-worker.js';
		} );

		const saved = page.waitForResponse( ( response ) =>
			isSave( response.url() )
		);
		await editor.publishPost();
		expect( ( await saved ).status() ).toBe( 200 );
		await waitForImages( page );
	} );

	test( 'renders the images of existing posts from the settings page', async ( {
		page,
		admin,
		editor,
		requestUtils,
	} ) => {
		// Published while the setting is off, so it has no images.
		const media = await requestUtils.uploadMedia( IMAGE );
		await insertImageBlock( admin, editor, media );
		const postId = await editor.publishPost();
		await saveRenderImage( page, admin, true );

		const button = page.getByRole( 'button', {
			name: 'Render existing images',
		} );
		await button.click();
		await expect(
			page
				.locator( '.components-notice' )
				.filter( { hasText: 'Rendered images for 1 block.' } )
		).toBeVisible();
		expect( await asksBeforeLeaving( page ) ).toBe( false );

		// Nothing is left the second time.
		await button.click();
		await expect(
			page
				.locator( '.components-notice' )
				.filter( { hasText: 'Rendered images for 0 blocks.' } )
		).toBeVisible();

		await page.goto( `/?p=${ postId }` );
		await expect(
			page.locator( '.wp-block-wp-kaliedo-kaliedo__image' )
		).toHaveCount( 1 );
	} );

	test( 'does not draw anything when Render image is off', async ( {
		page,
		admin,
		editor,
		requestUtils,
	} ) => {
		const media = await requestUtils.uploadMedia( IMAGE );
		const saves: string[] = [];
		page.on( 'request', ( request ) => {
			if ( isSave( request.url() ) ) {
				saves.push( request.url() );
			}
		} );
		await insertImageBlock( admin, editor, media );

		const status = page.waitForResponse( ( response ) =>
			isStatus( response.url() )
		);
		const postId = await editor.publishPost();
		expect( ( await ( await status ).json() ).enabled ).toBe( false );

		// The front end still has the CSS version.
		await page.goto( `/?p=${ postId }` );
		await expect(
			page.locator( '.wp-block-wp-kaliedo-kaliedo__background' )
		).toHaveCount( 1 );
		await expect(
			page.locator( '.wp-block-wp-kaliedo-kaliedo__image' )
		).toHaveCount( 0 );
		expect( saves ).toEqual( [] );
	} );

	test( 'draws with tints that are not hex colors', async ( {
		page,
		admin,
		editor,
	} ) => {
		await saveRenderImage( page, admin, true );
		await admin.createNewPost();
		// Blues, where the default tints are reds. New each run, to have something to draw.
		await editor.insertBlock( {
			name: 'wp-kaliedo/kaliedo',
			attributes: {
				backdrop: 'checks',
				tint1: `rgb(0, ${ Date.now() % 40 }, 255)`,
				tint2: 'hsl(240 100% 40%)',
				tint3: 'blue',
				tint4: 'oklch(0.3 0.15 264)',
			},
		} );

		const postId = await editor.publishPost();
		await waitForImages( page, 30_000 );

		await page.goto( `/?p=${ postId }` );
		const image = page.locator( '.wp-block-wp-kaliedo-kaliedo__image' );
		await expect
			.poll( () =>
				image.evaluate( ( element: HTMLImageElement ) =>
					element.complete ? element.naturalWidth : 0
				)
			)
			.toBeGreaterThan( 0 );

		// Shrunk to one pixel, which gives the average color.
		const [ red, , blue ] = await image.evaluate(
			( element: HTMLImageElement ) => {
				const canvas = document.createElement( 'canvas' );
				canvas.width = 1;
				canvas.height = 1;
				const context = canvas.getContext( '2d' )!;
				context.drawImage( element, 0, 0, 1, 1 );
				return Array.from( context.getImageData( 0, 0, 1, 1 ).data );
			}
		);
		expect( blue ).toBeGreaterThan( red * 2 );
	} );

	test( 'draws the built-in patterns too', async ( {
		page,
		admin,
		editor,
	} ) => {
		await saveRenderImage( page, admin, true );
		await admin.createNewPost();
		// Pattern images stay on the server, so use a new tint to have something to draw.
		const tint1 = `#${ Date.now().toString( 16 ).slice( -6 ) }`;
		for ( const backdrop of [
			'aurora',
			'ripples',
			'rings',
			'dots',
			'checks',
		] ) {
			await editor.insertBlock( {
				name: 'wp-kaliedo/kaliedo',
				attributes: { backdrop, tint1 },
			} );
		}

		const postId = await editor.publishPost();
		// Five blocks are drawn one after the other.
		await waitForImages( page, 60_000 );

		await page.goto( `/?p=${ postId }` );
		const images = page.locator( '.wp-block-wp-kaliedo-kaliedo__image' );
		await expect( images ).toHaveCount( 5 );

		// Each is a picture of its own.
		const sources = await images.evaluateAll( ( elements ) =>
			elements.map( ( element ) => element.getAttribute( 'src' ) )
		);
		expect( new Set( sources ).size ).toBe( 5 );
	} );
} );
