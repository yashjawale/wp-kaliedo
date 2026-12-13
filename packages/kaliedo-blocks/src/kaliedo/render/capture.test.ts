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
import {
	getCaptureSvg,
	getPictureArea,
	getRenderSize,
	renderImage,
} from './capture';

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

		// Laid out at the size it is given, and 16:9 in the file for stripes.
		const sized = parse(
			getCaptureSvg(
				block,
				'',
				{ width: 800, height: 800 },
				{ width: 2000, height: 2000 }
			)
		).documentElement;
		expect( sized.getAttribute( 'viewBox' ) ).toBe( '0 0 800 800' );
		expect( sized.getAttribute( 'width' ) ).toBe( '2000' );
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

describe( 'getPictureArea', () => {
	/**
	 * Makes a block of the given size in a document with a 16px rem and a 500px high
	 * screen.
	 *
	 * @param width  Width of the block.
	 * @param height Height of the block.
	 * @return The block.
	 */
	function makeBlock( width: number, height: number ) {
		const element = document.createElement( 'div' );
		document.documentElement.style.fontSize = '16px';
		Object.defineProperty( element, 'offsetWidth', { value: width } );
		Object.defineProperty( element, 'offsetHeight', { value: height } );
		Object.defineProperty( window, 'innerHeight', {
			value: 500,
			configurable: true,
		} );
		return element;
	}

	it( 'falls back to a default size without a block', () => {
		expect( getPictureArea( 'radial' ) ).toEqual( {
			width: 1080,
			height: 1080,
		} );
		expect( getPictureArea( 'vertical' ) ).toEqual( {
			width: 720,
			height: 405,
		} );
	} );

	it( 'makes radial images as wide as the facets, 120% of the background', () => {
		// The background is 1rem larger on each side: 800 + 32 = 832, and 1.2 times that.
		expect( getPictureArea( 'radial', makeBlock( 800, 400 ) ) ).toEqual( {
			width: 998.4,
			height: 998.4,
		} );
	} );

	it( 'makes radial images 120vh wide if that is more', () => {
		expect( getPictureArea( 'radial', makeBlock( 100, 400 ) ) ).toEqual( {
			width: 600,
			height: 600,
		} );
	} );

	it( 'makes the others 16:9 and as large as it takes to cover the background', () => {
		// Wider than 16:9, so the width decides.
		const wide = getPictureArea( 'vertical', makeBlock( 1000, 200 ) );
		expect( wide.width ).toBe( 1032 );
		expect( wide.height ).toBeCloseTo( 580.5 );

		// Taller than 16:9, so the height decides.
		const tall = getPictureArea( 'vertical', makeBlock( 200, 600 ) );
		expect( tall.height ).toBe( 632 );
		expect( tall.width ).toBeCloseTo( 1123.56, 1 );
	} );
} );

describe( 'getRenderSize', () => {
	const area = { width: 1000, height: 1000 };

	it( 'has a pixel for each device pixel of the picture', () => {
		expect(
			getRenderSize( 'radial', { width: 1000, height: 1000 }, 2 )
		).toEqual( {
			width: 2000,
			height: 2000,
		} );
		expect(
			getRenderSize( 'vertical', { width: 1600, height: 900 }, 1.5 )
		).toEqual( {
			width: 2400,
			height: 1350,
		} );
	} );

	it( 'is at least 1440px wide, and at most 2880px', () => {
		expect( getRenderSize( 'radial', area, 1 ).width ).toBe( 1440 );
		expect( getRenderSize( 'radial', area, 4 ) ).toEqual( {
			width: 2880,
			height: 2880,
		} );
		expect( getRenderSize( 'slanted', area, 4 ) ).toEqual( {
			width: 2880,
			height: 1620,
		} );
	} );
} );

describe( 'renderImage', () => {
	it( 'refuses to draw in Safari', async () => {
		// jsdom says it is made by Apple, as Safari does.
		await expect( renderImage( block ) ).rejects.toThrow( 'Safari' );
	} );
} );
