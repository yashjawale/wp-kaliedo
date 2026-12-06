/**
 * @file SVG filter that gives the background its rippled glass look.
 */

/**
 * Renders the filter that style.scss applies to a rippled background.
 *
 * Every block renders its own copy with the same id. They are identical, so
 * the browser can use any of them, and the block still works on its own.
 *
 * @return A zero-sized SVG that only holds the filter.
 */
export default function GlassFilter() {
	return (
		<svg
			className="wp-block-wp-kaliedo-kaliedo__filter"
			aria-hidden="true"
			focusable="false"
		>
			<filter
				id="wp-kaliedo-ripple"
				x="-5%"
				y="-5%"
				width="110%"
				height="110%"
			>
				<feTurbulence
					type="fractalNoise"
					baseFrequency="0.035 0.055"
					numOctaves="2"
					seed="8"
					result="glass-ripple"
				/>
				<feDisplacementMap
					in="SourceGraphic"
					in2="glass-ripple"
					scale="7"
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
					floodOpacity="0.58"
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
					floodOpacity="0.48"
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
				/>
			</filter>
		</svg>
	);
}
