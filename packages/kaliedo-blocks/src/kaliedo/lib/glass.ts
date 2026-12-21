/**
 * @file The styles of glass that can be put in front of the picture.
 */

/**
 * WordPress dependencies
 */
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import type { Attributes, GlassStyle } from './types';

/**
 * A style of glass.
 */
type Style = {
	value: GlassStyle;
	label: string;
	/**
	 * The noise that shapes the glass: how often it changes across and down, and how
	 * many layers of finer detail it has. With `sideways`, it bends the picture only
	 * across, which keeps streaks smooth.
	 */
	noise: { x: number; y: number; octaves: number; sideways?: boolean };
	/** What the sliders are set to when the style is chosen. */
	settings: Pick<
		Attributes,
		| 'glassDistortion'
		| 'glassScale'
		| 'glassFrost'
		| 'glassGlints'
		| 'glassStrength'
	>;
};

/**
 * The styles. The first one is the default, so its settings are those of block.json.
 */
export const GLASS_STYLES: Style[] = [
	{
		value: 'rippled',
		label: __( 'Rippled', 'wp-kaliedo' ),
		noise: { x: 0.035, y: 0.055, octaves: 2 },
		settings: {
			glassDistortion: 7,
			glassScale: 1,
			glassFrost: 0,
			glassGlints: 1,
			glassStrength: 0.45,
		},
	},
	{
		value: 'frosted',
		label: __( 'Frosted', 'wp-kaliedo' ),
		// Fine grain.
		noise: { x: 0.2, y: 0.2, octaves: 3 },
		settings: {
			glassDistortion: 6,
			glassScale: 1,
			glassFrost: 3,
			glassGlints: 0,
			glassStrength: 0.45,
		},
	},
	{
		value: 'hammered',
		label: __( 'Hammered', 'wp-kaliedo' ),
		// Round dents of about the same size.
		noise: { x: 0.035, y: 0.035, octaves: 1 },
		settings: {
			glassDistortion: 22,
			glassScale: 1,
			glassFrost: 0.5,
			glassGlints: 0.3,
			glassStrength: 0.6,
		},
	},
	{
		value: 'streaked',
		label: __( 'Streaked', 'wp-kaliedo' ),
		// Changes much faster across than down, which draws it out into streaks.
		noise: { x: 0.1, y: 0.002, octaves: 1, sideways: true },
		settings: {
			glassDistortion: 14,
			glassScale: 1,
			glassFrost: 0,
			glassGlints: 0,
			glassStrength: 0.45,
		},
	},
];
