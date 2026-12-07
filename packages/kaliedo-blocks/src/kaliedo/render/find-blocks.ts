/**
 * @file Finds the Kaliedo blocks that can be drawn.
 */

/**
 * Internal dependencies
 */
import type { Attributes } from '../types';

/**
 * A block as the block editor store gives it.
 */
export type EditorBlock = {
	name: string;
	attributes: Attributes;
	innerBlocks: EditorBlock[];
};

/**
 * Finds the Kaliedo blocks to draw, including nested ones: those with a built-in
 * pattern, and those with an image from the media library.
 *
 * @param blocks Blocks of the post.
 * @return Attributes of the blocks to draw.
 */
export function findDrawableBlocks( blocks: EditorBlock[] ): Attributes[] {
	return blocks.flatMap( ( block ) => [
		...( block.name === 'wp-kaliedo/kaliedo' &&
		( block.attributes.backdrop !== 'image' ||
			( block.attributes.mediaId && block.attributes.url ) )
			? [ block.attributes ]
			: [] ),
		...findDrawableBlocks( block.innerBlocks ),
	] );
}
