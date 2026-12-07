/**
 * @file Draws and saves the images that the server does not have yet.
 */

/**
 * WordPress dependencies
 */
import { __, sprintf } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import type { Attributes } from '../types';
import type { Status } from './api';
import type { RenderedImages } from './capture';

/**
 * What this needs from the rest of the plugin, so it can be tested on its own.
 */
export type Dependencies = {
	getStatus: ( attributes: Attributes ) => Promise< Status >;
	render: ( attributes: Attributes ) => Promise< RenderedImages >;
	save: (
		attributes: Attributes,
		rendered: RenderedImages
	) => Promise< void >;
	warn: ( message: string ) => void;
	/** Called before the first drawing, if there is anything to draw. */
	start: () => void;
	/** Called after the last drawing, with whether all of them were saved. */
	finish: ( complete: boolean ) => void;
};

/**
 * Draws and saves the images of blocks that have none on the server.
 *
 * Blocks go one after the other, as drawing keeps the browser busy. Identical blocks
 * are drawn once, and a block that fails does not stop the others.
 *
 * @param blocks Attributes of the blocks to check.
 * @param deps   Server calls and drawing.
 * @return How many blocks were drawn and saved.
 */
export async function renderMissingImages(
	blocks: Attributes[],
	deps: Dependencies
) {
	const done = new Set< string >();
	let count = 0;
	let drawing = 0;

	for ( const attributes of blocks ) {
		const key = JSON.stringify( attributes );

		if ( done.has( key ) ) {
			continue;
		}
		done.add( key );

		try {
			const status = await deps.getStatus( attributes );

			// Turned off, or drawn already.
			if ( ! status.enabled || status.rendered ) {
				continue;
			}

			if ( drawing++ === 0 ) {
				deps.start();
			}

			await deps.save( attributes, await deps.render( attributes ) );
			count++;
		} catch ( error ) {
			deps.warn(
				sprintf(
					/* translators: %s: the reason, such as an error message. */
					__( 'Could not render a Kaliedo image: %s', 'wp-kaliedo' ),
					error instanceof Error
						? error.message
						: ( ( error as { message?: string } )?.message ??
								__( 'Unknown error.', 'wp-kaliedo' ) )
				)
			);
		}
	}

	if ( drawing ) {
		deps.finish( count === drawing );
	}

	return count;
}

/**
 * The last run that was asked for.
 */
let queue: Promise< unknown > = Promise.resolve();

/**
 * Runs renderMissingImages() after the runs before it. A post can be saved again while
 * images are still being drawn, and the next run should find them done.
 *
 * @param blocks Attributes of the blocks to check.
 * @param deps   Server calls and drawing.
 * @return How many blocks were drawn and saved.
 */
export function queueMissingImages( blocks: Attributes[], deps: Dependencies ) {
	const run = queue.then( () => renderMissingImages( blocks, deps ) );
	// A run that breaks must not stop the ones after it.
	queue = run.catch( () => {} );
	return run;
}
