/**
 * @file Unit tests for telling the author that images are being drawn.
 */

/**
 * External dependencies
 */
import { describe, expect, it, vi } from 'vitest';

/**
 * Internal dependencies
 */
import { showFinish, showStart } from './progress';

/**
 * Tries to leave the page, as a browser would.
 *
 * @return Whether the browser would ask first.
 */
function wouldAskBeforeLeaving() {
	return ! window.dispatchEvent(
		new Event( 'beforeunload', { cancelable: true } )
	);
}

/**
 * Makes the notice actions, as mocks.
 *
 * @return The actions.
 */
function makeNotices() {
	return { createNotice: vi.fn(), removeNotice: vi.fn() };
}

describe( 'progress', () => {
	it( 'asks before the page is left only while images are being drawn', () => {
		const notices = makeNotices();
		expect( wouldAskBeforeLeaving() ).toBe( false );

		showStart( notices );
		expect( wouldAskBeforeLeaving() ).toBe( true );

		showFinish( notices, true );
		expect( wouldAskBeforeLeaving() ).toBe( false );
	} );

	it( 'replaces the preparing notice with a ready one', () => {
		const notices = makeNotices();

		showStart( notices );
		const { id } = notices.createNotice.mock.calls[ 0 ][ 2 ];
		showFinish( notices, true );

		expect( notices.removeNotice ).toHaveBeenCalledWith( id );
		expect( notices.createNotice ).toHaveBeenLastCalledWith(
			'success',
			'Kaliedo images are ready.',
			{ type: 'snackbar' }
		);
	} );

	it( 'does not say the images are ready when some failed', () => {
		const notices = makeNotices();

		showStart( notices );
		showFinish( notices, false );

		expect( notices.removeNotice ).toHaveBeenCalled();
		expect( notices.createNotice ).toHaveBeenCalledTimes( 1 );
	} );
} );
