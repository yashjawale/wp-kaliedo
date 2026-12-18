/**
 * @file SVG filter that gives a picture a duotone.
 */

/**
 * External dependencies
 */
import { colord } from 'colord';

/**
 * Id of the filter, for the CSS that applies it.
 */
export const DUOTONE_FILTER_ID = 'wp-kaliedo-duotone';

/**
 * Tells whether these colors can make a duotone: two or more that can be read.
 *
 * @param colors The colors, or anything else a duotone can be set to.
 * @return Whether they can.
 */
export function isDuotone( colors: unknown ): colors is string[] {
	return (
		Array.isArray( colors ) &&
		colors.length >= 2 &&
		colors.every(
			( color ) => typeof color === 'string' && colord( color ).isValid()
		)
	);
}

/**
 * Renders the filter. It does what core's does: turns the picture gray, then gives the
 * darkest tone the first color and the lightest the last.
 *
 * Core adds its own filter to the page for the duotone of a block, but a picture drawn
 * as an image has to carry it.
 *
 * @param props        Component props.
 * @param props.colors The colors of the duotone, from dark to light.
 * @return A zero-sized SVG that only holds the filter.
 */
export default function DuotoneFilter( { colors }: { colors: string[] } ) {
	const channels = colors.map( ( color ) => colord( color ).toRgb() );
	/**
	 * Lists one channel of every color, as a fraction of 1.
	 *
	 * @param channel The channel.
	 * @return The values, for a table.
	 */
	const table = ( channel: 'r' | 'g' | 'b' ) =>
		channels.map( ( color ) => color[ channel ] / 255 ).join( ' ' );

	return (
		<svg
			className="wp-block-wp-kaliedo-kaliedo__filter"
			aria-hidden="true"
			focusable="false"
		>
			<filter id={ DUOTONE_FILTER_ID }>
				<feColorMatrix
					colorInterpolationFilters="sRGB"
					type="matrix"
					values=".299 .587 .114 0 0 .299 .587 .114 0 0 .299 .587 .114 0 0 0 0 0 1 0"
				/>
				<feComponentTransfer colorInterpolationFilters="sRGB">
					<feFuncR type="table" tableValues={ table( 'r' ) } />
					<feFuncG type="table" tableValues={ table( 'g' ) } />
					<feFuncB type="table" tableValues={ table( 'b' ) } />
				</feComponentTransfer>
			</filter>
		</svg>
	);
}
