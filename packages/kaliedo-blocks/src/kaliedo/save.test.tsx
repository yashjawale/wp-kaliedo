/**
 * @file Tests the markup that is saved to the post content.
 */

/**
 * External dependencies
 */
import { describe, expect, it } from 'vitest';

/**
 * WordPress dependencies
 */
import { getSaveContent } from '@wordpress/blocks';

/**
 * Internal dependencies
 */
import './index';
import metadata from './block.json';
import type { Attributes } from './lib/types';

/**
 * Block attributes with the defaults from block.json, using an image.
 */
const defaults: Attributes = {
	backdrop: 'image',
	url: 'https://example.com/image.jpg',
	alt: 'A garden',
	focalPoint: { x: 0.5, y: 0.5 },
	pattern: 'radial',
	mirrored: false,
	stripeCount: 12.5,
	stripeFit: false,
	stripeGap: 0,
	stripeOffset: 0,
	stripeShadow: 0,
	stripeShadowStyle: 'outwards',
	glass: true,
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

describe( 'saved markup', () => {
	it( 'replaces the CSS effect with the rendered image', () => {
		const html = getSaveContent( metadata.name, {
			...defaults,
			pattern: 'vertical',
			renderedId: 7,
			renderedUrl: 'https://example.com/kaliedo.webp',
		} );

		expect( html ).toContain( 'wp-image-7' );
		expect( html ).toContain( 'src="https://example.com/kaliedo.webp"' );
		expect( html ).toContain( 'alt="A garden"' );
		expect( html ).toContain( 'width="1440" height="810"' );
		expect( html ).not.toContain( '__background' );
		expect( html ).not.toContain( '<svg' );
	} );

	it( 'leaves out the element for the duotone filter without a duotone', () => {
		const html = getSaveContent( metadata.name, defaults );

		expect( html ).not.toContain( '__visual' );
		expect( html ).toContain( '__background' );
	} );

	it( 'puts the picture in one element for the duotone filter', () => {
		const html = getSaveContent( metadata.name, {
			...defaults,
			style: { color: { duotone: 'var:preset|duotone|purple-yellow' } },
		} );

		expect( html ).toMatch(
			/<div class="wp-block-wp-kaliedo-kaliedo__visual"><svg[\s\S]*__background[\s\S]*<\/div><div class="wp-block-wp-kaliedo-kaliedo__content"/
		);
	} );

	it( 'saves the text color, typography and border of the block supports', () => {
		const html = getSaveContent( metadata.name, {
			...defaults,
			style: {
				color: { text: '#ffffff' },
				typography: { fontSize: '1.25rem' },
				border: { radius: '24px' },
				shadow: '0 12px 32px rgba(0,0,0,0.45)',
			},
		} );

		expect( html ).toContain( 'color:#ffffff' );
		expect( html ).toContain( 'font-size:1.25rem' );
		expect( html ).toContain( 'border-radius:24px' );
		expect( html ).toContain( 'box-shadow:0 12px 32px' );
	} );
} );
