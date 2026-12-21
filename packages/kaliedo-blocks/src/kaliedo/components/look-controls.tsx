/**
 * @file The controls that change how a Kaliedo picture looks. The block's sidebar and the
 * featured image dialog both show them, so a control added here is in both.
 */

/**
 * WordPress dependencies
 */
// eslint-disable-next-line @wordpress/no-unsafe-wp-apis -- Gives the theme's palettes to the tint control, as the block's own colors do.
import { __experimentalUseMultipleOriginColorsAndGradients as useMultipleOriginColorsAndGradients } from '@wordpress/block-editor';
import {
	BaseControl,
	RangeControl,
	SelectControl,
	ToggleControl,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { PATTERN_BACKDROPS } from '../lib/backdrops';
import { DEFAULT_ATTRIBUTES } from '../lib/defaults';
import { GLASS_STYLES } from '../lib/glass';
import ColorControl from './color-control';
import type {
	Attributes,
	Backdrop,
	GlassStyle,
	Pattern,
	ShadowStyle,
} from '../lib/types';
import { isFitted, PATTERNS, SHADOW_STYLES } from '../lib/utils';

/**
 * Props of every group of controls.
 */
type LookControlsProps = {
	attributes: Attributes;
	/** Called with the attributes to change. */
	onChange: ( next: Partial< Attributes > ) => void;
};

/**
 * What the picture is made from.
 *
 * @param props            Component props.
 * @param props.attributes Attributes of the picture.
 * @param props.onChange   Called with the attributes to change.
 * @param props.help       Text under the select.
 * @param props.children   Controls to show under the select, such as one to choose an image.
 * @return The controls.
 */
export function SourceControls( {
	attributes,
	onChange,
	help,
	children,
}: LookControlsProps & { help?: string; children?: React.ReactNode } ) {
	return (
		<>
			<SelectControl
				label={ __( 'Made from', 'wp-kaliedo' ) }
				value={ attributes.backdrop }
				options={ [
					{ value: 'image', label: __( 'Image', 'wp-kaliedo' ) },
					...PATTERN_BACKDROPS,
				] }
				onChange={ ( value ) =>
					onChange( { backdrop: value as Backdrop } )
				}
				help={ help }
				__next40pxDefaultSize
			/>
			{ children }
		</>
	);
}

/**
 * How the kaleidoscope is arranged.
 *
 * @param props            Component props.
 * @param props.attributes Attributes of the picture.
 * @param props.onChange   Called with the attributes to change.
 * @return The controls.
 */
export function PatternControls( { attributes, onChange }: LookControlsProps ) {
	const isRadial = attributes.pattern === 'radial';

	return (
		<>
			<SelectControl
				label={ __( 'Direction', 'wp-kaliedo' ) }
				value={ attributes.pattern }
				options={ PATTERNS }
				onChange={ ( value ) =>
					onChange( { pattern: value as Pattern } )
				}
				__next40pxDefaultSize
			/>
			{ ! isRadial && (
				<>
					<RangeControl
						label={ __( 'Number of stripes', 'wp-kaliedo' ) }
						value={
							isFitted( attributes )
								? Math.round( attributes.stripeCount )
								: attributes.stripeCount
						}
						onChange={ ( value ) =>
							onChange( {
								stripeCount:
									value ?? DEFAULT_ATTRIBUTES.stripeCount,
							} )
						}
						min={ 4 }
						max={ 40 }
						step={ isFitted( attributes ) ? 1 : 0.5 }
						__next40pxDefaultSize
					/>
					<ToggleControl
						label={ __( 'Fit whole stripes', 'wp-kaliedo' ) }
						help={ __(
							'Divides the picture into exactly this many equal stripes.',
							'wp-kaliedo'
						) }
						checked={ attributes.stripeFit }
						onChange={ ( value ) =>
							onChange( {
								stripeFit: value,
								// Only whole stripes can be fitted.
								...( value && {
									stripeCount: Math.round(
										attributes.stripeCount
									),
								} ),
							} )
						}
					/>
					<RangeControl
						label={ __( 'Gap between stripes', 'wp-kaliedo' ) }
						help={ __(
							'Gaps are see-through, and white in a featured image.',
							'wp-kaliedo'
						) }
						value={ attributes.stripeGap }
						onChange={ ( value ) =>
							onChange( {
								stripeGap:
									value ?? DEFAULT_ATTRIBUTES.stripeGap,
							} )
						}
						min={ 0 }
						max={ 40 }
						step={ 1 }
						__next40pxDefaultSize
					/>
					<ToggleControl
						label={ __( 'Mirror alternate stripes', 'wp-kaliedo' ) }
						checked={ attributes.mirrored }
						onChange={ ( value ) =>
							onChange( { mirrored: value } )
						}
					/>
					<RangeControl
						label={ __( 'Stripe offset', 'wp-kaliedo' ) }
						help={ __(
							'Moves alternate stripes apart, along their length.',
							'wp-kaliedo'
						) }
						value={ attributes.stripeOffset }
						onChange={ ( value ) =>
							onChange( {
								stripeOffset:
									value ?? DEFAULT_ATTRIBUTES.stripeOffset,
							} )
						}
						min={ -200 }
						max={ 200 }
						step={ 4 }
						__next40pxDefaultSize
					/>
					<RangeControl
						label={ __( 'Stripe shadow', 'wp-kaliedo' ) }
						help={ __(
							'Adds depth between the stripes.',
							'wp-kaliedo'
						) }
						value={ attributes.stripeShadow }
						onChange={ ( value ) =>
							onChange( {
								stripeShadow:
									value ?? DEFAULT_ATTRIBUTES.stripeShadow,
							} )
						}
						min={ 0 }
						max={ 1 }
						step={ 0.05 }
						__next40pxDefaultSize
					/>
					{ !! attributes.stripeShadow && (
						<SelectControl
							label={ __( 'Shadow style', 'wp-kaliedo' ) }
							value={ attributes.stripeShadowStyle }
							options={ SHADOW_STYLES }
							onChange={ ( value ) =>
								onChange( {
									stripeShadowStyle: value as ShadowStyle,
								} )
							}
							__next40pxDefaultSize
						/>
					) }
				</>
			) }
			{ isRadial && (
				<RangeControl
					label={ __( 'Diamond size', 'wp-kaliedo' ) }
					value={ attributes.diamondSize }
					onChange={ ( value ) =>
						onChange( {
							diamondSize:
								value ?? DEFAULT_ATTRIBUTES.diamondSize,
						} )
					}
					min={ 24 }
					max={ 240 }
					step={ 4 }
					__next40pxDefaultSize
				/>
			) }
		</>
	);
}

/**
 * The sliders of the glass, shown while it is on.
 */
const GLASS_SETTINGS = [
	{
		attribute: 'glassDistortion',
		label: __( 'Distortion', 'wp-kaliedo' ),
		help: __( 'How far the glass bends the picture.', 'wp-kaliedo' ),
		min: 0,
		max: 30,
		step: 1,
	},
	{
		attribute: 'glassScale',
		label: __( 'Ripple size', 'wp-kaliedo' ),
		min: 0.25,
		max: 4,
		step: 0.25,
	},
	{
		attribute: 'glassFrost',
		label: __( 'Frost', 'wp-kaliedo' ),
		help: __( 'Blurs the picture behind the glass.', 'wp-kaliedo' ),
		min: 0,
		max: 8,
		step: 0.5,
	},
	{
		attribute: 'glassGlints',
		label: __( 'Glints', 'wp-kaliedo' ),
		help: __( 'How bright the specks in the glass are.', 'wp-kaliedo' ),
		min: 0,
		max: 1,
		step: 0.05,
	},
	{
		attribute: 'glassStrength',
		label: __( 'Light reflections', 'wp-kaliedo' ),
		min: 0,
		max: 1,
		step: 0.05,
	},
] as const;

/**
 * How the glass in front of the picture looks.
 *
 * @param props            Component props.
 * @param props.attributes Attributes of the picture.
 * @param props.onChange   Called with the attributes to change.
 * @return The controls.
 */
export function GlassControls( { attributes, onChange }: LookControlsProps ) {
	const { colors, disableCustomColors } =
		useMultipleOriginColorsAndGradients();
	const { ripple, glassStyle, glassSeed, glassTint, glassTintAmount } =
		attributes;

	return (
		<>
			<ToggleControl
				label={ __( 'Glass', 'wp-kaliedo' ) }
				help={ __(
					'Puts textured glass in front of the kaleidoscope.',
					'wp-kaliedo'
				) }
				checked={ ripple }
				onChange={ ( value ) => onChange( { ripple: value } ) }
			/>
			{ ripple && (
				<>
					<SelectControl
						label={ __( 'Glass style', 'wp-kaliedo' ) }
						help={ __(
							'Choosing a style sets the sliders below.',
							'wp-kaliedo'
						) }
						value={ glassStyle }
						options={ GLASS_STYLES.map( ( { value, label } ) => ( {
							value,
							label,
						} ) ) }
						onChange={ ( value ) =>
							onChange( {
								glassStyle: value as GlassStyle,
								...GLASS_STYLES.find(
									( style ) => style.value === value
								)?.settings,
							} )
						}
						__next40pxDefaultSize
					/>
					{ GLASS_SETTINGS.map( ( { attribute, ...setting } ) => (
						<RangeControl
							key={ attribute }
							{ ...setting }
							value={ attributes[ attribute ] }
							onChange={ ( value ) =>
								onChange( {
									[ attribute ]:
										value ??
										DEFAULT_ATTRIBUTES[ attribute ],
								} )
							}
							__next40pxDefaultSize
						/>
					) ) }
					<RangeControl
						label={ __( 'Pattern variation', 'wp-kaliedo' ) }
						help={ __(
							'Arranges the ripples and specks differently.',
							'wp-kaliedo'
						) }
						value={ glassSeed }
						onChange={ ( value ) =>
							onChange( {
								glassSeed:
									value ?? DEFAULT_ATTRIBUTES.glassSeed,
							} )
						}
						min={ 1 }
						max={ 100 }
						step={ 1 }
						__next40pxDefaultSize
					/>
					<BaseControl>
						<ColorControl
							label={ __( 'Tint', 'wp-kaliedo' ) }
							value={ glassTint }
							// No color is clear glass.
							fallback="transparent"
							colors={ colors }
							disableCustomColors={ disableCustomColors }
							onChange={ ( value ) =>
								onChange( { glassTint: value } )
							}
						/>
					</BaseControl>
					{ glassTint && (
						<RangeControl
							label={ __( 'Tint strength', 'wp-kaliedo' ) }
							value={ glassTintAmount }
							onChange={ ( value ) =>
								onChange( {
									glassTintAmount:
										value ??
										DEFAULT_ATTRIBUTES.glassTintAmount,
								} )
							}
							min={ 0 }
							max={ 1 }
							step={ 0.05 }
							__next40pxDefaultSize
						/>
					) }
				</>
			) }
		</>
	);
}
