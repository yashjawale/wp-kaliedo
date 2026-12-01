/**
 * @file Registers the WP Kaliedo block in the editor.
 */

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
	/**
	 * Saves no markup, because render.php renders the block on the server.
	 *
	 * @return Nothing to save.
	 */
	save: () => null,
} );
