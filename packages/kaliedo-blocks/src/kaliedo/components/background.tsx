/**
 * @file The kaleidoscope layer, shared by the editor and saved views.
 */

/**
 * Internal dependencies
 */
import { getGlassFilterId, GLASS_FILTER_ID } from './glass-filter';
import type { Attributes } from '../lib/types';
import { BLOCK_CLASS, FACET_ROTATIONS, isFitted } from '../lib/utils';

/**
 * Renders the kaleidoscope behind the block content.
 *
 * @param props            Component props.
 * @param props.attributes Block attributes.
 * @return The kaleidoscope layer.
 */
export default function Background( {
	attributes,
}: {
	attributes: Attributes;
} ) {
	const {
		backdrop,
		pattern,
		mirrored,
		stripeGap,
		stripeOffset,
		stripeShadow,
		stripeShadowStyle,
		ripple,
		alt,
	} = attributes;
	const isRadial = pattern === 'radial';
	// The stylesheet applies the usual filter. Other glass is set on the element.
	const filterId = getGlassFilterId( attributes );
	const classes = [
		`${ BLOCK_CLASS }__background`,
		`${ BLOCK_CLASS }__background--${ pattern }`,
		ripple ? `${ BLOCK_CLASS }__background--rippled` : '',
	];

	if ( isFitted( attributes ) ) {
		classes.push( `${ BLOCK_CLASS }__background--fitted` );
	}

	// Gaps are cut where stripes meet, which mirroring moves.
	if ( ! isRadial && stripeGap ) {
		classes.push(
			`${ BLOCK_CLASS }__background--gapped`,
			mirrored ? `${ BLOCK_CLASS }__background--mirrored` : ''
		);
	}

	// The image is decorative unless the author describes it. Patterns always are.
	const accessibility =
		backdrop === 'image' && alt
			? { role: 'img', 'aria-label': alt }
			: { 'aria-hidden': true };

	return (
		<div
			className={ classes.filter( Boolean ).join( ' ' ) }
			style={
				ripple && filterId !== GLASS_FILTER_ID
					? { filter: `url(#${ filterId })` }
					: undefined
			}
			{ ...accessibility }
		>
			{ isRadial &&
				FACET_ROTATIONS.map( ( rotation ) => (
					<span
						key={ rotation }
						className={ `${ BLOCK_CLASS }__facet` }
						style={
							{
								'--kaliedo-rotation': `${ rotation }deg`,
							} as React.CSSProperties
						}
					/>
				) ) }
			{ /* The copy that makes every other stripe differ. */ }
			{ ! isRadial && ( mirrored || !! stripeOffset ) && (
				<span
					className={ [
						`${ BLOCK_CLASS }__mirror`,
						`${ BLOCK_CLASS }__mirror--${ pattern }`,
						mirrored ? '' : `${ BLOCK_CLASS }__mirror--unflipped`,
					]
						.filter( Boolean )
						.join( ' ' ) }
				/>
			) }
			{ ! isRadial && !! stripeShadow && (
				<span
					className={ [
						`${ BLOCK_CLASS }__shadow`,
						`${ BLOCK_CLASS }__shadow--${ pattern }`,
						`${ BLOCK_CLASS }__shadow--${ stripeShadowStyle }`,
						mirrored ? `${ BLOCK_CLASS }__shadow--mirrored` : '',
					]
						.filter( Boolean )
						.join( ' ' ) }
				/>
			) }
		</div>
	);
}
