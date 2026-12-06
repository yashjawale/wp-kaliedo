/**
 * @file Unit tests for the built-in patterns of the Kaliedo block.
 */

/**
 * External dependencies
 */
import { describe, expect, it } from 'vitest';

/**
 * Internal dependencies
 */
import { PATTERN_BACKDROPS, PATTERN_SOURCES } from './backdrops';

/**
 * Finds the bracket that closes the first function of a CSS value.
 *
 * @param value CSS value.
 * @return Index of the closing bracket.
 */
function closingBracketOfFirstFunction( value: string ): number {
	let depth = 0;
	for ( let index = 0; index < value.length; index++ ) {
		depth += value[ index ] === '(' ? 1 : 0;
		depth -= value[ index ] === ')' ? 1 : 0;
		if ( depth === 0 && value[ index ] === ')' ) {
			return index;
		}
	}
	return -1;
}

describe( 'PATTERN_BACKDROPS', () => {
	it( 'offers every pattern once, without the image', () => {
		const values = PATTERN_BACKDROPS.map( ( { value } ) => value );

		expect( values ).toEqual( [
			'aurora',
			'ripples',
			'rings',
			'dots',
			'checks',
		] );
	} );
} );

describe( 'PATTERN_SOURCES', () => {
	it( 'has a source for every pattern', () => {
		expect( Object.keys( PATTERN_SOURCES ).sort() ).toEqual(
			PATTERN_BACKDROPS.map( ( { value } ) => value ).sort()
		);
	} );

	it.each( PATTERN_BACKDROPS.map( ( { value } ) => value ) )(
		'draws %s as a single gradient that WordPress keeps in saved content',
		( backdrop ) => {
			const { image } = PATTERN_SOURCES[ backdrop ];

			expect( image ).toMatch(
				/^(repeating-)?(linear|radial|conic)-gradient\(/
			);

			// No data: or other URLs, which WordPress strips for some users.
			expect( image ).not.toContain( 'url(' );
			expect( image ).not.toContain( 'data:' );

			// One layer: the first gradient must run to the end of the value.
			expect( image.indexOf( '(' ) ).toBeGreaterThan( 0 );
			expect( closingBracketOfFirstFunction( image ) ).toBe(
				image.length - 1
			);
		}
	);

	it.each( PATTERN_BACKDROPS.map( ( { value } ) => value ) )(
		'colors %s with the tint variables',
		( backdrop ) => {
			expect( PATTERN_SOURCES[ backdrop ].image ).toMatch(
				/var\(--kaliedo-tint-[1-4]\)/
			);
		}
	);
} );
