/**
 * @file Earlier versions of the saved markup, so that blocks saved by them still open.
 */

/**
 * WordPress dependencies
 */
import type { BlockConfiguration, BlockSaveProps } from '@wordpress/blocks';
import { useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';

/**
 * Internal dependencies
 */
import metadata from './block.json';
import Visual from './components/visual';
import type { Attributes } from './lib/types';
import { BLOCK_CLASS, getStyle } from './lib/utils';

/**
 * The markup from when the glass was on by default. A block with the glass off still had
 * its filter, and its reflections.
 *
 * @param props            Block save props.
 * @param props.attributes Block attributes.
 * @return The block markup.
 */
function saveWithGlassOn( { attributes }: BlockSaveProps< Attributes > ) {
	const blockProps = useBlockProps.save( {
		style: {
			...getStyle( attributes ),
			'--kaliedo-glass-strength': attributes.glassStrength,
		} as React.CSSProperties,
	} );
	const innerBlocksProps = useInnerBlocksProps.save( {
		className: `${ BLOCK_CLASS }__content`,
	} );

	return (
		<div { ...blockProps }>
			<Visual attributes={ attributes } alwaysFilter />
			<div { ...innerBlocksProps } />
		</div>
	);
}

/**
 * Newest first. WordPress uses the first one whose markup matches the post. Blocks that
 * left the glass at its default keep it on, as `ripple` still defaults to true here.
 */
const deprecated = [
	{
		apiVersion: metadata.apiVersion,
		attributes: {
			...metadata.attributes,
			ripple: { type: 'boolean', default: true },
		},
		supports: metadata.supports,
		save: saveWithGlassOn,
	},
] as unknown as BlockConfiguration< Attributes >[ 'deprecated' ];

export default deprecated;
