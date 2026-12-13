/**
 * @file The attributes of a new Kaliedo block, from block.json.
 */

/**
 * Internal dependencies
 */
import metadata from '../block.json';
import type { Attributes } from './types';

/**
 * Attributes that have a default in block.json. The others are not set until chosen.
 */
export const DEFAULT_ATTRIBUTES = Object.fromEntries(
	Object.entries( metadata.attributes )
		.filter( ( [ , definition ] ) => 'default' in definition )
		.map( ( [ name, definition ] ) => [
			name,
			( definition as { default: unknown } ).default,
		] )
) as unknown as Attributes;
