/**
 * @file Unit tests for the parts of drawing in the browser that need no canvas.
 */

/**
 * External dependencies
 */
import { describe, expect, it } from 'vitest';

/**
 * Internal dependencies
 */
import { getCoverRect } from './browser';

describe( 'getCoverRect', () => {
	it( 'crops the sides of a wide image to fill a square, around the focal point', () => {
		const source = { width: 400, height: 200 };
		const box = { width: 100, height: 100 };

		expect( getCoverRect( source, box, { x: 0.5, y: 0.5 } ) ).toEqual( {
			x: 100,
			y: 0,
			width: 200,
			height: 200,
		} );
		expect( getCoverRect( source, box, { x: 0, y: 0.5 } ).x ).toBe( 0 );
		expect( getCoverRect( source, box, { x: 1, y: 0.5 } ).x ).toBe( 200 );
	} );

	it( 'crops the top and bottom of a tall image to fill a 16:9 box', () => {
		const rect = getCoverRect(
			{ width: 160, height: 320 },
			{ width: 1440, height: 810 },
			{ x: 0.5, y: 0.25 }
		);

		expect( rect.width ).toBe( 160 );
		expect( rect.height ).toBeCloseTo( 90 );
		expect( rect.y ).toBeCloseTo( ( 320 - 90 ) * 0.25 );
	} );

	it( 'uses the whole image when it already has the shape of the box', () => {
		expect(
			getCoverRect(
				{ width: 160, height: 90 },
				{ width: 1440, height: 810 },
				{ x: 0.3, y: 0.7 }
			)
		).toEqual( { x: 0, y: 0, width: 160, height: 90 } );
	} );
} );
