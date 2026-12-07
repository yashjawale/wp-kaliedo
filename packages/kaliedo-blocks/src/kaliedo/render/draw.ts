/**
 * @file Draws the Kaliedo effect into pixels, as a close approximation of style.scss.
 *
 * It draws the facets or stripes, the tints, the diamond lines, the saturation and
 * contrast, and a displacement for the rippled glass. It leaves out the faint glass
 * lights, the sharpening and the glints of the SVG filter.
 *
 * It only works on arrays of pixels, so it needs no canvas and can be tested without
 * a browser. encode.ts turns the result into image files.
 */

/**
 * Internal dependencies
 */
import { TINT_DEFAULTS } from '../tints';
import type { Attributes, Pattern } from '../types';

/**
 * Pixels in the layout of ImageData: four bytes (red, green, blue, alpha) per pixel.
 */
export type Pixels = {
	width: number;
	height: number;
	data: Uint8ClampedArray;
};

/**
 * A color as red, green and blue from 0 to 1.
 */
export type Rgb = [ number, number, number ];

/**
 * What the drawing depends on. These are the attributes that change the picture,
 * which are the ones in wp_kaliedo_picture_attr_names() in includes/images.php.
 */
export type DrawSettings = Pick<
	Attributes,
	'pattern' | 'mirrored' | 'ripple' | 'diamondSize'
> &
	Partial< Pick< Attributes, 'tint1' | 'tint2' | 'tint3' | 'tint4' > >;

/**
 * Width in pixels of the image that the CSS sizes (diamond size, ripple) are
 * written for. Other sizes scale from it.
 */
export const REFERENCE_SIZE = 1440;

/**
 * Widths of the files in the srcset, ascending. The last one is drawn, the others
 * are scaled down from it. Keep in step with wp_kaliedo_image_widths().
 */
export const IMAGE_WIDTHS = [ 480, 960, 1440 ];

/**
 * Opacity of the four tint stripes of the linear patterns.
 */
const STRIPE_ALPHAS = [ 0.18, 0.16, 0.14, 0.22 ];

/**
 * Gets the height of a drawn image. Radial images are square, the others 16:9.
 * Keep in step with wp_kaliedo_image_height().
 *
 * @param pattern Pattern of the block.
 * @param width   Width in pixels.
 * @return Height in pixels.
 */
export function getImageHeight( pattern: Pattern, width: number ) {
	return pattern === 'radial' ? width : Math.round( ( width * 9 ) / 16 );
}

/**
 * Reads a color such as "#fff" or "#e52218".
 *
 * @param color Color from a block attribute.
 * @return The color, or null if it is not a hex color.
 */
function parseHex( color?: string ): Rgb | null {
	const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec( color ?? '' );

	if ( ! match ) {
		return null;
	}

	const hex =
		match[ 1 ].length === 3
			? match[ 1 ].replace( /./g, '$&$&' )
			: match[ 1 ];

	return [ 0, 2, 4 ].map(
		( start ) => parseInt( hex.slice( start, start + 2 ), 16 ) / 255
	) as Rgb;
}

/**
 * Reads the four tint colors, using the defaults of style.scss for unset or invalid ones.
 *
 * @param settings Block attributes.
 * @return Four colors.
 */
export function getTints( settings: DrawSettings ): Rgb[] {
	const names = Object.keys( TINT_DEFAULTS ) as Array<
		keyof typeof TINT_DEFAULTS
	>;

	return names.map(
		( name ) =>
			parseHex( settings[ name ] ) ?? parseHex( TINT_DEFAULTS[ name ] )!
	);
}

/**
 * Random values that move the picture like rippled glass.
 */
type Ripple = {
	cellX: number;
	cellY: number;
	strength: number;
	gridX: number[][];
	gridY: number[][];
};

/**
 * Turns a number into a repeatable pseudo-random value.
 *
 * @param value Any number.
 * @return A value from 0 up to 1.
 */
function hash( value: number ) {
	const scrambled = Math.sin( value ) * 43758.5453;
	return scrambled - Math.floor( scrambled );
}

/**
 * Builds the random values behind the ripple. They depend only on the size, so the
 * files of one block always match.
 *
 * @param width  Image width in pixels.
 * @param height Image height in pixels.
 * @return The ripple.
 */
function makeRipple( width: number, height: number ): Ripple {
	const scale = width / REFERENCE_SIZE;
	// Same proportions as baseFrequency="0.035 0.055" in the SVG filter.
	const cellX = Math.max( 2, 28.6 * scale );
	const cellY = Math.max( 2, 18.2 * scale );
	const columns = Math.ceil( width / cellX ) + 2;
	const rows = Math.ceil( height / cellY ) + 2;
	const gridX: number[][] = [];
	const gridY: number[][] = [];

	for ( let column = 0; column < columns; column++ ) {
		gridX[ column ] = [];
		gridY[ column ] = [];
		for ( let row = 0; row < rows; row++ ) {
			gridX[ column ][ row ] = hash( column * 127.1 + row * 311.7 + 8 );
			gridY[ column ][ row ] = hash( column * 269.5 + row * 183.3 + 8 );
		}
	}

	// The strength is the "scale" of the SVG filter.
	return { cellX, cellY, strength: 7 * scale, gridX, gridY };
}

/**
 * Gets one smooth random value of a grid at a point.
 *
 * @param grid   Random values.
 * @param column Cell column.
 * @param row    Cell row.
 * @param blendX Position in the cell, after smoothing.
 * @param blendY Position in the cell, after smoothing.
 * @return A value from 0 to 1.
 */
function sampleGrid(
	grid: number[][],
	column: number,
	row: number,
	blendX: number,
	blendY: number
) {
	const top =
		grid[ column ][ row ] +
		( grid[ column + 1 ][ row ] - grid[ column ][ row ] ) * blendX;
	const bottom =
		grid[ column ][ row + 1 ] +
		( grid[ column + 1 ][ row + 1 ] - grid[ column ][ row + 1 ] ) * blendX;

	return top + ( bottom - top ) * blendY;
}

/**
 * Gets how far the rippled glass moves the image at a point.
 *
 * @param ripple Ripple of the image.
 * @param x      Horizontal position in pixels.
 * @param y      Vertical position in pixels.
 * @param offset Receives the horizontal and vertical offset in pixels.
 */
function rippleOffset(
	ripple: Ripple,
	x: number,
	y: number,
	offset: [ number, number ]
) {
	const gridX = x / ripple.cellX;
	const gridY = y / ripple.cellY;
	const column = Math.trunc( gridX );
	const row = Math.trunc( gridY );
	let blendX = gridX - column;
	let blendY = gridY - row;

	// Smoothstep, so the cells blend without visible edges.
	blendX *= blendX * ( 3 - 2 * blendX );
	blendY *= blendY * ( 3 - 2 * blendY );

	offset[ 0 ] =
		( sampleGrid( ripple.gridX, column, row, blendX, blendY ) - 0.5 ) *
		ripple.strength;
	offset[ 1 ] =
		( sampleGrid( ripple.gridY, column, row, blendX, blendY ) - 0.5 ) *
		ripple.strength;
}

/**
 * Reads the pixel nearest to a point, staying inside the edges.
 *
 * @param pixels Pixels to read.
 * @param x      Horizontal position in pixels.
 * @param y      Vertical position in pixels.
 * @param color  Receives red, green and blue from 0 to 1.
 */
function readPixel( pixels: Pixels, x: number, y: number, color: Rgb ) {
	const column = Math.min( pixels.width - 1, Math.max( 0, Math.round( x ) ) );
	const row = Math.min( pixels.height - 1, Math.max( 0, Math.round( y ) ) );
	const offset = ( row * pixels.width + column ) * 4;

	color[ 0 ] = pixels.data[ offset ] / 255;
	color[ 1 ] = pixels.data[ offset + 1 ] / 255;
	color[ 2 ] = pixels.data[ offset + 2 ] / 255;
}

/**
 * Writes a color into pixels, as an opaque pixel.
 *
 * @param pixels Pixels to write to.
 * @param x      Column.
 * @param y      Row.
 * @param color  Red, green and blue, roughly from 0 to 1.
 */
function writePixel( pixels: Pixels, x: number, y: number, color: Rgb ) {
	const offset = ( y * pixels.width + x ) * 4;

	// A Uint8ClampedArray rounds and clamps what is stored in it.
	pixels.data[ offset ] = color[ 0 ] * 255;
	pixels.data[ offset + 1 ] = color[ 1 ] * 255;
	pixels.data[ offset + 2 ] = color[ 2 ] * 255;
	pixels.data[ offset + 3 ] = 255;
}

/**
 * Mixes a color into a pixel with the "screen" blend mode.
 *
 * @param color Pixel to change.
 * @param tint  Color to mix in.
 * @param alpha Opacity of the color.
 */
function screen( color: Rgb, tint: Rgb, alpha: number ) {
	for ( let index = 0; index < 3; index++ ) {
		color[ index ] += alpha * tint[ index ] * ( 1 - color[ index ] );
	}
}

/**
 * Gets the opacity of a line at a position across it: 18% at the middle, none beyond.
 *
 * @param position Position from 0 to 1, like a gradient stop.
 * @return Opacity from 0 to 0.18.
 */
function lineAlpha( position: number ) {
	if ( position < 0.46 || position > 0.53 ) {
		return 0;
	}

	return (
		0.18 *
		( position <= 0.49
			? ( position - 0.46 ) / 0.03
			: ( 0.53 - position ) / 0.04 )
	);
}

/**
 * Adds the two diagonal lines of a diamond tile: a light one and a dark one, both soft-light.
 *
 * @param color Pixel to change.
 * @param x     Horizontal position in tiles. Only the fraction matters.
 * @param y     Vertical position in tiles. Only the fraction matters.
 */
function addDiamondLines( color: Rgb, x: number, y: number ) {
	const tileX = x - Math.floor( x );
	const tileY = y - Math.floor( y );

	// Position across each line, like the gradient position in the CSS.
	const light = lineAlpha( 0.5 + ( tileX - tileY ) / 2 );
	const dark = lineAlpha( 1 - ( tileX + tileY ) / 2 );

	for ( let index = 0; index < 3; index++ ) {
		let value = color[ index ];

		if ( dark ) {
			value -= dark * value * ( 1 - value );
		}
		if ( light ) {
			value +=
				light *
				( ( value <= 0.25
					? ( ( 16 * value - 12 ) * value + 4 ) * value
					: Math.sqrt( value ) ) -
					value );
		}
		color[ index ] = value;
	}
}

/**
 * Applies saturate(1.5) and contrast(1.2) of the CSS.
 *
 * @param color Pixel to change.
 */
function saturateAndContrast( color: Rgb ) {
	const gray = 0.213 * color[ 0 ] + 0.715 * color[ 1 ] + 0.072 * color[ 2 ];

	for ( let index = 0; index < 3; index++ ) {
		color[ index ] =
			( gray + 1.5 * ( color[ index ] - gray ) - 0.5 ) * 1.2 + 0.5;
	}
}

/**
 * Draws the radial pattern: twelve slices of the image, every other one mirrored.
 *
 * @param cover    The source, covering the square that is drawn.
 * @param settings What to draw.
 * @return The drawn pixels.
 */
function paintRadial( cover: Pixels, settings: DrawSettings ): Pixels {
	const size = cover.width;
	const output: Pixels = {
		width: size,
		height: size,
		data: new Uint8ClampedArray( size * size * 4 ),
	};
	const tints = getTints( settings );
	const ripple = settings.ripple ? makeRipple( size, size ) : null;
	const centre = ( size - 1 ) / 2;
	const reach = size * 0.483;
	const diamond = Math.max(
		4,
		( settings.diamondSize * size ) / REFERENCE_SIZE
	);
	const cos = Array.from( { length: 12 }, ( _, slice ) =>
		Math.cos( ( slice * Math.PI ) / 6 )
	);
	const sin = Array.from( { length: 12 }, ( _, slice ) =>
		Math.sin( ( slice * Math.PI ) / 6 )
	);
	const offset: [ number, number ] = [ 0, 0 ];
	const color: Rgb = [ 0, 0, 0 ];

	for ( let y = 0; y < size; y++ ) {
		for ( let x = 0; x < size; x++ ) {
			if ( ripple ) {
				rippleOffset( ripple, x, y, offset );
			}
			const dx = x + offset[ 0 ] - centre;
			const dy = y + offset[ 1 ] - centre;

			// Slice 0 points up, and each next one is 30 degrees clockwise.
			const angle = Math.atan2( dx, -dy );
			const slice =
				Math.floor(
					( ( angle < 0 ? angle + 2 * Math.PI : angle ) +
						Math.PI / 12 ) /
						( Math.PI / 6 )
				) % 12;

			// Position inside the slice, as if it were the unrotated one.
			const localX = dx * cos[ slice ] + dy * sin[ slice ];
			const localY = dy * cos[ slice ] - dx * sin[ slice ];

			if ( -localY > reach ) {
				writePixel( output, x, y, tints[ 3 ] );
				continue;
			}

			readPixel(
				cover,
				centre + ( slice % 2 ? -localX : localX ),
				centre + localY,
				color
			);
			screen( color, tints[ 3 ], 0.18 );
			addDiamondLines(
				color,
				localX / diamond + 0.5,
				localY / diamond + 0.5
			);
			saturateAndContrast( color );
			writePixel( output, x, y, color );
		}
	}

	return output;
}

/**
 * Counts the stripe a point is in, from the start of the gradient line. Stripes are 8% of the line.
 *
 * @param position Position along the gradient line, from 0 to 1.
 * @return Stripe number, from 0.
 */
function getStripeIndex( position: number ) {
	return Math.floor( Math.max( 0, position ) / 0.08 );
}

/**
 * Draws the vertical, horizontal and slanted patterns: tinted stripes, optionally
 * with every other one mirrored.
 *
 * @param cover    The source, covering the box that is drawn.
 * @param settings What to draw.
 * @return The drawn pixels.
 */
function paintStripes( cover: Pixels, settings: DrawSettings ): Pixels {
	const { width, height } = cover;
	const output: Pixels = {
		width,
		height,
		data: new Uint8ClampedArray( width * height * 4 ),
	};
	const tints = getTints( settings );
	const ripple = settings.ripple ? makeRipple( width, height ) : null;
	const angle =
		( { vertical: 90, horizontal: 0, slanted: 135 }[
			settings.pattern as 'vertical' | 'horizontal' | 'slanted'
		] *
			Math.PI ) /
		180;
	const sin = Math.sin( angle );
	const cos = Math.cos( angle );
	const line = Math.abs( width * sin ) + Math.abs( height * cos );
	const centreX = ( width - 1 ) / 2;
	const centreY = ( height - 1 ) / 2;
	const offset: [ number, number ] = [ 0, 0 ];
	const color: Rgb = [ 0, 0, 0 ];

	/**
	 * Gets the stripe number of a point.
	 *
	 * @param x Horizontal position in pixels.
	 * @param y Vertical position in pixels.
	 * @return Stripe number, from 0.
	 */
	const stripeAt = ( x: number, y: number ) =>
		getStripeIndex(
			0.5 + ( ( x - centreX ) * sin - ( y - centreY ) * cos ) / line
		);

	for ( let y = 0; y < height; y++ ) {
		for ( let x = 0; x < width; x++ ) {
			if ( ripple ) {
				rippleOffset( ripple, x, y, offset );
			}
			let px = x + offset[ 0 ];
			let py = y + offset[ 1 ];

			if ( settings.mirrored ) {
				// The copy is flipped across the middle (the diagonal for slanted),
				// and only shows on every other stripe of its own.
				let flippedX = centreX + py - centreY;
				let flippedY = centreY + px - centreX;

				if ( settings.pattern === 'vertical' ) {
					flippedX = width - 1 - px;
					flippedY = py;
				} else if ( settings.pattern === 'horizontal' ) {
					flippedX = px;
					flippedY = height - 1 - py;
				}

				const inside =
					flippedX >= 0 &&
					flippedX < width &&
					flippedY >= 0 &&
					flippedY < height;

				if ( inside && stripeAt( flippedX, flippedY ) % 2 === 0 ) {
					px = flippedX;
					py = flippedY;
				}
			}

			readPixel( cover, px, py, color );
			const index = stripeAt( px, py ) % 4;
			screen( color, tints[ index ], STRIPE_ALPHAS[ index ] );
			writePixel( output, x, y, color );
		}
	}

	return output;
}

/**
 * Draws the effect.
 *
 * @param cover    The source image scaled and cropped to fill the picture, like
 *                 background-size: cover.
 * @param settings What to draw.
 * @return The kaleidoscope, of the same size as the cover.
 */
export function drawKaliedo( cover: Pixels, settings: DrawSettings ): Pixels {
	return settings.pattern === 'radial'
		? paintRadial( cover, settings )
		: paintStripes( cover, settings );
}
