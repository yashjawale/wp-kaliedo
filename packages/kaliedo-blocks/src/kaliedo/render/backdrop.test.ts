/**
 * @file Unit tests for drawing the built-in patterns.
 */

/**
 * External dependencies
 */
import { describe, expect, it } from 'vitest';

/**
 * Internal dependencies
 */
import { PATTERN_BACKDROPS, type PatternBackdrop } from '../backdrops';
import { drawBackdrop } from './backdrop';
import type { Pixels } from './draw';

const tints = {
	tint1: '#ff0000',
	tint2: '#00ff00',
	tint3: '#0000ff',
	tint4: '#000000',
};

/**
 * Draws a stripes picture 1440 wide. It is shown at 720, so a CSS pixel is two pixels.
 *
 * @param backdrop Pattern to draw.
 * @param height   Height of the picture.
 * @return The picture.
 */
function draw( backdrop: PatternBackdrop, height = 810 ) {
	return drawBackdrop(
		{
			...tints,
			backdrop,
			focalPoint: { x: 0, y: 0 },
			pattern: 'vertical',
			mirrored: false,
			ripple: false,
			diamondSize: 96,
		},
		1440,
		height
	);
}

/**
 * Reads the color of a pixel.
 *
 * @param pixels The picture.
 * @param x      Column.
 * @param y      Row.
 * @return Red, green and blue.
 */
function colorAt( pixels: Pixels, x: number, y: number ) {
	const start = ( y * pixels.width + x ) * 4;
	return Array.from( pixels.data.slice( start, start + 3 ) );
}

const RED = [ 255, 0, 0 ];
const GREEN = [ 0, 255, 0 ];
const BLUE = [ 0, 0, 255 ];
const BLACK = [ 0, 0, 0 ];

describe( 'drawBackdrop', () => {
	it( 'draws every pattern there is, opaque', () => {
		for ( const { value } of PATTERN_BACKDROPS ) {
			const pixels = draw( value, 90 );

			expect( pixels.data ).toHaveLength( 1440 * 90 * 4 );
			expect( pixels.data[ 3 ] ).toBe( 255 );
			expect(
				new Set( pixels.data ).size,
				`${ value } is flat`
			).toBeGreaterThan( 1 );
		}
	} );

	it( 'blends the four tints from corner to corner in aurora', () => {
		const pixels = draw( 'aurora' );
		const first = colorAt( pixels, 0, 0 );
		const last = colorAt( pixels, 1439, 809 );

		expect( first[ 0 ] ).toBeGreaterThan( 250 );
		expect( Math.max( ...last ) ).toBeLessThan( 5 );
		// A third of the way along is tint 2.
		expect( colorAt( pixels, 375, 375 )[ 1 ] ).toBeGreaterThan( 250 );
	} );

	it( 'draws 24 CSS px bands around the bottom left corner in ripples', () => {
		const pixels = draw( 'ripples' );

		expect( colorAt( pixels, 0, 809 ) ).toEqual( BLACK );
		expect( colorAt( pixels, 60, 809 ) ).toEqual( RED );
		expect( colorAt( pixels, 120, 809 ) ).toEqual( GREEN );
		expect( colorAt( pixels, 160, 809 ) ).toEqual( BLUE );
		expect( colorAt( pixels, 200, 809 ) ).toEqual( BLACK );
	} );

	it( 'repeats a 40 CSS px bullseye in rings', () => {
		const pixels = draw( 'rings' );

		expect( colorAt( pixels, 40, 40 ) ).toEqual( BLUE );
		expect( colorAt( pixels, 120, 120 ) ).toEqual( BLUE );
		expect( colorAt( pixels, 60, 40 ) ).toEqual( GREEN );
		expect( colorAt( pixels, 72, 40 ) ).toEqual( RED );
		expect( colorAt( pixels, 0, 0 ) ).toEqual( BLACK );
	} );

	it( 'repeats a dot of tint 3 on tint 4 every 28 CSS px', () => {
		const pixels = draw( 'dots' );

		expect( colorAt( pixels, 28, 28 ) ).toEqual( BLUE );
		expect( colorAt( pixels, 84, 28 ) ).toEqual( BLUE );
		expect( colorAt( pixels, 0, 0 ) ).toEqual( BLACK );
	} );

	it( 'alternates tint 1 and tint 2 in the quarters of checks', () => {
		const pixels = draw( 'checks' );

		expect( colorAt( pixels, 96, 32 ) ).toEqual( RED );
		expect( colorAt( pixels, 96, 96 ) ).toEqual( GREEN );
		expect( colorAt( pixels, 32, 96 ) ).toEqual( RED );
		expect( colorAt( pixels, 32, 32 ) ).toEqual( GREEN );
	} );
} );
