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
	it( 'finds Kaliedo blocks with an image, including nested ones', () => {
		const blocks = [
			makeBlock( 'core/group', {}, [
				makeBlock( 'core/columns', {}, [
					makeBlock( 'wp-kaliedo/kaliedo', image ),
				] ),
			] ),
			makeBlock( 'wp-kaliedo/kaliedo', { ...image, mediaId: 5 } ),
		];

		expect(
			findDrawableBlocks( blocks ).map( ( { mediaId } ) => mediaId )
		).toEqual( [ 4, 5 ] );
	} );

	it( 'finds blocks with a built-in pattern, which need no image', () => {
		const blocks = [
			makeBlock( 'wp-kaliedo/kaliedo', { backdrop: 'aurora' } ),
			makeBlock( 'wp-kaliedo/kaliedo', { backdrop: 'checks' } ),
		];

		expect(
			findDrawableBlocks( blocks ).map( ( { backdrop } ) => backdrop )
		).toEqual( [ 'aurora', 'checks' ] );
	} );

	it( 'skips image blocks without an image, and other blocks', () => {
		const blocks = [
			makeBlock( 'wp-kaliedo/kaliedo', { backdrop: 'image' } ),
			makeBlock( 'wp-kaliedo/kaliedo', { ...image, url: '' } ),
			makeBlock( 'core/image', image ),
		];

		expect( findDrawableBlocks( blocks ) ).toEqual( [] );
	} );
} );
