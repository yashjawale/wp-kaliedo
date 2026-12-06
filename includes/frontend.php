<?php
/**
 * Swaps the CSS effect of the Kaliedo block for a rendered image on the front end,
 * and starts drawing the images when a post is saved.
 *
 * @package wp-kaliedo
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Gets the attributes of a parsed Kaliedo block, with the defaults of block.json filled in.
 *
 * @param array $block Parsed block.
 * @return array|null Attributes, or null if the block type is not registered.
 */
function wp_kaliedo_get_block_attrs( $block ) {
	$block_type = WP_Block_Type_Registry::get_instance()->get_registered( 'wp-kaliedo/kaliedo' );

	return $block_type ? $block_type->prepare_attributes_for_render( $block['attrs'] ) : null;
}

/**
 * Replaces the CSS layers of a Kaliedo block with an image, if "Render image" is on.
 *
 * The block is saved with CSS markup, so this only changes what visitors get.
 * The image is drawn in the background (see renderer.php), so until it is ready,
 * or if it cannot be drawn, the CSS markup is kept.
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
		// The radial image is drawn 120% as wide as the block, see style.scss.
		$is_radial ? '120vw' : '100vw',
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

/**
 * Starts drawing the images of the Kaliedo blocks in a post, so that visitors get them from the first view.
 *
 * Only published posts are looked at, and only when "Render image" is on. Posts saved
 * before it was turned on are drawn when a block is first viewed instead.
 *
 * @param int     $post_id Post ID.
 * @param WP_Post $post    Post that was saved.
 */
function wp_kaliedo_queue_post_images( $post_id, $post ) {
	if ( 'publish' !== $post->post_status || ! get_option( 'wp_kaliedo_render_image' ) || wp_is_post_revision( $post_id ) ) {
		return;
	}

	wp_kaliedo_queue_block_images( parse_blocks( $post->post_content ) );
}
add_action( 'save_post', 'wp_kaliedo_queue_post_images', 10, 2 );

/**
 * Queues the images of the Kaliedo blocks in a list of blocks, including nested ones.
 *
 * @param array[] $blocks Parsed blocks.
 */
function wp_kaliedo_queue_block_images( $blocks ) {
	foreach ( $blocks as $block ) {
		$attrs = 'wp-kaliedo/kaliedo' === $block['blockName'] ? wp_kaliedo_get_block_attrs( $block ) : null;

		if ( $attrs ) {
			// Queues the draw when the files are missing, and does nothing otherwise.
			wp_kaliedo_get_images( $attrs );
		}

		wp_kaliedo_queue_block_images( $block['innerBlocks'] );
	}
}
