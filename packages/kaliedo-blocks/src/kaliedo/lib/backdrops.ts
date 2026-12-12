/**
 * @file Built-in CSS patterns that can replace the image of the Kaliedo block.
 *
 * They are CSS gradients rather than SVG images because they are saved in the
 * block's `style` attribute. WordPress strips `data:` URLs from that attribute
 * for users without the `unfiltered_html` capability, but keeps gradients.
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
 * A pattern, as a built-in choice for the source of the kaleidoscope.
 */
export type PatternBackdrop = Exclude< Backdrop, 'image' >;

/**
 * What the kaleidoscope is made from: a CSS `<image>` and the size it is drawn at.
 */
export type Source = { image: string; size: string };

/**
 * Pattern choices, without the image option.
 */
export const PATTERN_BACKDROPS: { value: PatternBackdrop; label: string }[] = [
	{ value: 'aurora', label: __( 'Aurora', 'wp-kaliedo' ) },
	{ value: 'ripples', label: __( 'Ripples', 'wp-kaliedo' ) },
	{ value: 'rings', label: __( 'Rings', 'wp-kaliedo' ) },
	{ value: 'dots', label: __( 'Dots', 'wp-kaliedo' ) },
	{ value: 'checks', label: __( 'Checkerboard', 'wp-kaliedo' ) },
];

/**
 * Source of each pattern. Each is a single gradient, as the block draws its
 * source as one background layer, and reads the colors from CSS variables.
 */
export const PATTERN_SOURCES: Record< PatternBackdrop, Source > = {
	// A smooth blend of the four colors.
	aurora: {
		size: '100% 100%',
		image: 'linear-gradient(135deg, var(--kaliedo-primary), var(--kaliedo-secondary), var(--kaliedo-accent), var(--kaliedo-background))',
	},

	// Wide bands spreading from the bottom left corner.
	ripples: {
		size: '100% 100%',
		image: 'repeating-radial-gradient(circle at 0 100%, var(--kaliedo-background) 0 24px, var(--kaliedo-primary) 24px 48px, var(--kaliedo-secondary) 48px 72px, var(--kaliedo-accent) 72px 96px)',
	},

	// A small bullseye, repeated.
	rings: {
		size: '40px 40px',
		image: 'radial-gradient(circle, var(--kaliedo-accent) 0 20%, var(--kaliedo-secondary) 20% 45%, var(--kaliedo-primary) 45% 70%, var(--kaliedo-background) 70%)',
	},

	dots: {
		size: '28px 28px',
		image: 'radial-gradient(circle, var(--kaliedo-accent) 0 18%, transparent 20%)',
	},

	checks: {
		size: '64px 64px',
		image: 'repeating-conic-gradient(var(--kaliedo-primary) 0 25%, var(--kaliedo-secondary) 0 50%)',
	},
};
