/**
 * @file The duotone of the featured image: a button that shows it and opens core's picker.
 */

/**
 * WordPress dependencies
 */
import { useSettings } from '@wordpress/block-editor';
import {
	Button,
	Dropdown,
	DuotonePicker,
	DuotoneSwatch,
	Flex,
} from '@wordpress/components';
import { useMemo } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

/**
 * Gets the presets of a kind that the theme offers, as core's duotone control does: the
 * ones of the user and the theme, and the ones of core unless the theme turns them off.
 *
 * @param kind Whether to get the duotones or the colors.
 * @return The presets.
 */
function usePresets< Preset >( kind: 'duotone' | 'palette' ): Preset[] {
	const [ showDefault, custom, theme, core ] = useSettings(
		kind === 'duotone' ? 'color.defaultDuotone' : 'color.defaultPalette',
		`color.${ kind }.custom`,
		`color.${ kind }.theme`,
		`color.${ kind }.default`
	) as [ boolean, Preset[]?, Preset[]?, Preset[]? ];

	return useMemo(
		() => [
			...( custom ?? [] ),
			...( theme ?? [] ),
			...( showDefault ? ( core ?? [] ) : [] ),
		],
		[ showDefault, custom, theme, core ]
	);
}

/**
 * Props of DuotoneControl.
 */
type DuotoneControlProps = {
	/** The colors of the duotone, from dark to light. */
	value?: string[];
	/** Called with the new colors, or nothing when the duotone is cleared. */
	onChange: ( colors?: string[] ) => void;
};

/**
 * Renders the duotone choice.
 *
 * @param props          Component props.
 * @param props.value    The colors of the duotone.
 * @param props.onChange Called with the new colors, or nothing when it is cleared.
 * @return The control, or nothing if the theme offers no duotone and allows no custom one.
 */
export default function DuotoneControl( {
	value,
	onChange,
}: DuotoneControlProps ) {
	const duotonePalette = usePresets< {
		name: string;
		slug: string;
		colors: string[];
	} >( 'duotone' );
	const colorPalette = usePresets< {
		name: string;
		slug: string;
		color: string;
	} >( 'palette' );
	const [ customDuotone ] = useSettings( 'color.customDuotone' );

	if ( ! duotonePalette.length && ! customDuotone ) {
		return null;
	}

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
						<DuotoneSwatch values={ value } />
						<span>{ __( 'Duotone', 'wp-kaliedo' ) }</span>
					</Flex>
				</Button>
			) }
			renderContent={ () => (
				// The popover has no padding of its own.
				<div style={ { padding: 16, width: 260 } }>
					<DuotonePicker
						duotonePalette={ duotonePalette }
						colorPalette={ colorPalette }
						disableCustomDuotone={ ! customDuotone }
						value={ value }
						onChange={ ( colors ) =>
							onChange(
								Array.isArray( colors ) ? colors : undefined
							)
						}
						unsetable={ false }
					/>
				</div>
			) }
		/>
	);
}
