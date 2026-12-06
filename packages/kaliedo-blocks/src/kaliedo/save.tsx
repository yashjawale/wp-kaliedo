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
import Background from './background';
import GlassFilter from './glass-filter';
import type { Attributes } from './types';
import { BLOCK_CLASS, getStyle } from './utils';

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
			<GlassFilter />
			<Background attributes={ attributes } />
			<div { ...innerBlocksProps } />
		</div>
	);
}
