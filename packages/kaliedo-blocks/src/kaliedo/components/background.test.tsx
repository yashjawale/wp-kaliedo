/**
 * @file Unit tests for the kaleidoscope layer of the Kaliedo block.
 */

/**
 * External dependencies
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

/**
 * Internal dependencies
 */
import Background from './background';
import type { Attributes } from '../lib/types';
import { BLOCK_CLASS } from '../lib/utils';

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

/**
 * Renders the layer and returns its element.
 *
 * @param attributes Attributes that replace the defaults.
 * @return The layer element.
 */
function renderBackground( attributes: Partial< Attributes > = {} ) {
	const { container } = render(
		<Background attributes={ { ...defaults, ...attributes } } />
	);
	return container.firstElementChild as HTMLElement;
}

describe( 'Background', () => {
	it( 'renders twelve facets for the radial pattern', () => {
		const background = renderBackground();

		expect( background ).toHaveClass(
			`${ BLOCK_CLASS }__background--radial`
		);
		expect(
			background.querySelectorAll( `.${ BLOCK_CLASS }__facet` )
		).toHaveLength( 12 );
	} );

	it( 'renders no facets for the other patterns', () => {
		const background = renderBackground( { pattern: 'vertical' } );

		expect( background ).toHaveClass(
			`${ BLOCK_CLASS }__background--vertical`
		);
		expect(
			background.querySelector( `.${ BLOCK_CLASS }__facet` )
		).toBeNull();
	} );

	it( 'adds the mirror only when a stripe pattern is mirrored', () => {
		const mirror = `.${ BLOCK_CLASS }__mirror`;

		expect(
			renderBackground( { pattern: 'slanted' } ).querySelector( mirror )
		).toBeNull();
		expect(
			renderBackground( {
				pattern: 'slanted',
				mirrored: true,
			} ).querySelector( mirror )
		).not.toBeNull();
	} );

	it( 'adds an unflipped copy for stripes that are only offset', () => {
		const copy = `.${ BLOCK_CLASS }__mirror`;
		const unflipped = `${ BLOCK_CLASS }__mirror--unflipped`;
		const offset = { pattern: 'vertical', stripeOffset: 40 } as const;

		expect( renderBackground( offset ).querySelector( copy ) ).toHaveClass(
			unflipped
		);
		expect(
			renderBackground( { ...offset, mirrored: true } ).querySelector(
				copy
			)
		).not.toHaveClass( unflipped );
		expect(
			renderBackground( { stripeOffset: 40 } ).querySelector( copy )
		).toBeNull();
	} );

	it( 'marks stripes with a gap, and whether they are mirrored', () => {
		const gapped = `${ BLOCK_CLASS }__background--gapped`;
		const mirrored = `${ BLOCK_CLASS }__background--mirrored`;

		expect(
			renderBackground( { pattern: 'vertical', stripeGap: 8 } )
		).toHaveClass( gapped );
		expect(
			renderBackground( {
				pattern: 'vertical',
				stripeGap: 8,
				mirrored: true,
			} )
		).toHaveClass( gapped, mirrored );
		// Neither without a gap, nor for the radial pattern.
		expect(
			renderBackground( { pattern: 'vertical', mirrored: true } )
		).not.toHaveClass( mirrored );
		expect( renderBackground( { stripeGap: 8 } ) ).not.toHaveClass(
			gapped
		);
	} );

	it( 'marks stripes that are fitted to the block', () => {
		const fitted = `${ BLOCK_CLASS }__background--fitted`;

		expect(
			renderBackground( { pattern: 'slanted', stripeFit: true } )
		).toHaveClass( fitted );
		expect( renderBackground( { stripeFit: true } ) ).not.toHaveClass(
			fitted
		);
	} );

	it( 'adds the shadows of stripes in the chosen style', () => {
		const shadow = `.${ BLOCK_CLASS }__shadow`;

		expect(
			renderBackground( {
				pattern: 'vertical',
				stripeShadow: 0.5,
				stripeShadowStyle: 'every',
			} ).querySelector( shadow )
		).toHaveClass(
			`${ BLOCK_CLASS }__shadow--vertical`,
			`${ BLOCK_CLASS }__shadow--every`
		);
		expect(
			renderBackground( {
				pattern: 'vertical',
				mirrored: true,
				stripeShadow: 0.5,
			} ).querySelector( shadow )
		).toHaveClass( `${ BLOCK_CLASS }__shadow--mirrored` );
		// Neither without a shadow, nor for the radial pattern.
		expect(
			renderBackground( { pattern: 'vertical' } ).querySelector( shadow )
		).toBeNull();
		expect(
			renderBackground( { stripeShadow: 0.5 } ).querySelector( shadow )
		).toBeNull();
	} );

	it( 'adds the rippled class only when the glass effect is on', () => {
		const rippled = `${ BLOCK_CLASS }__background--rippled`;

		expect( renderBackground( { ripple: true } ) ).toHaveClass( rippled );
		expect( renderBackground( { ripple: false } ) ).not.toHaveClass(
			rippled
		);
	} );

	it( 'gives glass that is not the usual one a filter of its own', () => {
		// The stylesheet applies the usual filter.
		expect( renderBackground() ).not.toHaveAttribute( 'style' );
		expect( renderBackground( { glassFrost: 3 } ).style.filter ).toContain(
			'#wp-kaliedo-ripple-rippled-8-7-1-3-1'
		);
		// A tint too, written so that it cannot end the url().
		expect(
			renderBackground( { glassTint: 'rgb(0, 128, 0)' } ).style.filter
		).toContain( '#wp-kaliedo-ripple-rippled-8-7-1-0-1-rgb_0_128_0_-0.3' );
		// The strength of a tint changes nothing without one.
		expect(
			renderBackground( { glassTintAmount: 0.8 } )
		).not.toHaveAttribute( 'style' );
		// None while the glass is off.
		expect(
			renderBackground( { ripple: false, glassFrost: 3 } )
		).not.toHaveAttribute( 'style' );
	} );

	it( 'hides the image from assistive technology without alt text', () => {
		const background = renderBackground( { backdrop: 'image' } );

		expect( background ).toHaveAttribute( 'aria-hidden', 'true' );
		expect( screen.queryByRole( 'img' ) ).toBeNull();
	} );

	it( 'exposes the image with the alt text', () => {
		renderBackground( { backdrop: 'image', alt: 'A red kaleidoscope' } );

		expect(
			screen.getByRole( 'img', { name: 'A red kaleidoscope' } )
		).toBeInTheDocument();
	} );

	it( 'always hides a pattern from assistive technology', () => {
		const background = renderBackground( {
			backdrop: 'ripples',
			alt: 'Left over from an image',
		} );

		expect( background ).toHaveAttribute( 'aria-hidden', 'true' );
		expect( screen.queryByRole( 'img' ) ).toBeNull();
	} );
} );
