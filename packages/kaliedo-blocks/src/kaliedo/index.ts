/**
 * @file Registers the Kaliedo block in the editor.
 */

/**
 * WordPress dependencies
 */
import { registerBlockType, type BlockConfiguration } from '@wordpress/blocks';

/**
 * Internal dependencies
 */
import metadata from './block.json';
import type { Attributes } from './lib/types';
import deprecated from './deprecated';
import Edit from './edit';
import './featured-image';
import save from './save';

registerBlockType< Attributes >( metadata as BlockConfiguration< Attributes >, {
	edit: Edit,
	save,
	deprecated,
} );
