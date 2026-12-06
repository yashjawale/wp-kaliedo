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

const patterns: Pattern[] = [ 'radial', 'vertical', 'horizontal', 'slanted' ];

describe( 'saved markup that the front end swaps for an image', () => {
	it.each( patterns )(
		'has one background and one filter (%s)',
		( pattern ) => {
			const html = getSavedHtml( { pattern, mirrored: true } );

			expect(
				html.match(
					new RegExp(
						`<div class="${ BLOCK_CLASS }__background`,
						'g'
					)
				)
			).toHaveLength( 1 );
			expect(
				html.match(
					new RegExp( `<svg class="${ BLOCK_CLASS }__filter"`, 'g' )
				)
			).toHaveLength( 1 );
		}
	);

	it.each( patterns )(
		'closes the background before the content, without nested divs (%s)',
		( pattern ) => {
			const html = getSavedHtml( { pattern, mirrored: true } );
			const start = html.indexOf(
				`<div class="${ BLOCK_CLASS }__background`
			);
			const end = html.indexOf( '</div>', start );
			const background = html.slice( start, end );

			// The first closing div ends the background, and it comes before the content.
			expect( background.slice( 1 ) ).not.toContain( '<div' );
			expect( end ).toBeLessThan(
				html.indexOf( `<div class="${ BLOCK_CLASS }__content` )
			);
		}
	);
} );
