/**
 * @file Constants and helpers shared by the editor and saved views.
 */

/**
 * WordPress dependencies
 */
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { PATTERN_SOURCES, type Source } from './backdrops';
import type { Attributes, Pattern } from './types';

/**
 * Class name WordPress adds to the block, used as the prefix of its elements.
 */
export const BLOCK_CLASS = 'wp-block-wp-kaliedo-kaliedo';

/**
 * Rotations of the twelve slices of the radial pattern.
 */
export const FACET_ROTATIONS = Array.from(
	{ length: 12 },
	( _, index ) => index * 30
);

/**
 * Tint colors in the order of the `tint1` to `tint4` attributes, named for the role
 * each plays in the patterns and the stripes. The attribute names stay the same so
 * that saved blocks keep their colors. The defaults are only used to show the
 * current value.
 */
export const TINTS = [
	{
		attribute: 'tint1',
		label: __( 'Primary', 'wp-kaliedo' ),
		fallback: '#e52218',
	},
	{
		attribute: 'tint2',
		label: __( 'Secondary', 'wp-kaliedo' ),
		fallback: '#ff6a00',
	},
	{
		attribute: 'tint3',
		label: __( 'Accent', 'wp-kaliedo' ),
		fallback: '#ffd42a',
	},
	{
		attribute: 'tint4',
		label: __( 'Background', 'wp-kaliedo' ),
		fallback: '#100604',
	},
] as const;

/**
 * Pattern choices for the toolbar and sidebar.
 */
export const PATTERNS: { value: Pattern; label: string }[] = [
	{ value: 'radial', label: __( 'Radial', 'wp-kaliedo' ) },
	{ value: 'vertical', label: __( 'Vertical', 'wp-kaliedo' ) },
	{ value: 'horizontal', label: __( 'Horizontal', 'wp-kaliedo' ) },
	{ value: 'slanted', label: __( 'Slanted', 'wp-kaliedo' ) },
];

/**
 * Builds the CSS custom properties that style.scss reads.
 *
 * @param attributes Block attributes.
 * @return Inline style for the block wrapper.
 */
export function getStyle( attributes: Attributes ): React.CSSProperties {
	const { backdrop, url, focalPoint, glassStrength, diamondSize } =
		attributes;
	const style: Record< string, string | number > = {
		'--kaliedo-position': `${ focalPoint.x * 100 }% ${ focalPoint.y * 100 }%`,
		'--kaliedo-glass-strength': glassStrength,
		'--kaliedo-diamond-size': `${ diamondSize }px`,
	};

	let source: Source | undefined;
	if ( backdrop !== 'image' ) {
		source = PATTERN_SOURCES[ backdrop ];
	} else if ( url ) {
		// Quotes are encoded so that the URL cannot end the url() early.
		source = {
			image: `url("${ url.replace( /"/g, '%22' ) }")`,
			size: 'cover',
		};
	}

	if ( source ) {
		style[ '--kaliedo-source' ] = source.image;
		style[ '--kaliedo-source-size' ] = source.size;
	}

	// Unset tints keep the defaults from style.scss.
	TINTS.forEach( ( { attribute }, index ) => {
		const color = attributes[ attribute ];
		if ( color ) {
			style[ `--kaliedo-tint-${ index + 1 }` ] = color;
		}
	} );

	return style as React.CSSProperties;
}

/**
 * Gets the size of the rendered image. Radial images are square, the others 16:9.
 *
 * @param pattern Arrangement of the kaleidoscope.
 * @return Width and height in pixels.
 */
export function getImageSize( pattern: Pattern ) {
	const width = 1440;

	return { width, height: pattern === 'radial' ? width : ( width * 9 ) / 16 };
}
