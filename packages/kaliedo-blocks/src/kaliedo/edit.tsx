/**
 * @file Editor view of the Kaliedo block.
 */

/**
 * WordPress dependencies
 */
import type { BlockEditProps } from '@wordpress/blocks';
import {
	BlockControls,
	InspectorControls,
	MediaPlaceholder,
	MediaReplaceFlow,
	ColorPaletteControl,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import {
	Button,
	FocalPointPicker,
	PanelBody,
	RangeControl,
	TextareaControl,
	ToggleControl,
	SelectControl,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { PATTERN_BACKDROPS } from './lib/backdrops';
import RenderControls from './render/controls';
import type { Attributes, Backdrop, Pattern } from './lib/types';
import { BLOCK_CLASS, PATTERNS, TINTS, getStyle } from './lib/utils';
import Visual from './components/visual';

/**
 * Image fields the media library gives back.
 */
type Media = { id?: number; url?: string; alt?: string };

/**
 * Renders the block and its controls in the editor.
 *
 * @param props               Block edit props.
 * @param props.clientId      ID of the block.
 * @param props.attributes    Block attributes.
 * @param props.setAttributes Updates block attributes.
 * @return The editor view.
 */
export default function Edit( {
	clientId,
	attributes,
	setAttributes,
}: BlockEditProps< Attributes > ) {
	const {
		backdrop,
		url,
		mediaId,
		alt,
		focalPoint,
		pattern,
		mirrored,
		ripple,
	} = attributes;
	const isImage = backdrop === 'image';
	const isRadial = pattern === 'radial';

	const blockProps = useBlockProps( { style: getStyle( attributes ) } );
	const innerBlocksProps = useInnerBlocksProps( {
		className: `${ BLOCK_CLASS }__content`,
	} );

	/**
	 * Changes how the picture looks. A rendered image would then be out of date, so it
	 * is removed and the CSS effect is back.
	 *
	 * @param next Attributes to change.
	 */
	const change = ( next: Partial< Attributes > ) =>
		setAttributes( {
			...next,
			renderedId: undefined,
			renderedUrl: undefined,
		} );

	/**
	 * Stores the image picked in the media library.
	 *
	 * @param media Selected image.
	 */
	const onSelectMedia = ( media: Media ) => {
		if ( ! media?.url ) {
			return;
		}
		change( {
			mediaId: media.id,
			url: media.url,
			alt: media.alt ?? '',
		} );
	};

	// Without an image there is nothing to show, so ask for one, or for a pattern.
	if ( isImage && ! url ) {
		return (
			<div { ...blockProps }>
				<MediaPlaceholder
					icon="art"
					labels={ {
						title: __( 'Kaliedo', 'wp-kaliedo' ),
						instructions: __(
							'Choose an image to turn into a kaleidoscope, or use a pattern.',
							'wp-kaliedo'
						),
					} }
					accept="image/*"
					allowedTypes={ [ 'image' ] }
					onSelect={ onSelectMedia }
				>
					{ PATTERN_BACKDROPS.map( ( { value, label } ) => (
						<Button
							key={ value }
							variant="secondary"
							onClick={ () => change( { backdrop: value } ) }
						>
							{ label }
						</Button>
					) ) }
				</MediaPlaceholder>
			</div>
		);
	}

	return (
		<>
			{ isImage && (
				<BlockControls group="other">
					<MediaReplaceFlow
						mediaId={ mediaId }
						mediaURL={ url }
						name={ __( 'Replace image', 'wp-kaliedo' ) }
						accept="image/*"
						allowedTypes={ [ 'image' ] }
						onSelect={ onSelectMedia }
					/>
				</BlockControls>
			) }

			<InspectorControls>
				<PanelBody title={ __( 'Source', 'wp-kaliedo' ) }>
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
						help={ __(
							'Patterns use the tint colors below.',
							'wp-kaliedo'
						) }
						__next40pxDefaultSize
					/>
				</PanelBody>

				<PanelBody title={ __( 'Pattern', 'wp-kaliedo' ) }>
					<SelectControl
						label={ __( 'Direction', 'wp-kaliedo' ) }
						value={ pattern }
						options={ PATTERNS }
						onChange={ ( value ) =>
							change( { pattern: value as Pattern } )
						}
						__next40pxDefaultSize
					/>
					{ ! isRadial && (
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
					{ isRadial && (
						<RangeControl
							label={ __( 'Diamond size', 'wp-kaliedo' ) }
							value={ attributes.diamondSize }
							onChange={ ( value ) =>
								change( { diamondSize: value ?? 96 } )
							}
							min={ 24 }
							max={ 240 }
							step={ 4 }
							__next40pxDefaultSize
						/>
					) }
				</PanelBody>

				{ isImage && (
					<PanelBody title={ __( 'Image', 'wp-kaliedo' ) }>
						<FocalPointPicker
							label={ __( 'Focal point', 'wp-kaliedo' ) }
							url={ url ?? '' }
							value={ focalPoint }
							onChange={ ( value ) =>
								change( { focalPoint: value } )
							}
						/>
						<TextareaControl
							label={ __( 'Alternative text', 'wp-kaliedo' ) }
							help={ __(
								'Leave empty if the image is only decoration.',
								'wp-kaliedo'
							) }
							value={ alt }
							onChange={ ( value ) =>
								setAttributes( { alt: value } )
							}
						/>
					</PanelBody>
				) }

				<PanelBody
					title={ __( 'Glass effect', 'wp-kaliedo' ) }
					initialOpen={ false }
				>
					<ToggleControl
						label={ __( 'Rippled glass', 'wp-kaliedo' ) }
						help={ __(
							'Distorts the kaleidoscope slightly. Turn off for a flatter look.',
							'wp-kaliedo'
						) }
						checked={ ripple }
						onChange={ ( value ) => change( { ripple: value } ) }
					/>
					<RangeControl
						label={ __( 'Glass strength', 'wp-kaliedo' ) }
						value={ attributes.glassStrength }
						onChange={ ( value ) =>
							change( { glassStrength: value ?? 0.45 } )
						}
						min={ 0 }
						max={ 1 }
						step={ 0.05 }
						__next40pxDefaultSize
					/>
				</PanelBody>
				<PanelBody
					title={ __( 'Tint colors', 'wp-kaliedo' ) }
					initialOpen={ false }
				>
					{ TINTS.map( ( { attribute, label } ) => (
						<ColorPaletteControl
							key={ attribute }
							label={ label }
							value={ attributes[ attribute ] }
							onChange={ ( value?: string ) =>
								change( { [ attribute ]: value } )
							}
						/>
					) ) }
				</PanelBody>
			</InspectorControls>

			<RenderControls
				clientId={ clientId }
				attributes={ attributes }
				setAttributes={ setAttributes }
			/>

			<div { ...blockProps }>
				<Visual attributes={ attributes } />
				<div { ...innerBlocksProps } />
			</div>
		</>
	);
}
