/**
 * @file Unit tests for the styles of glass.
 */

/**
 * External dependencies
 */
import { describe, expect, it } from 'vitest';

/**
 * Internal dependencies
 */
import metadata from '../block.json';
import { DEFAULT_ATTRIBUTES } from './defaults';
import { GLASS_STYLES } from './glass';

describe( 'GLASS_STYLES', () => {
	it( 'has the styles the block allows', () => {
		expect( GLASS_STYLES.map( ( { value } ) => value ) ).toEqual(
			metadata.attributes.glassStyle.enum
		);
	} );

	it( 'starts with the default, whose sliders are those of a new block', () => {
		const [ first ] = GLASS_STYLES;

		expect( DEFAULT_ATTRIBUTES ).toMatchObject( {
			glassStyle: first.value,
			...first.settings,
		} );
	} );
} );
