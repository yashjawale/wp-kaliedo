/**
 * @file Editor view of the Kaliedo block.
 */

/**
 * WordPress dependencies
 */
import type { BlockEditProps } from '@wordpress/blocks';
import {
	BlockControls,
	BlockIcon,
	InspectorControls,
	MediaPlaceholder,
	MediaReplaceFlow,
	// eslint-disable-next-line @wordpress/no-unsafe-wp-apis -- Core has no stable color dropdown for the Styles tab; Cover and Social Links use this one.
	__experimentalColorGradientSettingsDropdown as ColorGradientSettingsDropdown,
	// eslint-disable-next-line @wordpress/no-unsafe-wp-apis -- Gives the theme's palettes to the dropdown above, as core blocks do.
	__experimentalUseMultipleOriginColorsAndGradients as useMultipleOriginColorsAndGradients,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import {
	FocalPointPicker,
	PanelBody,
	Placeholder,
	RangeControl,
	TextareaControl,
	ToggleControl,
	SelectControl,
} from '@wordpress/components';
import { useRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { image as imageIcon } from '@wordpress/icons';

/**
 * Internal dependencies
 */
import { PATTERN_BACKDROPS } from './lib/backdrops';
import RenderControls from './render/controls';
import type { Attributes, Backdrop, Pattern } from './lib/types';
import { BLOCK_CLASS, PATTERNS, COLORS, getStyle } from './lib/utils';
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
 * @param props.isSelected    Whether the block is selected.
 * @param props.attributes    Block attributes.
 * @param props.setAttributes Updates block attributes.
 * @return The editor view.
 */
export default function Edit( {
	clientId,
	isSelected,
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

	const { colors, disableCustomColors } =
		useMultipleOriginColorsAndGradients();

	// Without an image there is nothing to show, so ask for one. The inspector stays,
	// so the source can still be changed to a pattern.
	const needsImage = isImage && ! url;

	// Lets the Render image panel measure the block, to make the image at its size.
	const blockRef = useRef< HTMLDivElement >( null );
	const blockProps = useBlockProps( {
		ref: blockRef,
		// The modifier removes the dark background, so the placeholder looks like the
		// one of the Image block.
		className: needsImage ? `${ BLOCK_CLASS }--empty` : undefined,
		style: getStyle( attributes ),
	} );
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

	// One entry per color for the Styles tab.
	const colorSettings = COLORS.map( ( { attribute, label } ) => ( {
		label,
		colorValue: attributes[ attribute ],
		/**
		 * Sets or clears the color.
		 *
		 * @param value New color, or nothing to clear it.
		 */
		onColorChange: ( value?: string ) => change( { [ attribute ]: value } ),
		isShownByDefault: true,
		clearable: true,
		/**
		 * Clears the color when the whole panel is reset. The rendered image goes too,
		 * as it would be out of date.
		 *
		 * @return Attributes to reset.
		 */
		resetAllFilter: () => ( {
			[ attribute ]: undefined,
			renderedId: undefined,
			renderedUrl: undefined,
		} ),
	} ) );

	return (
		<>
			{ isImage && ! needsImage && (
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
							'Patterns use the colors in the Styles tab.',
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

				{ isImage && ! needsImage && (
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
			</InspectorControls>

			{ /* In the Styles tab, in the same Color panel as other blocks. */ }
			<InspectorControls group="color">
				<ColorGradientSettingsDropdown
					__experimentalIsRenderedInSidebar
					panelId={ clientId }
					colors={ colors }
					disableCustomColors={ disableCustomColors }
					settings={ colorSettings }
				/>
			</InspectorControls>

			{ needsImage ? (
				<div { ...blockProps }>
					<MediaPlaceholder
						icon={ <BlockIcon icon={ imageIcon } /> }
						accept="image/*"
						allowedTypes={ [ 'image' ] }
						onSelect={ onSelectMedia }
						// Same as the Image block: a core Placeholder with the diagonal
						// illustration while the block is not selected.
						placeholder={ ( content ) => (
							<Placeholder
								className="block-editor-media-placeholder"
								icon={ <BlockIcon icon={ imageIcon } /> }
								withIllustration={ ! isSelected }
								label={ __( 'Image', 'wp-kaliedo' ) }
								instructions={ __(
									'Drag and drop an image, upload, or choose from your library. Or pick a pattern in the Source panel of the sidebar.',
									'wp-kaliedo'
								) }
							>
								{ content }
							</Placeholder>
						) }
					/>
				</div>
			) : (
				<>
					<RenderControls
						clientId={ clientId }
						attributes={ attributes }
						setAttributes={ setAttributes }
						blockRef={ blockRef }
					/>

					<div { ...blockProps }>
						<Visual attributes={ attributes } />
						<div { ...innerBlocksProps } />
					</div>
				</>
			) }
		</>
	);
}
