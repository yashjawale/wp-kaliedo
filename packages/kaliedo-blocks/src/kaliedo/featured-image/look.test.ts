/**
 * @file Unit tests for the settings of a featured image.
 */

/**
 * External dependencies
 */
import { describe, expect, it } from 'vitest';

/**
 * Internal dependencies
 */
import { DEFAULT_ATTRIBUTES } from '../lib/defaults';
import type { Attributes } from '../lib/types';
import { getRandomLook, parseLook, serializeLook } from './look';

describe( 'serializeLook', () => {
	it( 'keeps what makes the picture, and nothing else', () => {
		const json = serializeLook( {
			...DEFAULT_ATTRIBUTES,
			primaryColor: '#123456',
			alt: 'Not part of the picture',
			renderedId: 7,
			renderedUrl: 'https://example.com/7.webp',
			style: { color: { duotone: 'x' } },
		} );

		expect( JSON.parse( json ) ).toEqual( {
			...DEFAULT_ATTRIBUTES,
			alt: undefined,
			primaryColor: '#123456',
		} );
		expect( json ).not.toContain( 'rendered' );
		expect( json ).not.toContain( 'alt' );
	} );

	it( 'is read back as the same picture', () => {
		const look: Attributes = {
			...DEFAULT_ATTRIBUTES,
			backdrop: 'image',
			mediaId: 12,
			url: 'https://example.com/photo.jpg',
			pattern: 'slanted',
			mirrored: true,
			accentColor: 'oklch(0.3 0.15 264)',
		};

		expect( parseLook( serializeLook( look ) ) ).toEqual( look );
	} );
} );

describe( 'the duotone of a look', () => {
	const duotone = [ '#101010', 'rgb(255, 128, 0)' ];

	it( 'is stored and read back', () => {
		const look: Attributes = {
			...DEFAULT_ATTRIBUTES,
			style: { color: { duotone } },
		};

		expect( JSON.parse( serializeLook( look ) ).duotone ).toEqual(
			duotone
		);
		expect( parseLook( serializeLook( look ) ) ).toEqual( look );
	} );

	it( 'is left out when it is not colors that make one', () => {
		for ( const value of [
			'var:preset|duotone|x',
			[ '#000' ],
			[ '#000', 5 ],
			[ '#000', 'not a color' ],
		] ) {
			expect( parseLook( JSON.stringify( { duotone: value } ) ) ).toEqual(
				DEFAULT_ATTRIBUTES
			);
		}

		// A preset of a block is not stored, as the dialog only makes colors.
		expect(
			serializeLook( {
				...DEFAULT_ATTRIBUTES,
				style: { color: { duotone: 'var:preset|duotone|x' } },
			} )
		).not.toContain( 'duotone' );
	} );
} );

describe( 'parseLook', () => {
	it( 'fills in the defaults of what is missing', () => {
		expect( parseLook( '{"pattern":"vertical"}' ) ).toEqual( {
			...DEFAULT_ATTRIBUTES,
			pattern: 'vertical',
		} );
	} );

	it( 'has nothing for an image that was not made here', () => {
		expect( parseLook( undefined ) ).toBeUndefined();
		expect( parseLook( '' ) ).toBeUndefined();
		expect( parseLook( 'not JSON' ) ).toBeUndefined();
		expect( parseLook( '[1,2]' ) ).toBeUndefined();
		expect( parseLook( 'null' ) ).toBeUndefined();
	} );

	it( 'ignores settings of the wrong type and ones that are not settings', () => {
		expect(
			parseLook(
				'{"mirrored":"yes","glassStrength":"1","primaryColor":5,"focalPoint":null,"renderedUrl":"https://example.com/x.webp","other":1}'
			)
		).toEqual( DEFAULT_ATTRIBUTES );
	} );

	it( 'has nothing for a source or arrangement the block does not have', () => {
		expect( parseLook( '{"backdrop":"fire"}' ) ).toBeUndefined();
		expect( parseLook( '{"pattern":"spiral"}' ) ).toBeUndefined();
	} );
} );

describe( 'getRandomLook', () => {
	it( 'picks one of the choices of the block, and four colors', () => {
		const look = getRandomLook( () => 0 );

		expect( look.pattern ).toBe( 'radial' );
		expect( look.backdrop ).toBe( 'aurora' );
		expect( look.primaryColor ).toBe( 'hsl(0 85% 45%)' );
		expect( look.backgroundColor ).toBe( 'hsl(200 55% 8%)' );
	} );

	it( 'stays within the choices at the top of the range', () => {
		const look = getRandomLook( () => 0.999999 );

		expect( [ 'radial', 'vertical', 'horizontal', 'slanted' ] ).toContain(
			look.pattern
		);
		expect( look.backdrop ).toBe( 'checks' );
		// The hue wraps around instead of passing 359: 359 + 70 is 69.
		expect( look.accentColor ).toBe( 'hsl(69 95% 62%)' );
	} );
} );
