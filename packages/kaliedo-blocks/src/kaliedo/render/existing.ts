/**
 * @file Draws the images that are missing from existing content, a few posts at a time.
 */

/**
 * Internal dependencies
 */
import type { MissingBlock } from './api';
import { renderMissingImages, type Dependencies } from './render-missing';

/**
 * How far the work has got.
 */
export type Progress = {
	/** Pages of posts that are done. */
	page: number;
	pages: number;
	/** Blocks that got their images. */
	rendered: number;
	/** One message for each block that failed. */
	failures: string[];
};

/**
 * What this needs from the rest of the plugin, so it can be tested on its own.
 */
export type ExistingDependencies = Pick<
	Dependencies,
	'getStatus' | 'render' | 'save'
> & {
	getMissing: (
		page: number
	) => Promise< { blocks: MissingBlock[]; pages: number } >;
};

/**
 * Draws and saves the images of every block that has none.
 *
 * A block that fails is noted and the rest carry on. It rejects only if the list of
 * blocks cannot be fetched.
 *
 * @param deps       Server calls and drawing.
 * @param onProgress Called after each block and each page.
 * @return The state at the end.
 */
export async function renderExistingImages(
	deps: ExistingDependencies,
	onProgress: ( progress: Progress ) => void
) {
	const progress: Progress = {
		page: 0,
		pages: 1,
		rendered: 0,
		failures: [],
	};

	/**
	 * Passes on a copy, so that later changes do not alter what was reported.
	 */
	const report = () =>
		onProgress( { ...progress, failures: [ ...progress.failures ] } );

	while ( progress.page < progress.pages ) {
		const { blocks, pages } = await deps.getMissing( progress.page + 1 );
		progress.pages = pages;

		// One block at a time, to name the place of a failure. The status check skips
		// a block that is the same as one drawn before.
		for ( const { title, attributes } of blocks ) {
			progress.rendered += await renderMissingImages( [ attributes ], {
				...deps,
				/**
				 * Notes a failure.
				 *
				 * @param message What went wrong.
				 */
				warn: ( message ) => {
					progress.failures.push( `${ title }: ${ message }` );
				},
				/**
				 * The page shows its own progress.
				 */
				start: () => {},
				/**
				 * The page shows its own progress.
				 */
				finish: () => {},
			} );
			report();
		}

		progress.page++;
		report();
	}

	return progress;
}
