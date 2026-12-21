/**
 * @file Tests that blocks saved by earlier versions still open, and look the same.
 */

/**
 * External dependencies
 */
import { describe, expect, it, vi } from 'vitest';

/**
 * WordPress dependencies
 */
import { parse, serialize } from '@wordpress/blocks';

/**
 * Internal dependencies
 */
import './index';

/**
 * Posts as they were saved while the glass was on by default.
 */
const SAVED = {
	plain: '<!-- wp:wp-kaliedo/kaliedo -->\n<div style="--kaliedo-position:50% 50%;--kaliedo-glass-strength:0.45;--kaliedo-diamond-size:96px;--kaliedo-source:linear-gradient(135deg, var(--kaliedo-primary), var(--kaliedo-secondary), var(--kaliedo-accent), var(--kaliedo-background));--kaliedo-source-size:100% 100%" class="wp-block-wp-kaliedo-kaliedo"><svg class="wp-block-wp-kaliedo-kaliedo__filter" aria-hidden="true" focusable="false"><filter id="wp-kaliedo-ripple" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035 0.055" numOctaves="2" seed="8" result="glass-ripple"></feTurbulence><feDisplacementMap in="SourceGraphic" in2="glass-ripple" scale="7" xChannelSelector="R" yChannelSelector="G" result="warped-glass"></feDisplacementMap><feConvolveMatrix in="warped-glass" order="3" kernelMatrix="0 -0.5 0 -0.5 3 -0.5 0 -0.5 0" divisor="1" preserveAlpha="true" result="sharpened-glass"></feConvolveMatrix><feColorMatrix in="glass-ripple" type="saturate" values="0" result="monochrome-ripple"></feColorMatrix><feComponentTransfer in="monochrome-ripple" result="subtle-ripple"><feFuncA type="table" tableValues="0 0.05"></feFuncA></feComponentTransfer><feBlend in="sharpened-glass" in2="subtle-ripple" mode="soft-light" result="refracted-tones"></feBlend><feColorMatrix in="monochrome-ripple" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -1 0 0 0 1" result="dark-spot-mask"></feColorMatrix><feComponentTransfer in="dark-spot-mask" result="deep-dark-spots"><feFuncA type="discrete" tableValues="0 0 0 1"></feFuncA></feComponentTransfer><feMorphology in="deep-dark-spots" operator="erode" radius="0.6" result="pit-centers"></feMorphology><feGaussianBlur in="pit-centers" stdDeviation="0.35" result="soft-pit-centers"></feGaussianBlur><feFlood flood-color="#e8d4b5" flood-opacity="0.58" result="warm-glint"></feFlood><feComposite in="warm-glint" in2="soft-pit-centers" operator="in" result="pit-glow"></feComposite><feOffset in="soft-pit-centers" dx="-0.5" dy="-0.5" result="glint-shape"></feOffset><feFlood flood-color="#fff0d5" flood-opacity="0.48" result="pale-glint"></feFlood><feComposite in="pale-glint" in2="glint-shape" operator="in" result="pit-highlights"></feComposite><feBlend in="pit-glow" in2="pit-highlights" mode="screen" result="soft-pit-glints"></feBlend><feBlend in="refracted-tones" in2="soft-pit-glints" mode="screen"></feBlend></filter></svg><div class="wp-block-wp-kaliedo-kaliedo__background wp-block-wp-kaliedo-kaliedo__background--radial wp-block-wp-kaliedo-kaliedo__background--rippled" aria-hidden="true"><span class="wp-block-wp-kaliedo-kaliedo__facet" style="--kaliedo-rotation:0deg"></span><span class="wp-block-wp-kaliedo-kaliedo__facet" style="--kaliedo-rotation:30deg"></span><span class="wp-block-wp-kaliedo-kaliedo__facet" style="--kaliedo-rotation:60deg"></span><span class="wp-block-wp-kaliedo-kaliedo__facet" style="--kaliedo-rotation:90deg"></span><span class="wp-block-wp-kaliedo-kaliedo__facet" style="--kaliedo-rotation:120deg"></span><span class="wp-block-wp-kaliedo-kaliedo__facet" style="--kaliedo-rotation:150deg"></span><span class="wp-block-wp-kaliedo-kaliedo__facet" style="--kaliedo-rotation:180deg"></span><span class="wp-block-wp-kaliedo-kaliedo__facet" style="--kaliedo-rotation:210deg"></span><span class="wp-block-wp-kaliedo-kaliedo__facet" style="--kaliedo-rotation:240deg"></span><span class="wp-block-wp-kaliedo-kaliedo__facet" style="--kaliedo-rotation:270deg"></span><span class="wp-block-wp-kaliedo-kaliedo__facet" style="--kaliedo-rotation:300deg"></span><span class="wp-block-wp-kaliedo-kaliedo__facet" style="--kaliedo-rotation:330deg"></span></div><div class="wp-block-wp-kaliedo-kaliedo__content"></div></div>\n<!-- /wp:wp-kaliedo/kaliedo -->',
	off: '<!-- wp:wp-kaliedo/kaliedo {"ripple":false} -->\n<div style="--kaliedo-position:50% 50%;--kaliedo-glass-strength:0.45;--kaliedo-diamond-size:96px;--kaliedo-source:linear-gradient(135deg, var(--kaliedo-primary), var(--kaliedo-secondary), var(--kaliedo-accent), var(--kaliedo-background));--kaliedo-source-size:100% 100%" class="wp-block-wp-kaliedo-kaliedo"><svg class="wp-block-wp-kaliedo-kaliedo__filter" aria-hidden="true" focusable="false"><filter id="wp-kaliedo-ripple" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035 0.055" numOctaves="2" seed="8" result="glass-ripple"></feTurbulence><feDisplacementMap in="SourceGraphic" in2="glass-ripple" scale="7" xChannelSelector="R" yChannelSelector="G" result="warped-glass"></feDisplacementMap><feConvolveMatrix in="warped-glass" order="3" kernelMatrix="0 -0.5 0 -0.5 3 -0.5 0 -0.5 0" divisor="1" preserveAlpha="true" result="sharpened-glass"></feConvolveMatrix><feColorMatrix in="glass-ripple" type="saturate" values="0" result="monochrome-ripple"></feColorMatrix><feComponentTransfer in="monochrome-ripple" result="subtle-ripple"><feFuncA type="table" tableValues="0 0.05"></feFuncA></feComponentTransfer><feBlend in="sharpened-glass" in2="subtle-ripple" mode="soft-light" result="refracted-tones"></feBlend><feColorMatrix in="monochrome-ripple" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -1 0 0 0 1" result="dark-spot-mask"></feColorMatrix><feComponentTransfer in="dark-spot-mask" result="deep-dark-spots"><feFuncA type="discrete" tableValues="0 0 0 1"></feFuncA></feComponentTransfer><feMorphology in="deep-dark-spots" operator="erode" radius="0.6" result="pit-centers"></feMorphology><feGaussianBlur in="pit-centers" stdDeviation="0.35" result="soft-pit-centers"></feGaussianBlur><feFlood flood-color="#e8d4b5" flood-opacity="0.58" result="warm-glint"></feFlood><feComposite in="warm-glint" in2="soft-pit-centers" operator="in" result="pit-glow"></feComposite><feOffset in="soft-pit-centers" dx="-0.5" dy="-0.5" result="glint-shape"></feOffset><feFlood flood-color="#fff0d5" flood-opacity="0.48" result="pale-glint"></feFlood><feComposite in="pale-glint" in2="glint-shape" operator="in" result="pit-highlights"></feComposite><feBlend in="pit-glow" in2="pit-highlights" mode="screen" result="soft-pit-glints"></feBlend><feBlend in="refracted-tones" in2="soft-pit-glints" mode="screen"></feBlend></filter></svg><div class="wp-block-wp-kaliedo-kaliedo__background wp-block-wp-kaliedo-kaliedo__background--radial" aria-hidden="true"><span class="wp-block-wp-kaliedo-kaliedo__facet" style="--kaliedo-rotation:0deg"></span><span class="wp-block-wp-kaliedo-kaliedo__facet" style="--kaliedo-rotation:30deg"></span><span class="wp-block-wp-kaliedo-kaliedo__facet" style="--kaliedo-rotation:60deg"></span><span class="wp-block-wp-kaliedo-kaliedo__facet" style="--kaliedo-rotation:90deg"></span><span class="wp-block-wp-kaliedo-kaliedo__facet" style="--kaliedo-rotation:120deg"></span><span class="wp-block-wp-kaliedo-kaliedo__facet" style="--kaliedo-rotation:150deg"></span><span class="wp-block-wp-kaliedo-kaliedo__facet" style="--kaliedo-rotation:180deg"></span><span class="wp-block-wp-kaliedo-kaliedo__facet" style="--kaliedo-rotation:210deg"></span><span class="wp-block-wp-kaliedo-kaliedo__facet" style="--kaliedo-rotation:240deg"></span><span class="wp-block-wp-kaliedo-kaliedo__facet" style="--kaliedo-rotation:270deg"></span><span class="wp-block-wp-kaliedo-kaliedo__facet" style="--kaliedo-rotation:300deg"></span><span class="wp-block-wp-kaliedo-kaliedo__facet" style="--kaliedo-rotation:330deg"></span></div><div class="wp-block-wp-kaliedo-kaliedo__content"></div></div>\n<!-- /wp:wp-kaliedo/kaliedo -->',
	rendered:
		'<!-- wp:wp-kaliedo/kaliedo {"pattern":"vertical","renderedId":7,"renderedUrl":"https://example.com/kaliedo.webp"} -->\n<div style="--kaliedo-position:50% 50%;--kaliedo-glass-strength:0.45;--kaliedo-diamond-size:96px;--kaliedo-source:linear-gradient(135deg, var(--kaliedo-primary), var(--kaliedo-secondary), var(--kaliedo-accent), var(--kaliedo-background));--kaliedo-source-size:100% 100%" class="wp-block-wp-kaliedo-kaliedo"><img class="wp-block-wp-kaliedo-kaliedo__image wp-block-wp-kaliedo-kaliedo__image--stripes wp-image-7" src="https://example.com/kaliedo.webp" alt="" width="1440" height="810"/><div class="wp-block-wp-kaliedo-kaliedo__content"></div></div>\n<!-- /wp:wp-kaliedo/kaliedo -->',
};

describe( 'blocks saved with the glass on by default', () => {
	it.each( [
		[ 'a block that left the glass at its default', SAVED.plain, true ],
		[ 'a block with the glass turned off', SAVED.off, false ],
		[ 'a rendered image', SAVED.rendered, true ],
	] )( 'opens %s', ( _, content, ripple ) => {
		// The migration is logged, which is not what is tested here.
		vi.spyOn( console, 'info' ).mockImplementation( () => {} );
		vi.spyOn( console, 'groupCollapsed' ).mockImplementation( () => {} );

		const [ block ] = parse( content );

		expect( block.isValid ).toBe( true );
		expect( block.attributes.ripple ).toBe( ripple );

		// Saved again, it is valid as it is, with the glass as it was.
		const [ saved ] = parse( serialize( block ) );

		expect( saved.isValid ).toBe( true );
		expect( saved.attributes.ripple ).toBe( ripple );
	} );
} );
