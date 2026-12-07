/**
 * @file Unit tests for finding the blocks that can be drawn.
 */

/**
 * External dependencies
 */
import { describe, expect, it } from 'vitest';

/**
 * Internal dependencies
 */
import type { Attributes } from '../types';
import { findDrawableBlocks, type EditorBlock } from './find-blocks';

/**
 * Makes a block.
 *
 * @param name        Block name.
 * @param attributes  Attributes of the block.
 * @param innerBlocks Blocks inside it.
 * @return The block.
 */
function makeBlock(
	name: string,
	attributes: Partial< Attributes > = {},
	innerBlocks: EditorBlock[] = []
): EditorBlock {
	return { name, attributes: attributes as Attributes, innerBlocks };
}

const image = {
	backdrop: 'image',
	mediaId: 4,
	url: 'https://example.com/a.jpg',
} as const;

describe( 'findDrawableBlocks', () => {
	it( 'finds the blocks with an image or a pattern, including nested ones', () => {
		const blocks = [
			makeBlock( 'core/group', {}, [
				makeBlock( 'wp-kaliedo/kaliedo', image ),
			] ),
			makeBlock( 'wp-kaliedo/kaliedo', { backdrop: 'aurora' } ),
			// None of these can be drawn.
			makeBlock( 'wp-kaliedo/kaliedo', { backdrop: 'image' } ),
			makeBlock( 'core/image', image ),
		];

		expect(
			findDrawableBlocks( blocks ).map( ( { backdrop } ) => backdrop )
		).toEqual( [ 'image', 'aurora' ] );
	} );
} );
