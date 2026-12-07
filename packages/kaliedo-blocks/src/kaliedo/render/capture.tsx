/**
 * @file Makes the images of a block out of the block itself. Its own markup and
 * stylesheet are put inside an SVG, which the browser draws onto a canvas. So the images
 * look like the CSS version, and nothing here has to copy the effect.
 */

/**
 * WordPress dependencies
 */
import { renderToString } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import Background from '../background';
import GlassFilter from '../glass-filter';
import type { Attributes, Pattern } from '../types';
import { BLOCK_CLASS, TINTS, getStyle } from '../utils';

declare global {
	interface Window {
		/** Address of the block's stylesheet, set by includes/editor.php. */
		wpKaliedoStyleUrl?: string;
	}
}

/**
 * WebP images in base64, by width, ready to send to the server.
 */
export type RenderedImages = Record< number, string >;

/**
 * Widths of the files. Keep in step with wp_kaliedo_image_widths() in PHP.
 */
export const IMAGE_WIDTHS = [ 480, 960, 1440 ];

const LARGEST_WIDTH = Math.max( ...IMAGE_WIDTHS );

/**
 * Gets the height of an image. Radial images are square, the others 16:9.
 * Keep in step with wp_kaliedo_image_height() in PHP.
 *
 * @param pattern Arrangement of the kaleidoscope.
 * @param width   Width in pixels.
 * @return Height in pixels.
 */
export function getImageHeight( pattern: Pattern, width: number ) {
	return pattern === 'radial' ? width : Math.round( ( width * 9 ) / 16 );
}

/**
 * Writes an SVG that shows a block's background, in the size of the largest image.
 *
 * Nothing outside the SVG can be reached from inside it, so the stylesheet is part of
 * it, and the block's image has to be a data URL.
 *
 * @param attributes Block attributes.
 * @param css        The block's stylesheet.
 * @return The SVG.
 */
export function getCaptureSvg( attributes: Attributes, css: string ) {
	const { pattern } = attributes;
	// About the width the picture is shown at, as the diamonds, the ripple and the
	// built-in patterns have sizes in pixels.
	const width = pattern === 'radial' ? 1080 : 720;
	const height = getImageHeight( pattern, width );
	const settings = { ...attributes };

	// A var() color comes from the theme, which cannot be reached either. One would
	// break the whole background, so the default tint is used instead.
	for ( const { attribute } of TINTS ) {
		if ( settings[ attribute ]?.includes( 'var(' ) ) {
			delete settings[ attribute ];
		}
	}

	const wrapper = document.createElement( 'div' );
	wrapper.innerHTML = renderToString(
		<div className={ BLOCK_CLASS } style={ getStyle( settings ) }>
			<GlassFilter />
			<Background attributes={ settings } />
		</div>
	);

	// The block takes the size of the picture. The image is placed over the same area as
	// the background (or, if radial, the facets), so that is what fills the picture.
	const style = document.createElement( 'style' );
	style.textContent = `${ css }
		.${ BLOCK_CLASS } { width: ${ width }px; height: ${ height }px; min-height: 0; margin: 0; padding: 0; }
		.${ BLOCK_CLASS }__background { inset: 0; }
		.${ BLOCK_CLASS }__facet { width: ${ width }px; }`;
	wrapper.prepend( style );

	// XMLSerializer writes the HTML as XML, which an SVG needs.
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${ LARGEST_WIDTH }" height="${ getImageHeight(
		pattern,
		LARGEST_WIDTH
	) }" viewBox="0 0 ${ width } ${ height }"><foreignObject width="${ width }" height="${ height }">${ new XMLSerializer().serializeToString(
		wrapper
	) }</foreignObject></svg>`;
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
 * Draws an image on a new canvas.
 *
 * @param image  What to draw.
 * @param width  Width of the canvas.
 * @param height Height of the canvas.
 * @return The canvas.
 */
function drawOnCanvas(
	image: CanvasImageSource,
	width: number,
	height: number
) {
	const canvas = document.createElement( 'canvas' );
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext( '2d' )!;
	context.imageSmoothingQuality = 'high';
	context.drawImage( image, 0, 0, width, height );
	return canvas;
}

/**
 * Turns the block's image into a data URL, no larger than needed to cover the picture.
 *
 * It fails if the image comes from another site, as the browser then keeps its pixels.
 *
 * @param url    Address of the image.
 * @param width  Width of the largest file.
 * @param height Height of the largest file.
 * @return The data URL.
 */
async function toDataUrl( url: string, width: number, height: number ) {
	const image = await loadImage( url );
	const scale = Math.min(
		1,
		Math.max( width / image.naturalWidth, height / image.naturalHeight )
	);

	return drawOnCanvas(
		image,
		Math.round( image.naturalWidth * scale ),
		Math.round( image.naturalHeight * scale )
	).toDataURL( 'image/webp', 0.95 );
}

/**
 * Encodes a canvas as WebP, in base64. Unlike toDataURL(), toBlob() lets the page
 * carry on while it works.
 *
 * @param canvas The canvas.
 * @return Base64 data.
 */
async function toBase64WebP( canvas: HTMLCanvasElement ) {
	const blob = await new Promise< Blob | null >( ( resolve ) =>
		canvas.toBlob( resolve, 'image/webp', 0.8 )
	);

	return new Promise< string >( ( resolve, reject ) => {
		const reader = new FileReader();
		/**
		 * Passes on the data, without the "data:image/webp;base64," before it.
		 */
		reader.onload = () =>
			resolve( String( reader.result ).split( ',' )[ 1 ] );
		/**
		 * Gives up if the file cannot be read.
		 */
		reader.onerror = () => reject( reader.error );
		reader.readAsDataURL( blob! );
	} );
}

/**
 * Makes the images of a block. The largest is drawn, and the others are scaled down
 * from it.
 *
 * @param attributes Block attributes.
 * @return The images, ready to send.
 */
export async function renderImages(
	attributes: Attributes
): Promise< RenderedImages > {
	// Safari, and every browser on iOS, can draw the SVG black or at the wrong size.
	if ( window.navigator.vendor.startsWith( 'Apple' ) ) {
		throw new Error(
			__(
				'Safari cannot make Kaliedo images. Use another browser, such as Chrome or Firefox.',
				'wp-kaliedo'
			)
		);
	}

	const { backdrop, pattern, url } = attributes;
	const height = getImageHeight( pattern, LARGEST_WIDTH );
	const response = await window.fetch( window.wpKaliedoStyleUrl! );

	if ( ! response.ok ) {
		throw new Error(
			__( 'The block stylesheet could not be loaded.', 'wp-kaliedo' )
		);
	}

	const svg = getCaptureSvg(
		backdrop === 'image'
			? {
					...attributes,
					url: await toDataUrl( url!, LARGEST_WIDTH, height ),
				}
			: attributes,
		await response.text()
	);
	// A data URL, as a canvas with an SVG from a blob URL cannot be read.
	const picture = await loadImage(
		`data:image/svg+xml;charset=utf-8,${ encodeURIComponent( svg ) }`
	);
	const large = drawOnCanvas( picture, LARGEST_WIDTH, height );
	const images: RenderedImages = {};

	for ( const width of IMAGE_WIDTHS ) {
		images[ width ] = await toBase64WebP(
			width === LARGEST_WIDTH
				? large
				: drawOnCanvas( large, width, getImageHeight( pattern, width ) )
		);
	}

	return images;
}
