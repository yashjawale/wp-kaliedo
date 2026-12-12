/**
 * @file The kaleidoscope layer, shared by the editor and saved views.
 */

/**
 * Internal dependencies
 */
import type { Attributes } from '../lib/types';
import { BLOCK_CLASS, FACET_ROTATIONS } from '../lib/utils';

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
	const { backdrop, pattern, mirrored, ripple, alt } = attributes;
	const isRadial = pattern === 'radial';
	const classes = [
		`${ BLOCK_CLASS }__background`,
		`${ BLOCK_CLASS }__background--${ pattern }`,
		ripple ? `${ BLOCK_CLASS }__background--rippled` : '',
	];

	// The image is decorative unless the author describes it. Patterns always are.
	const accessibility =
		backdrop === 'image' && alt
			? { role: 'img', 'aria-label': alt }
			: { 'aria-hidden': true };

	return (
		<div
			className={ classes.filter( Boolean ).join( ' ' ) }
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
			{ ! isRadial && mirrored && (
				<span
					className={ `${ BLOCK_CLASS }__mirror ${ BLOCK_CLASS }__mirror--${ pattern }` }
				/>
			) }
		</div>
	);
}
