/**
 * @file Tests the markup that is saved to the post content.
 *
 * includes/frontend.php swaps the background of this markup for a rendered image
 * with regular expressions, so it depends on the structure checked here. If one of
 * these tests fails, update that file as well.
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
import type { Attributes, Pattern } from './types';
import { BLOCK_CLASS } from './utils';

/**
 * Block attributes with the defaults from block.json, using an image.
 */
const defaults: Attributes = {
	backdrop: 'image',
	url: 'https://example.com/image.jpg',
	alt: '',
	focalPoint: { x: 0.5, y: 0.5 },
	pattern: 'radial',
	mirrored: false,
	ripple: true,
	glassStrength: 0.45,
	diamondSize: 96,
};

/**
 * Gets the markup that is saved for a block.
 *
 * @param attributes Attributes that replace the defaults.
 * @return The saved HTML.
 */
function getSavedHtml( attributes: Partial< Attributes > = {} ) {
	return getSaveContent( metadata.name, { ...defaults, ...attributes } );
}

// One of each shape of markup: facets, and mirrored stripes.
const patterns: Pattern[] = [ 'radial', 'vertical' ];

describe( 'saved markup that the front end swaps for an image', () => {
	it.each( patterns )(
		'has one filter, and one background without nested divs (%s)',
		( pattern ) => {
			const html = getSavedHtml( { pattern, mirrored: true } );
			const background = `<div class="${ BLOCK_CLASS }__background`;
			const filter = `<svg class="${ BLOCK_CLASS }__filter"`;
			const start = html.indexOf( background );
			const end = html.indexOf( '</div>', start );

			expect( html.split( background ) ).toHaveLength( 2 );
			expect( html.split( filter ) ).toHaveLength( 2 );
			// The first closing div ends the background, and it comes before the content.
			expect( html.slice( start + 1, end ) ).not.toContain( '<div' );
			expect( end ).toBeLessThan(
				html.indexOf( `<div class="${ BLOCK_CLASS }__content` )
			);
		}
	);
} );
