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
	FEATURED_SCALE,
	FEATURED_SIZE,
	getBlockPicture,
	getCaptureSvg,
	getFeaturedPicture,
	getPictureArea,
	getRenderSize,
	renderFeaturedImage,
	renderImage,
} from './capture';

const block: Attributes = {
	backdrop: 'image',
	url: 'data:image/webp;base64,AAAA',
	alt: 'A "quoted" <description> & more',
	focalPoint: { x: 0.25, y: 0.5 },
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
			getCaptureSvg( block, '', {
				area: { width: 800, height: 800 },
				size: { width: 2000, height: 2000 },
				facetWidth: 800,
				bleed: 0,
				duotone: false,
			} )
		).documentElement;
		expect( sized.getAttribute( 'viewBox' ) ).toBe( '0 0 800 800' );
		expect( sized.getAttribute( 'width' ) ).toBe( '2000' );
		const stripes = parse(
			getCaptureSvg( { ...block, pattern: 'vertical' }, '' )
		).documentElement;
		expect( stripes.getAttribute( 'height' ) ).toBe( '810' );
	} );

	it( 'fills the gaps between stripes only in a featured image', () => {
		const striped: Attributes = {
			...block,
			pattern: 'vertical',
			stripeGap: 8,
		};
		const fill = '[style*="--kaliedo-stripe-gap"] { background: #fff; }';

		expect(
			getCaptureSvg( striped, '', getFeaturedPicture( 'vertical' ) )
		).toContain( fill );
		expect( getCaptureSvg( striped, '' ) ).not.toContain( fill );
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

describe( 'getBlockPicture', () => {
	it( 'has the shape of the block when stripes are fitted to it', () => {
		const element = document.createElement( 'div' );
		Object.defineProperty( element, 'offsetWidth', { value: 400 } );
		Object.defineProperty( element, 'offsetHeight', { value: 1600 } );

		// Tall, so the longer side is held to the largest there is.
		expect( getBlockPicture( 'vertical', element, true ) ).toMatchObject( {
			area: { width: 400, height: 1600 },
			size: { width: 720, height: 2880 },
			bleed: 16,
		} );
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

describe( 'getFeaturedPicture', () => {
	it( 'has the size of a link preview, whatever the pattern', () => {
		expect( FEATURED_SIZE ).toEqual( { width: 1200, height: 630 } );
		expect( getFeaturedPicture( 'radial' ).size ).toEqual( FEATURED_SIZE );
		expect( getFeaturedPicture( 'slanted' ).size ).toEqual( FEATURED_SIZE );
	} );

	it( 'has more pixels at a larger scale, laid out the same', () => {
		const picture = getFeaturedPicture( 'radial', FEATURED_SCALE );

		expect( picture.size ).toEqual( { width: 2400, height: 1260 } );
		expect( picture.area ).toEqual( getFeaturedPicture( 'radial' ).area );
		expect( picture.facetWidth ).toBe(
			getFeaturedPicture( 'radial' ).facetWidth
		);
	} );

	it( 'is laid out at two thirds of the file, with the same ratio', () => {
		expect( getFeaturedPicture( 'vertical' ).area ).toEqual( {
			width: 800,
			height: 420,
		} );
	} );

	it( 'makes the facets of a radial pattern 120% of the background, to fill the corners', () => {
		// The background is the picture and the 16px past each side of it: 832px.
		expect( getFeaturedPicture( 'radial' ).facetWidth ).toBeCloseTo(
			998.4
		);
		expect( getFeaturedPicture( 'horizontal' ).facetWidth ).toBe( 832 );
	} );

	it( 'reaches past the picture, as the block does, to hide the ragged edge of the glass', () => {
		expect( getFeaturedPicture( 'radial' ).bleed ).toBe( 16 );
		expect( getBlockPicture( 'radial' ).bleed ).toBe( 0 );
	} );

	it( 'lays the SVG out with the facet width it is given, and shows its middle', () => {
		const parsed = parse(
			getCaptureSvg( block, '', getFeaturedPicture( 'radial' ) )
		);
		const root = parsed.documentElement;

		// 16px more on every side than the picture, which the view box cuts off.
		expect( root.getAttribute( 'viewBox' ) ).toBe( '16 16 800 420' );
		expect( root.getAttribute( 'width' ) ).toBe( '1200' );
		expect( root.getAttribute( 'height' ) ).toBe( '630' );
		expect(
			parsed.querySelector( 'foreignObject' )?.getAttribute( 'width' )
		).toBe( '832' );
		expect( parsed.querySelector( 'style' )?.textContent ).toContain(
			'__facet { width: 998.4px; }'
		);
		expect( parsed.querySelector( 'style' )?.textContent ).toContain(
			'width: 832px; height: 452px;'
		);
	} );
} );

describe( 'duotone', () => {
	const duotone = {
		...block,
		style: { color: { duotone: [ '#000000', '#ff8000' ] } },
	};

	it( 'is part of a featured image, as a filter on the picture', () => {
		const parsed = parse(
			getCaptureSvg( duotone, '', getFeaturedPicture( 'radial' ) )
		);
		const visual = parsed.querySelector(
			'.wp-block-wp-kaliedo-kaliedo__visual'
		);

		expect( visual?.getAttribute( 'style' ) ).toContain(
			'filter:url(#wp-kaliedo-duotone)'
		);
		// The filter is in the picture, as nothing outside the SVG can be reached.
		expect( visual?.querySelector( '#wp-kaliedo-duotone' ) ).not.toBeNull();
		expect(
			visual?.querySelector( 'feFuncR' )?.getAttribute( 'tableValues' )
		).toBe( '0 1' );
		expect(
			visual?.querySelector( 'feFuncG' )?.getAttribute( 'tableValues' )
		).toBe( `0 ${ 128 / 255 }` );
		expect(
			visual?.querySelector( 'feFuncB' )?.getAttribute( 'tableValues' )
		).toBe( '0 0' );
	} );

	it( 'is not part of the image of a block, as core applies it live', () => {
		const svg = getCaptureSvg( duotone, '', getBlockPicture( 'radial' ) );

		expect( svg ).not.toContain( 'wp-kaliedo-duotone' );
		expect( svg ).not.toContain( '__visual' );
	} );

	it( 'leaves the picture as it was when there is none, or it cannot be read', () => {
		for ( const value of [
			undefined,
			'var:preset|duotone|x',
			[ 'red' ],
			[ 'var(--a)', '#fff' ],
		] ) {
			const svg = getCaptureSvg(
				{ ...block, style: { color: { duotone: value } } },
				'',
				getFeaturedPicture( 'radial' )
			);

			expect( svg ).not.toContain( 'wp-kaliedo-duotone' );
		}
	} );
} );

describe( 'getBlockPicture', () => {
	it( 'uses the area of the block, and one pixel per device pixel of it', () => {
		const picture = getBlockPicture( 'radial' );

		expect( picture.area ).toEqual( { width: 1080, height: 1080 } );
		expect( picture.size ).toEqual( { width: 1440, height: 1440 } );
		expect( picture.facetWidth ).toBe( 1080 );
	} );
} );

describe( 'renderImage', () => {
	it( 'refuses to draw in Safari', async () => {
		// jsdom says it is made by Apple, as Safari does.
		await expect( renderImage( block ) ).rejects.toThrow( 'Safari' );
		await expect( renderFeaturedImage( block ) ).rejects.toThrow(
			'Safari'
		);
	} );
} );
