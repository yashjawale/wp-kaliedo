/**
 * WordPress dependencies
 */
import { registerBlockType, type BlockConfiguration } from '@wordpress/blocks';

/**
 * Internal dependencies
 */
import metadata from './block.json';
import Edit from './edit';

registerBlockType( metadata as BlockConfiguration, {
	edit: Edit,
	// Rendered on the server by render.php.
	save: () => null,
} );
