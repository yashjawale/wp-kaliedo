/**
 * @file Types shared by the editor and saved views of the Kaliedo block.
 */

/**
 * Arrangement of the kaleidoscope.
 */
export type Pattern = 'radial' | 'vertical' | 'horizontal' | 'slanted';

/**
 * What the kaleidoscope is made from: the chosen image, or a built-in pattern.
 */
export type Backdrop =
	'image' | 'aurora' | 'ripples' | 'rings' | 'dots' | 'checks';

/**
 * Block attributes. Keep in step with block.json.
 */
export type Attributes = {
	backdrop: Backdrop;
	mediaId?: number;
	url?: string;
	alt: string;
	focalPoint: { x: number; y: number };
	pattern: Pattern;
	mirrored: boolean;
	/** How far apart alternate stripes are moved, in pixels. */
	stripeOffset: number;
	ripple: boolean;
	glassStrength: number;
	diamondSize: number;
	primaryColor?: string;
	secondaryColor?: string;
	accentColor?: string;
	backgroundColor?: string;
	/** Media Library image that replaces the CSS effect, once rendered. */
	renderedId?: number;
	renderedUrl?: string;
	/** Added by the block supports; only the duotone is read here. */
	style?: { color?: { duotone?: string | string[] } };
};
