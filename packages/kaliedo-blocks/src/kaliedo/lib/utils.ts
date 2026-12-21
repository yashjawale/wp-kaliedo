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
import { DEFAULT_ATTRIBUTES } from './defaults';
import type { Attributes, Pattern, ShadowStyle } from './types';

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
 * The block's colors, named for the role each plays in the patterns and the stripes.
 * `variable` is the CSS custom property that style.scss reads. The defaults are only
 * used to show the current value.
 */
export const COLORS = [
	{
		attribute: 'primaryColor',
		variable: '--kaliedo-primary',
		label: __( 'Primary', 'wp-kaliedo' ),
		fallback: '#e52218',
	},
	{
		attribute: 'secondaryColor',
		variable: '--kaliedo-secondary',
		label: __( 'Secondary', 'wp-kaliedo' ),
		fallback: '#ff6a00',
	},
	{
		attribute: 'accentColor',
		variable: '--kaliedo-accent',
		label: __( 'Accent', 'wp-kaliedo' ),
		fallback: '#ffd42a',
	},
	{
		attribute: 'backgroundColor',
		variable: '--kaliedo-background',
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
 * Choices for the shadow of stripes.
 */
export const SHADOW_STYLES: { value: ShadowStyle; label: string }[] = [
	{
		value: 'outwards',
		label: __( 'Alternate stripes, outwards', 'wp-kaliedo' ),
	},
	{
		value: 'inwards',
		label: __( 'Alternate stripes, inwards', 'wp-kaliedo' ),
	},
	{ value: 'side', label: __( 'Alternate stripes, one side', 'wp-kaliedo' ) },
	{ value: 'every', label: __( 'Every stripe, one side', 'wp-kaliedo' ) },
];

/**
 * Tells whether whole stripes fill the block.
 *
 * @param attributes Block attributes.
 * @return Whether they do, which the radial pattern never does.
 */
export function isFitted( attributes: Attributes ) {
	return attributes.pattern !== 'radial' && attributes.stripeFit;
}

/**
 * Builds the CSS custom properties that style.scss reads.
 *
 * @param attributes Block attributes.
 * @return Inline style for the block wrapper.
 */
export function getStyle( attributes: Attributes ): React.CSSProperties {
	const {
		backdrop,
		url,
		focalPoint,
		ripple,
		glassStrength,
		diamondSize,
		pattern,
		stripeCount,
		stripeGap,
		stripeOffset,
		stripeShadow,
	} = attributes;
	const style: Record< string, string | number > = {
		'--kaliedo-position': `${ focalPoint.x * 100 }% ${ focalPoint.y * 100 }%`,
		// Without the glass there are no reflections on it either.
		'--kaliedo-glass-strength': ripple ? glassStrength : 0,
		'--kaliedo-diamond-size': `${ diamondSize }px`,
	};

	// Only set when used, so that the saved markup of other blocks stays as it was.
	if ( isFitted( attributes ) ) {
		// style.scss divides the block by it, as that needs a whole number.
		style[ '--kaliedo-stripe-count' ] = Math.round( stripeCount );
	} else if (
		pattern !== 'radial' &&
		stripeCount &&
		stripeCount !== DEFAULT_ATTRIBUTES.stripeCount
	) {
		// The width of a stripe, as a part of the whole.
		style[ '--kaliedo-stripe-size' ] =
			`${ Number( ( 100 / stripeCount ).toFixed( 4 ) ) }%`;
	}
	if ( pattern !== 'radial' && stripeGap ) {
		style[ '--kaliedo-stripe-gap' ] = `${ stripeGap }px`;
	}
	if ( pattern !== 'radial' && stripeOffset ) {
		style[ '--kaliedo-stripe-offset' ] = `${ stripeOffset }px`;
	}
	if ( pattern !== 'radial' && stripeShadow ) {
		style[ '--kaliedo-stripe-shadow' ] = stripeShadow;
	}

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

	// Unset colors keep the defaults from style.scss.
	COLORS.forEach( ( { attribute, variable } ) => {
		const color = attributes[ attribute ];
		if ( color ) {
			style[ variable ] = color;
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
