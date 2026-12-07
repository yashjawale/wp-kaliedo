/**
 * @file Unit tests for turning a drawn picture into the files of a srcset.
 */

/**
 * External dependencies
 */
import { describe, expect, it, vi } from 'vitest';

/**
 * Internal dependencies
 */
import { encodeImages, type Canvas, type WorkerRequest } from './encode';

/**
 * A request for a vertical picture of the largest size, in one flat color.
 */
const request: WorkerRequest = {
	source: {
		width: 1440,
		height: 810,
		data: new Uint8ClampedArray( 1440 * 810 * 4 ).fill( 128 ),
	},
	settings: {
		backdrop: 'image',
		focalPoint: { x: 0.5, y: 0.5 },
		pattern: 'vertical',
		mirrored: false,
		ripple: false,
		diamondSize: 3,
	},
};

/**
 * Makes pretend canvases, as there is no real one here.
 *
 * @param canWebp Whether the pretend browser can encode WebP.
 * @return The canvas factory and a list of every file it was asked for.
 */
function fakeCanvases( canWebp: boolean ) {
	const encoded: string[] = [];

	/**
	 * Makes one pretend canvas, whose files say what they were made from.
	 *
	 * @param width  Width in pixels.
	 * @param height Height in pixels.
	 * @return The canvas.
	 */
	const createCanvas = ( width: number, height: number ) =>
		( {
			element: {},
			context: { putImageData: vi.fn(), drawImage: vi.fn() },
			/**
			 * Pretends to encode, and notes what was asked for.
			 *
			 * @param type MIME type asked for.
			 * @return A small stand-in file.
			 */
			encode: async ( type: string ) => {
				// Like a real canvas, answer with PNG for a type it cannot make.
				const actual =
					type === 'image/webp' && ! canWebp ? 'image/png' : type;
				encoded.push( `${ width }x${ height } ${ type }` );
				return new Blob( [ `${ width }x${ height }` ], {
					type: actual,
				} );
			},
		} ) as unknown as Canvas;

	return { createCanvas, encoded };
}

// jsdom has no ImageData without the canvas package.
vi.stubGlobal( 'ImageData', Object );

describe( 'encodeImages', () => {
	it( 'encodes each size once as WebP', async () => {
		const { createCanvas, encoded } = fakeCanvases( true );

		const { format, images } = await encodeImages( request, createCanvas );

		expect( format ).toBe( 'webp' );
		expect( atob( images[ 480 ] ) ).toBe( '480x270' );
		expect( atob( images[ 960 ] ) ).toBe( '960x540' );
		expect( atob( images[ 1440 ] ) ).toBe( '1440x810' );
		expect( encoded ).toEqual( [
			'1x1 image/webp',
			'480x270 image/webp',
			'960x540 image/webp',
			'1440x810 image/webp',
		] );
	} );

	it( 'draws the pattern itself when there is no image', async () => {
		const { createCanvas } = fakeCanvases( true );

		const { images } = await encodeImages(
			{ settings: { ...request.settings, backdrop: 'checks' } },
			createCanvas
		);

		expect( atob( images[ 1440 ] ) ).toBe( '1440x810' );
	} );

	it( 'uses JPEG where the browser cannot encode WebP', async () => {
		const { createCanvas, encoded } = fakeCanvases( false );

		const { format } = await encodeImages( request, createCanvas );

		expect( format ).toBe( 'jpg' );
		expect( encoded.slice( 1 ) ).toEqual( [
			'480x270 image/jpeg',
			'960x540 image/jpeg',
			'1440x810 image/jpeg',
		] );
	} );
} );
