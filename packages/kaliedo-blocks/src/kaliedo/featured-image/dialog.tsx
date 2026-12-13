/**
 * @file Dialog that makes a featured image: a live preview, a few settings, and a button
 * that renders the picture, adds it to the Media Library and hands it back.
 */

/**
 * WordPress dependencies
 */
import {
	MediaUpload,
	MediaUploadCheck,
	// eslint-disable-next-line @wordpress/no-unsafe-wp-apis -- Gives the theme's palettes to the color control, as the block's own colors do.
	__experimentalUseMultipleOriginColorsAndGradients as useMultipleOriginColorsAndGradients,
} from '@wordpress/block-editor';
import {
	Button,
	Flex,
	FlexBlock,
	FlexItem,
	Modal,
	Notice,
	SelectControl,
	Spinner,
	ToggleControl,
} from '@wordpress/components';
import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { PATTERN_BACKDROPS } from '../lib/backdrops';
import type { Attributes, Backdrop, Pattern } from '../lib/types';
import { COLORS, PATTERNS } from '../lib/utils';
import {
	getFeaturedPicture,
	getPictureSvg,
	renderFeaturedImage,
} from '../render/capture';
import {
	uploadImage,
	type Media,
	type MediaUpload as Upload,
} from '../render/upload';
import ColorControl from './color-control';
import { ATTRIBUTES_META_KEY, getRandomLook, serializeLook } from './look';

/**
 * Props of the dialog.
 */
type DialogProps = {
	/** What the picture is made from when the dialog opens. */
	initial: Attributes;
	mediaUpload: Upload;
	/** Called with the image once it is in the Media Library. */
	onCreate: ( media: Media ) => void;
	onClose: () => void;
};

/**
 * Turns a thrown value into text.
 *
 * @param reason What was thrown.
 * @return The message.
 */
function getMessage( reason: unknown ) {
	return reason instanceof Error ? reason.message : String( reason );
}

/**
 * Renders the dialog.
 *
 * @param props             Component props.
 * @param props.initial     What the picture is made from when the dialog opens.
 * @param props.mediaUpload The editor's upload function.
 * @param props.onCreate    Called with the new image.
 * @param props.onClose     Called when the dialog should close.
 * @return The dialog.
 */
export default function FeaturedImageDialog( {
	initial,
	mediaUpload,
	onCreate,
	onClose,
}: DialogProps ) {
	const [ attributes, setAttributes ] = useState< Attributes >( initial );
	const [ preview, setPreview ] = useState( '' );
	const [ previewError, setPreviewError ] = useState( '' );
	const [ isSaving, setIsSaving ] = useState( false );
	const [ error, setError ] = useState( '' );
	const { colors, disableCustomColors } =
		useMultipleOriginColorsAndGradients();

	const { backdrop, pattern, url, mirrored, ripple } = attributes;
	const isImage = backdrop === 'image';
	const needsImage = isImage && ! url;

	/**
	 * Changes what the picture is made from.
	 *
	 * @param next Attributes to change.
	 */
	const change = ( next: Partial< Attributes > ) =>
		setAttributes( ( current ) => ( { ...current, ...next } ) );

	// Draws the preview from the same SVG the image is made from, a moment after the last
	// change. Without an image there is nothing to draw.
	useEffect( () => {
		let isCurrent = true;
		const timer = setTimeout( () => {
			if ( needsImage ) {
				setPreview( '' );
				return;
			}

			getPictureSvg(
				attributes,
				getFeaturedPicture( attributes.pattern )
			)
				.then( ( svg ) => {
					if ( isCurrent ) {
						setPreview(
							`data:image/svg+xml;charset=utf-8,${ encodeURIComponent( svg ) }`
						);
						setPreviewError( '' );
					}
				} )
				.catch( ( reason ) => {
					if ( isCurrent ) {
						setPreviewError( getMessage( reason ) );
					}
				} );
		}, 150 );

		return () => {
			isCurrent = false;
			clearTimeout( timer );
		};
	}, [ attributes, needsImage ] );

	/**
	 * Picks a random arrangement and colors. An image stays as it is.
	 */
	const shuffle = () => {
		const look = getRandomLook();

		change( {
			...look,
			backdrop: isImage ? 'image' : look.backdrop,
		} );
	};

	/**
	 * Makes the image, adds it to the Media Library and hands it back.
	 */
	const create = async () => {
		setError( '' );
		setIsSaving( true );

		try {
			const blob = await renderFeaturedImage( attributes );
			const media = await uploadImage(
				mediaUpload,
				new File( [ blob ], `kaliedo-${ backdrop }-${ pattern }.jpg`, {
					type: 'image/jpeg',
				} ),
				// So the dialog can open again with the same settings.
				{ [ ATTRIBUTES_META_KEY ]: serializeLook( attributes ) }
			);

			onCreate( media );
		} catch ( reason ) {
			setError( getMessage( reason ) );
			setIsSaving( false );
		}
	};

	return (
		<Modal
			title={ __( 'Create a featured image', 'wp-kaliedo' ) }
			size="large"
			onRequestClose={ isSaving ? () => undefined : onClose }
			// Choosing an image opens the media library, which is outside this dialog.
			shouldCloseOnClickOutside={ false }
		>
			<Flex align="flex-start" gap={ 6 } wrap>
				<FlexBlock style={ { minWidth: 280 } }>
					{ preview ? (
						<img
							src={ preview }
							alt={ __(
								'Preview of the featured image',
								'wp-kaliedo'
							) }
							style={ {
								display: 'block',
								width: '100%',
								height: 'auto',
								aspectRatio: '1200 / 630',
							} }
						/>
					) : (
						<Flex
							justify="center"
							align="center"
							style={ { aspectRatio: '1200 / 630' } }
						>
							{ needsImage ? (
								<span>
									{ __(
										'Choose an image to see the preview.',
										'wp-kaliedo'
									) }
								</span>
							) : (
								<Spinner />
							) }
						</Flex>
					) }
					{ previewError && (
						<Notice status="error" isDismissible={ false }>
							{ previewError }
						</Notice>
					) }

					{ /* Under the preview, where the colors can be judged against it. */ }
					<Flex
						justify="flex-start"
						gap={ 2 }
						wrap
						style={ { marginTop: 16 } }
					>
						{ COLORS.map( ( { attribute, label, fallback } ) => (
							<ColorControl
								key={ attribute }
								label={ label }
								value={ attributes[ attribute ] }
								fallback={ fallback }
								colors={ colors }
								disableCustomColors={ disableCustomColors }
								onChange={ ( color ) =>
									change( { [ attribute ]: color } )
								}
							/>
						) ) }
						<Button
							variant="tertiary"
							onClick={ shuffle }
							__next40pxDefaultSize
						>
							{ __( 'Shuffle', 'wp-kaliedo' ) }
						</Button>
					</Flex>
				</FlexBlock>

				<FlexItem style={ { width: 280 } }>
					<Flex direction="column" gap={ 4 }>
						<SelectControl
							label={ __( 'Made from', 'wp-kaliedo' ) }
							value={ backdrop }
							options={ [
								{
									value: 'image',
									label: __( 'Image', 'wp-kaliedo' ),
								},
								...PATTERN_BACKDROPS,
							] }
							onChange={ ( value ) =>
								change( { backdrop: value as Backdrop } )
							}
							__next40pxDefaultSize
						/>
						{ isImage && (
							<MediaUploadCheck>
								<MediaUpload
									allowedTypes={ [ 'image' ] }
									value={ attributes.mediaId }
									onSelect={ ( media: {
										id: number;
										url: string;
									} ) =>
										change( {
											mediaId: media.id,
											url: media.url,
										} )
									}
									render={ ( { open } ) => (
										<Button
											variant="secondary"
											onClick={ open }
											__next40pxDefaultSize
										>
											{ url
												? __(
														'Replace image',
														'wp-kaliedo'
													)
												: __(
														'Choose image',
														'wp-kaliedo'
													) }
										</Button>
									) }
								/>
							</MediaUploadCheck>
						) }
						<SelectControl
							label={ __( 'Direction', 'wp-kaliedo' ) }
							value={ pattern }
							options={ PATTERNS }
							onChange={ ( value ) =>
								change( { pattern: value as Pattern } )
							}
							__next40pxDefaultSize
						/>
						{ pattern !== 'radial' && (
							<ToggleControl
								label={ __(
									'Mirror alternate stripes',
									'wp-kaliedo'
								) }
								checked={ mirrored }
								onChange={ ( value ) =>
									change( { mirrored: value } )
								}
							/>
						) }
						<ToggleControl
							label={ __( 'Rippled glass', 'wp-kaliedo' ) }
							checked={ ripple }
							onChange={ ( value ) =>
								change( { ripple: value } )
							}
						/>
					</Flex>
				</FlexItem>
			</Flex>

			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }

			<Flex justify="flex-end" style={ { marginTop: 24 } }>
				<Button
					variant="tertiary"
					onClick={ onClose }
					disabled={ isSaving }
					accessibleWhenDisabled
					__next40pxDefaultSize
				>
					{ __( 'Cancel', 'wp-kaliedo' ) }
				</Button>
				<Button
					variant="primary"
					onClick={ create }
					isBusy={ isSaving }
					disabled={ isSaving || needsImage }
					accessibleWhenDisabled
					__next40pxDefaultSize
				>
					{ __( 'Set as featured image', 'wp-kaliedo' ) }
				</Button>
			</Flex>
		</Modal>
	);
}
