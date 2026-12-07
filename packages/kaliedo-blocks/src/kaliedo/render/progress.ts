/**
 * @file Tells the author that images are being drawn. The post is saved by then, so
 * without this it looks safe to leave, which would stop the drawing.
 */

/**
 * WordPress dependencies
 */
import { __ } from '@wordpress/i18n';

/**
 * The actions of the core/notices store that are used here.
 */
export type Notices = {
	createNotice: (
		status: 'info' | 'success' | 'warning',
		message: string,
		options: {
			id?: string;
			type: 'snackbar';
			explicitDismiss?: boolean;
		}
	) => void;
	removeNotice: ( id: string ) => void;
};

/**
 * Notice that stays while images are being drawn.
 */
const NOTICE_ID = 'wp-kaliedo-preparing-images';

/**
 * Makes the browser ask before the page is closed, reloaded or left.
 *
 * @param event The beforeunload event.
 */
function askBeforeLeaving( event: BeforeUnloadEvent ) {
	event.preventDefault();
	// Older browsers need this too.
	event.returnValue = '';
}

/**
 * Turns the question before leaving the page on or off.
 *
 * @param on Whether the browser should ask.
 */
export function setLeaveGuard( on: boolean ) {
	if ( on ) {
		window.addEventListener( 'beforeunload', askBeforeLeaving );
	} else {
		window.removeEventListener( 'beforeunload', askBeforeLeaving );
	}
}

/**
 * Shows that drawing has started, and guards against leaving the page.
 *
 * @param notices Notice actions of the editor.
 */
export function showStart( notices: Notices ) {
	setLeaveGuard( true );
	notices.createNotice(
		'info',
		__(
			'Preparing Kaliedo images. Keep this page open until they are ready.',
			'wp-kaliedo'
		),
		// Stays until it is removed, however long the drawing takes.
		{ id: NOTICE_ID, type: 'snackbar', explicitDismiss: true }
	);
}

/**
 * Shows that drawing has ended, and lets the page be left again.
 *
 * @param notices  Notice actions of the editor.
 * @param complete Whether every image was saved. Failures have warnings of their own.
 */
export function showFinish( notices: Notices, complete: boolean ) {
	setLeaveGuard( false );
	notices.removeNotice( NOTICE_ID );

	if ( complete ) {
		notices.createNotice(
			'success',
			__( 'Kaliedo images are ready.', 'wp-kaliedo' ),
			{ type: 'snackbar' }
		);
	}
}

/**
 * Shows that an image could not be made.
 *
 * @param notices Notice actions of the editor.
 * @param message What went wrong.
 */
export function showWarning( notices: Notices, message: string ) {
	notices.createNotice( 'warning', message, { type: 'snackbar' } );
}
