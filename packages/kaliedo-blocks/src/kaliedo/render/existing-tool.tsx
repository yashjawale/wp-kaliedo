/**
 * @file The "Render existing images" button on Appearance → Kaliedo.
 */

/**
 * WordPress dependencies
 */
import { Button, Notice, ProgressBar } from '@wordpress/components';
import { createRoot, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { getMissing, getStatus, saveImages } from './api';
import { renderImages } from './browser';
import { renderExistingImages, type Progress } from './existing';
import { setLeaveGuard } from './progress';

/**
 * Shows the button, and how the work goes.
 *
 * @return The tool.
 */
function RenderExistingImages() {
	const [ isRunning, setIsRunning ] = useState( false );
	const [ progress, setProgress ] = useState< Progress >();
	const [ error, setError ] = useState< string >();

	/**
	 * Draws everything that is missing.
	 */
	const run = async () => {
		setIsRunning( true );
		setProgress( undefined );
		setError( undefined );
		setLeaveGuard( true );

		try {
			await renderExistingImages(
				{
					getMissing,
					getStatus,
					render: renderImages,
					save: saveImages,
				},
				setProgress
			);
		} catch ( reason ) {
			setError( ( reason as { message?: string } ).message );
		}

		setLeaveGuard( false );
		setIsRunning( false );
	};

	const rendered = sprintf(
		/* translators: %d: number of blocks. */
		_n(
			'Rendered images for %d block.',
			'Rendered images for %d blocks.',
			progress?.rendered ?? 0,
			'wp-kaliedo'
		),
		progress?.rendered ?? 0
	);
	const isDone = ! isRunning && ! error && progress;

	return (
		<>
			<p>
				<Button
					variant="secondary"
					onClick={ run }
					isBusy={ isRunning }
					disabled={ isRunning }
					accessibleWhenDisabled
					__next40pxDefaultSize
				>
					{ __( 'Render existing images', 'wp-kaliedo' ) }
				</Button>
			</p>
			{ isRunning && (
				<>
					<ProgressBar
						value={
							progress
								? ( progress.page / progress.pages ) * 100
								: undefined
						}
					/>
					<p>{ rendered }</p>
				</>
			) }
			{ isDone && (
				<Notice
					status={ progress.failures.length ? 'warning' : 'success' }
					isDismissible={ false }
				>
					{ rendered }
					{ progress.failures.length > 0 && (
						<ul>
							{ progress.failures.map( ( failure, index ) => (
								<li key={ index }>{ failure }</li>
							) ) }
						</ul>
					) }
				</Notice>
			) }
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
		</>
	);
}

// The script is loaded in the footer, so the element is there if this is its page.
const container = document.getElementById( 'wp-kaliedo-existing-images' );

if ( container ) {
	createRoot( container ).render( <RenderExistingImages /> );
}
