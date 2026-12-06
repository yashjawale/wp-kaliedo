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
import { PATTERN_BACKDROPS, getPatternSource } from './backdrops';

/**
 * Four distinct tint colors, so each one can be found in the output.
 */
const colors = [ '#111111', '#222222', '#333333', '#444444' ] as const;

/**
 * Reads the SVG markup out of a `url("data:image/svg+xml,…")` image.
 *
 * @param image CSS image.
 * @return SVG markup.
 */
function readSvg( image: string ): string {
	const match = image.match( /^url\("data:image\/svg\+xml,(.*)"\)$/ );
	return decodeURIComponent( match?.[ 1 ] ?? '' );
}

describe( 'PATTERN_BACKDROPS', () => {
	it( 'offers every pattern once, without the image', () => {
		const values = PATTERN_BACKDROPS.map( ( { value } ) => value );

		expect( values ).toEqual( [
			'aurora',
			'waves',
			'scales',
			'dots',
			'checks',
		] );
	} );
} );

describe( 'getPatternSource', () => {
	it.each( [ 'aurora', 'waves', 'scales' ] as const )(
		'draws %s as an SVG in all the tints it uses',
		( backdrop ) => {
			const svg = readSvg( getPatternSource( backdrop, colors ).image );

			expect( svg.startsWith( '<svg' ) ).toBe( true );
			expect( svg.endsWith( '</svg>' ) ).toBe( true );
			expect( svg ).toContain( '#111111' );
			expect( svg ).toContain( '#444444' );
		}
	);

	it.each( [ 'aurora', 'waves', 'scales' ] as const )(
		'makes %s well-formed XML',
		( backdrop ) => {
			const svg = readSvg( getPatternSource( backdrop, colors ).image );
			const document = new DOMParser().parseFromString(
				svg,
				'image/svg+xml'
			);

			expect( document.querySelector( 'parsererror' ) ).toBeNull();
		}
	);

	it( 'stretches the aurora and tiles the others', () => {
		expect( getPatternSource( 'aurora', colors ).size ).toBe( '100% 100%' );
		expect( getPatternSource( 'waves', colors ).size ).toBe( '64px 32px' );
		expect( getPatternSource( 'scales', colors ).size ).toBe( '40px 40px' );
		expect( getPatternSource( 'dots', colors ).size ).toBe( '28px 28px' );
		expect( getPatternSource( 'checks', colors ).size ).toBe( '64px 64px' );
	} );

	it( 'draws the CSS patterns with the tint variables', () => {
		expect( getPatternSource( 'dots', colors ).image ).toContain(
			'var(--kaliedo-tint-3)'
		);
		expect( getPatternSource( 'checks', colors ).image ).toContain(
			'var(--kaliedo-tint-1)'
		);
		expect( getPatternSource( 'checks', colors ).image ).toContain(
			'var(--kaliedo-tint-2)'
		);
	} );

	it( 'follows the tints it is given', () => {
		const other = [ '#aaaaaa', '#bbbbbb', '#cccccc', '#dddddd' ] as const;
		const svg = readSvg( getPatternSource( 'scales', other ).image );

		expect( svg ).toContain( '#aaaaaa' );
		expect( svg ).not.toContain( '#111111' );
	} );
} );
