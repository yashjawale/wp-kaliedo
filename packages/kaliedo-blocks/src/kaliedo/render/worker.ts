/**
 * @file Draws the images away from the page, so that the editor does not freeze.
 *
 * It is built on its own (see wpScriptModuleExports in package.json), so it must not
 * import anything that needs the page or the WordPress scripts.
 */

/**
 * Internal dependencies
 */
import { encodeImages, type Canvas, type WorkerRequest } from './encode';

/**
 * Makes a canvas that works without a page.
 *
 * @param width  Width in pixels.
 * @param height Height in pixels.
 * @return The canvas.
 */
function createCanvas( width: number, height: number ): Canvas {
	const element = new OffscreenCanvas( width, height );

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
		encode: ( type, quality ) => element.convertToBlob( { type, quality } ),
	};
}

/**
 * Answers with the images, or null if they could not be made.
 *
 * @param event      Message from the page.
 * @param event.data What to draw.
 */
self.onmessage = async ( { data }: MessageEvent< WorkerRequest > ) => {
	try {
		self.postMessage( await encodeImages( data, createCanvas ) );
	} catch {
		// The page draws it again itself, and reports what goes wrong.
		self.postMessage( null );
	}
};
