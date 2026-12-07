/**
 * @file Draws the built-in patterns into pixels, like the CSS gradients in
 * backdrops.ts.
 *
 * Those gradients have sizes in CSS pixels, but the picture is scaled to its block.
 * They are drawn to match at the width the picture usually has on a page.
 */

/**
 * Internal dependencies
 */
import type { PatternBackdrop } from '../backdrops';
import type { Attributes } from '../types';
import { getTints, type DrawSettings, type Pixels, type Rgb } from './draw';

/**
 * What a pattern depends on.
 */
export type BackdropSettings = DrawSettings &
	Pick< Attributes, 'backdrop' | 'focalPoint' >;

/**
 * Width in CSS pixels that a picture is usually shown at. The radial one covers 120%
 * of the screen height or of the block, the others are about as wide as the content.
 */
const SHOWN_WIDTH = { radial: 1080, stripes: 720 };

/**
 * Gives the color of a point of the picture.
 */
type Painter = ( x: number, y: number ) => Rgb;

/**
 * What a painter is made from.
 */
type Canvas = {
	width: number;
	height: number;
	/** Pixels of the picture to one CSS pixel. */
	unit: number;
	tints: Rgb[];
	focal: Attributes[ 'focalPoint' ];
};

/**
 * Mixes two colors.
 *
 * @param from   Color at 0.
 * @param to     Color at 1.
 * @param amount How far from the first to the second.
 * @return The color in between.
 */
function mix( from: Rgb, to: Rgb, amount: number ): Rgb {
	return [
		from[ 0 ] + ( to[ 0 ] - from[ 0 ] ) * amount,
		from[ 1 ] + ( to[ 1 ] - from[ 1 ] ) * amount,
		from[ 2 ] + ( to[ 2 ] - from[ 2 ] ) * amount,
	];
}

/**
 * Makes a painter for a pattern that repeats a square tile, placed like
 * background-position at the focal point.
 *
 * @param canvas Size and focal point of the picture.
 * @param size   Side of the tile in CSS pixels.
 * @param paint  Color of a point of the tile, from its center, where 1 is the side.
 * @return The painter.
 */
function tiled( canvas: Canvas, size: number, paint: Painter ): Painter {
	const side = size * canvas.unit;
	const left = ( canvas.width - side ) * canvas.focal.x;
	const top = ( canvas.height - side ) * canvas.focal.y;

	/**
	 * Finds where a point is within its tile.
	 *
	 * @param position Distance from the start of a tile.
	 * @return From -0.5 to 0.5.
	 */
	const within = ( position: number ) =>
		( ( ( position % side ) + side ) % side ) / side - 0.5;

	return ( x, y ) => paint( within( x - left ), within( y - top ) );
}

/**
 * Distance from the center of a tile, where 1 is the distance to its corners, as in
 * a CSS radial gradient.
 *
 * @param x Horizontal distance from the center, where 1 is the side of the tile.
 * @param y Vertical distance from the center.
 * @return The distance.
 */
const fromCenter = ( x: number, y: number ) =>
	Math.hypot( x, y ) / Math.SQRT1_2;

/**
 * A blend of the four tints from the top left to the bottom right (135deg).
 *
 * @param canvas The picture to paint.
 * @return The painter.
 */
function aurora( canvas: Canvas ): Painter {
	const { width, height, tints } = canvas;

	return ( x, y ) => {
		const position = ( ( x + y ) / ( width + height ) ) * 3;
		const stop = Math.min( 2, Math.floor( position ) );
		return mix( tints[ stop ], tints[ stop + 1 ], position - stop );
	};
}

/**
 * Bands of 24px around the bottom left corner.
 *
 * @param canvas The picture to paint.
 * @return The painter.
 */
function ripples( canvas: Canvas ): Painter {
	const { height, unit, tints } = canvas;
	const band = 24 * unit;
	const order = [ tints[ 3 ], tints[ 0 ], tints[ 1 ], tints[ 2 ] ];

	return ( x, y ) =>
		order[ Math.floor( Math.hypot( x, height - y ) / band ) % 4 ];
}

/**
 * A bullseye in tiles of 40px.
 *
 * @param canvas The picture to paint.
 * @return The painter.
 */
function rings( canvas: Canvas ): Painter {
	const [ first, second, third, base ] = canvas.tints;

	return tiled( canvas, 40, ( x, y ) => {
		const radius = fromCenter( x, y );

		if ( radius < 0.2 ) {
			return third;
		}
		if ( radius < 0.45 ) {
			return second;
		}
		return radius < 0.7 ? first : base;
	} );
}

/**
 * A dot in tiles of 28px. The CSS around it is transparent, and shows tint 4 of the block.
 *
 * @param canvas The picture to paint.
 * @return The painter.
 */
function dots( canvas: Canvas ): Painter {
	const [ , , dot, base ] = canvas.tints;

	return tiled( canvas, 28, ( x, y ) => {
		// The edge fades from 18% to 20%.
		const fade = ( fromCenter( x, y ) - 0.18 ) / 0.02;
		return mix( dot, base, Math.min( 1, Math.max( 0, fade ) ) );
	} );
}

/**
 * Tiles of 64px, with tint 1 in the top right and bottom left quarters.
 *
 * @param canvas The picture to paint.
 * @return The painter.
 */
function checks( canvas: Canvas ): Painter {
	const [ first, second ] = canvas.tints;

	return tiled( canvas, 64, ( x, y ) =>
		x >= 0 !== y >= 0 ? first : second
	);
}

/**
 * One painter for each pattern.
 */
const PAINTERS: Record< PatternBackdrop, ( canvas: Canvas ) => Painter > = {
	aurora,
	ripples,
	rings,
	dots,
	checks,
};

/**
 * Draws the built-in pattern of a block.
 *
 * @param settings Block attributes. `backdrop` must be a pattern.
 * @param width    Width of the picture.
 * @param height   Height of the picture.
 * @return The pattern.
 */
export function drawBackdrop(
	settings: BackdropSettings,
	width: number,
	height: number
): Pixels {
	const shown =
		settings.pattern === 'radial'
			? SHOWN_WIDTH.radial
			: SHOWN_WIDTH.stripes;
	const paint = PAINTERS[ settings.backdrop as PatternBackdrop ]( {
		width,
		height,
		unit: width / shown,
		tints: getTints( settings ),
		focal: settings.focalPoint,
	} );
	const data = new Uint8ClampedArray( width * height * 4 );

	for ( let y = 0, index = 0; y < height; y++ ) {
		for ( let x = 0; x < width; x++, index += 4 ) {
			// The middle of the pixel.
			const color = paint( x + 0.5, y + 0.5 );
			data[ index ] = color[ 0 ] * 255;
			data[ index + 1 ] = color[ 1 ] * 255;
			data[ index + 2 ] = color[ 2 ] * 255;
			data[ index + 3 ] = 255;
		}
	}

	return { width, height, data };
}
