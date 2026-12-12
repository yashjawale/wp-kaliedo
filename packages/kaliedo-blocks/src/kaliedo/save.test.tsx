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
	ripple: true,
	glassStrength: 0.45,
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
} );
