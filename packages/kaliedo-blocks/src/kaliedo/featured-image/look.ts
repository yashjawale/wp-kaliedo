/**
 * @file What a featured image is made from: saving it with the image, reading it back,
 * and picking a random look.
 */

/**
 * Internal dependencies
 */
import metadata from '../block.json';
import { isDuotone } from '../components/duotone-filter';
import { PATTERN_BACKDROPS } from '../lib/backdrops';
import { DEFAULT_ATTRIBUTES } from '../lib/defaults';
import type { Attributes } from '../lib/types';
import { PATTERNS } from '../lib/utils';

/**
 * Meta key that holds the settings of a featured image, so it can be edited later. Keep
 * in step with Rendered_Images::ATTRIBUTES_META_KEY.
 */
export const ATTRIBUTES_META_KEY = '_wp_kaliedo_attributes';

/**
 * Block attributes that are not part of the picture: the alternative text, which is for
 * the block, and the image it was rendered to.
 */
const NOT_PART_OF_PICTURE = [ 'alt', 'renderedId', 'renderedUrl' ];

/**
 * The attributes that make the picture, from block.json, so a new attribute is saved with
 * the image without being listed here. Each has its type, and the choices if it has a list
 * of them.
 */
const PICTURE_ATTRIBUTES = Object.entries(
	metadata.attributes as Record< string, { type: string; enum?: string[] } >
).filter( ( [ name ] ) => ! NOT_PART_OF_PICTURE.includes( name ) );

/**
 * Writes the settings of a picture, to store them with the image.
 *
 * @param attributes Block attributes.
 * @return The settings as JSON.
 */
export function serializeLook( attributes: Attributes ) {
	// The duotone is in `style`, which block supports add, so block.json does not list it.
	const duotone = attributes.style?.color?.duotone;

	return JSON.stringify( {
		...Object.fromEntries(
			PICTURE_ATTRIBUTES.map( ( [ name ] ) => [
				name,
				attributes[ name as keyof Attributes ],
			] ).filter( ( [ , value ] ) => value !== undefined )
		),
		duotone: isDuotone( duotone ) ? duotone : undefined,
	} );
}

/**
 * Reads settings stored with an image. Anything that is not a setting of the right type
 * is left out, as it comes from a field that other code can write too.
 *
 * @param json The stored settings.
 * @return The attributes, with the defaults for what is missing, or nothing if the image
 *         has no settings.
 */
export function parseLook( json: unknown ): Attributes | undefined {
	let stored: unknown;

	try {
		stored = typeof json === 'string' ? JSON.parse( json ) : undefined;
	} catch {
		return undefined;
	}

	if ( ! stored || typeof stored !== 'object' || Array.isArray( stored ) ) {
		return undefined;
	}

	const values = stored as Record< string, unknown >;
	const look: Record< string, unknown > = { ...DEFAULT_ATTRIBUTES };

	for ( const [ name, { type, enum: choices } ] of PICTURE_ATTRIBUTES ) {
		const value = values[ name ];

		if ( typeof value === type && value !== null ) {
			// Only the choices the block has, as the others would make no picture.
			if ( choices && ! choices.includes( value as string ) ) {
				return undefined;
			}

			look[ name ] = value;
		}
	}

	if ( isDuotone( values.duotone ) ) {
		look.style = { color: { duotone: values.duotone } };
	}

	return look as Attributes;
}

/**
 * Picks a random arrangement and colors. The colors are shades of one hue, as colors that
 * are picked one by one rarely go together.
 *
 * @param random Gives a number from 0 up to 1, like Math.random().
 * @return The look: a pattern, a built-in backdrop and the four colors.
 */
export function getRandomLook( random: () => number = Math.random ) {
	const hue = Math.floor( random() * 360 );
	/**
	 * Writes a color of the hue, turned by some degrees.
	 *
	 * @param turn       Degrees to turn the hue by.
	 * @param saturation Saturation in percent.
	 * @param lightness  Lightness in percent.
	 * @return The color.
	 */
	const color = ( turn: number, saturation: number, lightness: number ) =>
		`hsl(${ ( hue + turn ) % 360 } ${ saturation }% ${ lightness }%)`;

	return {
		pattern: PATTERNS[ Math.floor( random() * PATTERNS.length ) ].value,
		backdrop:
			PATTERN_BACKDROPS[
				Math.floor( random() * PATTERN_BACKDROPS.length )
			].value,
		primaryColor: color( 0, 85, 45 ),
		secondaryColor: color( 35, 90, 55 ),
		accentColor: color( 70, 95, 62 ),
		backgroundColor: color( 200, 55, 8 ),
	};
}
