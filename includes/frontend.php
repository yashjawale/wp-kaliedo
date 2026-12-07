<?php
/**
 * Front end of blocks that have a rendered image.
 *
 * The block saves a plain <img> with the wp-image-{id} class, so WordPress adds the
 * srcset from the Media Library by itself. Only sizes is set here.
 *
 * @package wp-kaliedo
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Says how wide the image is shown, which on upright screens is more than the screen (see
 * style.scss). WordPress would assume the screen width and pick a file that is too small.
 *
 * This is not saved with the block, as WordPress removes sizes from the content of users
 * without the unfiltered_html capability.
 *
 * @param string $content Rendered block.
 * @return string Block markup.
 */
function wp_kaliedo_set_image_sizes( $content ) {
	$tags = new WP_HTML_Tag_Processor( $content );

	// The image comes before the blocks inside, so it is the first one of its class.
	if ( $tags->next_tag( array( 'class_name' => 'wp-block-wp-kaliedo-kaliedo__image' ) ) ) {
		// Radial: 120% of the width or height of the screen. Stripes: the 16:9 image
		// covers the height of the block, at least 26rem.
		$tags->set_attribute(
			'sizes',
			$tags->has_class( 'wp-block-wp-kaliedo-kaliedo__image--radial' ) ? 'max(120vw, 120vh)' : 'max(100vw, 46rem)'
		);
	}

	return $tags->get_updated_html();
}
add_filter( 'render_block_wp-kaliedo/kaliedo', 'wp_kaliedo_set_image_sizes' );
