/**
 * @file Saved markup of the Kaliedo block.
 */

/**
 * WordPress dependencies
 */
import type { BlockSaveProps } from '@wordpress/blocks';
import { useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';

/**
 * Internal dependencies
 */
import type { Attributes } from './lib/types';
import { BLOCK_CLASS, getStyle } from './lib/utils';
import Visual from './components/visual';

/**
 * Renders the markup that is saved to the post content.
 *
 * @param props            Block save props.
 * @param props.attributes Block attributes.
 * @return The block markup.
 */
export default function save( { attributes }: BlockSaveProps< Attributes > ) {
	const blockProps = useBlockProps.save( { style: getStyle( attributes ) } );
	const innerBlocksProps = useInnerBlocksProps.save( {
		className: `${ BLOCK_CLASS }__content`,
	} );

	return (
		<div { ...blockProps }>
			<Visual attributes={ attributes } />
			<div { ...innerBlocksProps } />
		</div>
	);
}
