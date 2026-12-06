/**
 * @file Types shared by the editor and saved views of the Kaliedo block.
 */

/**
 * Arrangement of the kaleidoscope.
 */
export type Pattern = 'radial' | 'vertical' | 'horizontal' | 'slanted';

/**
 * Block attributes. Keep in step with block.json.
 */
export type Attributes = {
	mediaId?: number;
	url?: string;
	alt: string;
	focalPoint: { x: number; y: number };
	pattern: Pattern;
	mirrored: boolean;
	ripple: boolean;
	glassStrength: number;
	diamondSize: number;
	tint1?: string;
	tint2?: string;
	tint3?: string;
	tint4?: string;
};
