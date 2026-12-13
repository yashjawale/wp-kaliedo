/**
 * @file Inspector panel that turns a block into an image in the Media Library.
 */

/**
 * WordPress dependencies
 */
import {
	InspectorControls,
	store as blockEditorStore,
} from '@wordpress/block-editor';
import type { BlockEditProps } from '@wordpress/blocks';
import { Button, Notice, PanelBody } from '@wordpress/components';
import { useRegistry, useSelect } from '@wordpress/data';
import { useState, type RefObject } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import type { Attributes } from '../lib/types';
import { renderImage } from './capture';

/**
 * An image in the Media Library.
 */
type Media = { id?: number; url: string };

/**
 * The editor's upload function, as far as it is used here.
 */
type MediaUpload = ( options: {
	additionalData: { meta: Record< string, boolean > };
	allowedTypes: string[];
	filesList: File[];
	onFileChange: ( media: Media[] ) => void;
	onError: ( error: Error ) => void;
} ) => void;

/**
 * Adds a file to the Media Library.
 *
 * @param mediaUpload The editor's upload function.
 * @param file        The file.
 * @return The new image.
 */
function upload( mediaUpload: MediaUpload, file: File ) {
	return new Promise< Media >( ( resolve, reject ) => {
		mediaUpload( {
			// Marks the image, so includes/classes/rendered-images/class-cleanup.php may delete it once unused.
			additionalData: { meta: { _wp_kaliedo_render: true } },
			allowedTypes: [ 'image' ],
			filesList: [ file ],
			/**
			 * Waits for the stored image. A temporary blob: address comes first.
			 *
			 * @param media The uploaded files.
			 */
			onFileChange: ( media ) => {
				if (
					media[ 0 ]?.id &&
					! media[ 0 ].url.startsWith( 'blob:' )
				) {
					resolve( media[ 0 ] );
				}
			},
			onError: reject,
		} );
	} );
}

/**
 * Renders the panel. It is rendered with the block, not only while the block is
 * selected, so an image that is being made is not forgotten.
 *
 * @param props               Component props.
 * @param props.clientId      ID of the block.
 * @param props.attributes    Block attributes.
 * @param props.setAttributes Updates block attributes.
 * @param props.blockRef      The block in the editor, which sets the size of the image.
 * @return The panel, or nothing for users who cannot upload files.
 */
export default function RenderControls( {
	clientId,
	attributes,
	setAttributes,
	blockRef,
}: Pick<
	BlockEditProps< Attributes >,
	'clientId' | 'attributes' | 'setAttributes'
> & { blockRef: RefObject< HTMLElement | null > } ) {
	const mediaUpload = useSelect(
		( select ) =>
			(
				select( blockEditorStore ) as unknown as {
					getSettings: () => { mediaUpload?: MediaUpload };
				}
			 ).getSettings().mediaUpload,
		[]
	);
	const [ isRendering, setIsRendering ] = useState( false );
	const [ error, setError ] = useState( '' );
	const registry = useRegistry();

	if ( ! mediaUpload ) {
		return null;
	}

	/**
	 * Makes the image, uploads it and puts it in the block.
	 */
	const onRender = async () => {
		const { backdrop, pattern } = attributes;
		/**
		 * Lists what makes the picture, as text to compare. The alternative text and
		 * the rendered image are not part of it.
		 *
		 * @param block Block attributes.
		 * @return The attributes as JSON.
		 */
		const picture = ( block: Attributes ) => {
			const { alt, renderedId, renderedUrl, ...rest } = block;
			return JSON.stringify( rest );
		};
		/**
		 * Tells whether the picture was changed after the button was pressed.
		 *
		 * @return Whether it differs.
		 */
		const hasChanged = () => {
			const current = registry
				.select( blockEditorStore )
				.getBlockAttributes( clientId ) as Attributes | null;

			return ! current || picture( current ) !== picture( attributes );
		};

		setError( '' );
		setIsRendering( true );

		try {
			const blob = await renderImage( attributes, blockRef.current );

			if ( ! hasChanged() ) {
				const media = await upload(
					mediaUpload,
					new File(
						[ blob ],
						`kaliedo-${ backdrop }-${ pattern }.webp`,
						{
							type: 'image/webp',
						}
					)
				);

				if ( ! hasChanged() ) {
					setAttributes( {
						renderedId: media.id,
						renderedUrl: media.url,
					} );
				}
			}
		} catch ( reason ) {
			setError(
				reason instanceof Error ? reason.message : String( reason )
			);
		}

		setIsRendering( false );
	};

	return (
		<InspectorControls>
			<PanelBody title={ __( 'Rendered image', 'wp-kaliedo' ) }>
				<p>
					{ attributes.renderedUrl
						? __(
								'This block is shown as an image. Changing how it looks brings back the CSS effect.',
								'wp-kaliedo'
							)
						: __(
								'Show this block as an image from the Media Library instead of the CSS effect, which is easier on low-end devices.',
								'wp-kaliedo'
							) }
				</p>
				{ error && (
					<Notice status="error" isDismissible={ false }>
						{ error }
					</Notice>
				) }
				{ attributes.renderedUrl ? (
					<Button
						variant="secondary"
						onClick={ () =>
							setAttributes( {
								renderedId: undefined,
								renderedUrl: undefined,
							} )
						}
						__next40pxDefaultSize
					>
						{ __( 'Use CSS effect', 'wp-kaliedo' ) }
					</Button>
				) : (
					<Button
						variant="secondary"
						onClick={ onRender }
						isBusy={ isRendering }
						disabled={ isRendering }
						accessibleWhenDisabled
						__next40pxDefaultSize
					>
						{ __( 'Render image', 'wp-kaliedo' ) }
					</Button>
				) }
			</PanelBody>
		</InspectorControls>
	);
}
