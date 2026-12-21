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
import { BLOCK_CLASS, getImageSize, isFitted } from '../lib/utils';

/**
 * Renders the picture of the block, with its duotone if it has one.
 *
 * The duotone filter cannot go on the background itself, as that already has the
 * ripple filter, and not on the block, as the content would change color too. So the
 * picture gets its own element, only when there is a duotone, which keeps the markup of
 * blocks without one as it was.
 *
 * @param props            Component props.
 * @param props.attributes Block attributes.
 * @return The picture, with or without its wrapper.
 */
export default function Visual( { attributes }: { attributes: Attributes } ) {
	const picture = <Picture attributes={ attributes } />;

	return attributes.style?.color?.duotone ? (
		<div className={ `${ BLOCK_CLASS }__visual` }>{ picture }</div>
	) : (
		picture
	);
}

/**
 * Renders the rendered image, or the CSS layers if there is none.
 *
 * @param props            Component props.
 * @param props.attributes Block attributes.
 * @return The image, or the CSS layers.
 */
function Picture( { attributes }: { attributes: Attributes } ) {
	const { backdrop, pattern, alt, ripple, renderedId, renderedUrl } =
		attributes;

	if ( ! renderedUrl ) {
		return (
			<>
				{ ripple && <GlassFilter attributes={ attributes } /> }
				<Background attributes={ attributes } />
			</>
		);
	}

	const shape = pattern === 'radial' ? 'radial' : 'stripes';
	const { width, height } = getImageSize( pattern );
	// Made to the shape of the block, so that no stripe is cut off.
	const fitted = isFitted( attributes )
		? ` ${ BLOCK_CLASS }__image--fitted`
		: '';

	return (
		<img
			// WordPress adds srcset to images with the wp-image-{id} class.
			className={ `${ BLOCK_CLASS }__image ${ BLOCK_CLASS }__image--${ shape }${ fitted } wp-image-${ renderedId }` }
			src={ renderedUrl }
			alt={ backdrop === 'image' ? alt : '' }
			width={ width }
			height={ height }
		/>
	);
}
