/**
 * @file A color of the featured image: a button that shows the color and opens the palette.
 */

/**
 * WordPress dependencies
 */
import {
	Button,
	ColorIndicator,
	ColorPalette,
	Dropdown,
	Flex,
} from '@wordpress/components';

/**
 * The colors the palette offers, as the block editor gives them.
 */
type Palettes = React.ComponentProps< typeof ColorPalette >[ 'colors' ];

/**
 * Props of ColorControl.
 */
type ColorControlProps = {
	label: string;
	value?: string;
	/** Color shown while none is chosen, which is the default of the block. */
	fallback: string;
	colors: Palettes;
	disableCustomColors: boolean;
	onChange: ( color?: string ) => void;
};

/**
 * Renders a color choice.
 *
 * @param props                     Component props.
 * @param props.label               Name of the color.
 * @param props.value               The chosen color.
 * @param props.fallback            Color shown while none is chosen.
 * @param props.colors              Colors the palette offers.
 * @param props.disableCustomColors Whether only those colors can be picked.
 * @param props.onChange            Called with the new color, or nothing when it is cleared.
 * @return The control.
 */
export default function ColorControl( {
	label,
	value,
	fallback,
	colors,
	disableCustomColors,
	onChange,
}: ColorControlProps ) {
	return (
		<Dropdown
			popoverProps={ { placement: 'bottom-start' } }
			renderToggle={ ( { isOpen, onToggle } ) => (
				<Button
					variant="secondary"
					onClick={ onToggle }
					aria-expanded={ isOpen }
					__next40pxDefaultSize
				>
					<Flex justify="flex-start">
						<ColorIndicator colorValue={ value ?? fallback } />
						<span>{ label }</span>
					</Flex>
				</Button>
			) }
			renderContent={ () => (
				// The popover has no padding of its own.
				<div style={ { padding: 16, width: 260 } }>
					<ColorPalette
						colors={ colors }
						value={ value }
						onChange={ onChange }
						disableCustomColors={ disableCustomColors }
						enableAlpha={ false }
						clearable
					/>
				</div>
			) }
		/>
	);
}
