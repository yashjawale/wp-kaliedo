/**
 * @file Draws the Kaliedo images in the browser: loads the image, draws the effect
 * with draw.ts, scales it to every size and encodes it as WebP (or JPEG).
 */

/**
 * Internal dependencies
 */
import type { Attributes } from '../types';
import { IMAGE_WIDTHS, drawKaliedo, getImageHeight } from './draw';

/**
 * Images ready to send to the server.
 */
export type RenderedImages = {
	format: 'webp' | 'jpg';
	/** Base64 image data by width. */
	images: Record< number, string >;
};

/**
 * A size in pixels.
 */
type Size = { width: number; height: number };

/**
 * Part of an image that fills a box like background-size: cover.
 */
export type CoverRect = Size & { x: number; y: number };

/**
 * Works out which part of an image fills a box, like background-size: cover with a
 * background position at the focal point.
 *
 * @param source Size of the image.
 * @param box    Size of the box.
 * @param focal  Focal point, with "x" and "y" from 0 to 1.
 * @return The part of the image to draw into the box.
 */
export function getCoverRect(
	source: Size,
	box: Size,
	focal: Attributes[ 'focalPoint' ]
): CoverRect {
	const scale = Math.max(
		box.width / source.width,
		box.height / source.height
	);
	const width = box.width / scale;
	const height = box.height / scale;

	return {
		x: ( source.width - width ) * focal.x,
		y: ( source.height - height ) * focal.y,
		width,
		height,
	};
}

/**
 * Loads an image.
 *
 * @param url Address of the image.
 * @return The loaded image.
 */
async function loadImage( url: string ) {
	const image = new Image();
	image.src = url;
	await image.decode();
	return image;
}

/**
 * Makes a canvas.
 *
 * @param width  Width in pixels.
 * @param height Height in pixels.
 * @return The canvas and its 2D context.
 */
function createCanvas( width: number, height: number ) {
	const canvas = document.createElement( 'canvas' );
	canvas.width = width;
	canvas.height = height;

	const context = canvas.getContext( '2d' )!;
	context.imageSmoothingQuality = 'high';

	return { canvas, context };
}

/**
 * Encodes a canvas as an image file.
 *
 * @param canvas  Canvas to encode.
 * @param type    MIME type to ask for.
 * @param quality Quality from 0 to 1.
 * @return The file. Its type is not the asked one if the browser cannot make it.
 */
function toBlob( canvas: HTMLCanvasElement, type: string, quality: number ) {
	return new Promise< Blob >( ( resolve, reject ) =>
		canvas.toBlob(
			( blob ) =>
				blob
					? resolve( blob )
					: reject( new Error( 'No image data.' ) ),
			type,
			quality
		)
	);
}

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
 * Draws the images of a block.
 *
 * The largest size is drawn from the image, and the others are scaled down from it.
 * Everything is WebP, or JPEG if the browser cannot encode WebP (Safari cannot).
 *
 * @param attributes Block attributes. The image is read from `url`.
 * @return The images, ready to send.
 */
export async function renderImages(
	attributes: Attributes
): Promise< RenderedImages > {
	const source = await loadImage( attributes.url! );
	const width = Math.max( ...IMAGE_WIDTHS );
	const height = getImageHeight( attributes.pattern, width );

	// Fill the picture with the source, like background-size: cover.
	const cover = createCanvas( width, height );
	const rect = getCoverRect(
		{ width: source.naturalWidth, height: source.naturalHeight },
		{ width, height },
		attributes.focalPoint
	);
	cover.context.drawImage(
		source,
		rect.x,
		rect.y,
		rect.width,
		rect.height,
		0,
		0,
		width,
		height
	);

	// Draw the effect. This throws if the image comes from another site without CORS.
	const drawn = drawKaliedo(
		{
			width,
			height,
			data: cover.context.getImageData( 0, 0, width, height ).data,
		},
		attributes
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

	const largeBlob = await toBlob( large.canvas, 'image/webp', 0.8 );
	const format = largeBlob.type === 'image/webp' ? 'webp' : 'jpg';
	const type = format === 'webp' ? 'image/webp' : 'image/jpeg';
	const quality = format === 'webp' ? 0.8 : 0.82;
	const images: Record< number, string > = {};

	for ( const imageWidth of IMAGE_WIDTHS ) {
		const scaled = createCanvas(
			imageWidth,
			getImageHeight( attributes.pattern, imageWidth )
		);
		scaled.context.drawImage(
			large.canvas,
			0,
			0,
			scaled.canvas.width,
			scaled.canvas.height
		);
		images[ imageWidth ] = await toBase64(
			await toBlob( scaled.canvas, type, quality )
		);
	}

	return { format, images };
}
