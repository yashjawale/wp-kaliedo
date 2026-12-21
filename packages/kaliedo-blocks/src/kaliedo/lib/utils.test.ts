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
	backdrop: 'aurora',
	alt: '',
	focalPoint: { x: 0.5, y: 0.5 },
	pattern: 'radial',
	mirrored: false,
	stripeCount: 12.5,
	stripeFit: false,
	stripeGap: 0,
	stripeOffset: 0,
	stripeShadow: 0,
	stripeShadowStyle: 'outwards',
	ripple: true,
	glassStrength: 0.45,
	glassStyle: 'rippled',
	glassSeed: 8,
	glassTintAmount: 0.3,
	glassDistortion: 7,
	glassScale: 1,
	glassFrost: 0,
	glassGlints: 1,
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
			'--kaliedo-source': expect.stringContaining( 'linear-gradient' ),
			'--kaliedo-source-size': '100% 100%',
		} );
	} );

	it( 'sets the image as the source', () => {
		const style = getStyle( {
			...defaults,
			backdrop: 'image',
			url: 'https://example.org/image.jpg',
		} );

		expect( style ).toHaveProperty(
			'--kaliedo-source',
			'url("https://example.org/image.jpg")'
		);
		expect( style ).toHaveProperty( '--kaliedo-source-size', 'cover' );
	} );

	it( 'sets no source for an image block without an image', () => {
		const style = getStyle( { ...defaults, backdrop: 'image' } );

		expect( style ).not.toHaveProperty( '--kaliedo-source' );
		expect( style ).not.toHaveProperty( '--kaliedo-source-size' );
	} );

	it( 'ignores the image while a pattern is chosen', () => {
		const style = getStyle( {
			...defaults,
			backdrop: 'dots',
			url: 'https://example.org/image.jpg',
		} ) as Record< string, string >;

		expect( style[ '--kaliedo-source' ] ).not.toContain( 'image.jpg' );
	} );

	it( 'sets the size of a tiled pattern', () => {
		const style = getStyle( { ...defaults, backdrop: 'dots' } );

		expect( style ).toHaveProperty( '--kaliedo-source-size', '28px 28px' );
	} );

	it( 'converts the focal point to percentages', () => {
		const style = getStyle( {
			...defaults,
			focalPoint: { x: 0.25, y: 1 },
		} );

		expect( style ).toHaveProperty( '--kaliedo-position', '25% 100%' );
	} );

	it( 'sets the width of stripes only when their number is changed', () => {
		const size = '--kaliedo-stripe-size';
		const vertical = { ...defaults, pattern: 'vertical' } as const;

		// 12.5 stripes of 8% are the default of style.scss.
		expect( getStyle( vertical ) ).not.toHaveProperty( size );
		expect( getStyle( { ...vertical, stripeCount: 20 } ) ).toHaveProperty(
			size,
			'5%'
		);
		expect( getStyle( { ...vertical, stripeCount: 7 } ) ).toHaveProperty(
			size,
			'14.2857%'
		);
		expect(
			getStyle( { ...defaults, stripeCount: 20 } )
		).not.toHaveProperty( size );
	} );

	it( 'sets a whole number of stripes to fit, instead of their width', () => {
		const style = getStyle( {
			...defaults,
			pattern: 'vertical',
			stripeFit: true,
			stripeCount: 7.5,
		} );

		expect( style ).toHaveProperty( '--kaliedo-stripe-count', 8 );
		expect( style ).not.toHaveProperty( '--kaliedo-stripe-size' );
		// The radial pattern has no stripes.
		expect(
			getStyle( { ...defaults, stripeFit: true } )
		).not.toHaveProperty( '--kaliedo-stripe-count' );
	} );

	it( 'sets the offset of stripes only when they have one', () => {
		const offset = '--kaliedo-stripe-offset';

		expect(
			getStyle( { ...defaults, pattern: 'vertical' } )
		).not.toHaveProperty( offset );
		expect(
			getStyle( {
				...defaults,
				pattern: 'vertical',
				stripeOffset: -40,
			} )
		).toHaveProperty( offset, '-40px' );
		// The radial pattern has no stripes.
		expect(
			getStyle( { ...defaults, stripeOffset: 40 } )
		).not.toHaveProperty( offset );
	} );

	it( 'sets the gap between stripes only when they have one', () => {
		const gap = '--kaliedo-stripe-gap';

		expect(
			getStyle( { ...defaults, pattern: 'vertical' } )
		).not.toHaveProperty( gap );
		expect(
			getStyle( { ...defaults, pattern: 'vertical', stripeGap: 8 } )
		).toHaveProperty( gap, '8px' );
		expect( getStyle( { ...defaults, stripeGap: 8 } ) ).not.toHaveProperty(
			gap
		);
	} );

	it( 'sets the shadow of stripes only when they have one', () => {
		const shadow = '--kaliedo-stripe-shadow';

		expect(
			getStyle( { ...defaults, pattern: 'vertical' } )
		).not.toHaveProperty( shadow );
		expect(
			getStyle( {
				...defaults,
				pattern: 'vertical',
				stripeShadow: 0.5,
			} )
		).toHaveProperty( shadow, 0.5 );
		expect(
			getStyle( { ...defaults, stripeShadow: 0.5 } )
		).not.toHaveProperty( shadow );
	} );

	it( 'only sets the colors that are chosen', () => {
		const style = getStyle( {
			...defaults,
			secondaryColor: '#00ff00',
			backgroundColor: '#000000',
		} );

		expect( style ).toHaveProperty( '--kaliedo-secondary', '#00ff00' );
		expect( style ).toHaveProperty( '--kaliedo-background', '#000000' );
		expect( style ).not.toHaveProperty( '--kaliedo-primary' );
		expect( style ).not.toHaveProperty( '--kaliedo-accent' );
	} );
} );
