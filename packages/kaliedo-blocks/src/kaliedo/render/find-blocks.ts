/**
 * @file Finds the Kaliedo blocks that have images to draw.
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
 * Finds the Kaliedo blocks that use an image, including nested ones.
 *
 * Blocks with a built-in pattern, and blocks without an image, have nothing to draw.
 *
 * @param blocks Blocks of the post.
 * @return Attributes of the blocks to draw.
 */
export function findImageBlocks( blocks: EditorBlock[] ): Attributes[] {
	return blocks.flatMap( ( block ) => [
		...( block.name === 'wp-kaliedo/kaliedo' &&
		block.attributes.backdrop === 'image' &&
		block.attributes.mediaId &&
		block.attributes.url
			? [ block.attributes ]
			: [] ),
		...findImageBlocks( block.innerBlocks ),
	] );
}
