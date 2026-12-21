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
import DuotoneFilter, {
	DUOTONE_FILTER_ID,
	isDuotone,
} from '../components/duotone-filter';
import GlassFilter from '../components/glass-filter';
import type { Attributes, Pattern } from '../lib/types';
import {
	BLOCK_CLASS,
	COLORS,
	getImageSize,
	getStyle,
	isFitted,
} from '../lib/utils';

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
 * How an image is laid out and drawn: the area it shows, the size of the file, the width
 * of the facets of a radial pattern, and how far the effect is laid out past each side of
 * the area. The block does the same: its background reaches 1rem past it, as the rippled
 * glass is ragged at its edges. A picture also says whether it has the duotone of the
 * attributes. A block's image does not, as core applies the duotone of a block live.
 * `gapColor` fills the gaps between stripes, which are see-through without it.
 */
export type Picture = {
	area: Size;
	size: Size;
	facetWidth: number;
	bleed: number;
	duotone: boolean;
	gapColor?: string;
};

/**
 * Size of a featured image at one pixel per CSS pixel, which is what the effect is laid
 * out from. The ratio is the one link previews use, so they do not crop it.
 */
export const FEATURED_SIZE: Size = { width: 1200, height: 630 };

/**
 * Pixels of the featured image file per pixel of FEATURED_SIZE. The file is twice as large,
 * so it is sharp where a theme shows it wide on a high-density screen. The effect is drawn
 * at that size, not scaled up, and the layout stays the same.
 */
export const FEATURED_SCALE = 2;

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
 * Gets how the image of a block is made: at the size the block is shown in the editor.
 * With fitted stripes, it has the shape of the block itself, so none is cut off.
 *
 * @param pattern Arrangement of the kaleidoscope.
 * @param block   The block in the editor, if it can be found.
 * @param fitted  Whether whole stripes fill the block.
 * @return The picture.
 */
export function getBlockPicture(
	pattern: Pattern,
	block?: HTMLElement | null,
	fitted = false
): Picture {
	if ( fitted ) {
		const area =
			block?.offsetWidth && block.offsetHeight
				? { width: block.offsetWidth, height: block.offsetHeight }
				: getPictureArea( pattern );
		// A pixel per device pixel, at least MIN_WIDTH wide, and no side over MAX_WIDTH.
		const scale = Math.min(
			MAX_WIDTH / Math.max( area.width, area.height ),
			Math.max( MIN_WIDTH / area.width, window.devicePixelRatio )
		);

		return {
			area,
			size: {
				width: Math.round( area.width * scale ),
				height: Math.round( area.height * scale ),
			},
			facetWidth: area.width,
			// The 1rem that the background reaches past the block, inside the SVG.
			bleed: 16,
			duotone: false,
		};
	}

	const area = getPictureArea( pattern, block );

	return {
		area,
		size: getRenderSize( pattern, area, window.devicePixelRatio ),
		facetWidth: area.width,
		// The area already is the background, which reaches past the block.
		bleed: 0,
		duotone: false,
	};
}

/**
 * Gets how a featured image is made. It has a fixed size, so the same picture comes out
 * wherever it is made. It is laid out at two thirds of the file size, so the parts with a
 * size in pixels (the diamonds, the tiles, the ripple) are as large as in a block about
 * 800px wide, and stay visible when the image is shown small. The scale only changes how
 * many pixels the file has, not how it looks.
 *
 * @param pattern Arrangement of the kaleidoscope.
 * @param scale   Pixels of the file per pixel of FEATURED_SIZE. The preview does not need
 *                more than one.
 * @return The picture.
 */
export function getFeaturedPicture( pattern: Pattern, scale = 1 ): Picture {
	const area = {
		width: ( FEATURED_SIZE.width * 2 ) / 3,
		height: ( FEATURED_SIZE.height * 2 ) / 3,
	};
	const bleed = 16;
	// The background, which is what the facets are sized from.
	const background = area.width + 2 * bleed;

	return {
		area,
		size: {
			width: FEATURED_SIZE.width * scale,
			height: FEATURED_SIZE.height * scale,
		},
		// As in style.scss, the facets are 120% of the background, so they fill the corners.
		facetWidth: pattern === 'radial' ? 1.2 * background : background,
		bleed,
		// It is a flat image, so nothing can apply a duotone to it later.
		duotone: true,
		// A JPEG cannot be see-through, and would be black there.
		gapColor: '#fff',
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
 * @param picture    How the picture is made, from getBlockPicture() or getFeaturedPicture().
 * @return The SVG.
 */
export function getCaptureSvg(
	attributes: Attributes,
	css: string,
	picture: Picture = getBlockPicture( attributes.pattern )
) {
	const { area, size, facetWidth, bleed, gapColor } = picture;
	// The block is laid out with the bleed on every side, and the SVG shows its middle.
	const width = area.width + 2 * bleed;
	const height = area.height + 2 * bleed;
	const settings = { ...attributes };

	// A var() color comes from the theme, which cannot be reached either. One would
	// break the whole background, so the default color is used instead.
	for ( const { attribute } of COLORS ) {
		if ( settings[ attribute ]?.includes( 'var(' ) ) {
			delete settings[ attribute ];
		}
	}

	// The same goes for the tint of the glass.
	if ( settings.glassTint?.includes( 'var(' ) ) {
		delete settings.glassTint;
	}

	// The duotone goes on an element around the background, as in the block, so it comes
	// after the ripple of the glass.
	const duotone = settings.style?.color?.duotone;
	const background = <Background attributes={ settings } />;

	const wrapper = document.createElement( 'div' );
	wrapper.innerHTML = renderToString(
		<div className={ BLOCK_CLASS } style={ getStyle( settings ) }>
			{ settings.ripple && <GlassFilter attributes={ settings } /> }
			{ picture.duotone && isDuotone( duotone ) ? (
				<div
					className={ `${ BLOCK_CLASS }__visual` }
					style={ { filter: `url(#${ DUOTONE_FILTER_ID })` } }
				>
					<DuotoneFilter colors={ duotone } />
					{ background }
				</div>
			) : (
				background
			) }
		</div>
	);

	// The block takes the size of the picture. The image is placed over the same area as
	// the background (or, if radial, the facets), so that is what fills the picture.
	const style = document.createElement( 'style' );
	style.textContent = `${ css }
		.${ BLOCK_CLASS } { width: ${ width }px; height: ${ height }px; min-height: 0; margin: 0; padding: 0; }
		.${ BLOCK_CLASS }__background { inset: 0; }
		.${ BLOCK_CLASS }__facet { width: ${ facetWidth }px; }`;
	if ( gapColor ) {
		// As specific as the rule in style.scss that removes the background.
		style.textContent += `
		.${ BLOCK_CLASS }[style*="--kaliedo-stripe-gap"] { background: ${ gapColor }; }`;
	}
	wrapper.prepend( style );

	// XMLSerializer writes the HTML as XML, which an SVG needs.
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${ size.width }" height="${ size.height }" viewBox="${ bleed } ${ bleed } ${ area.width } ${ area.height }"><foreignObject width="${ width }" height="${ height }">${ new XMLSerializer().serializeToString(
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
 * The last image that was turned into a data URL. A preview that is redrawn as the
 * colors change would otherwise decode the same image again and again.
 */
let lastDataUrl: { key: string; dataUrl: Promise< string > } | undefined;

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
function toDataUrl( url: string, width: number, height: number ) {
	const key = `${ url } ${ width } ${ height }`;

	if ( lastDataUrl?.key !== key ) {
		const dataUrl = makeDataUrl( url, width, height );
		lastDataUrl = { key, dataUrl };
		// A failure is not kept, so the next try reads the image again.
		dataUrl.catch( () => {
			lastDataUrl = undefined;
		} );
	}

	return lastDataUrl!.dataUrl;
}

/**
 * Reads the image and scales it down. See toDataUrl().
 *
 * @param url    Address of the image.
 * @param width  Width of the picture.
 * @param height Height of the picture.
 * @return The data URL.
 */
async function makeDataUrl( url: string, width: number, height: number ) {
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
 * The block's stylesheet, which is only fetched once.
 */
let stylesheet: Promise< string > | undefined;

/**
 * Gets the block's stylesheet.
 *
 * @return The CSS.
 */
function getStylesheet() {
	if ( ! stylesheet ) {
		stylesheet = window
			.fetch( window.wpKaliedoStyleUrl! )
			.then( ( response ) => {
				if ( ! response.ok ) {
					throw new Error(
						__(
							'The block stylesheet could not be loaded.',
							'wp-kaliedo'
						)
					);
				}
				return response.text();
			} )
			.catch( ( error ) => {
				// Try again next time.
				stylesheet = undefined;
				throw error;
			} );
	}

	return stylesheet;
}

/**
 * Tells whether this browser cannot make images. Safari, and every browser on iOS, can
 * draw the SVG black or at the wrong size.
 *
 * @return Whether it cannot.
 */
export function cannotRender() {
	return window.navigator.vendor.startsWith( 'Apple' );
}

/**
 * Gets the SVG of a picture. Its image, if it has one, is turned into a data URL.
 *
 * @param attributes Block attributes.
 * @param picture    How the picture is made.
 * @return The SVG.
 */
export async function getPictureSvg(
	attributes: Attributes,
	picture: Picture
) {
	const { backdrop, url } = attributes;
	const css = await getStylesheet();

	return getCaptureSvg(
		backdrop === 'image'
			? {
					...attributes,
					url: await toDataUrl(
						url!,
						picture.size.width,
						picture.size.height
					),
				}
			: attributes,
		css,
		picture
	);
}

/**
 * Draws a picture with the browser and encodes it as an image file.
 *
 * @param attributes Block attributes.
 * @param picture    How the picture is made.
 * @param type       MIME type of the file.
 * @param quality    Quality of the file, from 0 to 1.
 * @return The image.
 */
async function renderPicture(
	attributes: Attributes,
	picture: Picture,
	type: string,
	quality: number
) {
	if ( cannotRender() ) {
		throw new Error(
			__(
				'Safari cannot make Kaliedo images. Use another browser, such as Chrome or Firefox.',
				'wp-kaliedo'
			)
		);
	}

	const svg = await getPictureSvg( attributes, picture );
	// A data URL, as a canvas with an SVG from a blob URL cannot be read.
	const image = await loadImage(
		`data:image/svg+xml;charset=utf-8,${ encodeURIComponent( svg ) }`
	);
	const canvas = drawOnCanvas(
		image,
		picture.size.width,
		picture.size.height
	);

	// Unlike toDataURL(), toBlob() lets the page carry on while it encodes.
	return new Promise< Blob >( ( resolve ) =>
		canvas.toBlob( ( blob ) => resolve( blob! ), type, quality )
	);
}

/**
 * Makes the image of a block.
 *
 * @param attributes Block attributes.
 * @param block      The block in the editor, to make the image at the size it is shown.
 * @return The image, as WebP.
 */
export function renderImage(
	attributes: Attributes,
	block?: HTMLElement | null
) {
	return renderPicture(
		attributes,
		getBlockPicture( attributes.pattern, block, isFitted( attributes ) ),
		'image/webp',
		0.9
	);
}

/**
 * Makes a featured image. It is a JPEG, as the sites that show link previews do not all
 * accept WebP.
 *
 * @param attributes Block attributes.
 * @return The image, as JPEG.
 */
export function renderFeaturedImage( attributes: Attributes ) {
	return renderPicture(
		attributes,
		getFeaturedPicture( attributes.pattern, FEATURED_SCALE ),
		'image/jpeg',
		0.9
	);
}
