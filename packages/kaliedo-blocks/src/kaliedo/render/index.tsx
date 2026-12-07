/**
 * @file Draws the images of Kaliedo blocks when a post is saved in the block editor.
 *
 * The editor keeps showing the CSS version. When a save has finished, the blocks that
 * use an image are drawn in the browser and sent to the server, which serves them
 * on the front end when "Render image" is on (see includes/images.php).
 */

/**
 * WordPress dependencies
 */
import { useRegistry, useSelect } from '@wordpress/data';
import { useEffect, useRef } from '@wordpress/element';
import { registerPlugin } from '@wordpress/plugins';

/**
 * Internal dependencies
 */
import { getStatus, saveImages } from './api';
import { renderImages } from './browser';
import { findImageBlocks, type EditorBlock } from './find-blocks';
import { showFinish, showStart, showWarning, type Notices } from './progress';
import { queueMissingImages } from './render-missing';

/**
 * Renders nothing. It waits for a save to finish, and then draws the images.
 *
 * @return Nothing.
 */
function RenderOnSave() {
	const registry = useRegistry();
	const isSaving = useSelect( ( select ) => {
		const editor = select( 'core/editor' ) as {
			isSavingPost: () => boolean;
			isAutosavingPost: () => boolean;
		};
		// Autosaves happen all the time and leave the post as it was.
		return editor.isSavingPost() && ! editor.isAutosavingPost();
	}, [] );
	const wasSaving = useRef( false );

	useEffect( () => {
		const justSaved = wasSaving.current && ! isSaving;
		wasSaving.current = isSaving;

		const editor = registry.select( 'core/editor' ) as {
			didPostSaveRequestSucceed: () => boolean;
		};

		if ( ! justSaved || ! editor.didPostSaveRequestSucceed() ) {
			return;
		}

		const blocks = (
			registry.select( 'core/block-editor' ) as {
				getBlocks: () => EditorBlock[];
			}
		 ).getBlocks();

		const notices = registry.dispatch( 'core/notices' ) as Notices;

		queueMissingImages( findImageBlocks( blocks ), {
			getStatus,
			render: renderImages,
			save: saveImages,
			warn: showWarning.bind( null, notices ),
			start: showStart.bind( null, notices ),
			finish: showFinish.bind( null, notices ),
		} );
	}, [ isSaving, registry ] );

	return null;
}

registerPlugin( 'wp-kaliedo-render-on-save', { render: RenderOnSave } );
