/**
 * WordPress dependencies
 */
import { useBlockProps } from '@wordpress/block-editor';
import { __ } from '@wordpress/i18n';

export default function Edit() {
	return (
		<p { ...useBlockProps() }>{ __( 'WP Kaliedo', 'wp-kaliedo' ) }</p>
	);
}
