/**
 * @file Unit tests for the SVG that the image is made from. Drawing it needs a real
 * browser, so the end-to-end tests cover that.
 */

/**
 * External dependencies
 */
import { describe, expect, it } from 'vitest';

/**
 * Internal dependencies
 */
import type { Attributes } from '../lib/types';
import { getCaptureSvg, renderImage } from './capture';

const block: Attributes = {
	backdrop: 'image',
	url: 'data:image/webp;base64,AAAA',
	alt: 'A "quoted" <description> & more',
	focalPoint: { x: 0.25, y: 0.5 },
	pattern: 'radial',
	mirrored: false,
	ripple: true,
	glassStrength: 0.45,
	diamondSize: 96,
};

/**
 * Reads the SVG as the browser would, which fails on anything that is not valid XML.
 *
 * @param svg The SVG text.
 * @return The parsed document.
 */
function parse( svg: string ) {
	const parsed = new DOMParser().parseFromString( svg, 'image/svg+xml' );
	expect( parsed.querySelector( 'parsererror' ) ).toBeNull();
	return parsed;
}

describe( 'getCaptureSvg', () => {
	it( 'holds the stylesheet and the same layers as the block', () => {
		const parsed = parse(
			getCaptureSvg( block, '.a > .b { content: "<&"; }' )
		);
		const root = parsed.documentElement;

		expect( root.getAttribute( 'width' ) ).toBe( '1440' );
		expect( root.getAttribute( 'height' ) ).toBe( '1440' );
		expect( root.getAttribute( 'viewBox' ) ).toBe( '0 0 1080 1080' );
		expect( parsed.querySelector( 'style' )?.textContent ).toContain(
			'.a > .b { content: "<&"; }'
		);
		expect( parsed.querySelector( 'filter' )?.getAttribute( 'id' ) ).toBe(
			'wp-kaliedo-ripple'
		);
		expect(
			parsed.querySelectorAll( '.wp-block-wp-kaliedo-kaliedo__facet' )
		).toHaveLength( 12 );
		expect(
			parsed
				.querySelector( '.wp-block-wp-kaliedo-kaliedo' )
				?.getAttribute( 'style' )
		).toContain( 'url("data:image/webp;base64,AAAA")' );

		// Stripes are 16:9.
		const stripes = parse(
			getCaptureSvg( { ...block, pattern: 'vertical' }, '' )
		).documentElement;
		expect( stripes.getAttribute( 'height' ) ).toBe( '810' );
	} );

	it( 'keeps colors in any format, but leaves out a var()', () => {
		const svg = getCaptureSvg(
			{
				...block,
				primaryColor: 'oklch(0.3 0.15 264)',
				secondaryColor: 'var(--wp--preset--color--primary)',
			},
			''
		);

		expect( svg ).toContain( '--kaliedo-primary:oklch(0.3 0.15 264)' );
		expect( svg ).not.toContain( '--kaliedo-secondary' );
	} );
} );

describe( 'renderImage', () => {
	it( 'refuses to draw in Safari', async () => {
		// jsdom says it is made by Apple, as Safari does.
		await expect( renderImage( block ) ).rejects.toThrow( 'Safari' );
	} );
} );
