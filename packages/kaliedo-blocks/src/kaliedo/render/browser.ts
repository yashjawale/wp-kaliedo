/**
 * @file Draws the Kaliedo images in the browser: loads the image on the page, then
 * draws and encodes it in a worker (or on the page, if a worker cannot be used).
 */

/**
 * Internal dependencies
 */
import type { Attributes } from '../types';
import { IMAGE_WIDTHS, getImageHeight } from './draw';
import {
	encodeImages,
	type Canvas,
	type RenderedImages,
	type WorkerRequest,
} from './encode';

declare global {
	interface Window {
		/** Address of the built worker.ts, set by includes/editor.php. */
		wpKaliedoRenderWorkerUrl?: string;
	}
}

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
 * Makes a canvas on the page.
 *
 * @param width  Width in pixels.
 * @param height Height in pixels.
 * @return The canvas.
 */
function createCanvas( width: number, height: number ): Canvas {
	const element = document.createElement( 'canvas' );
	element.width = width;
	element.height = height;

	return {
		element,
		context: element.getContext( '2d' )!,
		/**
		 * Encodes the canvas as an image file.
		 *
		 * @param type    MIME type to ask for.
		 * @param quality Quality from 0 to 1.
		 * @return The file.
		 */
		encode: ( type, quality ) =>
			new Promise( ( resolve, reject ) =>
				element.toBlob(
					( blob ) =>
						blob
							? resolve( blob )
							: reject( new Error( 'No image data.' ) ),
					type,
					quality
				)
			),
	};
}

/**
 * Draws and encodes the images in a worker, so the editor stays usable.
 *
 * @param url     Address of the worker.
 * @param request What to draw.
 * @return The images.
 */
function encodeInWorker( url: string, request: WorkerRequest ) {
	return new Promise< RenderedImages >( ( resolve, reject ) => {
		const worker = new Worker( url, { type: 'module' } );

		/**
		 * Stops the worker and passes on what it made.
		 *
		 * @param rendered The images, or null if there are none.
		 */
		const finish = ( rendered: RenderedImages | null ) => {
			worker.terminate();

			if ( rendered ) {
				resolve( rendered );
			} else {
				reject( new Error( 'The worker could not draw the image.' ) );
			}
		};

		/**
		 * Takes the answer of the worker.
		 *
		 * @param event      Message from the worker.
		 * @param event.data The images, or null.
		 */
		worker.onmessage = ( { data } ) => finish( data );

		/**
		 * Gives up when the worker does not start or crashes.
		 */
		worker.onerror = () => finish( null );
		worker.postMessage( request );
	} );
}

/**
 * Draws the images of a block.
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
	cover.context.imageSmoothingQuality = 'high';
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

	// Reading the pixels throws if the image comes from another site without CORS.
	const request: WorkerRequest = {
		source: {
			width,
			height,
			data: cover.context.getImageData( 0, 0, width, height ).data,
		},
		settings: attributes,
	};
	const workerUrl = window.wpKaliedoRenderWorkerUrl;

	if ( workerUrl && typeof OffscreenCanvas !== 'undefined' ) {
		try {
			return await encodeInWorker( workerUrl, request );
		} catch {
			// Such as a security policy that blocks workers. Draw on the page instead.
		}
	}

	return encodeImages( request, createCanvas );
}
