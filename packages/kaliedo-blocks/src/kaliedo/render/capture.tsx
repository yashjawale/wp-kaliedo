/**
 * @file Makes the image of a block out of the block itself. Its own markup and
 * stylesheet are put inside an SVG, which the browser draws onto a canvas. So the image
 * looks like the CSS version, and nothing here has to copy the effect.
 */

/**
 * WordPress dependencies
 */
import { renderToString } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import Background from '../components/background';
import GlassFilter from '../components/glass-filter';
import type { Attributes, Pattern } from '../lib/types';
import { BLOCK_CLASS, COLORS, getImageSize, getStyle } from '../lib/utils';

declare global {
	interface Window {
		/** Address of the block's stylesheet, set by includes/classes/rendered-images/class-style-url.php. */
		wpKaliedoStyleUrl?: string;
	}
}

/**
 * A width and a height, in pixels.
 */
type Size = { width: number; height: number };

/**
 * Gets the size, in CSS pixels, of the area the picture covers in the editor, which is
 * what it will be shown at. Laying the capture out at this size keeps the parts of the
 * effect that have a size in pixels (the diamonds, the tiles of the built-in patterns,
 * the ripple) as large as in the CSS preview. Otherwise they would be scaled along with
 * the image.
 *
 * This mirrors the placement in style.scss: radial images are a square as wide as the
 * facets, 120% of the background (the block and the 1rem it reaches past on each side),
 * or 120vh if that is more; the others cover the background as a 16:9 image.
 *
 * @param pattern Arrangement of the kaleidoscope.
 * @param block   The block in the editor, if it can be found. Without it, a default
 *                size is used.
 * @return The size of the area.
 */
export function getPictureArea( pattern: Pattern, block?: HTMLElement | null ) {
	const { width, height } = getImageSize( pattern );
	const fallback: Size =
		pattern === 'radial'
			? { width: 1080, height: 1080 }
			: { width: 720, height: ( 720 * height ) / width };

	if ( ! block?.ownerDocument.defaultView ) {
		return fallback;
	}

	const view = block.ownerDocument.defaultView;
	const rem = parseFloat(
		view.getComputedStyle( block.ownerDocument.documentElement ).fontSize
	);
	// The background, which reaches 1rem past the block on every side.
	const boxWidth = block.offsetWidth + 2 * rem;
	const boxHeight = block.offsetHeight + 2 * rem;

	if ( ! boxWidth || ! boxHeight ) {
		return fallback;
	}

	if ( pattern === 'radial' ) {
		const side = Math.max( 1.2 * boxWidth, 1.2 * view.innerHeight );
		return { width: side, height: side };
	}

	// object-fit: cover, so the image is as large as it takes to fill the area.
	const ratio = width / height;
	const coverWidth = Math.max( boxWidth, boxHeight * ratio );
	return { width: coverWidth, height: coverWidth / ratio };
}

/**
 * Smallest and largest width of the image file, in pixels. The largest keeps the file,
 * and the canvas the browser draws it on, from becoming too big.
 */
const MIN_WIDTH = 1440;
const MAX_WIDTH = 2880;

/**
 * Gets the size of the image file. It has one pixel per device pixel that the picture
 * covers in the editor, so it is sharp on high-density screens too, within limits.
 *
 * @param pattern    Arrangement of the kaleidoscope.
 * @param area       Area the picture covers, from getPictureArea().
 * @param pixelRatio Device pixels per CSS pixel of the screen.
 * @return Width and height in pixels, with the aspect ratio of getImageSize().
 */
export function getRenderSize( pattern: Pattern, area: Size, pixelRatio = 1 ) {
	const base = getImageSize( pattern );
	const width = Math.round(
		Math.min( MAX_WIDTH, Math.max( MIN_WIDTH, area.width * pixelRatio ) )
	);

	return {
		width,
		height: Math.round( ( width * base.height ) / base.width ),
	};
}

/**
 * Writes an SVG that shows a block's background, in the size of the image.
 *
 * Nothing outside the SVG can be reached from inside it, so the stylesheet is part of
 * it, and the block's image has to be a data URL.
 *
 * @param attributes Block attributes.
 * @param css        The block's stylesheet.
 * @param area       Size to lay the block out at, from getPictureArea().
 * @param size       Size of the image in pixels, from getRenderSize().
 * @return The SVG.
 */
export function getCaptureSvg(
	attributes: Attributes,
	css: string,
	area: Size = getPictureArea( attributes.pattern ),
	size: Size = getImageSize( attributes.pattern )
) {
	const { width, height } = area;
	const settings = { ...attributes };

	// A var() color comes from the theme, which cannot be reached either. One would
	// break the whole background, so the default color is used instead.
	for ( const { attribute } of COLORS ) {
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
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${ size.width }" height="${ size.height }" viewBox="0 0 ${ width } ${ height }"><foreignObject width="${ width }" height="${ height }">${ new XMLSerializer().serializeToString(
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
	// An image from another site can only be drawn if that site allows it.
	image.crossOrigin = 'anonymous';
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
 * It fails if the image comes from another site that does not allow it.
 *
 * @param url    Address of the image.
 * @param width  Width of the picture.
 * @param height Height of the picture.
 * @return The data URL.
 */
async function toDataUrl( url: string, width: number, height: number ) {
	const image = await loadImage( url ).catch( () => {
		throw new Error(
			__(
				'The image could not be read. If it comes from another site, that site has to allow it.',
				'wp-kaliedo'
			)
		);
	} );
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
 * Makes the image of a block.
 *
 * @param attributes Block attributes.
 * @param block      The block in the editor, to make the image at the size it is shown.
 * @return The image, as WebP.
 */
export async function renderImage(
	attributes: Attributes,
	block?: HTMLElement | null
) {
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
	const area = getPictureArea( pattern, block );
	const { width, height } = getRenderSize(
		pattern,
		area,
		window.devicePixelRatio
	);
	const response = await window.fetch( window.wpKaliedoStyleUrl! );

	if ( ! response.ok ) {
		throw new Error(
			__( 'The block stylesheet could not be loaded.', 'wp-kaliedo' )
		);
	}

	const svg = getCaptureSvg(
		backdrop === 'image'
			? { ...attributes, url: await toDataUrl( url!, width, height ) }
			: attributes,
		await response.text(),
		area,
		{ width, height }
	);
	// A data URL, as a canvas with an SVG from a blob URL cannot be read.
	const picture = await loadImage(
		`data:image/svg+xml;charset=utf-8,${ encodeURIComponent( svg ) }`
	);
	const canvas = drawOnCanvas( picture, width, height );

	// Unlike toDataURL(), toBlob() lets the page carry on while it encodes.
	return new Promise< Blob >( ( resolve ) =>
		canvas.toBlob( ( blob ) => resolve( blob! ), 'image/webp', 0.9 )
	);
}
