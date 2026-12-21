/**
 * @file Types shared by the editor and saved views of the Kaliedo block.
 */

/**
 * Arrangement of the kaleidoscope.
 */
export type Pattern = 'radial' | 'vertical' | 'horizontal' | 'slanted';

/**
 * What kind of glass is in front of the picture. See lib/glass.ts.
 */
export type GlassStyle = 'rippled' | 'frosted' | 'hammered' | 'streaked';

/**
 * Where the shadow of stripes falls: around alternate stripes, inside them, on one side
 * of them, or on one side of every stripe.
 */
export type ShadowStyle = 'outwards' | 'inwards' | 'side' | 'every';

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
	/** How many stripes fit across the picture. */
	stripeCount: number;
	/** Whether whole stripes of equal width fill the block, with none cut off. */
	stripeFit: boolean;
	/** How wide the see-through gap between stripes is, in pixels. */
	stripeGap: number;
	/** How far apart alternate stripes are moved, in pixels. */
	stripeOffset: number;
	/** How dark the shadow of alternate stripes is, from 0 to 1. */
	stripeShadow: number;
	stripeShadowStyle: ShadowStyle;
	/** Whether there is rippled glass in front of the picture. */
	ripple: boolean;
	glassStyle: GlassStyle;
	/** Which arrangement of ripples and specks the glass has. */
	glassSeed: number;
	/** Color of the glass, clear if not set. */
	glassTint?: string;
	/** How strong the color of the glass is, from 0 to 1. */
	glassTintAmount: number;
	/** How strong the light reflections on the glass are, from 0 to 1. */
	glassStrength: number;
	/** How far the glass bends the picture. */
	glassDistortion: number;
	/** How large the ripples are, 1 being the usual size. */
	glassScale: number;
	/** How blurred the picture behind the glass is, in pixels. */
	glassFrost: number;
	/** How bright the specks in the glass are, from 0 to 1. */
	glassGlints: number;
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
