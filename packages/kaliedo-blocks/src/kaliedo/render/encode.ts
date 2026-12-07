/**
 * @file Draws the effect and turns it into the image files of a srcset: every size,
 * as WebP (or JPEG), in base64.
 *
 * It runs in the worker (worker.ts), or on the page when the browser cannot use one.
 * Each of them passes in its own kind of canvas.
 */

/**
 * Internal dependencies
 */
import { drawBackdrop, type BackdropSettings } from './backdrop';
import { IMAGE_WIDTHS, drawKaliedo, getImageHeight, type Pixels } from './draw';

/**
 * Images ready to send to the server.
 */
export type RenderedImages = {
	format: 'webp' | 'jpg';
	/** Base64 image data by width. */
	images: Record< number, string >;
};

/**
 * What the worker is sent.
 */
export type WorkerRequest = {
	/**
	 * The block's image, cropped to the size of the largest file. Left out for a
	 * built-in pattern, which is drawn here.
	 */
	source?: Pixels;
	settings: BackdropSettings;
};

/**
 * The parts of a canvas that are needed here.
 */
export type Canvas = {
	/** The canvas itself, to copy from. */
	element: CanvasImageSource;
	context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
	/** The type of the file is not the asked one if the browser cannot make it. */
	encode: ( type: string, quality: number ) => Promise< Blob >;
};

/**
 * Turns a file into base64 text.
 *
 * @param blob File to read.
 * @return Base64 data.
 */
async function toBase64( blob: Blob ) {
	const bytes = new Uint8Array( await blob.arrayBuffer() );
	let binary = '';

	// In chunks, as a long list of arguments would overflow the stack.
	for ( let start = 0; start < bytes.length; start += 0x8000 ) {
		binary += String.fromCharCode(
			...bytes.subarray( start, start + 0x8000 )
		);
	}

	return btoa( binary );
}

/**
 * Draws the effect and encodes every size of it.
 *
 * The largest size is drawn, and the others are scaled down from it. Everything is
 * WebP, or JPEG if the browser cannot encode WebP (Safari cannot).
 *
 * @param request          What to draw.
 * @param request.source   Pixels of the image, unless the block uses a pattern.
 * @param request.settings The block's settings.
 * @param createCanvas     Makes a canvas of a size.
 * @return The images, ready to send.
 */
export async function encodeImages(
	{ source, settings }: WorkerRequest,
	createCanvas: ( width: number, height: number ) => Canvas
): Promise< RenderedImages > {
	const width = Math.max( ...IMAGE_WIDTHS );
	const height = getImageHeight( settings.pattern, width );
	const drawn = drawKaliedo(
		source ?? drawBackdrop( settings, width, height ),
		settings
	);
	const large = createCanvas( width, height );
	large.context.putImageData(
		new ImageData(
			drawn.data as Uint8ClampedArray< ArrayBuffer >,
			width,
			height
		),
		0,
		0
	);

	// Find out with a tiny canvas, so that no large file is encoded just for this.
	const probe = await createCanvas( 1, 1 ).encode( 'image/webp', 0.8 );
	const format = probe.type === 'image/webp' ? 'webp' : 'jpg';
	const type = format === 'webp' ? 'image/webp' : 'image/jpeg';
	const quality = format === 'webp' ? 0.8 : 0.82;
	const images: Record< number, string > = {};

	for ( const imageWidth of IMAGE_WIDTHS ) {
		let canvas = large;

		if ( imageWidth !== width ) {
			const imageHeight = getImageHeight( settings.pattern, imageWidth );
			canvas = createCanvas( imageWidth, imageHeight );
			canvas.context.imageSmoothingQuality = 'high';
			canvas.context.drawImage(
				large.element,
				0,
				0,
				imageWidth,
				imageHeight
			);
		}

		images[ imageWidth ] = await toBase64(
			await canvas.encode( type, quality )
		);
	}

	return { format, images };
}
