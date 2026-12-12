/**
 * @file What a block shows behind its content, in the editor and saved views: the
 * rendered image if there is one, and the CSS effect otherwise.
 */

/**
 * Internal dependencies
 */
import Background from './background';
import GlassFilter from './glass-filter';
import type { Attributes } from '../lib/types';
import { BLOCK_CLASS, getImageSize } from '../lib/utils';

/**
 * Renders the picture of the block.
 *
 * @param props            Component props.
 * @param props.attributes Block attributes.
 * @return The image, or the CSS layers.
 */
export default function Visual( { attributes }: { attributes: Attributes } ) {
	const { backdrop, pattern, alt, renderedId, renderedUrl } = attributes;

	if ( ! renderedUrl ) {
		return (
			<>
				<GlassFilter />
				<Background attributes={ attributes } />
			</>
		);
	}

	const shape = pattern === 'radial' ? 'radial' : 'stripes';
	const { width, height } = getImageSize( pattern );

	return (
		<img
			// WordPress adds srcset to images with the wp-image-{id} class.
			className={ `${ BLOCK_CLASS }__image ${ BLOCK_CLASS }__image--${ shape } wp-image-${ renderedId }` }
			src={ renderedUrl }
			alt={ backdrop === 'image' ? alt : '' }
			width={ width }
			height={ height }
		/>
	);
}
