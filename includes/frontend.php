<?php
/**
 * Swaps the CSS effect of the Kaliedo block for a rendered image on the front end.
 *
 * @package wp-kaliedo
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Replaces the CSS layers of a Kaliedo block with an image, if "Render image" is on.
 *
 * The block is saved with CSS markup, so this only changes what visitors get.
 * The editor draws the image when the post is saved (see images.php), so until it has,
 * the CSS markup is kept.
 *
 * @param string $content Rendered block.
 * @param array  $block   Parsed block, with its attributes.
 * @return string Block markup.
 */
function wp_kaliedo_render_block_image( $content, $block ) {
	if ( ! get_option( 'wp_kaliedo_render_image' ) ) {
		return $content;
	}

	$attrs  = wp_kaliedo_get_block_attrs( $block );
	$images = $attrs ? wp_kaliedo_get_images( $attrs ) : null;

	if ( ! $images ) {
		return $content;
	}

	$widths = wp_kaliedo_image_widths();
	$srcset = array();
	foreach ( $widths as $width ) {
		$srcset[] = "{$images[ $width ]} {$width}w";
	}

	// There is no loading or decoding attribute on purpose: WordPress adds them to images in
	// content, and leaves the first ones eager, which a block at the top of a page needs.
	$is_radial = 'radial' === $attrs['pattern'];
	$class     = 'wp-block-wp-kaliedo-kaliedo__image';
	$image     = sprintf(
		'<img class="%1$s %1$s--%2$s" src="%3$s" srcset="%4$s" sizes="%5$s" width="%6$d" height="%7$d" alt="%8$s">',
		esc_attr( $class ),
		$is_radial ? 'radial' : 'stripes',
		esc_url( $images[ max( $widths ) ] ),
		esc_attr( implode( ', ', $srcset ) ),
		// How wide the image is shown, which on upright screens is more than the screen (see
		// style.scss). Radial: 120% of the width or height of the screen. Stripes: the 16:9
		// image covers the height of the block, at least 26rem.
		$is_radial ? 'max(120vw, 120vh)' : 'max(100vw, 46rem)',
		max( $widths ),
		$images['height'],
		esc_attr( $attrs['alt'] )
	);

	// The SVG filter is only needed by the CSS version. The background has no nested divs, so the first closing div ends it.
	$without_filter = preg_replace( '#<svg class="wp-block-wp-kaliedo-kaliedo__filter".*?</svg>#s', '', $content, 1 );
	$with_image     = preg_replace_callback(
		'#<div class="wp-block-wp-kaliedo-kaliedo__background[^"]*"[^>]*>.*?</div>#s',
		static function () use ( $image ) {
			return $image;
		},
		(string) $without_filter,
		1,
		$replaced
	);

	// Keep the CSS version if the markup is not what this expects. Developers are told, as
	// otherwise a change to save.tsx would silently turn the setting off.
	if ( ! $replaced ) {
		wp_trigger_error( __FUNCTION__, 'The saved markup of the Kaliedo block has no background to replace. Keeping the CSS version.' );
		return $content;
	}

	return $with_image;
}
add_filter( 'render_block_wp-kaliedo/kaliedo', 'wp_kaliedo_render_block_image', 10, 2 );
