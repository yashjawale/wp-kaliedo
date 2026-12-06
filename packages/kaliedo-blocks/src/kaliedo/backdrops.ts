/**
 * @file Built-in CSS and SVG patterns that can replace the image of the Kaliedo block.
 */

/**
 * WordPress dependencies
 */
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import type { Backdrop } from './types';

/**
 * What the kaleidoscope is made from: a CSS `<image>` and the tile size it repeats at.
 */
export type Source = { image: string; size: string };

/**
 * The four tint colors, as CSS colors.
 */
type Colors = readonly [ string, string, string, string ];

/**
 * Pattern choices, without the image option.
 */
export const PATTERN_BACKDROPS: {
	value: Exclude< Backdrop, 'image' >;
	label: string;
}[] = [
	{ value: 'aurora', label: __( 'Aurora (SVG)', 'wp-kaliedo' ) },
	{ value: 'waves', label: __( 'Waves (SVG)', 'wp-kaliedo' ) },
	{ value: 'scales', label: __( 'Scales (SVG)', 'wp-kaliedo' ) },
	{ value: 'dots', label: __( 'Dots (CSS)', 'wp-kaliedo' ) },
	{ value: 'checks', label: __( 'Checkerboard (CSS)', 'wp-kaliedo' ) },
];

/**
 * Wraps SVG markup in a CSS `url()`.
 *
 * @param svg SVG markup.
 * @return A CSS image.
 */
function svgImage( svg: string ): string {
	return `url("data:image/svg+xml,${ encodeURIComponent( svg ) }")`;
}

/**
 * Builds the source of a pattern. SVG images cannot read CSS variables, so the
 * tints are written into them. The CSS patterns read the variables directly.
 *
 * @param backdrop Pattern name.
 * @param colors   Tint colors.
 * @return The pattern image and its tile size.
 */
export function getPatternSource(
	backdrop: Exclude< Backdrop, 'image' >,
	colors: Colors
): Source {
	const [ c1, c2, c3, c4 ] = colors;

	switch ( backdrop ) {
		case 'aurora':
			// Stretched to the block, so it is not tiled.
			return {
				size: '100% 100%',
				image: svgImage(
					`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">` +
						`<defs>` +
						[ c1, c2, c3 ]
							.map(
								( color, index ) =>
									`<radialGradient id="g${ index }">` +
									`<stop offset="0" stop-color="${ color }"/>` +
									`<stop offset="1" stop-color="${ color }" stop-opacity="0"/>` +
									`</radialGradient>`
							)
							.join( '' ) +
						`</defs>` +
						`<rect width="100" height="100" fill="${ c4 }"/>` +
						`<circle cx="20" cy="25" r="60" fill="url(#g0)"/>` +
						`<circle cx="85" cy="35" r="55" fill="url(#g1)"/>` +
						`<circle cx="50" cy="95" r="60" fill="url(#g2)"/>` +
						`</svg>`
				),
			};

		case 'waves':
			// The curve ends where it starts, so the tiles join up.
			return {
				size: '64px 32px',
				image: svgImage(
					`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 32">` +
						`<rect width="64" height="32" fill="${ c4 }"/>` +
						`<path d="M0 16Q16 0 32 16T64 16" fill="none" stroke="${ c1 }" stroke-width="6"/>` +
						`<path d="M0 16Q16 0 32 16T64 16" fill="none" stroke="${ c3 }" stroke-width="2"/>` +
						`</svg>`
				),
			};

		case 'scales': {
			/**
			 * Draws one scale as three rings. The corner scales are drawn first, so the center one covers them.
			 *
			 * @param x Center of the scale.
			 * @param y Center of the scale.
			 * @return SVG markup.
			 */
			const scale = ( x: number, y: number ) =>
				`<circle cx="${ x }" cy="${ y }" r="20" fill="${ c1 }"/>` +
				`<circle cx="${ x }" cy="${ y }" r="14" fill="${ c2 }"/>` +
				`<circle cx="${ x }" cy="${ y }" r="8" fill="${ c3 }"/>`;
			return {
				size: '40px 40px',
				image: svgImage(
					`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">` +
						`<rect width="40" height="40" fill="${ c4 }"/>` +
						[
							[ 0, 0 ],
							[ 40, 0 ],
							[ 0, 40 ],
							[ 40, 40 ],
							[ 20, 20 ],
						]
							.map( ( [ x, y ] ) => scale( x, y ) )
							.join( '' ) +
						`</svg>`
				),
			};
		}

		case 'dots':
			return {
				size: '28px 28px',
				image: 'radial-gradient(circle, var(--kaliedo-tint-3) 0 18%, transparent 20%)',
			};

		case 'checks':
			return {
				size: '64px 64px',
				image: 'repeating-conic-gradient(var(--kaliedo-tint-1) 0 25%, var(--kaliedo-tint-2) 0 50%)',
			};
	}
}
