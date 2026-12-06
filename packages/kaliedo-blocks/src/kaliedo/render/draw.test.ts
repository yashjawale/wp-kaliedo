/**
 * @file Unit tests for drawing the Kaliedo effect into pixels.
 */

/**
 * External dependencies
 */
import { describe, expect, it } from 'vitest';

/**
 * Internal dependencies
 */
import type { Pattern } from '../types';
import {
	IMAGE_WIDTHS,
	drawKaliedo,
	getImageHeight,
	getTints,
	type DrawSettings,
	type Pixels,
} from './draw';

/**
 * Settings with the defaults from block.json.
 */
const defaults: DrawSettings = {
	pattern: 'radial',
	mirrored: false,
	ripple: false,
	diamondSize: 96,
};

/**
 * Makes a source that fades from red to blue from left to right.
 *
 * @param width  Width in pixels.
 * @param height Height in pixels.
 * @return The pixels.
 */
function makeGradient( width: number, height: number ): Pixels {
	const data = new Uint8ClampedArray( width * height * 4 );

	for ( let y = 0; y < height; y++ ) {
		for ( let x = 0; x < width; x++ ) {
			const offset = ( y * width + x ) * 4;
			const fade = x / ( width - 1 );
			data.set( [ 255 * ( 1 - fade ), 40, 255 * fade, 255 ], offset );
		}
	}

	return { width, height, data };
}

/**
 * Draws a small picture.
 *
 * @param settings Settings that replace the defaults.
 * @return The drawn pixels.
 */
function draw( settings: Partial< DrawSettings > = {} ) {
	const merged = { ...defaults, ...settings };
	const width = 96;

	return drawKaliedo(
		makeGradient( width, getImageHeight( merged.pattern, width ) ),
		merged
	);
}

/**
 * Reads a pixel.
 *
 * @param pixels Pixels to read.
 * @param x      Column.
 * @param y      Row.
 * @return Red, green, blue and alpha.
 */
function pixelAt( pixels: Pixels, x: number, y: number ) {
	const offset = ( y * pixels.width + x ) * 4;
	return Array.from( pixels.data.slice( offset, offset + 4 ) );
}

/**
 * Counts the pixels that differ between two pictures of the same size.
 *
 * @param a First picture.
 * @param b Second picture.
 * @return Number of sampled pixels that differ.
 */
function countDifferences( a: Pixels, b: Pixels ) {
	let differences = 0;

	for ( let y = 0; y < a.height; y += 3 ) {
		for ( let x = 0; x < a.width; x += 3 ) {
			differences +=
				pixelAt( a, x, y ).join() === pixelAt( b, x, y ).join() ? 0 : 1;
		}
	}

	return differences;
}

const patterns: [ Pattern, boolean ][] = [
	[ 'radial', false ],
	[ 'vertical', false ],
	[ 'horizontal', true ],
	[ 'slanted', true ],
];

describe( 'getImageHeight', () => {
	it.each( [
		[ 'radial', 1440, 1440 ],
		[ 'vertical', 1440, 810 ],
		[ 'horizontal', 960, 540 ],
		[ 'slanted', 100, 56 ],
	] as [ Pattern, number, number ][] )(
		'%s at %i px is %i px high',
		( pattern, width, height ) => {
			expect( getImageHeight( pattern, width ) ).toBe( height );
		}
	);

	it( 'has ascending widths, so the last one is the one that is drawn', () => {
		expect( [ ...IMAGE_WIDTHS ].sort( ( a, b ) => a - b ) ).toEqual(
			IMAGE_WIDTHS
		);
	} );
} );

describe( 'getTints', () => {
	it( 'uses the defaults of style.scss for unset or invalid colors, and reads short hex', () => {
		const tints = getTints( {
			...defaults,
			tint1: '#fff',
			tint2: '#00ff00',
			tint3: 'not a color',
		} );

		expect( tints[ 0 ] ).toEqual( [ 1, 1, 1 ] );
		expect( tints[ 1 ] ).toEqual( [ 0, 1, 0 ] );
		expect( tints[ 2 ][ 0 ] ).toBeCloseTo( 0xff / 255 );
		expect( tints[ 2 ][ 1 ] ).toBeCloseTo( 0xd4 / 255 );
		expect( tints[ 3 ][ 0 ] ).toBeCloseTo( 0x10 / 255 );
	} );
} );

describe( 'drawKaliedo', () => {
	it.each( patterns )(
		'draws a picture of the same size (%s)',
		( pattern, mirrored ) => {
			const picture = draw( { pattern, mirrored } );

			expect( picture.width ).toBe( 96 );
			expect( picture.height ).toBe( getImageHeight( pattern, 96 ) );
			expect( picture.data ).toHaveLength(
				picture.width * picture.height * 4
			);
		}
	);

	it.each( patterns )(
		'has more than one color, so it is not flat or empty (%s)',
		( pattern, mirrored ) => {
			const picture = draw( { pattern, mirrored, ripple: true } );
			const colors = new Set< string >();

			for ( let y = 0; y < picture.height; y += 4 ) {
				for ( let x = 0; x < picture.width; x += 4 ) {
					colors.add( pixelAt( picture, x, y ).join() );
				}
			}

			expect( colors.size ).toBeGreaterThan( 20 );
		}
	);

	it( 'is opaque everywhere', () => {
		const picture = draw();

		for ( let offset = 3; offset < picture.data.length; offset += 4 ) {
			expect( picture.data[ offset ] ).toBe( 255 );
		}
	} );

	it( 'fills the corners of the radial pattern with tint 4', () => {
		const picture = draw( { tint4: '#123456' } );

		expect( pixelAt( picture, 0, 0 ) ).toEqual( [ 0x12, 0x34, 0x56, 255 ] );
		expect( pixelAt( picture, 95, 95 ) ).toEqual( [
			0x12, 0x34, 0x56, 255,
		] );
		expect( pixelAt( picture, 48, 48 ) ).not.toEqual( [
			0x12, 0x34, 0x56, 255,
		] );
	} );

	it( 'draws the same pixels every time, so the sizes of one block match', () => {
		expect( draw( { pattern: 'vertical', ripple: true } ) ).toEqual(
			draw( { pattern: 'vertical', ripple: true } )
		);
	} );

	it( 'is changed by mirroring and by the ripple', () => {
		const plain = draw( { pattern: 'vertical' } );

		expect(
			countDifferences(
				plain,
				draw( { pattern: 'vertical', mirrored: true } )
			)
		).toBeGreaterThan( 0 );
		expect(
			countDifferences(
				plain,
				draw( { pattern: 'vertical', ripple: true } )
			)
		).toBeGreaterThan( 0 );
	} );

	it( 'carries the picture on across the seam between two radial slices', () => {
		const picture = draw();
		const centre = 47.5;

		/**
		 * Reads the red of the point at an angle, clockwise from up, 40 px from the centre.
		 *
		 * @param degrees Angle in degrees.
		 * @return Red from 0 to 255.
		 */
		const redAt = ( degrees: number ) =>
			pixelAt(
				picture,
				Math.round(
					centre + 40 * Math.sin( ( degrees * Math.PI ) / 180 )
				),
				Math.round(
					centre - 40 * Math.cos( ( degrees * Math.PI ) / 180 )
				)
			)[ 0 ];

		// The seam is at 15 degrees. Every other slice is mirrored, so there is no jump.
		// Without the mirror, red would differ by more than 40 here.
		expect( Math.abs( redAt( 12 ) - redAt( 18 ) ) ).toBeLessThan( 15 );
	} );

	it( 'uses the tints', () => {
		const red = draw( {
			pattern: 'vertical',
			tint1: '#ff0000',
			tint2: '#ff0000',
			tint3: '#ff0000',
			tint4: '#ff0000',
		} );
		const blue = draw( {
			pattern: 'vertical',
			tint1: '#0000ff',
			tint2: '#0000ff',
			tint3: '#0000ff',
			tint4: '#0000ff',
		} );

		expect( countDifferences( red, blue ) ).toBeGreaterThan( 0 );
	} );
} );
