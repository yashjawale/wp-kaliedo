/**
 * @file SVG filter that gives the background its rippled glass look.
 */

/**
 * Internal dependencies
 */
import { DEFAULT_ATTRIBUTES } from '../lib/defaults';
import { GLASS_STYLES } from '../lib/glass';
import type { Attributes } from '../lib/types';

/**
 * ID of the filter with the usual glass, which style.scss applies to a rippled background.
 */
export const GLASS_FILTER_ID = 'wp-kaliedo-ripple';

/**
 * Lists the settings that change the filter. The strength of the tint only does so when
 * there is a tint.
 *
 * @param attributes Block attributes.
 * @return The values of the settings.
 */
function getFilterSettings( attributes: Attributes ) {
	const { glassTint, glassTintAmount } = attributes;

	return [
		attributes.glassStyle,
		attributes.glassSeed,
		attributes.glassDistortion,
		attributes.glassScale,
		attributes.glassFrost,
		attributes.glassGlints,
		...( glassTint ? [ glassTint, glassTintAmount ] : [] ),
	];
}

/**
 * Gets the ID of the filter of a block. Blocks with other settings need filters of their
 * own, so the ID has the settings in it.
 *
 * @param attributes Block attributes.
 * @return The ID.
 */
export function getGlassFilterId( attributes: Attributes ) {
	const settings = getFilterSettings( attributes ).join( '-' );

	if ( settings === getFilterSettings( DEFAULT_ATTRIBUTES ).join( '-' ) ) {
		return GLASS_FILTER_ID;
	}

	// A color can have characters that would end the url() that uses the ID.
	return `${ GLASS_FILTER_ID }-${ settings.replace( /[^\w.-]+/g, '_' ) }`;
}

/**
 * Rounds away the noise of floating point sums, to keep the saved markup short.
 *
 * @param value Number to round.
 * @return The number with at most four decimals.
 */
const round = ( value: number ) => Number( value.toFixed( 4 ) );

/**
 * Renders the filter of a rippled background.
 *
 * Every block renders its own copy. Copies with the same id are identical, so the
 * browser can use any of them, and the block still works on its own.
 *
 * @param props            Component props.
 * @param props.attributes Block attributes.
 * @return A zero-sized SVG that only holds the filter.
 */
export default function GlassFilter( {
	attributes,
}: {
	attributes: Attributes;
} ) {
	const {
		glassStyle,
		glassSeed,
		glassDistortion,
		glassScale,
		glassFrost,
		glassGlints,
		glassTint,
		glassTintAmount,
	} = attributes;
	const { noise } =
		GLASS_STYLES.find( ( { value } ) => value === glassStyle ) ??
		GLASS_STYLES[ 0 ];

	return (
		<svg
			className="wp-block-wp-kaliedo-kaliedo__filter"
			aria-hidden="true"
			focusable="false"
		>
			<filter
				id={ getGlassFilterId( attributes ) }
				x="-5%"
				y="-5%"
				width="110%"
				height="110%"
			>
				{ !! glassFrost && (
					<feGaussianBlur
						in="SourceGraphic"
						stdDeviation={ glassFrost }
						result="frosted-glass"
					/>
				) }
				<feTurbulence
					type="fractalNoise"
					// Larger ripples are slower noise.
					baseFrequency={ `${ round( noise.x / glassScale ) } ${ round(
						noise.y / glassScale
					) }` }
					numOctaves={ noise.octaves }
					seed={ glassSeed }
					result="glass-ripple"
				/>
				{ noise.sideways && (
					// The middle value of the green channel moves nothing up or down.
					<feComponentTransfer
						in="glass-ripple"
						result="sideways-ripple"
					>
						<feFuncG type="linear" slope="0" intercept="0.5" />
					</feComponentTransfer>
				) }
				<feDisplacementMap
					in={ glassFrost ? 'frosted-glass' : 'SourceGraphic' }
					in2={ noise.sideways ? 'sideways-ripple' : 'glass-ripple' }
					scale={ glassDistortion }
					xChannelSelector="R"
					yChannelSelector="G"
					result="warped-glass"
				/>
				<feConvolveMatrix
					in="warped-glass"
					order="3"
					kernelMatrix="0 -0.5 0 -0.5 3 -0.5 0 -0.5 0"
					divisor="1"
					preserveAlpha="true"
					result="sharpened-glass"
				/>
				<feColorMatrix
					in="glass-ripple"
					type="saturate"
					values="0"
					result="monochrome-ripple"
				/>
				<feComponentTransfer
					in="monochrome-ripple"
					result="subtle-ripple"
				>
					<feFuncA type="table" tableValues="0 0.05" />
				</feComponentTransfer>
				<feBlend
					in="sharpened-glass"
					in2="subtle-ripple"
					mode="soft-light"
					result="refracted-tones"
				/>
				<feColorMatrix
					in="monochrome-ripple"
					type="matrix"
					values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -1 0 0 0 1"
					result="dark-spot-mask"
				/>
				<feComponentTransfer
					in="dark-spot-mask"
					result="deep-dark-spots"
				>
					<feFuncA type="discrete" tableValues="0 0 0 1" />
				</feComponentTransfer>
				<feMorphology
					in="deep-dark-spots"
					operator="erode"
					radius="0.6"
					result="pit-centers"
				/>
				<feGaussianBlur
					in="pit-centers"
					stdDeviation="0.35"
					result="soft-pit-centers"
				/>
				<feFlood
					floodColor="#e8d4b5"
					floodOpacity={ round( 0.58 * glassGlints ) }
					result="warm-glint"
				/>
				<feComposite
					in="warm-glint"
					in2="soft-pit-centers"
					operator="in"
					result="pit-glow"
				/>
				<feOffset
					in="soft-pit-centers"
					dx="-0.5"
					dy="-0.5"
					result="glint-shape"
				/>
				<feFlood
					floodColor="#fff0d5"
					floodOpacity={ round( 0.48 * glassGlints ) }
					result="pale-glint"
				/>
				<feComposite
					in="pale-glint"
					in2="glint-shape"
					operator="in"
					result="pit-highlights"
				/>
				<feBlend
					in="pit-glow"
					in2="pit-highlights"
					mode="screen"
					result="soft-pit-glints"
				/>
				<feBlend
					in="refracted-tones"
					in2="soft-pit-glints"
					mode="screen"
					result="clear-glass"
				/>
				{ glassTint && (
					<>
						<feFlood
							floodColor={ glassTint }
							floodOpacity={ glassTintAmount }
							result="tint"
						/>
						{ /* Only where there is a picture, so gaps stay see-through. */ }
						<feComposite
							in="tint"
							in2="clear-glass"
							operator="in"
							result="tint-shape"
						/>
						<feBlend
							in="tint-shape"
							in2="clear-glass"
							mode="multiply"
						/>
					</>
				) }
			</filter>
		</svg>
	);
}
