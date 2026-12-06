/**
 * @file Unit tests for the helpers of the Kaliedo block.
 */

/**
 * External dependencies
 */
import { describe, expect, it } from 'vitest';

/**
 * Internal dependencies
 */
import type { Attributes } from './types';
import { FACET_ROTATIONS, getStyle } from './utils';

/**
 * Block attributes with the defaults from block.json.
 */
const defaults: Attributes = {
	alt: '',
	focalPoint: { x: 0.5, y: 0.5 },
	pattern: 'radial',
	mirrored: false,
	ripple: true,
	glassStrength: 0.45,
	diamondSize: 96,
};

describe( 'FACET_ROTATIONS', () => {
	it( 'splits the circle into twelve slices of 30 degrees', () => {
		expect( FACET_ROTATIONS ).toHaveLength( 12 );
		expect( FACET_ROTATIONS[ 0 ] ).toBe( 0 );
		expect( FACET_ROTATIONS[ 11 ] ).toBe( 330 );
	} );
} );

describe( 'getStyle', () => {
	it( 'sets the custom properties for the default attributes', () => {
		expect( getStyle( defaults ) ).toEqual( {
			'--kaliedo-position': '50% 50%',
			'--kaliedo-glass-strength': 0.45,
			'--kaliedo-diamond-size': '96px',
		} );
	} );

	it( 'sets the image as the source', () => {
		const style = getStyle( {
			...defaults,
			url: 'https://example.org/image.jpg',
		} );

		expect( style ).toHaveProperty(
			'--kaliedo-source',
			'url("https://example.org/image.jpg")'
		);
	} );

	it( 'encodes quotes so that the URL cannot end url() early', () => {
		const style = getStyle( {
			...defaults,
			url: 'https://example.org/a".jpg',
		} ) as Record< string, string >;

		expect( style[ '--kaliedo-source' ] ).toBe(
			'url("https://example.org/a%22.jpg")'
		);
	} );

	it( 'converts the focal point to percentages', () => {
		const style = getStyle( {
			...defaults,
			focalPoint: { x: 0.25, y: 1 },
		} );

		expect( style ).toHaveProperty( '--kaliedo-position', '25% 100%' );
	} );

	it( 'only sets the tints that are chosen', () => {
		const style = getStyle( {
			...defaults,
			tint2: '#00ff00',
			tint4: '#000000',
		} );

		expect( style ).toHaveProperty( '--kaliedo-tint-2', '#00ff00' );
		expect( style ).toHaveProperty( '--kaliedo-tint-4', '#000000' );
		expect( style ).not.toHaveProperty( '--kaliedo-tint-1' );
		expect( style ).not.toHaveProperty( '--kaliedo-tint-3' );
	} );
} );
