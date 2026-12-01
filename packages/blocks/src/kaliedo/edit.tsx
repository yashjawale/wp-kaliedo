/**
 * @file Editor view of the WP Kaliedo block.
 */

/**
 * WordPress dependencies
 */
import { useBlockProps } from '@wordpress/block-editor';
import { __ } from '@wordpress/i18n';

/**
 * Renders the block in the editor.
 *
 * @return The block preview.
 */
export default function Edit() {
	return <p { ...useBlockProps() }>{ __( 'WP Kaliedo', 'wp-kaliedo' ) }</p>;
}
